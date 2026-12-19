# Verification

Start with the [latest release checks](phases/RELEASE.md). The older phase records below describe earlier configurations. For a hosted review use the [deployment guide](DEPLOYMENT.md).

## Phase 6 browser verification

Independent verification is pending. Use an isolated development workspace with synthetic accounts. Run `npm.cmd run dev` from the root and open the configured APP_ORIGIN. Use disposable incidents for mutations.

1. Sign in as a member from the login page. Confirm Overview opens at `/dashboard`. Refresh. Compare the four metrics with the read-only aggregation below. Compare recent rows with the first five results of `/api/v1/incidents?page=1&limit=5`.
2. Record baseline counts. Create an OPEN SEV1 incident with a distinct word in its title and a different word in its description. Return to Overview. Active and critical each increase by one. The new row appears first and today's UTC creation bar increases.
3. Edit severity to SEV2. Critical falls by one. Start investigation and check that active stays unchanged. Resolve with a note. Active falls by one, resolved rises by one and the average includes the new interval. Reopen with a reason. Check that those changes reverse and the creation chart remains unchanged.
4. Search separately for the title word and description word. Try Enter, paused typing, each dropdown separately and then all three together. Check the URL and list request. Use enough matching fixtures for multiple pages. Change page, then size. Filters persist and a size change resets to page one. Refresh and use Back and Forward. Clear filters and confirm size is retained. A unique unmatched word should offer a clear action.
5. Sign out and sign in as an administrator. Delete the disposable incident. Confirm removal from metrics, chart, recent rows and search. Expect changes relative to the previous baseline only if no other writes or window shifts occurred.
6. Review at 1440, 1280, 1024, 768, 390 and 320 CSS pixels. Check active navigation, keyboard focus, slider arrow keys and daily UTC readout, long counts, toolbar and pagination wrapping, contrast, overflow and console errors. Block one dashboard request at a time in browser developer tools, unblock and retry. Other sections should remain usable.

### Read-only Atlas reconciliation

In the development incidents collection, open Aggregations in text mode. Replace the two example ISO dates with the same response's windowStart and windowEnd. Compare the four fields with the network response. An empty pipeline result means zero counts and a null average.

```json
[
  { "$match": { "deletedAt": null } },
  { "$set": {
    "active": { "$in": ["$status", ["OPEN", "INVESTIGATING"]] },
    "recent": { "$and": [
      { "$eq": ["$status", "RESOLVED"] },
      { "$gte": ["$resolvedAt", { "$toDate": "2026-11-19T12:00:00.000Z" }] },
      { "$lte": ["$resolvedAt", { "$toDate": "2026-12-19T12:00:00.000Z" }] }
    ] }
  } },
  { "$group": {
    "_id": null,
    "activeIncidents": { "$sum": { "$cond": ["$active", 1, 0] } },
    "criticalActiveIncidents": { "$sum": { "$cond": [{ "$and": ["$active", { "$eq": ["$severity", "SEV1"] }] }, 1, 0] } },
    "resolvedIncidents": { "$sum": { "$cond": ["$recent", 1, 0] } },
    "averageResolutionMinutes": { "$avg": { "$cond": ["$recent", { "$divide": [{ "$subtract": ["$resolvedAt", "$createdAt"] }, 60000] }, null] } }
  } }
]
```

For recent incidents, use this separate pipeline.

```json
[{"$match":{"deletedAt":null}},{"$sort":{"createdAt":-1,"_id":-1}},{"$limit":5},{"$project":{"title":1,"createdAt":1}}]
```

## Phase 5.1 browser checks

Independent verification pending. CodeZero passed typecheck, lint, root tests (18 client tests) and build. See [Phase 5.1](phases/phase-05-1-ui-refinements.md) for test boundaries.

1. Use an isolated workspace with 24 incidents. Open `/incidents`. Verify “Showing 1–10 of 24 incidents”, disabled Previous and the request for page 1 with limit 10.
2. Navigate by keyboard using Next, Previous and numbered buttons. Confirm heading focus, page indicator, changed results and disabled Next on page 3. Refresh and use Back and Forward. Check the URL against each uncached list request.
3. Switch to 20 and 50 rows from a later page. Each change should reset to page 1. Verify no horizontal overflow at 320px and 390px, and check laptop density and hover states.
4. Compare a date and timeline timestamp to local time. Expand the breadcrumb and compare Copy ID with the full ID. Check the primary actions for open, investigating and resolved incidents.
5. In disposable test data with 11 incidents, open the only item on page 2 and soft-delete it as admin. Expect page 1 with ten rows. Check an empty dataset separately for the create action and absent pager.

## Phase 4 development seed

**Developer action only.** This writes data. Use a transaction-capable MongoDB
replica set and verify the target before opting in. A standalone local server
cannot run fixture transactions. Configure the server environment as in the
[README](../README.md). Leave the persistent seed switches disabled by default.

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

Run `npm.cmd run seed` only when ready to insert accounts and fixtures. The command
checks the database and original SRV hostname before initializing the user
model. A resolved replica member can have a different hostname. Disable
both opt-ins and remove DEMO_PASSWORD afterward. The server never seeds at startup.

The four addresses are admin, member1, member2 and member3 at
`@incidentflow.example`. All share the initial password, including the
administrator. Keep the database private and never reuse this password.
Each record has an independent salt. Reruns insert missing records only,
preserve changes and refuse conflicting identifiers or email addresses.
An interrupted run may be resumed. Changing DEMO_PASSWORD cannot reset an account.

In a disposable PowerShell session, with the private URI and DEMO_PASSWORD
already configured, choose the target explicitly. Do not enter any secret
in the hostname prompt. This command does not start the web server.

```powershell
$target = Read-Host 'Confirm authorized development target (local or atlas)'
if ($target -notin @('local','atlas')) { throw 'Unknown target' }
$env:ALLOW_DEMO_SEED = 'true'
$env:ALLOW_ATLAS_SEED = 'false'
try {
  if ($target -eq 'atlas') {
    $env:ATLAS_SEED_ALLOWED_HOST = Read-Host 'Approved development SRV hostname only'
    $env:ALLOW_ATLAS_SEED = 'true'
  }
  npm.cmd run seed
  if ($LASTEXITCODE -ne 0) { throw 'Seed failed' }
  npm.cmd run seed
  if ($LASTEXITCODE -ne 0) { throw 'Repeat seed failed' }
} finally {
  $env:ALLOW_DEMO_SEED = 'false'
  $env:ALLOW_ATLAS_SEED = 'false'
  Remove-Item Env:ATLAS_SEED_ALLOWED_HOST -ErrorAction SilentlyContinue
}
```

| Summary | Fresh | Four accounts already present | Repeat |
| --- | ---: | ---: | ---: |
| Demo accounts created | 4 | 0 | 0 |
| Demo accounts skipped | 0 | 4 | 4 |
| Demo incidents created | 24 | 24 | 0 |
| Demo incidents skipped | 0 | 0 | 24 |
| Demo activities created | 71 | 71 | 0 |

Expect eight fixtures per status on first insertion, 21 assigned and three
unassigned, covering five services and SEV1–4. Two resolved fixtures have
previously reopened. Existing user-created records are additional. Keep
edited and deleted fixtures in place. After a failure check the target,
account conflicts and inactive demo assignees before retrying. Do not clear
collections. Disable both switches and remove the temporary password.

## Phase 4 manual lifecycle verification

**Independent manual verification.** The developer confirmed these Phase 4 results.

- Incident creation succeeded.
- Assignment, reassignment and unassignment succeeded.
- Investigation succeeded.
- Resolution and reopening succeeded.
- Second resolution succeeded.
- Activity history contained consecutive revisions 1–9.
- Previous resolution information was preserved.
- Rejected operations did not modify activity history.
- Editing a resolved incident returned HTTP 409.
- Stale revision submission returned HTTP 409.
- Invalid status transition returned HTTP 409.
- Administrator soft deletion succeeded.
- Accessing deleted incident history returned HTTP 404.

**CodeZero automated verification.** Typecheck, lint, all 75 tests across seven files and `git diff --check` passed. See the [Phase 4 record](phases/phase-04-incident-lifecycle.md) for the rollback fix and verification limits.

This workflow creates a test incident and
soft-deletes it. Start development with the configured APP_ORIGIN. Use a
fresh PowerShell session without tracing or transcripts. Supply the exact
browser origin at the prompt (for example http://127.0.0.1:5173). The
commands assume all four demo accounts are active.

```powershell
$ErrorActionPreference = 'Stop'
$origin = (Read-Host 'Development APP_ORIGIN').TrimEnd('/')
$api = "$origin/api/v1"
$base = "$api/incidents"

function New-IncidentFlowSession([string]$email) {
  $first = Invoke-RestMethod "$api/auth/csrf" -SessionVariable jar
  $headers = @{ Origin = $origin; 'X-CSRF-Token' = $first.data.csrfToken }
  $credential = Get-Credential -UserName $email -Message 'Development login'
  $body = @{email=$email; password=$credential.GetNetworkCredential().Password} | ConvertTo-Json
  $login = Invoke-RestMethod "$api/auth/login" -WebSession $jar -Method Post -Headers $headers -Body $body -ContentType 'application/json'
  $headers['X-CSRF-Token'] = $login.data.csrfToken
  return @{ WebSession=$jar; Headers=$headers }
}
function Assert-IncidentFlowFailure([int]$status, [scriptblock]$operation) {
  try { $null = & $operation }
  catch {
    if ([int]$_.Exception.Response.StatusCode -ne $status) { throw }
    Write-Host "Confirmed HTTP $status"
    return
  }
  throw "Expected HTTP $status"
}
function Update-IncidentFlowRecord([string]$path, [hashtable]$fields) {
  $fields.expectedRevision = $row.revision
  $result = Invoke-RestMethod @member "$url/$path" -Method Patch -ContentType 'application/json' -Body ($fields | ConvertTo-Json)
  if ($result.data.revision -ne ($row.revision + 1)) { throw 'Unexpected revision' }
  return $result.data
}
function Get-IncidentFlowHistory {
  $page = 1
  do {
    $batch = Invoke-RestMethod @member "$url/activities?page=$page&limit=5"
    $batch.data
    $page++
  } while ($batch.pagination.hasNext)
}

$member = New-IncidentFlowSession 'member1@incidentflow.example'
$people = (Invoke-RestMethod @member "$api/users").data
$engineers = @($people | Where-Object { $_.role -eq 'MEMBER' -and $_.isActive })
if ($engineers.Count -lt 2) { throw 'Two active engineers required' }
$body = @{title='Gateway timeout during checkout'; description='Card payments exceed the gateway deadline.'; affectedService='PAYMENTS'; severity='SEV2'; assigneeId=$null}
$row = (Invoke-RestMethod @member $base -Method Post -ContentType 'application/json' -Body ($body | ConvertTo-Json)).data
$url = "$base/$($row.id)"
$row.id
$row = Update-IncidentFlowRecord 'assignee' @{assigneeId=$engineers[0].id}
$row = Update-IncidentFlowRecord 'assignee' @{assigneeId=$engineers[1].id}
$row = Update-IncidentFlowRecord 'assignee' @{assigneeId=$null}
$row = Update-IncidentFlowRecord 'assignee' @{assigneeId=$engineers[0].id}
$row = Update-IncidentFlowRecord 'status' @{status='INVESTIGATING'}
$note = 'Rolled back gateway deployment and verified checkout.'
$row = Update-IncidentFlowRecord 'status' @{status='RESOLVED'; note=$note}
if (!$row.resolvedAt -or $row.resolutionNote -ne $note) { throw 'First resolution missing' }
$edit = @{expectedRevision=$row.revision; severity='SEV1'} | ConvertTo-Json
Assert-IncidentFlowFailure 409 { Invoke-RestMethod @member $url -Method Patch -ContentType 'application/json' -Body $edit }
$reason = 'Card timeouts returned in a second region.'
$row = Update-IncidentFlowRecord 'status' @{status='INVESTIGATING'; note=$reason}
if ($null -ne $row.resolvedAt -or $null -ne $row.resolutionNote) { throw 'Reopen failed' }
$latest = 'Corrected both regional routes and replayed payments.'
$row = Update-IncidentFlowRecord 'status' @{status='RESOLVED'; note=$latest}
if (!$row.resolvedAt -or $row.resolutionNote -ne $latest) { throw 'Latest resolution missing' }
$history = @(Get-IncidentFlowHistory)
$history | ConvertTo-Json -Depth 8
if ($history.Count -ne $row.revision) { throw 'History count mismatch' }
for ($i=0; $i -lt $history.Count; $i++) {
  if ($history[$i].incidentRevision -ne ($row.revision - $i)) { throw 'Revision gap' }
}
if ($history[0].note -ne $latest -or $history[1].note -ne $reason -or $history[2].note -ne $note) { throw 'History notes missing' }
$cleared = $history[1].changes | Where-Object field -eq 'resolvedAt'
$prior = $history[2].changes | Where-Object field -eq 'resolvedAt'
if (!$prior.newValue -or $cleared.previousValue -ne $prior.newValue -or $null -ne $cleared.newValue) { throw 'Resolution timestamp lost' }
Assert-IncidentFlowFailure 409 { Invoke-RestMethod @member $url -Method Patch -ContentType 'application/json' -Body $edit }
Assert-IncidentFlowFailure 409 { Update-IncidentFlowRecord 'status' @{status='OPEN'} }
$after = @(Get-IncidentFlowHistory)
if (($after.id -join ',') -ne ($history.id -join ',')) { throw 'Rejected request changed history' }
$admin = New-IncidentFlowSession 'admin@incidentflow.example'
Invoke-RestMethod @admin "$($url)?expectedRevision=$($row.revision)" -Method Delete
Assert-IncidentFlowFailure 404 { Invoke-RestMethod @admin "$url/activities" }
Invoke-RestMethod @member "$api/auth/logout" -Method Post
Invoke-RestMethod @admin "$api/auth/logout" -Method Post
Remove-Variable member,admin
```

In Atlas Data Explorer select the approved development cluster and
`incidentflow_dev`. In incidents filter by `{_id:ObjectId("<printed ID>")}`.
In activities filter by `{incidentId:ObjectId("<printed ID>")}` and sort
by `{incidentRevision:1}`. Compare the incident revision to the event count.
Expect consecutive revisions beginning at one, increasing times, both
resolution notes and the reopening reason. The last event after deletion
must be INCIDENT_DELETED with the admin actor. Check deletedAt and deletedBy
on the retained row. For seeded fixtures compare the creation time and last
activity time to createdAt and updatedAt and inspect the latest resolution.
Do not export credentials or session data.

## Phase 3 incident verification

CodeZero verified typechecking, lint and 56 passing tests across six files.
The developer confirmed that the production build, both npm audits,
isolated smoke checks and independent verification passed.

The following workflow writes a single
incident and soft-deletes it. Run it yourself only against your authorized
development database with provisioned member and administrator accounts.
Start npm.cmd run dev with APP_ORIGIN matching the exact Vite origin below.
Do not enable tracing or transcripts. In a new PowerShell terminal run

```powershell
$origin = 'http://127.0.0.1:5173'
$api = "$origin/api/v1"
$base = "$api/incidents"
function New-IncidentFlowLogin($email) {
  $first = Invoke-RestMethod "$api/auth/csrf" -SessionVariable cookies
  $headers = @{ Origin = $origin; 'X-CSRF-Token' = $first.data.csrfToken }
  $cred = Get-Credential -UserName $email -Message 'Development account'
  $payload = @{ email = $email; password = $cred.GetNetworkCredential().Password } | ConvertTo-Json
  $login = Invoke-RestMethod "$api/auth/login" -Method Post -WebSession $cookies -Headers $headers -ContentType 'application/json' -Body $payload -ErrorAction Stop
  $headers['X-CSRF-Token'] = $login.data.csrfToken
  return @{ WebSession = $cookies; Headers = $headers; ErrorAction = 'Stop' }
}
function Assert-IncidentFlowStatus([int]$expected, [scriptblock]$operation) {
  try { $null = & $operation }
  catch {
    if ([int]$_.Exception.Response.StatusCode -ne $expected) { throw }
    Write-Output "Confirmed HTTP $expected"
    return
  }
  throw "Expected HTTP $expected but request succeeded"
}
$member = New-IncidentFlowLogin 'member1@incidentflow.example'
$payload = @{ title='Checkout failure'; description='Customers cannot complete checkout.'; severity='SEV1'; affectedService='PAYMENTS' } | ConvertTo-Json
$created = (Invoke-RestMethod @member $base -Method Post -ContentType 'application/json' -Body $payload).data
$url = "$base/$($created.id)"
$current = (Invoke-RestMethod @member $url).data
$current
Invoke-RestMethod @member "$($base)?page=1&limit=20"
$edit = @{ expectedRevision=$current.revision; severity='SEV2'; affectedService='API' } | ConvertTo-Json
$updated = (Invoke-RestMethod @member $url -Method Patch -ContentType 'application/json' -Body $edit).data
Assert-IncidentFlowStatus 409 { Invoke-RestMethod @member $url -Method Patch -ContentType 'application/json' -Body $edit }
$deleteUrl = "$($url)?expectedRevision=$($updated.revision)"
Assert-IncidentFlowStatus 403 { Invoke-RestMethod @member $deleteUrl -Method Delete }
$admin = New-IncidentFlowLogin 'admin@incidentflow.example'
Invoke-RestMethod @admin $deleteUrl -Method Delete
Assert-IncidentFlowStatus 404 { Invoke-RestMethod @admin $url }
$created.id
Invoke-RestMethod @member "$api/auth/logout" -Method Post
Invoke-RestMethod @admin "$api/auth/logout" -Method Post
Remove-Variable member,admin
```

In an authorized development mongosh session confirm the database name
before substituting the printed incident ID. These are read-only checks.

```javascript
db.getName()
const id = ObjectId("<printed incident id>")
db.incidents.findOne({_id:id},{revision:1,deletedAt:1,deletedBy:1})
db.activities.find({incidentId:id},{action:1,incidentRevision:1,actorId:1,changes:1}).sort({incidentRevision:1})
```

Expect a retained incident at revision 3 with an administrator ID and deletion
timestamp. Expect exactly CREATED, UPDATED and DELETED events (each prefixed
INCIDENT_) at revisions 1, 2 and 3. The member owns the first two, the admin
the last. The update has two changes. The rejected writes add none.

Automated checks use npm.cmd run typecheck, npm.cmd run lint, npm.cmd test,
npm.cmd run build, npm.cmd audit, npm.cmd audit --omit=dev and git diff --check.
The incident suite uses only a disposable replica set. A temporary collection
validator rejects activity inserts for each mutation. Two cookie agents also
race a single revision. Existing public health and SPA tests remain in place.

## Phase 2 verification complete

The developer independently verified the final Phase 2 implementation,
including provisioning the four demo accounts in the approved Atlas
`incidentflow_dev` database and repeating the seed without creating duplicates.
The full and production-only npm audits each reported zero vulnerabilities
before the compatibility fix. The fix introduced no dependency changes.

After the fix, CodeZero ran typecheck, lint, tests and build successfully.
All 43 tests passed across five files. The existing Rollup warnings remain.
CodeZero tested Atlas settings offline and used MongoMemoryReplSet for
database operations. Only the developer ran the live Atlas seed.
The separate `verify:atlas` command checks transactions in `incidentflow_verify`.

### Repeat the checks

For a repeatable check without external writes, run from the project root
in PowerShell and stop at the first failure.

```powershell
npm.cmd run typecheck
npm.cmd run lint
npm.cmd test
npm.cmd run build
git diff --check
```

For current provisioning see the [Phase 4 seed workflow](#phase-4-development-seed).

## Phase 2 results before the Atlas compatibility fix

CodeZero ran the following checks on Node 22.17.1 with npm 10.9.2.

| Check | Result |
| --- | --- |
| npm.cmd run typecheck and npm.cmd run lint | Both passed. |
| npm.cmd test | 24 tests passed across four files, including the original transaction tests. |
| npm.cmd run build | Passed. Rollup warned about Zod annotations and a 576.21 kB minified bundle. |
| Compiled smoke | A temporary isolated Vitest harness ran scripts/smoke.mjs against the built Express app on a random loopback port. Health, API errors, deep links and React script delivery passed. |
| npm.cmd audit and npm.cmd audit --omit=dev | CodeZero could not reach the registry. The developer independently reported zero vulnerabilities for both. |

The developer independently confirmed typecheck, lint, 24 tests, production
build and Git diff checks before this fix. Check the live Vite proxy with
`npm.cmd run smoke` during development and check browser rendering separately.
The compiled smoke harness has been removed. It did not use local credentials,
run the seed command or verify a browser session.

## Phase 2 manual API check

Follow README.md to configure the local server and explicitly seed a private
development database. Start development and run the following in a separate
PowerShell terminal. Disable request tracing and transcript recording. Use
the original demo password at the prompt. The password and CSRF values stay
out of the command history. The session cookie is held in a WebRequestSession.

```powershell
$origin = 'http://127.0.0.1:5173'
$api = "$origin/api/v1"
$initial = Invoke-RestMethod "$api/auth/csrf" -SessionVariable jar
$headers = @{ Origin = $origin; 'X-CSRF-Token' = $initial.data.csrfToken }
$account = Get-Credential -UserName 'member1@incidentflow.example' -Message 'Local demo account'
try {
  $body = @{ email = $account.UserName; password = $account.GetNetworkCredential().Password } | ConvertTo-Json
  $login = Invoke-RestMethod "$api/auth/login" -Method Post -WebSession $jar -Headers $headers -ContentType 'application/json' -Body $body
} finally {
  Remove-Variable body,account -ErrorAction SilentlyContinue
}
$headers['X-CSRF-Token'] = $login.data.csrfToken
(Invoke-RestMethod "$api/auth/me" -WebSession $jar).data
(Invoke-RestMethod "$api/users" -WebSession $jar).data
$old = New-Object Microsoft.PowerShell.Commands.WebRequestSession
foreach ($cookie in $jar.Cookies.GetCookies([uri]$api)) {
  $old.Cookies.Add([uri]$api, [System.Net.Cookie]::new($cookie.Name, $cookie.Value, '/'))
}
Invoke-RestMethod "$api/auth/logout" -Method Post -WebSession $jar -Headers $headers
try {
  $null = Invoke-RestMethod "$api/auth/me" -WebSession $old
  throw 'Old session was accepted'
} catch {
  if ([int]$_.Exception.Response.StatusCode -ne 401) { throw }
  'Old session rejected (401)'
}
Remove-Variable initial,headers,login,old,jar,cookie
```

Expect 200 for the token, login, current user and active list, then an empty
204 on logout. The list includes only id, name, role and isActive. Use
the renewed token after login. Send a fresh GET /auth/csrf after expiry.

Errors include error and requestId. Malformed JSON returns 400, invalid
credentials or missing authentication 401, bad CSRF, origin or role 403,
invalid login fields 422 and throttling 429 with Retry-After. Unexpected
errors return 500 without internal details. The body limit remains 100 KB.

The isolated auth tests generate credentials, create a local replica set
and use cookie agents. They exercise role changes, deactivation, generic
failures, strict inputs, CSRF rotation and isolation, logout replay, stored
expiry timestamps, independent rate limits, DTOs, logs, password hashing
and insert-only seeding. The role probe exists only in the test router.
The transaction suite continues to verify real commit and abort behavior.

## Phase 1 verification history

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
