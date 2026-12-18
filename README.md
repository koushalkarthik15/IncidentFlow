# IncidentFlow

Phase 1 provides a React health page, an Express API and MongoDB infrastructure.
It has no authentication, incident workflows or seed data.

## Local setup

Use Node 22.17.1 and npm 10.9.2. From the repository root on Windows run
`npm.cmd install`. Use the keys in `.env.example` to configure a local
`.env` without replacing existing settings. The server requires MONGODB_URI
and defaults to port 3000. Start MongoDB before running the app.

Run `npm.cmd run dev` and visit http://localhost:5173. Vite proxies /api to
Express. For production, stop development, run `npm.cmd run build` then
`npm.cmd start` and visit http://localhost:3000 or the configured port.

See [architecture](docs/ARCHITECTURE.md), [verification results and commands](docs/TESTING.md)
and [AI usage](docs/AI_USAGE.md). Installation and runtime checks are pending.
