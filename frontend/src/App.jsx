import { useEffect, useMemo, useState } from "react";
import { supabase } from "./supabaseClient";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

function App() {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [scanResult, setScanResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [error, setError] = useState("");
  const [historyLoading, setHistoryLoading] = useState(false);

  async function saveScanHistory(result) {
    if (!supabase || !result) return;

    const openPorts = result.ports
      .filter((portResult) => portResult.status === "Open")
      .map((portResult) => portResult.port);

    await supabase.from("scans").insert({
      url: result.url,
      ports: openPorts.length ? openPorts.join(",") : "none",
      ctp_status: result.ctp_status
    });
  }

  async function fetchHistory() {
    setHistoryLoading(true);
    try {
      if (supabase) {
        const { data, error: historyError } = await supabase
          .from("scans")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(20);
        if (historyError) throw historyError;
        setHistory(data || []);
      } else {
        const response = await fetch(`${API_URL}/api/scans`);
        const data = await response.json();
        setHistory(Array.isArray(data) ? data : []);
      }
    } catch {
      setHistory([]);
    } finally {
      setHistoryLoading(false);
    }
  }

  useEffect(() => {
    fetchHistory();
  }, []);

  async function handleScan(event) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setScanResult(null);

    try {
      const response = await fetch(`${API_URL}/api/scan`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Scan failed.");
      setScanResult(data);
      await saveScanHistory(data);
      setUrl("");
      await fetchHistory();
    } catch (err) {
      setError(err.message || "Unexpected error.");
    } finally {
      setLoading(false);
    }
  }

  const statusClass = useMemo(() => {
    if (!scanResult?.ctp_status) return "status-neutral";
    if (scanResult.ctp_status === "Enabled") return "status-good";
    if (scanResult.ctp_status === "Warning") return "status-warn";
    return "status-bad";
  }, [scanResult]);

  return (
    <div className="app">
      <header className="header">
        <h1>Website Security Scanner</h1>
        <p>Check website headers and common ports, then store results in Supabase.</p>
      </header>

      <section className="card">
        <form onSubmit={handleScan} className="scan-form">
          <input
            type="text"
            placeholder="https://example.com"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            required
          />
          <button type="submit" disabled={loading}>
            {loading ? "Scanning..." : "Scan Website"}
          </button>
        </form>
        {error && <p className="error">{error}</p>}
      </section>

      {scanResult && (
        <section className="card">
          <h2>Scan Result</h2>
          <p>
            <strong>URL:</strong> {scanResult.url}
          </p>
          <p>
            <strong>CTP Status:</strong>{" "}
            <span className={`status ${statusClass}`}>{scanResult.ctp_status}</span>
          </p>
          <div className="headers-grid">
            {scanResult.ctp_headers?.map((header) => (
              <div key={header.header} className="header-row">
                <span>{header.header}</span>
                <span className={header.enabled ? "status-good" : "status-bad"}>
                  {header.enabled ? "Enabled" : "Missing"}
                </span>
              </div>
            ))}
          </div>
          <h3>Port Scanner</h3>
          <div className="ports">
            {scanResult.ports.map((p) => (
              <span key={p.port} className={p.status === "Open" ? "port-open" : "port-closed"}>
                {p.port}: {p.status}
              </span>
            ))}
          </div>
        </section>
      )}

      <section className="card">
        <div className="history-header">
          <h2>Scan History</h2>
          <button className="refresh-btn" onClick={fetchHistory} type="button">
            Refresh
          </button>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>URL</th>
                <th>Open Ports</th>
                <th>CTP Status</th>
                <th>Scan Date</th>
              </tr>
            </thead>
            <tbody>
              {history.length === 0 ? (
                <tr>
                  <td colSpan={4}>{historyLoading ? "Loading history..." : "No scans yet."}</td>
                </tr>
              ) : (
                history.map((row) => (
                  <tr key={row.id}>
                    <td>{row.url}</td>
                    <td>{row.ports}</td>
                    <td>{row.ctp_status}</td>
                    <td>{new Date(row.created_at).toLocaleString()}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export default App;
