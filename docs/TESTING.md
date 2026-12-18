# Verification

## Current results

The developer confirmed that all Phase 1 and 1.1 checks passed locally,
including the checks that CodeZero could not complete in its environment.

## Phase 1 and 1.1 results, December 19, 2026

The developer installed the upgrades locally. Node 22.17.1 meets the
reported runtime requirements, including Vitest 5's Node 22.12 minimum
on the Node 22 line. Vite 7 and TypeScript 5.9 remain in place.

| Check | Observed result |
| --- | --- |
| npm.cmd ls --all and targeted npm.cmd ls | Both exited 0. No invalid or missing required peers reported. |
| npm.cmd run typecheck and npm.cmd run lint | Passed across the workspaces. |
| npm.cmd test | 8 passed in 3 files. Includes environment validation, health, routing and isolated replica commit, abort and cleanup. |
| npm.cmd run build | Passed with Vite 7.3.8 using the config runner. Rollup removed an unrecognized Zod comment annotation. |
| npm.cmd ci | Clean installation verified by the developer. |
| npm.cmd audit and npm.cmd audit --omit=dev | Developer confirmed both checks passed. |
| npm.cmd run dev and npm.cmd start | Developer verified startup and shutdown in both modes. |
| npm.cmd run smoke | Developer verified both modes, including the development proxy and production asset delivery. |
| npm.cmd run verify:atlas | Developer verified the isolated Atlas check against incidentflow_verify. |

CodeZero's earlier runs encountered a Vite access denial, a production
startup failure and a generic Atlas error. The developer completed these
checks locally.

## Security baseline and changes

The developer's original full audit counted 7 affected packages (5 critical,
1 high, 1 moderate). Production alone counted 3 (2 critical, 1 high).
These counts include affected parents. CodeZero could not reach the npm
audit endpoint. The final audit results above reflect developer verification.
Exact post-upgrade counts were not recorded.

| Direct dependency | Previous to installed | Resolved transitive change |
| --- | --- | --- |
| Server Mongoose, production | 8.24.15 to 9.13.6 | mongodb 6.20.0 to 7.9.1 |
| Server and shared Zod, production | 3.25.76 to 4.6.7 | One deduplicated version |
| Server mongodb-memory-server-core, development | 10.4.3 to 12.1.0 | mongodb 6.22.0 to 7.10.1 |
| Server Vitest, development | 3.2.7 to 5.1.2 | @vitest/mocker 3.2.7 to 5.1.2, tinypool 1.1.1 removed |

Upgrading parents let npm select supported drivers without overrides.
Both driver versions clear the original advisory ranges. ESLint flagged
a throw in finally that could mask a transaction failure. Cleanup now
preserves the original error and aggregates simultaneous failures.

| Original npm package severity | Advisory and affected versions | Application exposure |
| --- | --- | --- |
| Critical driver | [SRV](https://github.com/advisories/GHSA-qmhq-mh7j-xr7c) 3.3.3 to before 7.8.0 | Relevant to Atlas SRV records, unlike isolated loopback tests. |
| Critical driver | [Timeout](https://github.com/advisories/GHSA-77w5-j825-v4qm) 6.11 to before 6.22 or 7.0 to before 7.8 | The original production driver was affected. The app sets serverSelectionTimeoutMS, a different option from timeoutMS. |
| Critical driver | [OIDC](https://github.com/advisories/GHSA-c5cf-gf4q-92vj) 6.7 to before 7.9 | No user-submitted database addresses or human OIDC callback in this flow. |
| High Zod | [Memory exhaustion](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5) before 4.6.6 | Health and configuration schemas validate small objects without constrained collections. |
| Moderate mocker | [Redirect](https://github.com/advisories/GHSA-82fw-gwwq-j7x9) and [registration](https://github.com/advisories/GHSA-qxg6-89mg-rqv8). Audit flagged through 4.1.11. Registration fixes include 4.1.12 and 5.0.3. | Test tooling only. The project runs Vitest in batch mode. |
| Critical tinypool | [Worker options](https://github.com/advisories/GHSA-5gmw-xhrv-c9v3) and [run options](https://github.com/advisories/GHSA-85c8-ppgw-ccpr). Audit flagged through 2.1.1. | Test workers only. Requires prototype pollution. Removed from the installed tree. |

For an independent check, run npm.cmd ci from the root with registry
access, then npm.cmd audit, npm.cmd audit --omit=dev and npm.cmd ls --all.
Record the summaries before repeating the checks below.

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
`npm.cmd start` after building. In the second terminal run
`npm.cmd run smoke -- 3000` (adjust for PORT). Both checks expect a healthy
database, JSON 404 with matching request ID, HTML on a deep link and a
JavaScript entry point. Open each page in a browser and check the status
and refresh button. Stop each mode with Ctrl+C and verify its port closes.

## Optional Atlas check

Only for an authorized Atlas cluster, set ATLAS_VERIFY_URI in the ignored
root .env to an Atlas SRV URI with access restricted to the incidentflow_verify
database. Run `npm.cmd run verify:atlas`. An unset URI prints a skip.
The check writes temporary records to the incidentflow_verification
collection in that database, verifies commit and rollback, and removes
records matching its UUID in a finally block. An interrupted process can
leave records behind. The collection may remain empty after success.
