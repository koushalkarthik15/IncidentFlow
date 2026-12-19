# Deploy IncidentFlow for review

Use a dedicated Atlas database with synthetic data. The browser contacts only Cloudflare Pages. A Pages Function forwards API requests to Render, including the browser origin, session cookie and CSRF header. Express authenticates the proxy before trusting its client IP or setting a secure cookie. Only the health check accepts direct requests to Render.

## 1. Reserve the Pages address

Push the deployment changes to GitHub. In Cloudflare Workers & Pages create a **Pages** project with Git integration for the main branch. Keep the repository root as the build root. Use the dashboard's free plan and check current limits before proceeding.

| Setting | Value |
| --- | --- |
| Framework | None |
| Build command | `npm run build:shared && npm run build -w client` |
| Output | `client/dist` |
| NODE_VERSION | `22` |

Pages installs dependencies automatically. Keep the root `functions/` directory in the deployment. The first build can display the login form but API requests return 502 until step 3. Copy the exact HTTPS Pages origin without a trailing slash. Use the production domain for testing, since preview hosts have different origins.

## 2. Create the Render API

Create two independent secrets. Run this PowerShell command **twice**, saving each clipboard value privately before running it again.

```powershell
node -p "require('node:crypto').randomBytes(32).toString('hex')" | Set-Clipboard
```

On Render, create a Blueprint from [render.yaml](../render.yaml) or a free Node web service at the repository root. Select the free instance and confirm billing settings. Manual values match the blueprint.

| Setting | Value |
| --- | --- |
| Build | `npm ci --include=dev && npm run build:shared && npm run build -w server` |
| Start | `node server/dist/server.js` |
| Health check | `/api/v1/health` |
| NODE_VERSION / NODE_ENV | `22` / `production` |
| APP_ORIGIN | Exact Pages origin from step 1 |
| SESSION_SECRET | First secret, Render only |
| EDGE_SECRET | Second secret, shared only with the Pages Function |
| MONGODB_URI | Atlas SRV URI with `/incidentflow_review` before the query string |

Use a separate Atlas database user with `readWrite` scoped to `incidentflow_review`. Add the service's [outbound ranges](https://render.com/docs/outbound-ip-addresses) to Atlas Network Access. These can be shared ranges. Never open the database to all IPs. Retry deployment after Atlas accepts the ranges if the initial connection failed. Render supplies PORT. Leave TRUST_PROXY unset. Do not configure demo seed flags.

## 3. Connect Pages to Render

In Pages production variables set `API_ORIGIN` to the exact `https://your-service.onrender.com` URL with no path or trailing slash. Add `EDGE_SECRET` as an encrypted secret identical to Render's second secret. Redeploy Pages. Never use a `VITE_` prefix for secrets.

## 4. Initialize the review database once

Run locally from the repository root with your current IP temporarily permitted in Atlas. Generate a third, separate 64-character random hex password using the clipboard command. Save it in a password manager for the reviewer. Use a fresh PowerShell terminal.

```powershell
npm.cmd run build:shared
npm.cmd run build -w server
$env:REVIEW_HOST = Read-Host 'Atlas cluster hostname only'
try {
  $env:REVIEW_URI = [Net.NetworkCredential]::new('', (Read-Host 'Review database SRV URI' -AsSecureString)).Password
  $env:REVIEW_PASSWORD = [Net.NetworkCredential]::new('', (Read-Host 'Review member password (64 hex characters)' -AsSecureString)).Password
  node scripts/setup-review.mjs
} finally {
  Remove-Item Env:REVIEW_URI,Env:REVIEW_HOST,Env:REVIEW_PASSWORD -ErrorAction SilentlyContinue
}
```

The setup targets only `incidentflow_review` and refuses existing user, incident or activity records. A transaction inserts four synthetic users, 24 incidents and 71 activities. Only `member1@incidentflow.example` uses the supplied password. Other accounts receive independent random credentials that are discarded. The reviewer can change incidents but cannot delete them. Share access privately and deactivate the account after evaluation. Remove temporary Atlas access when finished.

## 5. Verify before sharing

1. Visit `/api/v1/health` on both origins. Expect 200 and a connected database. A free [Render service](https://render.com/docs/free) can sleep when idle. Allow time for the first request.
2. Direct Render `/api/v1/auth/csrf` should return 403. The same path through Pages should return 200. A 502 suggests missing Pages bindings, a wrong origin or an unavailable backend.
3. Sign in through Pages. Refresh `/dashboard`, open a filtered incident link, assign an incident and check its timeline. Verify logout blocks protected routes.
4. If login returns 403, compare APP_ORIGIN with the address bar and check the shared secret. Verify the session cookie is Secure and HttpOnly. Never disable origin or cookie checks to resolve deployment issues.

References: [Pages Functions routing](https://developers.cloudflare.com/pages/functions/routing/) · [Pages secrets](https://developers.cloudflare.com/pages/functions/bindings/) · [Render Blueprint](https://render.com/docs/blueprint-spec).
