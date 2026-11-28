# Running FilmLog

FilmLog is two independent processes. You can run them together or separately.

| Process       | Command                | URL                   | Requires         |
| ------------- | ---------------------- | --------------------- | ---------------- |
| Backend (API) | `npm run dev:backend`  | http://localhost:4000 | MySQL on `:3306` |
| Frontend (UI) | `npm run dev:frontend` | http://localhost:5173 | Backend for data |
| Both          | `npm run dev`          | both                  | MySQL on `:3306` |

## Backend

The Express API, Prisma and MySQL.

```bash
npm run dev:backend
# or: npm --prefix backend run dev
```

- Health check: http://localhost:4000/health
- Reads configuration from `backend/.env`.
- Restarts automatically on file changes (`node --watch`).
- If MySQL is not running, the API cannot serve data.

## Frontend

The Vite + React client.

```bash
npm run dev:frontend
# or: npm --prefix frontend run dev
```

- Opens on http://localhost:5173.
- Calls the API at `VITE_API_URL` (default `http://localhost:4000/api/v1`).
- If the backend is down, pages still load but data requests fail with a
  network error.

## Run both

```bash
npm run dev
```

This starts both processes through `scripts/dev.js`; `Ctrl+C` stops both.

`npm run dev` checks ports `4000` and `5173` first and refuses to start if either
is already in use, so you cannot accidentally run two stacks.

## CORS

The API allows the origins listed in `CORS_ORIGIN` (comma-separated). The default
covers both Vite ports:

```
CORS_ORIGIN="http://localhost:5173,http://localhost:5174"
```

## Stopping

- `Ctrl+C` in the terminal running the process.
- Or stop by port:
  - Backend: port `4000`
  - Frontend: port `5173`

## Common mistakes

- Running `npm run dev` twice → the guard now stops the second run; if you bypass
  it you get `EADDRINUSE` or two Vite instances.
- Starting the frontend without the backend → "Network Error".
- Starting the backend without MySQL → database connection errors.
- Opening `http://localhost:4000` in a browser → `404` (that is the API, not the UI).
