# Arduino Data Server

A simple Express server that accepts JSON data from Arduino devices via HTTP and stores it in a PostgreSQL database.

## Setup

- Requirements:
  - Node.js 18+ (you have v22+)
  - PostgreSQL (local or cloud)

### 1) Install dependencies
```bash
npm install
```

### 2) Configure environment
Create `.env` (or copy `.env.example`) and set your DB credentials:

```
DB_HOST=localhost
DB_PORT=5432
DB_NAME=arduino_data
DB_USER=postgres
DB_PASSWORD=postgres
PORT=3000
```

### 3) Start PostgreSQL (macOS)
Choose one:
- Homebrew:
  - brew install postgresql@16
  - brew services start postgresql@16
  - createdb arduino_data
- Postgres.app:
  - Install Postgres.app, start the server, then create DB `arduino_data` from psql or the GUI.
- Cloud DB (Neon, Supabase, RDS, etc.):
  - Put host, port, user, password, and database into `.env`.

### 4) Start the server
Start the server:
```bash
npm start
```

For development with auto-restart:
```bash
npm run dev
```

## API Endpoints

- POST `/data` — Accept JSON payload and store it
- GET `/data` — Retrieve recent rows (up to 100)
- GET `/health` — Health check

Example JSON payload:
```json
{
  "sensor_id": "temp_01",
  "temperature": 25.5,
  "humidity": 60.2,
  "timestamp": "2023-11-01T10:30:00Z"
}
```

## Test quickly
- Health: curl http://localhost:3000/health
- Send sample data: curl -X POST http://localhost:3000/data -H 'Content-Type: application/json' -d '{"sensor_id":"demo","value":123}'
- Fetch rows: curl http://localhost:3000/data

## Arduino notes
- On ESP8266/ESP32 use HTTPClient to POST JSON to `http://<server-ip>:3000/data`.
- Keep payload under a few KB; this service stores the entire JSON in a `JSONB` column.
