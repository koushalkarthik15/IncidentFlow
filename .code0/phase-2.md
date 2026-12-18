# Phase 2 Authentication, Authorization and Account Provisioning

## Context
Implement the approved backend scope on the existing strict ESM workspaces. Preserve public health, SPA fallback, Phase 1 transaction tests and Phase 1.1 dependency fixes.

## Approach
1. Update server/package.json and npm lockfile for express-session, connect-mongo, argon2, express-rate-limit and session types. Add shared/src auth contracts, server/src/modules/users model and DTOs, config.ts and .env.example. Reuse the Mongoose client.
2. Wire server/src/app.ts, server.ts and middleware to the auth and user modules. Enforce rolling 8h and absolute 24h sessions, ID and CSRF rotation, origin checks, live roles, inactive account invalidation, generic errors and failed-login limits.
3. Add root and server seed scripts for four insert-only demo users on an explicitly named development database. Never execute a real seed.
4. Extend server/tests with isolated MongoMemoryReplSet, generated credentials, Supertest agents, expiry, authorization, rate limiting and provisioning regressions. Update README.md and docs/ARCHITECTURE.md, TESTING.md and AI_USAGE.md.

## Risks
Guard native module compatibility, TTL cleanup, proxy and cookie settings, seed collisions and secrets. Revert only Phase 2 changes if needed. No UI, incident features, commit, push or merge.

## Verification
Install using npm, run strict typecheck, lint, tests, build, both audits, smoke checks with isolated configuration and git diff checks. Record actual results and leave personal review pending.
