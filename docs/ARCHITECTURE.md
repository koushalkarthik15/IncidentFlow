# IncidentFlow architecture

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
