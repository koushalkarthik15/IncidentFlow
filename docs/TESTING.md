# Verification

## Current results

Git confirmed the existing figga-mern root on main. Initial staged and
unstaged tracked diff stats were empty. Node reported v22.17.1 and npm
reported 10.9.2. PowerShell parsed all four package manifests. Source
inspection confirmed both endpoints use the shared schema.

On December 19, 2026, git status --short --branch confirmed main.
The npm.cmd install retry produced no output for over a minute. During
the retry the lockfile was 89 bytes and local tsc was absent. The agent
interrupted the install for a manual retry (exit 1, no npm diagnostic).
Typecheck, lint, tests, build and smoke checks were not run on this attempt.
Atlas was skipped. Credentials were not inspected.

## Automated checks

After installation run from the root in order.

```powershell
npm.cmd run typecheck
npm.cmd run lint
npm.cmd test
npm.cmd run build
git diff --check
```

Vitest uses Supertest for health, request IDs, JSON errors and SPA routing.
MongoMemoryReplSet starts a single WiredTiger primary and may download a
MongoDB binary on first use. No Atlas connection is needed. The test checks
topology, two committed writes, zero partial writes after a forced abort
and preservation of an unrelated record during cleanup.

## Smoke checks

Start development with `npm.cmd run dev`. In a second PowerShell terminal
run `npm.cmd run smoke` against port 5173. Stop development, then run
`npm.cmd start` after building. In the second terminal set
`$env:SMOKE_PORT = '3000'` (adjust for PORT) and run `npm.cmd run smoke`
again. The checks expect a healthy database, JSON 404 with matching
request ID and an HTML shell on a deep link.

## Optional Atlas check

Only for an authorized Atlas cluster, set ATLAS_VERIFY_URI in the ignored
root .env to an Atlas SRV URI with access to the incidentflow_verification
database. Run `npm.cmd run verify:atlas`. An unset URI prints a skip.
The check writes temporary records to the incidentflow_verification
collection in that database, verifies commit and rollback, and removes
records matching its UUID in a finally block. An interrupted process can
leave records behind. The collection may remain empty after success.
