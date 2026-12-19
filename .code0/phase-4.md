# Phase 4 — Incident lifecycle, assignment, timeline and demo data

## Context
Extend Phase 3 commit 21cd9b7 and the recorded 56-test baseline. Preserve auth, CSRF, CRUD, the unique activity revision index and all development database protections.

## Approach
1. Start docs/phases/phase-04-incident-lifecycle.md with the complete original prompt and approved plan. Record the developer's Phase 2 authentication confirmation, retain Phase 3 evidence and link the phase index and development log.
2. Extend shared/src/incidents.ts, server/src/modules/incidents and activities. Add three services, strict assignment and status PATCH contracts and a paginated activities GET. Centralize transition and note rules. Write ASSIGNMENT_CHANGED and normalize legacy INCIDENT_ASSIGNED on read. Reuse conditional transactions, one complete event per revision, live roles and batched actor summaries.
3. Extend server/src/scripts/seed.ts and existing user provisioning guards. Generate 24 deterministic fixtures with eight per status, five services, varied durations and repeated reopenings. Use one reference clock, preserve timestamps, validate fixture identity and transact per incident and history. Skip existing fixtures including edited and soft-deleted ones.
4. Extend server/tests with real isolated login, rollback, competing writes, timeline privacy, fixture integrity, interruption and rerun checks. Update README.md, docs/ARCHITECTURE.md, TESTING.md, AI_USAGE.md, DEVELOPMENT_LOG.md and phase records with Mermaid, PowerShell, verified results and pending independent review.

## Risks
Preserve previous resolutions, avoid stale writes and refuse ambiguous fixture collisions. No real seed or Atlas access, .env changes, frontend, dashboard, new dependencies, Phase 5, commit, push or merge. Undo only Phase 4 edits if necessary.

## Verification
Run strict typecheck, lint, all tests, production build, both audits, isolated smoke and Git checks. Confirm one winner per revision, full rollback on history failure and no duplicates or overwritten data on reruns. Report blocked checks separately.
