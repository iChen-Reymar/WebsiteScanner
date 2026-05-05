import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import net from "node:net";
import { createClient } from "@supabase/supabase-js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN || "*";

const COMMON_PORTS = [80, 443, 8080, 3000, 22];
const SECURITY_HEADERS = [
  "content-type",
  "x-content-type-options",
  "content-security-policy",
  "strict-transport-security",
  "x-frame-options"
];

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_ANON_KEY ||
  process.env.SUPABASE_PUBLISHABLE_KEY;
const supabase =
  supabaseUrl && supabaseKey
    ? createClient(supabaseUrl, supabaseKey)
    : null;

app.use(
  cors({
    origin: FRONTEND_ORIGIN === "*" ? true : FRONTEND_ORIGIN
  })
);
app.use(express.json());

function normalizeUrl(rawUrl) {
  const safeUrl = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
  return new URL(safeUrl);
}

function scanPort(hostname, port, timeoutMs = 1200) {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    let done = false;

    const finish = (isOpen) => {
      if (done) return;
      done = true;
      socket.destroy();
      resolve({ port, status: isOpen ? "Open" : "Closed" });
    };

    socket.setTimeout(timeoutMs);
    socket.once("connect", () => finish(true));
    socket.once("timeout", () => finish(false));
    socket.once("error", () => finish(false));
    socket.connect(port, hostname);
  });
}

async function getHeadersStatus(url) {
  const response = await fetch(url, { method: "GET", redirect: "follow" });
  const foundHeaders = SECURITY_HEADERS.map((header) => ({
    header,
    enabled: response.headers.has(header)
  }));

  const enabledCount = foundHeaders.filter((h) => h.enabled).length;
  let status = "Missing";
  if (enabledCount === SECURITY_HEADERS.length) status = "Enabled";
  else if (enabledCount > 0) status = "Warning";

  return { status, foundHeaders };
}

app.post("/api/scan", async (req, res) => {
  try {
    const { url } = req.body;
    if (!url) {
      return res.status(400).json({ error: "URL is required." });
    }

    const parsedUrl = normalizeUrl(url);
    const hostname = parsedUrl.hostname;
    const fullUrl = parsedUrl.href;

    const ports = await Promise.all(COMMON_PORTS.map((port) => scanPort(hostname, port)));
    const headerResult = await getHeadersStatus(fullUrl);
    const openPorts = ports.filter((p) => p.status === "Open").map((p) => p.port);

    const result = {
      url: fullUrl,
      ports,
      ctp_status: headerResult.status,
      ctp_headers: headerResult.foundHeaders,
      created_at: new Date().toISOString()
    };

    if (supabase) {
      const { error } = await supabase.from("scans").insert({
        url: fullUrl,
        ports: openPorts.length ? openPorts.join(",") : "none",
        ctp_status: headerResult.status
      });
      if (error) {
        console.error("Supabase insert error:", error.message);
      }
    }

    return res.json(result);
  } catch (error) {
    return res.status(500).json({
      error: "Scan failed. Verify URL and try again.",
      details: error.message
    });
  }
});

app.get("/api/scans", async (_req, res) => {
  if (!supabase) {
    return res.json([]);
  }

  const { data, error } = await supabase
    .from("scans")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    return res.status(500).json({ error: error.message });
  }

  return res.json(data);
});

app.listen(PORT, () => {
  console.log(`Scanner API running on http://localhost:${PORT}`);
});
