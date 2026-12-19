# IncidentFlow

IncidentFlow provides a React health page and an authenticated Express API
for incident CRUD. MongoDB stores each revision and its history atomically.
Incident screens and workflow transitions are deferred.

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

### Optional development demo accounts

Both targets require NODE_ENV=development, ALLOW_DEMO_SEED=true and a unique
15–128 character DEMO_PASSWORD. The database must be exactly `incidentflow_dev`.

- **Local** — Use localhost or 127.0.0.1 as in .env.example. An optional
  port and replicaSet parameter are supported. Leave ALLOW_ATLAS_SEED=false.
- **Atlas** — Use an existing mongodb+srv URI in MONGODB_URI with the explicit
  database path `/incidentflow_dev` before any query string. Set ALLOW_ATLAS_SEED=true
  and ATLAS_SEED_ALLOWED_HOST to the exact SRV hostname from the approved
  development cluster. Enter only the hostname, without credentials, scheme,
  port, path or wildcard. Supported query options are retryWrites, w, appName,
  authSource and readPreference. Use a database user scoped to incidentflow_dev.
  Confirm the development cluster independently before enabling writes.

Run `npm.cmd run seed` only when ready to insert demo accounts. The command
checks the database and original SRV hostname before initializing the user
model. A resolved replica member can have a different hostname. Disable
both opt-ins and remove DEMO_PASSWORD afterward. The server never seeds at startup.

The four addresses are admin, member1, member2 and member3 at
`@incidentflow.example`. All share the initial password, including the
administrator. Keep the database private and never reuse this password.
Each record has an independent salt. Reruns insert missing records only,
preserve changes and refuse conflicting identifiers or email addresses.
An interrupted run may be resumed. Changing DEMO_PASSWORD cannot reset an account.

Run `npm.cmd run dev` and visit http://127.0.0.1:5173. Vite proxies /api to
Express. For a local built preview, stop development, set APP_ORIGIN to
http://127.0.0.1:3000, run `npm.cmd run build` then `npm.cmd start`.
For production use NODE_ENV=production, an HTTPS APP_ORIGIN and a stable
secret from your deployment secret store. Terminate TLS at a trusted local
proxy, set TRUST_PROXY=loopback only there and block direct external access
to Express. The proxy must replace client-supplied forwarding headers.

See [architecture](docs/ARCHITECTURE.md), [verification results and commands](docs/TESTING.md)
and [AI usage](docs/AI_USAGE.md).
