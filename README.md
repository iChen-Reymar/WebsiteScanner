# Website Security Scanner (React + Supabase)

Full stack example with:
- React dashboard frontend
- Node.js API backend
- Supabase storage for scan history
- Header check ("CTP status") + common port scanner

## Project Structure

- `frontend` - React (Vite) UI
- `backend` - Express API with scanner logic
- `supabase/schema.sql` - table + policies

## 1) Supabase Setup

1. Create a Supabase project.
2. Open SQL Editor and run `supabase/schema.sql`.
3. Copy:
   - Project URL
   - Anon key
   - Service role key

## 2) Environment Setup

### Backend

Copy `backend/.env.example` to `backend/.env` and fill values:

- `PORT=5000`
- `FRONTEND_ORIGIN=http://localhost:5173`
- `SUPABASE_URL=...`
- `SUPABASE_SERVICE_ROLE_KEY=...`

### Frontend

Copy `frontend/.env.example` to `frontend/.env` and fill values:

- `VITE_API_URL=http://localhost:5000`
- `VITE_SUPABASE_URL=...`
- `VITE_SUPABASE_ANON_KEY=...`

## 3) Run Locally

Open two terminals:

```bash
cd backend
npm install
npm run dev
```

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at `http://localhost:5173`.

## Features Included

- URL input and scan button
- Security header status:
  - Enabled
  - Warning
  - Missing
- Common ports scan:
  - 80, 443, 8080, 3000, 22
- Save results to `scans` table:
  - URL
  - open ports (text)
  - CTP status
  - created date
- Dashboard history and security status indicator

## API Endpoints

- `POST /api/scan`
  - body: `{ "url": "https://example.com" }`
- `GET /api/scans`

