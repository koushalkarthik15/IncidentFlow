# Phase 3 · Incident CRUD, validation and data integrity

**Status** — Implementation complete in 21cd9b7 on main. The developer confirmed overall verification on 2026-12-19. Individual manual steps were not separately reported.

## Objective and acceptance

Authenticated team members can create, list, inspect and edit visible incidents. Only current administrators can soft-delete. Each successful revision must produce one matching event. A stale write, invalid change or event failure must leave both collections unchanged.

## Approved implementation plan

### Context
Extend the verified Phase 2 backend and 43-test baseline within the frozen assessment scope. Preserve existing contracts and keep real databases untouched.

### Approach
1. Start docs/DEVELOPMENT_LOG.md and docs/phases/README.md. Backfill phase-00-planning, phase-01-infrastructure, phase-01-1-security-remediation and phase-02-authentication from records and Git. Start phase-03-incident-crud.md with the full user prompt. Keep all 21 evidence categories, collapsible verbatim prompts and separate corrections, explicit redactions and unavailable-source labels. Create later records only as phases begin.
2. Add strict Zod incident, pagination and activity contracts in shared/src and shared/package.json. Use PAYMENTS and API as the initial service set. Add server/src/modules/incidents and activities models. Initialize the visible newest-first index and unique incident/revision event index before writes.
3. Mount five authenticated routes using app.ts, existing account routes and middleware. Preserve CSRF, live roles and Phase 2 errors. Use projected user summaries, conditional revision updates, admin-only soft deletion and one deterministic activity per mutation in the same retryable Mongoose transaction.
4. Add server/tests integration coverage with real login, isolated MongoMemoryReplSet, forced rollback, conflicting writes, validation, pagination, privacy and authorization. Update README.md, docs/ARCHITECTURE.md, TESTING.md, AI_USAGE.md and phase records with PowerShell checks, results and pending independent review.

### Risks
Prevent stale writes, partial history, deleted data leaks and unintended credential capture. No new dependencies planned. No real seed, Atlas operations, lifecycle workflows, incident UI, commit, push or merge. Undo only Phase 3 changes if needed.

### Verification
Run typecheck, lint, tests, build, both audits and Git checks. Exercise smoke checks on isolated infrastructure. Report actual results including blocked checks. Leave personal verification pending.

## Implementation and decisions

- Added shared/src/incidents.ts and its shared/package.json subpath. Existing Zod 4 handles strict body and query schemas independently of Express. No dependency added.
- Added server/src/modules/incidents/{incident.model,incident.routes,incident.service}.ts and server/src/modules/activities/activity.model.ts. Route handlers own HTTP parsing and status codes. The service owns projection, comparisons, transaction boundaries and event generation.
- Updated server/src/modules/auth/auth.routes.ts to mount behind the existing session, CSRF and role checks. Updated server/src/middleware.ts for incident-specific structured errors. Existing account responses keep their original format.
- Added server/tests/incidents.test.ts. CodeZero prepared the tests, modules, README, architecture, testing guide, AI contribution summary, development log, phase records and screenshots directory.
- The concurrency challenge is capturing the correct previous values on retries. Every retry reads a fresh snapshot and repeats the revision check. The unique index prevents duplicate events. The transaction prevents missing events. An explicit editable field list prevents request bodies from becoming update operators.
- Deletion is a revision, so retaining the row preserves references. See [API and indexes](../ARCHITECTURE.md) and [manual check](../TESTING.md). Assignment transitions, status changes, search, dashboard, incident seeds and UI are deferred.

## Verification record

The first typecheck failed with TS2345 because Express inferred a broader
parameter type on the role-protected DELETE route. The handler now checks
that the ID is a string before passing it to the service. The existing
ObjectId validator and administrator check remain in place.

After the fix, `npm.cmd run typecheck` and `npm.cmd run lint` passed.
`npm.cmd test` passed 56 tests in six files, up from 43 tests.
The developer confirmed that the production build, full and production-only
npm audits, isolated smoke checks and independent verification all passed.

<details>
<summary>Corrective prompt · DELETE route typecheck</summary>

```text
fix this
> @incidentflow/server@0.0.0 typecheck
> tsc --noEmit -p tsconfig.check.json

src/modules/incidents/incident.routes.ts:49:26 - error TS2345: Argument of type 'string | string[] | undefined' is not assignable to parameter of type 'string'.
  Type 'undefined' is not assignable to type 'string'.

49     await service.mutate(req.params.id, req.user!.id, { kind: 'delete', input });
                            ~~~~~~~~~~~~~


Found 1 error in src/modules/incidents/incident.routes.ts:49
```

</details>

## Source prompt

<details>
<summary>Original user-provided implementation prompt</summary>

```text
Phase 1, Phase 1.1 and Phase 2 implementation have been
completed.

Proceed to Phase 3: Incident CRUD, Validation and Data
Integrity.

Follow the approved IncidentFlow architecture, existing
implementation conventions and frozen 32-hour development
plan.

Before implementation, inspect the existing repository,
documentation, shared contracts, database infrastructure,
authentication middleware, error handling and tests.

Preserve the completed authentication, authorization,
CSRF protection, account provisioning, transaction
infrastructure and dependency security improvements.

If managed development branches are available, use:

code0/incidentflow-phase-three

Do not automatically commit, push or merge changes.

==================================================
0. PERMANENT DEVELOPMENT DOCUMENTATION REQUIREMENT
==================================================

This requirement applies to Phase 3 and every subsequent
development phase.

Maintain a chronological engineering development record
inside the repository's docs directory.

Create the following structure:

docs/
  ARCHITECTURE.md
  AI_USAGE.md
  TESTING.md
  DEVELOPMENT_LOG.md
  phases/
    README.md
    phase-00-planning.md
    phase-01-infrastructure.md
    phase-01-1-security-remediation.md
    phase-02-authentication.md
    phase-03-incident-crud.md

Create subsequent phase documents as those phases begin.

For every phase, document:

1. Phase name and objective
2. Original user-provided development prompt
3. Approved implementation plan
4. Requirements and acceptance criteria
5. Architecture and design decisions
6. Files created and modified
7. Dependencies introduced and their purpose
8. Implementation summary
9. Important business rules
10. Technical challenges encountered
11. Bugs identified and their resolutions
12. Commands executed
13. Actual automated test results
14. Manual verification instructions
15. Independent verification status
16. Security considerations
17. Known limitations
18. AI assistance and contribution
19. Decisions requiring developer understanding
20. Related Git commits, when available
21. Final phase status

IMPORTANT PROMPT DOCUMENTATION RULES:

Preserve the original user-provided implementation prompt
for each phase, including this entire Phase 3 prompt, in
a clearly labelled collapsible Markdown section.

Use a suitable Markdown code fence and preserve the
original wording and structure wherever available.

Record subsequent corrective prompts separately when
they materially affect the implementation.

Never include:

- Environment variable secret values
- Database credentials or connection strings containing
  credentials
- Session cookies or CSRF token values
- Personal passwords
- Private system or agent instructions
- Hidden reasoning or internal agent context
- Unrelated conversation history
- Sensitive local filesystem paths

Redact sensitive information where necessary and explicitly
mark the redaction.

For previously completed phases, inspect existing project
documentation, available development plans, task records,
Git history and accessible user-provided prompts.

Backfill documentation using verifiable evidence.

If an original prompt is unavailable, label it as
"Original prompt unavailable" and provide a clearly marked
summary based on available evidence.

Never reconstruct a prompt and present it as verbatim.

Never invent test results, commit hashes, development
dates or independent verification activities.

Create docs/phases/README.md as the central phase index
with links, objectives and completion status.

Create docs/DEVELOPMENT_LOG.md as a concise chronological
summary linking to individual phase documents.

Include the ongoing documentation convention in the
development log so future phases follow it consistently.

Keep docs/AI_USAGE.md focused on the strongest 3–5
genuine CodeZero-assisted activities required by the
Frigga assessment. Link to detailed phase records instead
of duplicating all content.

Keep the root README concise and link to the documentation
index.

Documentation must evolve alongside implementation.

==================================================
1. PHASE 3 IMPLEMENTATION SCOPE
==================================================

Implement:

- Incident database model
- Activity database model
- Shared incident validation contracts
- Incident creation
- Paginated incident listing
- Individual incident retrieval
- Incident editing
- Admin-only soft deletion
- Revision-based optimistic concurrency
- Atomic incident and activity persistence
- Integration tests
- API documentation

Do not implement the following during this phase:

- Dedicated assignment transition endpoints
- Status transition endpoints
- Incident resolution and reopening workflows
- Activity timeline retrieval endpoint
- Dashboard analytics
- Advanced search and filtering
- Incident demonstration data
- Incident frontend screens

These features belong to subsequent phases.

However, ensure the Phase 3 architecture supports their
addition without requiring major restructuring.

==================================================
2. PROJECT STRUCTURE
==================================================

Follow the existing modular backend architecture.

Suggested organization:

server/src/modules/
  incidents/
    incident.model.ts
    incident.routes.ts
    incident.controller.ts
    incident.service.ts
    incident.dto.ts
  activities/
    activity.model.ts
    activity.service.ts

shared/src/
  incidents.ts
  activities.ts
  pagination.ts

Adapt filenames and organization to existing conventions.

Keep business logic in services.

Keep controllers focused on HTTP concerns.

Keep database models backend-only.

Keep shared DTOs, enums and validation contracts independent
of Express and Mongoose.

Avoid unnecessary abstractions, generic repository layers
or premature framework development.

Maintain strict TypeScript typing.

==================================================
3. INCIDENT DATABASE MODEL
==================================================

Implement the approved Mongoose Incident schema.

Fields:

_id
title
description
affectedService
severity
status
reporter
assignee
resolutionNote
resolvedAt
deletedAt
deletedBy
revision
createdAt
updatedAt

Requirements:

title:
- Required
- Trimmed
- 5–150 characters

description:
- Required
- Trimmed
- 10–5000 characters

affectedService:
- Required
- Use the approved shared service enum
- If the approved enum is incomplete, define a small
  documented set appropriate to the existing architecture,
  including PAYMENTS and API

severity:
- SEV1
- SEV2
- SEV3
- SEV4

status:
- OPEN
- INVESTIGATING
- RESOLVED

reporter:
- Required User ObjectId reference
- Immutable
- Derived exclusively from authenticated user identity

assignee:
- Optional User ObjectId reference
- Default null
- Must reference an existing active user when supplied

resolutionNote:
- Nullable
- Default null

resolvedAt:
- Nullable
- Default null

deletedAt:
- Nullable
- Default null

deletedBy:
- Nullable User ObjectId reference
- Default null

revision:
- Positive integer
- Initial value 1
- Increment exactly once per successful mutation
- Prevent independent version counters from conflicting
  with the application revision strategy

createdAt and updatedAt:
- Server-generated timestamps

New incidents must always begin with:

status = OPEN
revision = 1
resolvedAt = null
resolutionNote = null
deletedAt = null
deletedBy = null

Reject client attempts to override protected fields.

==================================================
4. DATABASE INDEXES
==================================================

Create indexes that support actual application queries.

Consider:

- deletedAt, createdAt, _id
- deletedAt, status, createdAt, _id
- deletedAt, severity, createdAt, _id
- Relevant indexes required by the approved architecture

Use deterministic ordering.

Avoid redundant or speculative indexes.

Explain each index and its intended query pattern.

Prepare for future search functionality without implementing
unnecessary search infrastructure in this phase.

Verify that required collections and unique indexes exist
before transactional mutations depend on them.

==================================================
5. ACTIVITY DATABASE MODEL
==================================================

Create the separate Activity collection now so the first
incident mutation is covered by atomic history.

Fields:

- _id
- incidentId
- actorId
- action
- changes
- note
- incidentRevision
- createdAt

Follow the approved deterministic activity event design.

Implement at least:

INCIDENT_CREATED
INCIDENT_UPDATED
INCIDENT_DELETED

Ensure the schema accommodates the future assignment,
investigation, resolution and reopening event types
defined in the approved plan.

Represent changes as a structured array containing:

- field
- previousValue
- newValue

Use bounded and appropriately typed representations.

Only explicitly permitted incident fields may appear
in activity records.

Never include:

- Password hashes
- Authentication tokens
- Session information
- Unrelated user properties
- Raw API request bodies

Create a unique compound index on:

incidentId + incidentRevision

Each successful incident revision must have exactly one
corresponding activity.

Multiple field changes in one request must generate a
single activity containing all changed fields.

Do not expose public activity creation, editing or
deletion endpoints.

==================================================
6. SHARED VALIDATION CONTRACTS
==================================================

Use the existing shared workspace and Zod 4 conventions.

Create reusable schemas and TypeScript types for:

- Incident severity
- Incident status
- Affected service
- MongoDB ObjectId
- Incident creation
- Incident editing
- Expected revision
- Incident deletion query
- Incident listing query
- Incident response DTO
- Paginated incident response
- Activity event types
- Structured activity changes

Validation rules:

- ObjectId must be exactly 24 hexadecimal characters.
- Expected revision must be a positive integer.
- Reject unknown fields.
- Reject protected field modification attempts.
- Reject empty PATCH requests.
- Reject malformed arrays and nested query objects.
- Reject client-provided database operators.
- Reject invalid pagination values.
- Reject inactive or nonexistent assignees.
- Reject null values for required fields.

Normalize strings consistently before comparing changes.

Do not silently discard unexpected fields.

The API must remain authoritative even when frontend
validation is introduced later.

==================================================
7. API ENDPOINTS
==================================================

Use the existing /api/v1 base path.

All incident endpoints require authentication.

All state-changing endpoints require existing CSRF
and origin protection.

Reuse the existing authentication and authorization
middleware.

A. CREATE INCIDENT

POST /api/v1/incidents

Access:
- ADMIN
- MEMBER

Example request:

{
  "title": "Payment API returning HTTP 500",
  "description": "Customers cannot complete checkout.",
  "affectedService": "PAYMENTS",
  "severity": "SEV1",
  "assigneeId": null
}

Allowed fields:

title
description
affectedService
severity
assigneeId

The server determines reporter, initial status, timestamps,
revision and all protected fields.

Validate that an assigned user exists and is active.

Create the incident and creation activity atomically.

Return HTTP 201 with the public Incident DTO.

B. LIST INCIDENTS

GET /api/v1/incidents

Access:
- ADMIN
- MEMBER

Implement basic pagination:

page:
- Default 1
- Positive integer

limit:
- Default 20
- Minimum 1
- Maximum 50

Sort by:

createdAt descending
_id descending

Always exclude soft-deleted incidents.

Return:

{
  "data": [],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 0,
    "totalPages": 0,
    "hasNext": false,
    "hasPrevious": false
  }
}

Ensure total counts use the same query constraints
as returned records.

Return an empty array for valid pages without results.

Keep the implementation extensible for Phase 6 search,
status and severity filters.

C. GET INCIDENT DETAILS

GET /api/v1/incidents/:id

Access:
- ADMIN
- MEMBER

Return HTTP 200 with the public Incident DTO.

Include safe reporter and assignee summaries.

Do not leak private user information.

Return:

400 for malformed ObjectId.
404 for missing or soft-deleted incidents.

D. EDIT INCIDENT

PATCH /api/v1/incidents/:id

Access:
- ADMIN
- MEMBER

Example request:

{
  "expectedRevision": 1,
  "severity": "SEV2",
  "affectedService": "API"
}

Allow only:

- title
- description
- affectedService
- severity
- expectedRevision

Reject modification attempts involving:

- reporter
- assignee
- status
- resolutionNote
- resolvedAt
- deletedAt
- deletedBy
- revision
- createdAt
- updatedAt

Assignment and status changes belong to separate
Phase 4 endpoints.

Reject editing resolved incidents according to the
approved architecture.

Detect no-op changes after normalization.

Increment the revision exactly once.

Persist the corresponding activity within the same
transaction.

Return HTTP 200 with the updated Incident DTO.

E. SOFT DELETE INCIDENT

DELETE /api/v1/incidents/:id?expectedRevision=2

Access:
- ADMIN only

Enforce authorization in backend middleware.

Require expectedRevision in the query string.

Set:

deletedAt = server timestamp
deletedBy = authenticated administrator ID

Increment the revision exactly once.

Create the deletion activity atomically.

Do not physically remove incident or activity records.

Return HTTP 204 with an empty response.

Deleted incidents must become unavailable through all
normal application endpoints, including for administrators.

A member attempting deletion must receive HTTP 403.

Repeated deletion should return HTTP 404 without
creating another activity.

==================================================
8. RESPONSE DTOs AND DATA PROTECTION
==================================================

Return explicit public DTOs.

The Incident response should contain:

- id
- title
- description
- affectedService
- severity
- status
- reporter
- assignee
- resolutionNote
- resolvedAt
- revision
- createdAt
- updatedAt

Use existing UserSummary contracts for referenced users.

Serialize IDs as strings and dates as ISO timestamps.

Do not expose internal database metadata, password hashes,
session identifiers or unrelated personal information.

Preserve historical references to deactivated users.

Avoid unnecessary per-incident database queries when
resolving reporter and assignee summaries.

==================================================
9. OPTIMISTIC CONCURRENCY CONTROL
==================================================

Implement revision-based concurrency protection from
the first incident update.

Every existing incident mutation must require
expectedRevision.

Use atomic conditional updates that include:

- Incident ID
- Expected revision
- deletedAt = null
- Relevant business state conditions

Use explicit validated update fields.

Increment revision using an atomic operation.

Do not depend on an unprotected read followed by
an unconditional save.

When a conditional update cannot be completed,
distinguish between:

- Missing incident
- Deleted incident
- Invalid business state
- Stale revision

Return HTTP 409 REVISION_CONFLICT when another user
has modified the same incident.

Include the current revision when appropriate.

Example:

{
  "error": {
    "code": "REVISION_CONFLICT",
    "message": "This incident was updated by another user.",
    "currentRevision": 3
  },
  "requestId": "generated-request-id"
}

Ensure two simultaneous updates based on the same
revision cannot both succeed.

Rejected mutations must not increment the revision or
create activity records.

==================================================
10. MONGODB TRANSACTIONS
==================================================

Reuse the existing transaction-capable MongoDB
infrastructure.

The following operations must be atomic:

- Incident creation and creation activity
- Incident editing and update activity
- Incident deletion and deletion activity

Use the same MongoDB session for every database operation
participating in the transaction.

Follow Mongoose and MongoDB transaction conventions.

Ensure previous values used in activities correspond
to the actual revision being changed.

Handle driver transaction retries correctly.

Keep transaction callbacks free from external side effects.

Do not use Promise.all for parallel operations within
the same transaction.

If activity persistence fails, roll back the entire
incident mutation.

Ensure no partial incident changes survive a failed
transaction.

Maintain predictable behavior under concurrent updates
and transaction retries.

==================================================
11. ERROR HANDLING
==================================================

Reuse the existing centralized error infrastructure.

Follow the approved API error contract.

Expected behavior:

400 INVALID_ID
401 UNAUTHENTICATED
403 FORBIDDEN
404 INCIDENT_NOT_FOUND
409 REVISION_CONFLICT
409 INCIDENT_RESOLVED
422 VALIDATION_ERROR
422 EMPTY_PATCH
422 NO_CHANGES
422 INVALID_ASSIGNEE
500 INTERNAL_ERROR

Maintain existing Phase 2 response compatibility.

If introducing structured error codes requires changes
to existing API contracts, minimize the migration and
update affected tests and documentation.

Include request identifiers.

Never expose raw database errors, stack traces,
connection strings or authentication secrets.

==================================================
12. AUTOMATED TESTING
==================================================

Use existing Vitest, Supertest and MongoMemoryReplSet
test infrastructure.

Create isolated, deterministic test fixtures.

Use authenticated Supertest agents and genuine CSRF
flows for integration tests.

Do not connect automated tests to real Atlas databases.

Cover at minimum:

Incident creation:

- Member creates incident.
- Admin creates incident.
- Initial status is OPEN.
- Initial revision equals 1.
- Reporter comes from authenticated identity.
- Valid assignee accepted.
- Unassigned incident accepted.
- Missing required fields rejected.
- Invalid severity rejected.
- Invalid affected service rejected.
- Inactive assignee rejected.
- Nonexistent assignee rejected.
- Unknown fields rejected.
- Protected fields rejected.

Incident retrieval:

- Retrieve created incident.
- Retrieve paginated incident list.
- Deterministic ordering.
- Empty list behavior.
- Pagination boundary conditions.
- Invalid pagination rejected.
- Invalid MongoDB ID returns 400.
- Missing incident returns 404.
- Deleted incidents excluded.
- Private user fields never exposed.

Incident editing:

- Valid partial updates.
- Multiple field changes in one request.
- Revision increments exactly once.
- Missing revision rejected.
- Stale revision returns 409.
- Empty PATCH rejected.
- Normalized no-op update rejected.
- Editing resolved incident rejected.
- Protected field modification rejected.

Incident deletion:

- Admin can soft-delete.
- Member receives 403.
- Database record remains after deletion.
- deletedAt and deletedBy are correct.
- Deleted incident cannot be retrieved.
- Deleted incident cannot be edited.
- Repeated deletion rejected.
- Stale deletion revision rejected.

Authorization and security:

- Unauthenticated access rejected.
- Missing CSRF rejected.
- Invalid CSRF rejected.
- Invalid request origin rejected.
- Inactive user cannot access incident operations.
- Role changes are respected.
- Unsupported query objects rejected.

Activity history:

- Creation generates one activity.
- Editing generates one activity.
- Multiple changes generate one activity.
- Deletion generates one activity.
- Actor and revision are correct.
- Previous and new values are correct.
- Failed operations create no activity.
- Duplicate activity revisions are prevented.

Transaction integrity:

- Forced activity creation failure rolls back creation.
- Forced activity failure rolls back editing.
- Failed deletion activity rolls back deletion.
- No partial database changes remain.

Concurrency:

- Two users load the same incident revision.
- Both simultaneously submit different updates.
- Exactly one mutation succeeds.
- The other receives HTTP 409.
- Only one additional activity exists.
- Final database revision is correct.

Use real database transactions for integrity and
concurrency tests.

Do not mock away the behavior being verified.

Preserve all existing Phase 1 and Phase 2 tests.

Do not reduce test coverage or weaken existing assertions.

==================================================
13. DOCUMENTATION AND MANUAL VERIFICATION
==================================================

Update:

README.md
docs/ARCHITECTURE.md
docs/TESTING.md
docs/AI_USAGE.md
docs/DEVELOPMENT_LOG.md
docs/phases/README.md
docs/phases/phase-03-incident-crud.md

Document:

- Incident data model
- Relationships between users, incidents and activities
- Database indexes and their purpose
- API requests and response examples
- Validation rules
- Authorization matrix
- Soft deletion behavior
- Optimistic concurrency strategy
- Transaction boundaries
- Activity generation rules
- Error response conventions
- Actual automated test results
- Known limitations

Provide a PowerShell-compatible manual verification
workflow using the existing development authentication
system.

The workflow must demonstrate:

1. Retrieve CSRF token.
2. Login as a member.
3. Create an incident.
4. Retrieve the incident.
5. List incidents.
6. Edit using the current revision.
7. Submit an intentionally stale revision.
8. Verify that HTTP 409 is returned.
9. Attempt deletion as a member.
10. Verify that HTTP 403 is returned.
11. Login as an administrator.
12. Delete the incident using its current revision.
13. Verify that retrieval returns HTTP 404.
14. Verify that the deleted record remains in MongoDB.
15. Verify the corresponding activity records.

Do not execute manual testing against my actual
development database.

Leave personal verification status pending until I
complete these checks.

Document the exact development prompt and any subsequent
corrective prompts as required in Section 0.

==================================================
14. VERIFICATION COMMANDS
==================================================

Execute:

npm.cmd run typecheck
npm.cmd run lint
npm.cmd test
npm.cmd run build
npm.cmd audit
npm.cmd audit --omit=dev
git diff --check

Run relevant isolated smoke checks.

Verify:

- All pre-existing automated tests continue passing.
- All new incident tests pass.
- Existing authentication remains functional.
- Existing account provisioning behavior is preserved.
- Health endpoint remains accessible.
- Frontend and SPA fallback remain functional.
- Database transactions remain operational.
- No dependency security regressions.
- No credentials or secrets are introduced into Git.
- No unintended files are modified.

Avoid new dependencies unless genuinely necessary.

Do not modify my .env file.

Do not seed, modify or delete data in my actual Atlas
development or verification databases.

==================================================
15. IMPLEMENTATION CONSTRAINTS
==================================================

Preserve the approved architecture.

Use existing dependencies and conventions.

Maintain strict TypeScript typing.

Avoid unnecessary abstractions.

Do not introduce microservices, queues, caching systems,
WebSockets or unrelated infrastructure.

Do not disable validation, security middleware, lint rules
or test assertions to make checks pass.

Do not use npm audit fix --force.

Do not suppress security warnings.

Do not modify unrelated generated agent hooks or
extension files.

Keep changes focused and reviewable.

==================================================
16. COMPLETION REPORT
==================================================

After implementation, provide:

A. Implementation summary.

B. Files created and modified.

C. Final directory structure for incident and activity
modules.

D. API endpoint summary with response codes.

E. Database schema and index explanation.

F. Explanation of optimistic concurrency and transaction
handling.

G. Actual automated test results, including the previous
and current test counts.

H. Security audit results.

I. Issues encountered and resolutions.

J. Documentation created for each development phase.

K. Confirmation that the original Phase 3 prompt has
been preserved in the phase documentation.

L. Manual verification instructions.

M. Remaining limitations and pending work.

N. Important interview questions and concise answers.

O. Recommended conventional Git commit messages.

P. Assessment of Phase 3 acceptance criteria.

Clearly distinguish implemented functionality,
automated verification, independent user verification
and pending work.

Begin Phase 3 implementation.

If CodeZero's workflow requires an execution plan,
provide a concise Phase 3 plan for approval without
redesigning the approved architecture.

Do not proceed to Phase 4.
Do not automatically commit, push or merge.


this is the expected documentation struct i am expecting

docs/
├── README.md                 # Optional documentation index
├── ARCHITECTURE.md
├── AI_USAGE.md
├── TESTING.md
├── DEVELOPMENT_LOG.md
│
├── phases/
│   ├── README.md
│   ├── phase-00-planning.md
│   ├── phase-01-infrastructure.md
│   ├── phase-01-1-security-remediation.md
│   ├── phase-02-authentication.md
│   ├── phase-03-incident-crud.md
│   ├── phase-04-incident-lifecycle.md
│   ├── phase-05-frontend.md
│   ├── phase-06-dashboard.md
│   ├── phase-07-testing.md
│   ├── phase-08-deployment.md
│   └── phase-09-final-verification.md
│
└── screenshots/
```

</details>
