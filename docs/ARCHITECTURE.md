# IncidentFlow architecture

For hosted traffic, Cloudflare Pages serves the client and forwards only API requests through a Pages Function. Render requires an independent edge secret before accepting the forwarded IP and HTTPS scheme. The health check is public. See [deployment](DEPLOYMENT.md) for the current production settings.

## Overview and discovery

Authenticated users land on `/dashboard` unless returning to an allowed deep link. The UI uses three independent requests for summary, daily creations and the newest five incidents. Each can retry independently. The [Phase 6 record](phases/phase-06-dashboard-search.md) defines time windows and cache invalidation.

The summary uses conditional sums and an average across non-deleted incidents. The daily chart groups creation dates in UTC and fills absent days with zeros. Both endpoints reuse active-account checks and the existing MongoDB connection.

Incident list queries validate search, status, severity, page and limit separately from activity pagination. An explicit MongoDB filter applies equally to counts and records. A text index supports English word search and the existing compound index supports newest-first browsing. The client commits filters to the URL and requests one page at a time.

## Incident API

Use a transaction-capable MongoDB replica set or Atlas cluster. Every route
below uses the existing session and current active account. Writes require
the matching Origin and renewed X-CSRF-Token. Base path is /api/v1/incidents.

| Method and suffix | MEMBER | ADMIN | Result |
| --- | --- | --- | --- |
| POST / | Yes | Yes | 201 with data |
| GET /?page=1&limit=20 | Yes | Yes | 200 with data and pagination |
| GET /:id | Yes | Yes | 200 with data |
| PATCH /:id | Yes | Yes | 200 with data |
| PATCH /:id/assignee | Yes | Yes | 200 with updated incident |
| PATCH /:id/status | Yes | Yes | 200 with updated incident |
| GET /:id/activities?page=1&limit=20 | Yes | Yes | 200 with events and pagination |
| DELETE /:id?expectedRevision=2 | No | Yes | 204 empty |

Example creation body and illustrative response

```json
{"title":"Payment API failing","description":"Customers cannot complete checkout.","severity":"SEV1","affectedService":"PAYMENTS","assigneeId":null}
```

```json
{
  "data": {
    "id":"660000000000000000000010",
    "title":"Payment API failing",
    "description":"Customers cannot complete checkout.",
    "severity":"SEV1",
    "affectedService":"PAYMENTS",
    "status":"OPEN",
    "reporter":{"id":"660000000000000000000001","name":"Daniel Kim","role":"MEMBER","isActive":true},
    "assignee":null,
    "resolutionNote":null,
    "resolvedAt":null,
    "revision":1,
    "createdAt":"2026-01-01T00:00:00.000Z",
    "updatedAt":"2026-01-01T00:00:00.000Z"
  }
}
```

A PATCH body such as `{"expectedRevision":1,"severity":"SEV2","affectedService":"API"}`
returns the same shape at revision 2 with a new updatedAt. Positive numeric
revisions are mandatory. Reject unknown properties, protected fields,
operators, arrays and nested queries. Trim titles (5–150 characters) and
descriptions (10–5000). Services are PAYMENTS, API, AUTHENTICATION, DATABASE and NOTIFICATIONS, and
severities are SEV1 through SEV4. Only those four content fields are editable.
The immutable reporter comes from the authenticated user. Creation accepts
an optional active assignee ID or null. IDs use 24 hex digits. Only OPEN and
INVESTIGATING incidents can be edited or reassigned. Resolution and deletion
fields start null.

An empty list returns
`{"data":[],"pagination":{"page":1,"limit":20,"total":0,"totalPages":0,"hasNext":false,"hasPrevious":false}}`.
Page starts at 1. Limit defaults to 20 and accepts 1–50. The count and page
share the deletedAt=null predicate. Separate reads may observe concurrent
changes. Offset pagination can shift between requests. One projected user
lookup per nonempty page includes deactivated historical references without
email, hashes or session data.

### Lifecycle

```mermaid
stateDiagram-v2
    [*] --> OPEN
    OPEN --> INVESTIGATING : INVESTIGATION_STARTED
    OPEN --> RESOLVED : INCIDENT_RESOLVED
    INVESTIGATING --> RESOLVED : INCIDENT_RESOLVED
    RESOLVED --> INVESTIGATING : INCIDENT_REOPENED
```

Dedicated routes keep generic edits from bypassing status-dependent rules.
Self-transitions and all returns to OPEN produce 409 INVALID_TRANSITION.
Starting an investigation takes no note. Resolution requires a trimmed
5–2000 character note. The server saves it and the resolution time.
Reopening requires a trimmed 5–1000 character reason. It preserves that
reason and both previous values in history, clearing current resolution
fields because the incident is active again. Neither operation changes the
reporter or assignee. Future resolution duration for currently resolved
incidents uses latest resolvedAt minus original createdAt. No aggregation runs.

Example PATCH bodies in sequence

| Suffix | JSON request | Result inside data |
| --- | --- | --- |
| /assignee | `{"expectedRevision":1,"assigneeId":"660000000000000000000001"}` | Revision 2 with a safe assignee summary |
| /assignee | `{"expectedRevision":2,"assigneeId":null}` | Revision 3 with null assignee |
| /status | `{"expectedRevision":3,"status":"INVESTIGATING"}` | Revision 4, investigation started |
| /status | `{"expectedRevision":4,"status":"RESOLVED","note":"Verified checkout after rollback."}` | Revision 5 with a server timestamp |
| /status | `{"expectedRevision":5,"status":"INVESTIGATING","note":"Errors returned during peak traffic."}` | Revision 6 with resolution fields null |

Any active user may assign themselves, replace an inactive owner, choose
another active user or clear ownership. Status and severity stay unchanged.
An unchanged assignee returns 422 NO_CHANGES. A missing or inactive target
account returns 422 INVALID_ASSIGNEE. Invalid request shapes return 422
VALIDATION_ERROR. Reopen a resolved incident before assigning or editing
it (409 INCIDENT_RESOLVED).

New ownership events always use ASSIGNMENT_CHANGED. Reads normalize
legacy INCIDENT_ASSIGNED labels without rewriting storage. The change
captures both IDs or null. Status events record status and, where applicable,
resolvedAt and resolutionNote changes together. Dates use ISO strings.

Example GET /:id/activities?page=1&limit=1 immediately after assignment

```json
{
  "data": [{
    "id": "650000000000000000000002",
    "incidentId": "660000000000000000000010",
    "actor": {"id":"660000000000000000000001","name":"Daniel Kim","role":"MEMBER","isActive":true},
    "action": "ASSIGNMENT_CHANGED",
    "changes": [{"field":"assigneeId","previousValue":null,"newValue":"660000000000000000000001"}],
    "note": null, "incidentRevision": 2, "createdAt": "2026-01-01T00:05:00.000Z"
  }],
  "pagination": {"page":1,"limit":1,"total":2,"totalPages":2,"hasNext":true,"hasPrevious":false}
}
```

Separate activities keep growing history off the incident document. The
timeline checks visibility, caps the query at the observed incident revision
and scans the compound index in reverse revision order. Page and limit use
the incident list defaults and bounds. A single projected lookup supplies
current actor summaries including inactive users. Deleted or missing incidents
return 404 even to admins. New writes can shift offsets between requests.

### Persistence and failure behavior

- MongoDB's default _id index handles detail and conditional mutations.
  The compound index (deletedAt ascending, createdAt descending, _id descending)
  supports the visible list and breaks timestamp ties. Defer filter indexes
  until queries use them.
- Initialize both collections and verify the unique (incidentId, incidentRevision)
  index before serving writes. Incident.revision replaces __v. Each write
  uses one session and sequential operations. A conditional update matches
  ID, visible state and expected revision, plus the observed status for all mutations.
  One atomic increment covers the whole change. A retry rereads the row and
  compares again before recording the previous values. No response is sent
  from inside the callback.
- Activity stores incidentId, actorId, action, incidentRevision, createdAt,
  nullable note and ordered changes. Each change has an allowed field and
  previousValue/newValue strings or null, limited to 5000 characters. Creation
  records content, OPEN and any assignee. Edits record changed content only.
  Deletion records deletedAt and deletedBy and retains both collections.
  The unique index enforces at most one event. Committing both writes together
  ensures every successful revision has one. The API exposes no history mutation.
- Never put secrets in incident text. Earlier text remains in history after
  edits or soft deletion. Public DTOs omit deletion metadata and internal fields.

### Incident errors

Example response `{"error":{"code":"REVISION_CONFLICT","message":"This incident was updated by another user.","currentRevision":2},"requestId":"example"}`.
Read the latest incident and reconcile changes before retrying. Existing auth
routes retain their string error format.

| HTTP | Code |
| --- | --- |
| 400 | INVALID_ID or VALIDATION_ERROR for malformed JSON |
| 401 | UNAUTHENTICATED |
| 403 | FORBIDDEN for role, CSRF or origin |
| 404 | INCIDENT_NOT_FOUND including deleted records |
| 409 | REVISION_CONFLICT, INVALID_TRANSITION or INCIDENT_RESOLVED |
| 422 | VALIDATION_ERROR, EMPTY_PATCH, NO_CHANGES or INVALID_ASSIGNEE |
| 500 | INTERNAL_ERROR without database details |

The root npm workspace builds shared, server and client in that order.
Shared emits ESM and declarations. Development prebuilds shared and watches
it alongside Vite and the Express process.

React Router renders a single status page. TanStack Query polls every 30
seconds and supports manual refresh. Both ends validate the health response
with the shared Zod schema.

| GET /api/v1/health | status | database |
| --- | --- | --- |
| 200 | ok | connected |
| 503 | unavailable | disconnected |

Readiness reflects the Mongoose connection state. Startup requires an initial
connection. SIGINT and SIGTERM close the HTTP listener before disconnecting.
Logs contain request IDs, methods and status codes. The API handles unknown
routes as JSON before the compiled server serves client/dist and falls back to
index.html for extensionless HTML routes.

Local tests create an isolated replica set. Atlas verification is a separate
command and uses a dedicated database and a per-run UUID. Neither verification
path needs application records.

## Phase 2 authentication

The public health route precedes session handling. Other v1 routes share
express-session and connect-mongo on the existing Mongoose client. Shutdown
drains HTTP before closing the shared client. Each host-only incidentflow.sid
cookie has Path=/, HttpOnly, SameSite=Lax and Secure in production. No
uninitialized sessions are stored. Rolling activity renews the eight-hour
idle deadline. MongoStore filters the indexed expires field on reads before
MongoDB TTL cleanup. Middleware caps renewal at 24 hours from startedAt and
destroys sessions beyond that deadline. Public health polling does not renew
sessions. Session data contains only cookie metadata, startedAt, a random
CSRF token and, after login, the user ID.

GET /api/v1/auth/csrf issues a 32-byte synchronizer token. Keep it in memory
and request it again after reload or expiry. Send the exact APP_ORIGIN and
X-CSRF-Token on writes. Tokens are compared in constant time after format
checks. Authentication and API responses use no-store. Successful login
regenerates the session ID, replaces the token and saves before responding.
Logout destroys server state and clears the matching cookie.

Strict Zod input normalizes email only. Argon2id uses 19 MiB, two iterations,
one lane and library salts following the [OWASP password guidance](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html).
A dummy hash covers missing accounts. Incorrect, inactive and unknown
accounts receive the same failure. The unique email index enforces identity.
Protected requests query the current active account before checking its role.
Deactivation destroys the session. A demotion applies on the next request.
Only explicit DTO fields leave the API. Assignment results exclude email
and sort by name then ID. Role middleware has no public test endpoint.

Per-process limits allow ten failed logins per IP per 15-minute window
and 60 CSRF requests per IP per minute before session loading. Successful
logins do not consume the failure allowance. A restart resets counters,
shared IPs share a budget and multiple replicas would need a shared store.
Forwarded addresses are ignored unless loopback proxy trust is explicit.
See [OWASP CSRF guidance](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html).

### Development account provisioning

The explicit seed command targets only `incidentflow_dev`. Local connections
must match the loopback host and port. Atlas requires a second opt-in and an
exact match between the approved hostname, the parsed URI hostname and the
driver's original SRV hostname. Replica discovery can select a different
member hostname. The seed checks the connected database before initializing
the user model, then checks deterministic IDs and email addresses for
conflicts before inserting missing accounts. Reruns preserve existing
password hashes, roles and activation settings.

### Incident fixture identity

The developer-only seed script runs guarded account provisioning first.
Array position fixes each incident ID and creation event ID. Keep fixture
order stable. A matching creation event and immutable reporter identify a
rerun even after soft deletion. Collisions and orphaned events stop the run.
Each missing fixture commits with its entire history. An inactive target
assignee blocks that insertion. Earlier commits remain intact. The generator
uses one clock reading and creation times 1–24 days earlier, with events
7–53 minutes apart. Only historical saves disable Mongoose's automatic
timestamps. See [seed instructions](TESTING.md#phase-4-development-seed).
