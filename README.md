# IncidentFlow

IncidentFlow is an authenticated incident workspace for triage, assignment,
investigation, resolution and reopening. Each revision and its event commit
together. [Overview and search](docs/phases/phase-06-dashboard-search.md)
cover live incident counts, resolution time, daily creations and filtered lists.

Start with the [phase index](docs/phases/README.md), [development log](docs/DEVELOPMENT_LOG.md)
or [incident API and examples](docs/ARCHITECTURE.md#incident-api).

## Local setup

Use Node 22.17.1 and npm 10.9.2. From the repository root on Windows run
`npm.cmd install`. Use the keys in `.env.example` to configure a local
`.env` without replacing existing settings. Set NODE_ENV=development,
APP_ORIGIN=http://127.0.0.1:5173, TRUST_PROXY=false and MONGODB_URI for
your development database. PORT defaults to 3000. Ensure MongoDB is reachable.

Generate a fresh 32-byte hexadecimal SESSION_SECRET locally in PowerShell.
This sets the variable for child processes in this terminal without printing
it or writing to disk. Keep the same secret across restarts to retain sessions.

```powershell
if (-not $env:SESSION_SECRET) {
  $env:SESSION_SECRET = node -p "require('node:crypto').randomBytes(32).toString('hex')"
}
```

### Optional development seed

`npm.cmd run seed` can write four demo accounts, 24 incidents and their
histories to a development replica set. Review the [target safeguards,
opt-ins and verification steps](docs/TESTING.md#phase-4-development-seed)
before running it. No seed runs at startup.

### Run the application

Run `npm.cmd run dev` and visit http://127.0.0.1:5173. Vite proxies /api to
Express. For a local built preview, stop development, set APP_ORIGIN to
http://127.0.0.1:3000, run `npm.cmd run build` then `npm.cmd start`.
For production use NODE_ENV=production, an HTTPS APP_ORIGIN and a stable
secret from your deployment secret store. Terminate TLS at a trusted local
proxy, set TRUST_PROXY=loopback only there and block direct external access
to Express. The proxy must replace client-supplied forwarding headers.

See [architecture](docs/ARCHITECTURE.md), [verification results and commands](docs/TESTING.md)
and [AI usage](docs/AI_USAGE.md).
