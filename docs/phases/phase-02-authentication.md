# Phase 02 · Authentication, authorization and account provisioning

The developer separately confirmed completion of the manual authentication workflow at the start of Phase 4.

**Objective and status** — Require valid sessions and current account permissions, and provision four demonstration accounts on explicit request. Complete and independently verified. Commit 94f8a46.

## Approved implementation and acceptance

Work item 6b25a8ea9fdaa47ee651fa85 added shared/src/auth.ts, server/src/modules/auth and users, middleware, session types, configuration and seed scripts. Changes include app.ts, server.ts, env.ts, config.ts, middleware.ts, verify-atlas.ts, root and workspace manifests, lockfile, .env.example, README and documentation. See [session design](../ARCHITECTURE.md). Success requires generic credential failures, regeneration on login, per-request account checks, CSRF on writes, logout invalidation and repeatable provisioning.

## Decisions, problems and security

CodeZero implemented express-session for rolling cookies, connect-mongo on the existing client, Argon2id for independent hashes, express-rate-limit for IP limits and TypeScript session definitions. The developer installed packages. Security review added a CSRF request limit and explicit environment selection. Cookie clearing needed a boolean secure flag. The store refreshes indexed expiry independently of its serialized cookie, so the absolute lifetime uses startedAt. These details explain why TTL alone is insufficient. Limits are per process and demo accounts share an initial password.

The initial loopback restriction blocked the intended Atlas target. A separate opt-in, exact original SRV host and connected database check now protect the development seed. IDs and email collisions abort rather than overwrite accounts.

## Verification

npm.cmd run typecheck, npm.cmd run lint, npm.cmd test, npm.cmd run build and git diff --check passed. The auth, config and seed-config tests expanded coverage from 24 to 43 passing tests after the Atlas fix. An isolated smoke harness exercised the compiled app. The developer confirmed npm.cmd audit and npm.cmd audit --omit=dev returned zero before the compatibility fix, then confirmed real provisioning and repeat execution. CodeZero did not seed Atlas. Repeat the [PowerShell login and seed checks](../TESTING.md) only in an authorized development environment.

<details>
<summary>Original user-provided implementation prompt</summary>

```text
Phase 1 and Phase 1.1 are complete.

I approve proceeding to Phase 2: Authentication,
Authorization and Account Provisioning.

Follow the previously approved IncidentFlow architecture
and implementation plan.

Begin implementation now. Do not generate another
architecture proposal.

Before making changes, inspect the current repository,
existing documentation, shared contracts, middleware,
environment configuration and dependency versions.

Preserve the completed Phase 1 infrastructure and Phase 1.1
security remediation.

If CodeZero supports managed development branches, use:

code0/incidentflow-phase-two

Do not discard existing changes, automatically merge,
commit or push.

==================================================
1. IMPLEMENTATION SCOPE
==================================================

Implement the backend authentication and account
provisioning foundation.

Include:

- User model
- Shared authentication contracts
- Password hashing and verification
- Session-based authentication
- MongoDB-backed session storage
- CSRF protection
- Role-based authorization
- Login rate limiting
- Active-user validation
- Authentication API endpoints
- Active user listing
- Development account seeding
- Integration testing
- Documentation

Keep frontend authentication screens and incident
management functionality for their scheduled phases.

Do not introduce JWT, OAuth, public registration,
password recovery, email verification, organization
management or custom authentication frameworks.

==================================================
2. DEPENDENCIES AND COMPATIBILITY
==================================================

Inspect existing dependencies before installing anything.

Use compatible, stable and patched versions of:

- express-session
- connect-mongo
- argon2
- express-rate-limit
- Required TypeScript type definitions

Reuse the existing Express, Mongoose, Zod, Vitest,
Supertest and MongoMemoryReplSet infrastructure.

Verify compatibility with the installed Node.js runtime,
Express 5, Mongoose 9, Zod 4 and ESM configuration.

Install dependencies in the appropriate npm workspace.

Avoid unnecessary packages.

Do not use:

- npm audit fix --force
- --legacy-peer-deps
- Forced dependency overrides
- Deprecated CSRF libraries

Preserve the existing dependency security baseline.

==================================================
3. PROJECT STRUCTURE
==================================================

Follow the existing modular architecture.

Introduce authentication and user modules under the
existing server source structure.

Suggested organization:

server/src/
  modules/
    auth/
      auth.routes.ts
      auth.controller.ts
      auth.service.ts
    users/
      user.model.ts
      user.routes.ts
      user.controller.ts
      user.service.ts
  middleware/
    authentication.ts
    authorization.ts
    csrf.ts
    rate-limit.ts
  scripts/
    seed.ts
  types/
    express-session.d.ts

shared/src/
  schemas/
    auth.ts
  types/
    auth.ts
    user.ts
  constants/
    roles.ts

Adapt this structure to the existing codebase.

Do not create unnecessary layers or duplicate existing
middleware and configuration.

Maintain strict TypeScript typing.

==================================================
4. USER MODEL
==================================================

Implement a Mongoose User model containing:

- _id
- name
- email
- passwordHash
- role
- isActive
- createdAt
- updatedAt

Validation rules:

- Name: trimmed, 2–80 characters.
- Email: valid, trimmed, lowercase and unique.
- Password: 15–128 characters for provisioned accounts.
- Role: ADMIN or MEMBER.
- isActive: true by default.
- Automatic timestamps.

Create a unique email index.

Handle duplicate email errors appropriately.

Exclude passwordHash from normal database queries and
all API responses.

Use explicit response DTOs.

Never return raw Mongoose documents, password hashes,
session metadata or internal database fields to clients.

Implement the following shared response types:

AuthenticatedUser:
- id
- name
- email
- role

UserSummary:
- id
- name
- role
- isActive

==================================================
5. PASSWORD SECURITY
==================================================

Use Argon2id for password hashing and verification.

Use appropriate OWASP-aligned parameters and document
the selected configuration.

Ensure passwords are never:

- Stored in plaintext
- Written to logs
- Included in error responses
- Included in source code
- Returned through API responses
- Stored in session objects

Use library-provided salt generation.

Avoid accidental double hashing.

Return the same generic invalid-credentials response
for nonexistent accounts, incorrect passwords and
inactive accounts.

Avoid obvious account-enumeration timing differences.

Do not trim or silently modify passwords.

==================================================
6. SESSION MANAGEMENT
==================================================

Implement express-session with connect-mongo.

Reuse the existing MongoDB connection infrastructure
where compatible.

Do not create unnecessary database connection pools.

Follow the approved session policy:

Cookie name: incidentflow.sid
Session store: MongoDB
Inactivity timeout: 8 hours
Absolute lifetime: 24 hours
Rolling expiration: enabled
HttpOnly: true
SameSite: lax
Secure: true in production
Secure: false for local HTTP development
Path: /
Domain: host-only
saveUninitialized: false
resave: false

Use an environment-provided session secret generated
from at least 32 cryptographically random bytes.

Store only necessary session information:

- Authenticated user ID
- Session creation timestamp
- CSRF token
- Necessary expiration metadata

Regenerate the session ID after successful login.

Ensure the absolute lifetime cannot be extended by
rolling expiration or repeated activity.

Destroy expired and invalid sessions.

Destroy the server-side session during logout and
clear the browser cookie with matching cookie options.

Ensure session changes are persisted before sending
a successful login response.

Configure MongoDB TTL cleanup for expired sessions.

Do not rely exclusively on TTL cleanup to enforce
session expiration.

Integrate session store cleanup into graceful shutdown.

==================================================
7. CSRF PROTECTION
==================================================

Implement the approved session-bound synchronizer
token pattern.

Use Node.js cryptographic primitives for secure token
generation and comparison.

GET /api/v1/auth/csrf must create or return a
session-bound CSRF token.

All state-changing requests must require:

X-CSRF-Token

Protect login and logout as well.

After successful login:

- Regenerate the session.
- Invalidate the old CSRF token.
- Generate a fresh CSRF token.
- Return the renewed token with the authenticated user.

Reject missing, malformed or invalid tokens with HTTP 403.

Ensure tokens from one session cannot be used with another.

Validate request origins against APP_ORIGIN as an
additional protection.

Prevent authentication and CSRF responses from being cached.

Do not place CSRF tokens in URLs or application logs.

For future frontend integration, document that tokens
should be held in memory and refreshed after page reload
or session expiration.

Follow established OWASP CSRF prevention guidance.

==================================================
8. AUTHENTICATION AND AUTHORIZATION MIDDLEWARE
==================================================

Implement reusable middleware for:

- requireAuthentication
- requireRole
- CSRF validation
- Login rate limiting

Authentication middleware must:

- Verify that a valid session exists.
- Check session expiration.
- Retrieve the current user from MongoDB.
- Verify that the account is active.
- Use the user's current database role.
- Attach a safely typed authenticated user to the request.

Do not rely on stale role information stored in a session.

An administrator who has been demoted must immediately
lose administrator privileges.

A user who has been deactivated must lose access even
if their previous session has not expired.

Authorization rules:

- Unauthenticated request: 401
- Authenticated but insufficient permissions: 403
- Inactive authenticated account: invalidate session
  and return 401.

Implement reusable role middleware suitable for the
future admin-only incident deletion endpoint.

Do not introduce unnecessary production endpoints
solely for testing authorization.

==================================================
9. LOGIN RATE LIMITING
==================================================

Implement the approved login rate-limiting policy.

- Maximum 10 failed authentication attempts per IP
  within 15 minutes.
- Return HTTP 429 when the limit is exceeded.
- Successful authentication attempts must not consume
  the failed-attempt allowance.
- Use generic error messages.
- Include appropriate retry information.
- Ensure unrelated API endpoints remain unaffected.

Use an in-memory limiter for the current single-instance
MVP.

Ensure tests can isolate and reset limiter state.

Configure Express proxy trust according to the actual
deployment environment.

Do not blindly trust forwarded IP headers or enable
unrestricted trust proxy.

Document the limitations of in-memory rate limiting.

==================================================
10. API ENDPOINTS
==================================================

Implement the following endpoints under /api/v1.

A. GET /auth/csrf

Access: Public
Response: 200

{
  "data": {
    "csrfToken": "generated-token"
  }
}

B. POST /auth/login

Access: Public with CSRF protection

Request:

{
  "email": "member1@example.com",
  "password": "<locally-supplied-password>"
}

Required header:

X-CSRF-Token

Successful response: 200

{
  "data": {
    "user": {
      "id": "...",
      "name": "...",
      "email": "...",
      "role": "MEMBER"
    },
    "csrfToken": "renewed-token"
  }
}

C. GET /auth/me

Access: Authenticated

Successful response: 200

{
  "data": {
    "id": "...",
    "name": "...",
    "email": "...",
    "role": "MEMBER"
  }
}

D. POST /auth/logout

Access: Authenticated with CSRF protection

Successful response: 204

Return an empty response body.

Invalidate the session and clear the cookie.

E. GET /users

Access: Authenticated

Return only active users for future incident assignment.

Successful response: 200

{
  "data": [
    {
      "id": "...",
      "name": "...",
      "role": "MEMBER",
      "isActive": true
    }
  ]
}

Use deterministic sorting.

Do not expose email addresses or password hashes
through the assignment list.

Keep the existing health endpoint publicly accessible.

==================================================
11. VALIDATION AND ERROR HANDLING
==================================================

Reuse the existing shared contracts and centralized
Express error-handling infrastructure.

Use shared Zod schemas for authentication requests.

Reject:

- Unknown request fields
- Invalid email formats
- Missing credentials
- Invalid request body types
- Malformed JSON
- Invalid CSRF tokens

Follow the approved HTTP conventions:

200: Successful request
204: Successful logout
400: Malformed request
401: Invalid credentials or missing authentication
403: Invalid CSRF token or insufficient permissions
422: Validation failure
429: Excessive login attempts
500: Unexpected server error

Preserve the existing error response format and
request identifiers.

Ensure error messages and validation details do not
leak sensitive information.

==================================================
12. ENVIRONMENT CONFIGURATION
==================================================

Extend the existing Zod environment validation.

Support:

NODE_ENV
PORT
MONGODB_URI
ATLAS_VERIFY_URI
SESSION_SECRET
APP_ORIGIN
TRUST_PROXY
ALLOW_DEMO_SEED
DEMO_PASSWORD

Update .env.example with safe placeholders and
explanatory comments.

Validate environment variables according to their
actual usage.

DEMO_PASSWORD and seed opt-in must only be required
when running the seed workflow.

Do not require seed credentials during normal
application startup.

Parse boolean configuration explicitly so that the
string "false" is never interpreted as true.

Provide a safe PowerShell-compatible command that
I can execute locally to generate SESSION_SECRET.

Do not read, print, overwrite or expose existing
.env secrets through chat or terminal output.

If additional secrets are required, explain which
variables I must configure and continue independent
implementation and testing.

Automated tests must use generated test configuration
and isolated database connections.

==================================================
13. DEVELOPMENT ACCOUNT PROVISIONING
==================================================

Implement the root-level command:

npm run seed

During Phase 2, create only the four demonstration
accounts.

Suggested synthetic accounts:

Admin:
admin@incidentflow.example

Members:
member1@incidentflow.example
member2@incidentflow.example
member3@incidentflow.example

Use realistic synthetic display names.

All accounts must use the locally supplied
DEMO_PASSWORD during initial provisioning.

Hash each password independently using Argon2id.

Implement deterministic seed identifiers and
insert-only behavior.

The seed command must be idempotent.

Running it multiple times must not:

- Duplicate accounts
- Reset existing passwords
- Overwrite existing roles
- Reactivate deactivated users
- Delete existing records
- Clear database collections
- Modify unrelated user accounts

Require all of the following before allowing seeding:

- NODE_ENV=development
- ALLOW_DEMO_SEED=true
- Valid locally supplied DEMO_PASSWORD
- Explicitly permitted development database name

Reject production databases, verification databases,
unknown database targets and missing configuration.

Fail safely if a deterministic seed ID or email
conflicts with an unrelated existing account.

Do not seed actual development or Atlas data without
my explicit seed command.

Test the seed logic using an isolated test database.

Incident seed records and realistic activity histories
will be implemented during Phase 4.

==================================================
14. AUTOMATED TESTING
==================================================

Use the existing Vitest, Supertest and
MongoMemoryReplSet infrastructure.

Use Supertest request agents for cookie persistence.

Ensure the test suite is isolated from external Atlas
databases and real credentials.

Implement meaningful tests covering the following.

Authentication:

- Successful member login
- Successful admin login
- Incorrect password
- Unknown email
- Inactive account login
- Invalid email format
- Missing credentials
- Unknown request fields
- Generic authentication failure responses

Sessions:

- Authenticated follow-up request
- Unauthenticated request rejection
- Session ID regeneration after login
- Session persistence
- Inactivity expiration
- Absolute expiration
- Logout destroys session
- Reusing a logged-out session returns 401
- Deactivated user loses existing access

CSRF:

- Token generation
- Missing login token returns 403
- Invalid token returns 403
- Cross-session token rejection
- Old token invalidated after login
- Renewed token accepted
- Logout without valid token rejected
- Invalid request origin rejected

Authorization:

- Member can access authenticated endpoints
- Admin-only middleware rejects members
- Admin-only middleware permits admins
- Role changes are reflected immediately
- Inactive users are excluded from assignment lists

Rate limiting:

- Failed login attempts are counted
- Successful logins do not consume failure allowance
- Excessive failures return 429
- Limiter state is isolated between tests

Account provisioning:

- Exactly four accounts created
- Exactly one admin and three members
- Repeated seeding does not duplicate accounts
- Existing passwords remain unchanged
- Production seeding is rejected
- Missing seed opt-in is rejected
- Invalid seed database is rejected

Data protection:

- Passwords are stored as hashes
- Password hashes never appear in API responses
- Session information never appears in user DTOs
- Sensitive credentials are excluded from logs

Use controlled clocks or configurable test durations
for expiration tests instead of long real-time waits.

Preserve all existing Phase 1 transaction tests.

Do not weaken, skip or replace failing tests simply
to achieve a passing result.

==================================================
15. VERIFICATION
==================================================

After implementation, execute:

npm.cmd run typecheck
npm.cmd run lint
npm.cmd test
npm.cmd run build
npm.cmd audit
npm.cmd audit --omit=dev

Run the existing smoke checks where applicable.

Verify that:

- Existing frontend still works.
- Existing health endpoint still works.
- Production static serving remains functional.
- MongoDB transaction tests still pass.
- Session storage works correctly.
- No new known dependency vulnerabilities are introduced.
- TypeScript strictness is preserved.
- No secrets are exposed or staged.

Fix issues discovered during verification.

Do not connect automated tests to real Atlas data.

==================================================
16. DOCUMENTATION
==================================================

Update:

README.md
docs/ARCHITECTURE.md
docs/TESTING.md
docs/AI_USAGE.md
.env.example

Document:

- Authentication architecture
- Session lifecycle
- CSRF token lifecycle
- Authorization policy
- Login rate limiting
- Environment setup
- Demo account provisioning
- Manual API verification
- Authentication error responses
- Automated test coverage
- Known limitations
- Security-related design decisions

Provide a PowerShell-compatible manual verification
workflow or Postman instructions demonstrating:

1. Obtain CSRF token and session cookie.
2. Login with a seeded account.
3. Capture the renewed CSRF token.
4. Retrieve the authenticated user.
5. Retrieve active users.
6. Logout.
7. Confirm that the old session is rejected.

Document genuine CodeZero assistance during Phase 2.

Clearly separate AI-executed checks from independent
verification performed by me.

Do not fabricate testing outcomes, personal verification
or completed functionality.

==================================================
17. PHASE COMPLETION REPORT
==================================================

After completing implementation, provide:

A. Summary of implemented functionality.

B. Files created and modified.

C. Dependencies added and their purpose.

D. Authentication request lifecycle.

E. Explanation of session regeneration, expiration,
CSRF protection and authorization.

F. Environment variables I need to configure.

G. Commands I need to execute locally.

H. Automated test results with actual counts.

I. Security audit results.

J. Manual verification checklist.

K. Remaining issues and limitations.

L. Important interview questions and concise answers
related to the implementation.

M. Suggested conventional Git commit message.

N. Final assessment of whether Phase 2 satisfies
its acceptance criteria.

Keep implementation proportional to a 32-hour
internship assessment.

Avoid unnecessary abstractions and enterprise-level
infrastructure.

Execute the implementation now and resolve issues
encountered within the approved scope.

Do not proceed to Phase 3.

Do not automatically commit, push or merge changes.

Stop after completing Phase 2 and presenting the
verification report for my independent review.
```

</details>

<details>
<summary>Corrective prompt · Installation handoff</summary>

```text
i will do npm install u work on other tasks
```

</details>

<details>
<summary>Corrective prompt · Atlas development compatibility</summary>

```text
I have independently verified the Phase 2 implementation.

The following checks passed in a separate verification
environment:

- npm audit: 0 vulnerabilities
- npm audit --omit=dev: 0 vulnerabilities
- TypeScript typecheck
- ESLint
- All 24 automated tests
- Production build
- Git diff checks

However, I identified a configuration mismatch.

The approved development architecture uses MongoDB Atlas
with a dedicated incidentflow_dev database.

The current seed implementation in
server/src/modules/users/provision.ts accepts only
loopback MongoDB URIs.

This prevents me from provisioning the four demonstration
accounts using my existing Atlas development database.

Please implement a focused Phase 2 compatibility fix.

Requirements:

1. Preserve the existing local development seed support.

2. Add explicit support for MongoDB Atlas development
   connections using mongodb+srv:// URIs.

3. Require all of the following for Atlas seeding:

   - NODE_ENV=development
   - ALLOW_DEMO_SEED=true
   - ALLOW_ATLAS_SEED=true
   - Valid DEMO_PASSWORD
   - Database name exactly incidentflow_dev
   - Explicitly configured allowed Atlas cluster hostname
     through ATLAS_SEED_ALLOWED_HOST

4. Validate the parsed hostname using exact equality.

5. Validate the actual connected database name before
   performing any writes.

6. Account for MongoDB Atlas SRV resolution, where the
   connected replica-set member hostname may differ from
   the original SRV hostname.

7. Reject production, verification, test and unknown
   database targets.

8. Preserve all existing insert-only behavior, deterministic
   identifiers, collision detection and password protections.

9. Do not weaken existing seed safeguards.

10. Do not print credentials or connection strings.

11. Add automated tests covering:

    - Valid explicitly approved Atlas configuration
    - Missing Atlas opt-in
    - Incorrect cluster hostname
    - Incorrect database name
    - Production environment rejection
    - Verification database rejection
    - Existing local seed compatibility
    - Repeated provisioning

12. Use isolated database tests. Do not execute any
    actual Atlas seed operation.

13. Update .env.example, README.md and docs/TESTING.md.

14. Run typecheck, lint, tests and build after the fix.

Do not modify my .env file.

Do not introduce unrelated features or proceed to Phase 3.

Explain any remaining limitations and provide the exact
local verification instructions after completing the fix.
```

</details>
