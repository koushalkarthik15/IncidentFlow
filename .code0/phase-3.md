# Phase 3 — Incident CRUD, validation and data integrity

## Context
Extend the verified Phase 2 backend and 43-test baseline within the frozen assessment scope. Preserve existing contracts and keep real databases untouched.

## Approach
1. Start docs/DEVELOPMENT_LOG.md and docs/phases/README.md. Backfill phase-00-planning, phase-01-infrastructure, phase-01-1-security-remediation and phase-02-authentication from records and Git. Start phase-03-incident-crud.md with the full user prompt. Keep all 21 evidence categories, collapsible verbatim prompts and separate corrections, explicit redactions and unavailable-source labels. Create later records only as phases begin.
2. Add strict Zod incident, pagination and activity contracts in shared/src and shared/package.json. Use PAYMENTS and API as the initial service set. Add server/src/modules/incidents and activities models. Initialize the visible newest-first index and unique incident/revision event index before writes.
3. Mount five authenticated routes using app.ts, existing account routes and middleware. Preserve CSRF, live roles and Phase 2 errors. Use projected user summaries, conditional revision updates, admin-only soft deletion and one deterministic activity per mutation in the same retryable Mongoose transaction.
4. Add server/tests integration coverage with real login, isolated MongoMemoryReplSet, forced rollback, conflicting writes, validation, pagination, privacy and authorization. Update README.md, docs/ARCHITECTURE.md, TESTING.md, AI_USAGE.md and phase records with PowerShell checks, results and pending independent review.

## Risks
Prevent stale writes, partial history, deleted data leaks and unintended credential capture. No new dependencies planned. No real seed, Atlas operations, lifecycle workflows, incident UI, commit, push or merge. Undo only Phase 3 changes if needed.

## Verification
Run typecheck, lint, tests, build, both audits and Git checks. Exercise smoke checks on isolated infrastructure. Report actual results including blocked checks. Leave personal verification pending.
