# IncidentFlow

**[Open the live demo](https://incidentflow-67f.pages.dev)** · Reviewer credentials are shared privately. The first request may take a moment while the free API service wakes up.

An incident tracker for a small engineering team. Report a service failure, assign an engineer and record the fix. If the failure returns, reopen the incident without losing the first resolution.

[Run locally](#run-locally) · [Deployment](docs/DEPLOYMENT.md) · [Architecture](docs/ARCHITECTURE.md) · [Testing](docs/TESTING.md) · [CodeZero usage](docs/AI_USAGE.md)

![Overview showing active incidents, resolution time, daily activity and recent reports](docs/screenshots/overview.png)

## Try a two-minute incident review

1. Open **Incidents**, search for `payment` and filter by severity. The URL preserves your filters and page.
2. Open a report, assign it to yourself and start investigating. Resolve it with a note.
3. Reopen it with a reason. The timeline keeps both notes, while the dashboard moves the incident back into the active count.
4. Open an editable incident in two tabs. Save a change in one, then submit an older revision in the other. The server returns HTTP 409 to prevent a silent overwrite.

| Search and triage | Resolution history |
| --- | --- |
| [![Filterable incident list](docs/screenshots/incidents.png)](docs/screenshots/incidents.png) | [![Incident detail with activity history](docs/screenshots/timeline.png)](docs/screenshots/timeline.png) |

Screenshots show the compiled app with synthetic data.

## How it works

| Layer | Implementation |
| --- | --- |
| Client | React 19, Vite, React Router, TanStack Query and Tailwind CSS |
| API | Node.js, Express 5, TypeScript and shared Zod schemas |
| Persistence | MongoDB replica set, Mongoose and MongoDB-backed sessions |
| Tests | Vitest, Supertest, React Testing Library and an isolated MongoDB replica set |

Each successful edit writes the incident and its activity in one transaction. A conditional revision check prevents competing updates, and a unique index allows only one event per incident revision. Members can manage incidents. Only administrators can soft-delete them.

The dashboard counts active incidents and active SEV1 incidents across all dates. Resolution metrics cover currently resolved incidents whose latest resolution falls within the last 30 days. Time to resolution starts at original creation, including any earlier resolved intervals.

## Run locally

Use Node.js 22.17.1 or a compatible patched Node 22 release, npm 10 and a transaction-capable MongoDB deployment. A standalone MongoDB server cannot run the incident transactions.

```powershell
git clone https://github.com/koushalkarthik15/IncidentFlow.git
cd IncidentFlow
npm.cmd ci
if (!(Test-Path .env)) { Copy-Item .env.example .env }
```

In `.env` set `MONGODB_URI` to a replica set or Atlas URI selecting `incidentflow_dev`. Keep `NODE_ENV=development` and `APP_ORIGIN=http://127.0.0.1:5173`. For Atlas, allow your current IP and use a database-scoped account.

Generate a session secret in the same PowerShell terminal and supply a private demo password of 15–128 characters. This example uses a local replica set. For Atlas, also set `ALLOW_ATLAS_SEED=true` and `ATLAS_SEED_ALLOWED_HOST` to your exact cluster hostname as described in the [seed guide](docs/TESTING.md#phase-4-development-seed).

```powershell
$env:SESSION_SECRET = node -p "require('node:crypto').randomBytes(32).toString('hex')"
$env:DEMO_PASSWORD = [Net.NetworkCredential]::new('', (Read-Host 'Local demo password' -AsSecureString)).Password
$env:ALLOW_DEMO_SEED = 'true'
try {
  npm.cmd run seed
  if ($LASTEXITCODE -ne 0) { throw 'Check database and seed settings' }
} finally {
  $env:ALLOW_DEMO_SEED = 'false'
  $env:ALLOW_ATLAS_SEED = 'false'
  Remove-Item Env:DEMO_PASSWORD -ErrorAction SilentlyContinue
}
npm.cmd run dev
```

Open [IncidentFlow locally](http://127.0.0.1:5173). Sign in as `member1@incidentflow.example` or `admin@incidentflow.example` with the original demo password. A fresh seed inserts four users, 24 incidents and 71 activities. Reruns preserve changes and passwords. Keep these shared credentials local. Hosted review uses a [separate workspace](docs/DEPLOYMENT.md).

## Verify

Run from the repository root. Tests use an isolated replica set and may download a MongoDB binary on the first run.

```powershell
npm.cmd run typecheck
npm.cmd run lint
npm.cmd test
npm.cmd run build
npm.cmd audit
npm.cmd audit --omit=dev
```

With the development server running, run `npm.cmd run smoke` in a second terminal. See the [release checks](docs/phases/RELEASE.md) and [phase records](docs/phases/README.md) for evidence and outstanding checks.

## Scope and limitations

One workspace serves one team. Accounts are provisioned in advance. Search uses MongoDB English text indexes, so partial words and typos may not match. Login throttling is in memory on one API instance. A free Render service can take time to wake up after inactivity.

## AI-assisted development

I used the CodeZero VS Code extension with Codex CLI for dependency remediation, authentication, incident persistence and lifecycle testing. The [four development examples](docs/AI_USAGE.md) distinguish the extension's contributions, my verification and later direct Codex work.
