# Phase 1 architecture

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
