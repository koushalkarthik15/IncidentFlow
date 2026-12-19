# Release checks after Phase 6

Direct Codex work covered regression tests, a focused security review, deployment preparation and submission documentation. The developer deployed the app and confirmed that the reviewer account could sign in and see the populated dashboard.

## Local evidence

| Check | Result |
| --- | --- |
| Automated baseline | 82 server and 27 client tests passed |
| Release suite | 84 server, 27 client and 1 Pages proxy test passed |
| TypeScript, lint and workspace builds | Passed after correcting the account array type |
| npm audits | Full and runtime-only checks each reported zero known vulnerabilities |
| Compiled React app in Edge | Member sign-in, overview, paginated list, resolved filter, timeline, refresh at 390 px |
| Isolated production settings | Local Pages handler forwarded login, session, dashboard and logout to Express. Secure and HttpOnly cookie attributes were checked. Subsequent session lookup returned 401. |

Browser checks used a temporary replica set and synthetic fixtures. The Pages transport was simulated locally. No real provider or Atlas deployment was performed.

## Findings and fixes

- Express originally trusted only loopback proxies or none. An external TLS terminator could prevent secure session cookies. Production now authenticates a Pages-only secret, replaces forwarding headers and rejects requests missing the expected edge identity. Health remains public.
- The local seed shares a password across roles. The isolated review database instead has one accessible member and independent discarded passwords for the remaining accounts. Initialization refuses populated workspaces.
- The original minified client bundle was 732 kB. Separating React and Zod reduced the largest individual chunk to 435 kB for independent caching. This does not establish a reduction in total transfer size. Rollup still reports harmless Zod annotation warnings.

## Hosted verification

The [live application](https://incidentflow-67f.pages.dev) returned HTTP 200 for login, database health and CSRF initialization. The session cookie had Secure and HttpOnly attributes. An unauthenticated session lookup returned the expected HTTP 401. The hosted checks did not exercise destructive operations. See the [deployment guide](../DEPLOYMENT.md) for configuration.
