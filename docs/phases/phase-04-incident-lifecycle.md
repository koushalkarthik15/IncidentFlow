# Phase 4 · Incident lifecycle, assignment, activity timeline and demo data

**Objective** — Complete the backend lifecycle with one history event per successful revision. The approved run selected main. **Status — Complete.**

## Approved execution plan

### Context
Extend Phase 3 commit 21cd9b7 and the recorded 56-test baseline. Preserve auth, CSRF, CRUD, the unique activity revision index and all development database protections.

### Approach
1. Start docs/phases/phase-04-incident-lifecycle.md with the complete original prompt and approved plan. Record the developer's Phase 2 authentication confirmation, retain Phase 3 evidence and link the phase index and development log.
2. Extend shared/src/incidents.ts, server/src/modules/incidents and activities. Add three services, strict assignment and status PATCH contracts and a paginated activities GET. Centralize transition and note rules. Write ASSIGNMENT_CHANGED and normalize legacy INCIDENT_ASSIGNED on read. Reuse conditional transactions, one complete event per revision, live roles and batched actor summaries.
3. Extend server/src/scripts/seed.ts and existing user provisioning guards. Generate 24 deterministic fixtures with eight per status, five services, varied durations and repeated reopenings. Use one reference clock, preserve timestamps, validate fixture identity and transact per incident and history. Skip existing fixtures including edited and soft-deleted ones.
4. Extend server/tests with real isolated login, rollback, competing writes, timeline privacy, fixture integrity, interruption and rerun checks. Update README.md, docs/ARCHITECTURE.md, TESTING.md, AI_USAGE.md, DEVELOPMENT_LOG.md and phase records with Mermaid, PowerShell, verified results and pending independent review.

### Risks
Preserve previous resolutions, avoid stale writes and refuse ambiguous fixture collisions. No real seed or Atlas access, .env changes, frontend, dashboard, new dependencies, Phase 5, commit, push or merge. Undo only Phase 4 edits if necessary.

### Verification
Run strict typecheck, lint, all tests, production build, both audits, isolated smoke and Git checks. Confirm one winner per revision, full rollback on history failure and no duplicates or overwritten data on reruns. Report blocked checks separately.

## Implementation record

### Scope and decisions

CodeZero extended shared/src/incidents.ts, incident.routes.ts and incident.service.ts and added lifecycle.ts. PATCH assignee and status separate intent from general edits. GET activities batches actor summaries and pages newest revision first. Both roles use the existing session, active-user and CSRF checks. The existing models consume shared enum options. New events use ASSIGNMENT_CHANGED. Old INCIDENT_ASSIGNED documents are normalized at the DTO boundary without migration.

Transactions enforce consistency across incident and activity collections. The revision predicate also protects the engineer's original view against a later stale request. Retry callbacks rebuild changes from current state. Reopening clears current resolution fields but retains both old values in history, so the most recent resolution remains distinguishable. See the [transition diagram and API examples](../ARCHITECTURE.md#lifecycle).

### Provisioning and security

The developer-only scripts incident-fixtures.ts and seed-development.ts extend seed.ts and reuse users/provision.ts. The original account and database guards apply before fixture processing. No new packages. CodeZero's security review identified that existing accounts could be inactive. A transactional check now refuses a missing fixture with an inactive assignee. Reruns skip matching creation markers even after soft deletion. An interrupted run can retain earlier complete fixtures.

### Evidence and review

CodeZero added lifecycle and competing-write coverage in server/tests/incidents.test.ts and isolated fixture replay and retry checks in server/tests/demo-fixtures.test.ts. README.md, the phase index, development log, architecture, testing and AI usage records were updated. The Phase 2 record reflects the developer's authentication confirmation and Phase 3 retains its prior evidence. No Phase 4 commit recorded. Manual instructions are in the [testing guide](../TESTING.md#phase-4-manual-lifecycle-verification). No UI or dashboard was added. Keep secrets out of notes because active team members can read the history.

Verification stopped at the first failed check. The previous baseline was 56 tests.
Both `npm.cmd run typecheck` and `npm.cmd run lint` passed. `npm.cmd test` ran
75 tests across seven files. 74 passed. The interrupted fixture test at
`server/tests/demo-fixtures.test.ts:134` expected MongoDB validation code 121
but received a Mongoose StrictModeError for `__v`. The test did not reach
its recovery assertions.

<details>
<summary>Corrective prompt for interrupted fixture recovery</summary>

```text
diagnose and fix it  FAIL  tests/demo-fixtures.test.ts > rolls back an interrupted fixture and resumes at the missing record
AssertionError: expected StrictModeError: Field `__v` is not in sc… { …(2) } to match object { code: 121 }
[Redacted remaining terminal output containing private local paths]
```
</details>

The embedded change schema in `server/src/modules/activities/activity.model.ts`
retained the default version key. During rollback Mongoose tried to restore
`__v` on a strict subdocument, masking the database rejection. Disabling
the embedded version key matches the parent schema and keeps strict validation.
The unchanged test now observes code 121, checks rollback and resumes seeding.
`npm.cmd test` passed all 75 tests across seven files. Both
`npm.cmd run typecheck` and `npm.cmd run lint` passed again.
`git diff --check` passed with line-ending warnings. CodeZero has no recorded Phase 4 results for the production build, dependency audits or smoke checks.

## Independent manual verification and closure

Phase 4 is complete. The developer independently confirmed creation, assignment, reassignment, unassignment, investigation, resolution, reopening and second resolution. History preserved earlier resolution information and consecutive revisions 1–9. Rejected actions left history unchanged. Editing a resolved incident, submitting a stale revision and requesting an invalid transition each returned HTTP 409. Administrator soft deletion succeeded and deleted history returned HTTP 404. See the [manual results](../TESTING.md#phase-4-manual-lifecycle-verification).

<details>
<summary>Complete original Phase 4 development prompt</summary>

```text
Phase 1, Phase 1.1, Phase 2 and Phase 3 implementation
have been completed.

I have independently verified the Phase 2 manual
authentication workflow.

Proceed to Phase 4: Incident Lifecycle, Assignment,
Activity Timeline and Realistic Demo Data.

Follow the previously approved IncidentFlow architecture,
existing implementation conventions, frozen development
scope and documentation requirements.

Before implementation, inspect the current repository,
including:

- Existing phase documentation
- Shared incident contracts
- Incident model
- Activity model
- Incident routes and services
- Transaction implementation
- Optimistic concurrency implementation
- Authentication and authorization middleware
- Account provisioning implementation
- Existing automated tests
- Environment configuration

Preserve the completed implementation.

If managed development branches are available, use:

code0/incidentflow-phase-four

Do not automatically commit, push or merge changes.

==================================================
0. PERMANENT DOCUMENTATION REQUIREMENTS
==================================================

Continue the development documentation convention
established during Phase 3.

Create:

docs/phases/phase-04-incident-lifecycle.md

Update:

docs/phases/README.md
docs/DEVELOPMENT_LOG.md
docs/ARCHITECTURE.md
docs/TESTING.md
docs/AI_USAGE.md
README.md

Preserve the COMPLETE original Phase 4 user-provided
development prompt inside a collapsible Markdown section
in the Phase 4 document.

Preserve subsequent corrective prompts separately when
they materially affect development.

Document:

- Development objective
- Original prompt
- Approved implementation plan
- Architecture decisions
- Files created and modified
- Business rules
- API contracts
- Technical challenges
- Bugs encountered and resolutions
- Commands executed
- Actual automated verification results
- Manual verification instructions
- Independent verification status
- Security considerations
- Known limitations
- AI contribution
- Important interview concepts
- Related commits when available
- Final phase status

Update Phase 2 documentation to reflect my confirmation
that I completed manual authentication verification.

Do not claim individual manual checks that I have not
explicitly confirmed.

For Phase 3, preserve existing evidence and distinguish
implementation completion from any outstanding independent
manual verification.

Do not fabricate verification results, Git commit hashes,
dates or development history.

Do not include credentials, environment secrets, MongoDB
connection strings containing credentials, session cookies,
CSRF token values, private instructions or unrelated
conversation history.

Keep the main README concise.

Keep AI_USAGE.md focused on the strongest 3–5 genuine
CodeZero-assisted development activities required by
the Frigga Cloud assessment.

==================================================
1. PHASE 4 IMPLEMENTATION SCOPE
==================================================

Implement:

- Incident assignment
- Incident reassignment
- Incident unassignment
- Investigation workflow
- Direct incident resolution
- Resolution after investigation
- Reopening resolved incidents
- Resolution notes
- Reopening reasons
- Automatic lifecycle activity recording
- Paginated activity timeline retrieval
- Concurrency protection for lifecycle operations
- Realistic development incident seed data
- Comprehensive integration tests
- Updated technical documentation

Do not implement:

- Frontend incident screens
- Dashboard analytics
- Advanced search and filters
- Notifications
- Email integration
- WebSockets
- SLA management
- User management interfaces
- Public registration
- File attachments
- Additional incident statuses
- General-purpose comments or discussion threads

These belong to later phases or future enhancements.

Keep Phase 4 focused on completing the incident
management backend.

==================================================
2. REVIEW EXISTING CONTRACTS AND MODELS
==================================================

Inspect the current shared/src/incidents.ts and associated
Mongoose models before modifying them.

The current affectedService enum contains:

- PAYMENTS
- API

The approved demonstration dataset requires at least
five affected services.

Extend the existing enum consistently.

Recommended service values:

- PAYMENTS
- API
- AUTHENTICATION
- DATABASE
- NOTIFICATIONS

Preserve existing enum values and compatibility with
previously created incidents.

Use the same shared enum across:

- API request validation
- Mongoose models
- Response DTOs
- Tests
- Development seed data
- Future frontend integration

The current activity enum includes INCIDENT_ASSIGNED,
while the approved architecture specifies
ASSIGNMENT_CHANGED.

Reconcile this discrepancy deliberately.

Prefer a consistent event type representing assignment,
reassignment and unassignment.

Preserve compatibility with existing stored data and
avoid destructive migrations.

Document the final decision.

Do not introduce duplicate competing representations
of the same business concept.

==================================================
3. INCIDENT LIFECYCLE BUSINESS RULES
==================================================

Use exactly these statuses:

OPEN
INVESTIGATING
RESOLVED

Implement the following transition matrix.

OPEN → INVESTIGATING

Allowed.
No resolution note required.
Generate INVESTIGATION_STARTED activity.

OPEN → RESOLVED

Allowed.
A resolution note is mandatory.
Generate INCIDENT_RESOLVED activity.

INVESTIGATING → RESOLVED

Allowed.
A resolution note is mandatory.
Generate INCIDENT_RESOLVED activity.

RESOLVED → INVESTIGATING

Allowed.
A reopening reason is mandatory.
Generate INCIDENT_REOPENED activity.

RESOLVED → OPEN

Rejected.
HTTP 409 INVALID_TRANSITION.

INVESTIGATING → OPEN

Rejected.
HTTP 409 INVALID_TRANSITION.

Any status → Same status

Rejected.
HTTP 409 INVALID_TRANSITION.

Keep transition rules centralized in a reusable,
testable business function or service.

Do not scatter lifecycle decisions across controllers,
routes and database models.

Do not introduce a state-machine library unless an
actual technical requirement justifies one.

==================================================
4. ASSIGNMENT API
==================================================

Implement:

PATCH /api/v1/incidents/:id/assignee

Access:

- Authenticated ADMIN
- Authenticated MEMBER

Use existing authentication, CSRF, origin validation
and active-account middleware.

Example assignment request:

{
  "expectedRevision": 1,
  "assigneeId": "507f1f77bcf86cd799439011"
}

Example unassignment request:

{
  "expectedRevision": 2,
  "assigneeId": null
}

Rules:

- expectedRevision is mandatory.
- assigneeId is mandatory but nullable.
- Assignee must be an existing active user.
- Reject malformed ObjectIds.
- Reject nonexistent users.
- Reject inactive users.
- Allow self-assignment.
- Allow reassignment to another active engineer.
- Allow unassignment using null.
- Allow reassignment when a previous assignee has
  subsequently been deactivated.
- Allow assignment changes only on OPEN and
  INVESTIGATING incidents.
- Reject assignment changes on RESOLVED incidents.
- Reject assigning the current assignee again.
- Reject unassigning an already unassigned incident.
- Reject all unknown request properties.

Every successful operation must:

1. Validate the authenticated actor.
2. Validate the expected revision.
3. Validate the target incident and assignee.
4. Update the assignee atomically.
5. Increment incident revision exactly once.
6. Record exactly one corresponding activity.
7. Return the updated safe Incident DTO.

Record previous and new assignee identifiers in the
activity changes.

Assignment changes must not automatically change status
or severity.

Return HTTP 200 on success.

==================================================
5. STATUS TRANSITION API
==================================================

Implement:

PATCH /api/v1/incidents/:id/status

Access:

- Authenticated ADMIN
- Authenticated MEMBER

Example investigation request:

{
  "expectedRevision": 2,
  "status": "INVESTIGATING"
}

Example resolution request:

{
  "expectedRevision": 3,
  "status": "RESOLVED",
  "note": "Rolled back the failed payment deployment and verified successful checkout."
}

Example reopening request:

{
  "expectedRevision": 4,
  "status": "INVESTIGATING",
  "note": "The payment failure reappeared during peak traffic."
}

Validate the transition against the current persisted
incident status.

The server determines the operation using the current
status and requested target status.

Do not trust client-supplied previous status.

Reject client-supplied timestamps, reporter identity,
revision overrides and unrelated incident fields.

Keep the request structure consistent with the approved
API contract.

==================================================
6. RESOLUTION AND REOPENING
==================================================

When resolving an incident:

- Require a trimmed resolution note.
- Minimum note length: 5 characters.
- Maximum note length: 2000 characters.
- Set status to RESOLVED.
- Set resolutionNote to the validated note.
- Set resolvedAt using the server-generated timestamp.
- Preserve assignee and reporter.
- Increment revision exactly once.
- Generate INCIDENT_RESOLVED activity.

The activity must preserve the relevant status,
resolution timestamp and resolution note changes.

When reopening an incident:

- Require a trimmed reopening reason.
- Minimum reason length: 5 characters.
- Maximum reason length: 1000 characters.
- Change status to INVESTIGATING.
- Preserve previous resolution details in history.
- Clear current resolutionNote.
- Clear current resolvedAt.
- Preserve reporter and assignee.
- Increment revision exactly once.
- Generate INCIDENT_REOPENED activity.
- Record the reopening reason in the activity note.

An incident must support multiple resolution and
reopening cycles without losing earlier history.

When an incident is resolved again, resolvedAt must
represent its latest resolution.

Preserve the approved future dashboard metric definition:

Resolution duration is calculated from original creation
to the latest resolution for currently resolved incidents.

Do not implement dashboard aggregations in this phase.

==================================================
7. ACTIVITY TIMELINE API
==================================================

Implement:

GET /api/v1/incidents/:id/activities

Access:

- Authenticated ADMIN
- Authenticated MEMBER

Use existing authentication and active-user checks.

Support:

page:
- Default 1
- Positive integer

limit:
- Default 20
- Minimum 1
- Maximum 50

Use consistent pagination metadata matching the existing
incident list API.

Return activities ordered by incidentRevision descending,
with deterministic ordering.

Use the existing unique compound index where appropriate.

Example response:

{
  "data": [
    {
      "id": "activity-id",
      "incidentId": "incident-id",
      "actor": {
        "id": "user-id",
        "name": "Daniel Kim",
        "role": "MEMBER",
        "isActive": true
      },
      "action": "INCIDENT_RESOLVED",
      "changes": [
        {
          "field": "status",
          "previousValue": "INVESTIGATING",
          "newValue": "RESOLVED"
        }
      ],
      "note": "Rolled back the failed deployment.",
      "incidentRevision": 4,
      "createdAt": "2026-12-01T12:30:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 1,
    "totalPages": 1,
    "hasNext": false,
    "hasPrevious": false
  }
}

Return complete changes for actual events.

Requirements:

- Return explicit safe activity DTOs.
- Return safe UserSummary information for each actor.
- Exclude emails, password hashes and session metadata.
- Preserve historical references to inactive users.
- Avoid unnecessary per-activity database queries.
- Return 400 for malformed incident identifiers.
- Return 404 for nonexistent incidents.
- Return 404 for soft-deleted incidents.
- Do not expose deleted incident histories through
  normal application endpoints, including to admins.
- Return an empty array for valid pages beyond results.
- Reject unsupported query properties.

Do not implement public activity creation, modification
or deletion endpoints.

Activities are generated exclusively by successful
server-side business operations.

==================================================
8. ACTIVITY DATA INTEGRITY
==================================================

Use the existing Activity model and unique compound index
on incidentId and incidentRevision.

Ensure all supported operations generate deterministic
activity events.

Creation:
INCIDENT_CREATED

General editing:
INCIDENT_UPDATED

Assignment changes:
ASSIGNMENT_CHANGED, or the documented compatible
equivalent selected during contract reconciliation.

Investigation:
INVESTIGATION_STARTED

Resolution:
INCIDENT_RESOLVED

Reopening:
INCIDENT_REOPENED

Deletion:
INCIDENT_DELETED

Every successful incident revision must correspond
to exactly one activity.

For multiple field changes caused by one operation,
create one activity containing all relevant changes.

Examples:

- Assignment includes previous and new assignee IDs.
- Investigation includes previous and new status.
- Resolution includes status, resolvedAt and resolutionNote.
- Reopening preserves previous resolution details and
  records their removal alongside the reopening reason.

Represent dates consistently as ISO timestamps in
activity DTOs.

Do not store raw database documents or arbitrary
request payloads in activities.

Do not introduce duplicate activity records.

Do not generate activities for rejected operations.

Preserve all Phase 3 activity behavior.

==================================================
9. OPTIMISTIC CONCURRENCY AND TRANSACTIONS
==================================================

Extend the existing Phase 3 transaction and conditional
mutation implementation.

Avoid creating a second independent concurrency mechanism.

Every assignment and lifecycle mutation must require
expectedRevision.

All incident mutations must:

- Match the expected revision atomically.
- Exclude soft-deleted records.
- Respect current business state.
- Increment revision exactly once.
- Persist exactly one activity.
- Use the same MongoDB session for related operations.

Keep incident changes and activity insertion within
the same MongoDB transaction.

Rollback the entire mutation if activity insertion fails.

Use bounded transaction retry behavior provided by
the existing Mongoose infrastructure.

Do not use Promise.all for concurrent database operations
inside a single transaction.

Do not introduce external side effects inside retryable
transaction callbacks.

Handle competing operations correctly.

Examples:

1. Two engineers resolve the same incident simultaneously.

Exactly one succeeds.
The other receives HTTP 409.
Exactly one resolution activity is created.

2. Two engineers assign different users using the
same revision.

Exactly one succeeds.
The other receives HTTP 409.

3. One engineer edits while another resolves.

Only the operation matching the valid revision succeeds.

4. An administrator deletes an incident while another
user performs a lifecycle operation.

The final state must remain internally consistent.
A losing operation must return the appropriate conflict
or not-found response according to the final state.

Preserve historical accuracy under transaction retries.

==================================================
10. ERROR HANDLING
==================================================

Reuse the existing centralized error handling and
response conventions.

Support:

400 INVALID_ID
401 UNAUTHENTICATED
403 FORBIDDEN
404 INCIDENT_NOT_FOUND
409 REVISION_CONFLICT
409 INVALID_TRANSITION
409 INCIDENT_RESOLVED
422 VALIDATION_ERROR
422 NO_CHANGES
422 INVALID_ASSIGNEE
500 INTERNAL_ERROR

Use the existing validation conventions for malformed
assignee identifiers and invalid request bodies.

Where applicable, provide actionable validation messages
for missing resolution notes and reopening reasons.

Include currentRevision in stale revision responses
when appropriate.

Preserve request identifiers.

Never expose raw database errors, stack traces,
credentials, session cookies or authentication secrets.

Every unsuccessful mutation must leave the incident
and its activity history unchanged.

==================================================
11. REALISTIC DEVELOPMENT SEED DATA
==================================================

Extend the existing guarded development seed workflow.

Preserve the existing root command:

npm run seed

Continue provisioning the existing four demonstration
accounts.

Extend the workflow to seed exactly 24 demonstration
incident fixtures on a fresh development database.

Required distribution:

- 8 OPEN
- 8 INVESTIGATING
- 8 RESOLVED

Distribute incidents across all four severity levels.

Use at least five affected services.

Include both assigned and unassigned incidents.

Use realistic engineering incidents such as:

- Payment gateway timeout
- Checkout transaction failures
- API rate limit degradation
- Authentication token refresh failure
- Database connection pool exhaustion
- Slow database queries
- Notification delivery delays
- Email queue backlog
- Deployment-induced API errors
- Intermittent authentication failures
- Payment reconciliation mismatch
- Database replication lag

Create meaningful descriptions, reporter assignments,
engineer assignments, resolution notes and activity
histories.

Avoid repetitive placeholder content, lorem ipsum and
generic titles such as Test Incident 1.

Use realistic timestamps distributed across recent days,
including the current 30-day dashboard reporting period.

Include varied resolution durations.

Include at least two examples that were resolved,
reopened and resolved again.

Include meaningful realistic status progressions.

Do not create timestamps in the future.

Ensure each seeded incident has:

- A valid creation activity.
- Correctly ordered activity timestamps.
- Consecutive revisions starting at 1.
- Exactly one activity per revision.
- Final persisted state matching the last activity.
- Consistent createdAt, updatedAt and resolvedAt values.
- Valid references to demonstration users.

Use deterministic identifiers or another reliable,
documented fixture identity strategy.

Use a consistent reference clock for each seed run.

Ensure Mongoose timestamps do not accidentally overwrite
intentional historical seed timestamps.

Keep fixture generation maintainable and separate from
the ordinary production request path.

Reuse domain validation and lifecycle rules where practical.

==================================================
12. SEED SAFETY AND IDEMPOTENCY
==================================================

Preserve all existing account provisioning protections
and Atlas development compatibility introduced in Phase 2.

Inspect the current seed implementation before changing it.

Retain:

- NODE_ENV=development requirement
- Explicit development seed opt-in
- Existing Atlas opt-in requirements
- Approved Atlas hostname validation
- Exact permitted development database name
- Locally supplied DEMO_PASSWORD
- Production database rejection
- Verification database rejection
- Existing account conflict protections

Never weaken these safeguards.

The extended seed command must be idempotent.

On an empty approved development database:

- Create 4 demo accounts.
- Create 24 demo incidents.
- Create their corresponding activity histories.

On a database where the four accounts already exist:

- Preserve those accounts.
- Create only missing demo incident fixtures and
  their corresponding activities.

On a repeated seed execution:

- Create zero duplicate accounts.
- Create zero duplicate incidents.
- Create zero duplicate activities.
- Preserve existing passwords.
- Preserve modified incident content.
- Preserve changed assignments and statuses.
- Preserve all existing activity history.
- Preserve soft-deleted seeded incidents.
- Never recreate intentionally deleted fixtures.
- Preserve unrelated user-created incidents.

Running the seed command on an existing database must
not force its total incident count to exactly 24.

The number 24 refers to the demonstration fixtures,
not the entire database.

Fail safely when deterministic identifiers collide with
unrelated records.

Use atomic transactions for each incident and its
associated activities.

Handle interrupted seed runs so subsequent executions
can complete safely without corrupting existing data.

Provide a useful seed summary:

Demo accounts created
Demo accounts skipped
Demo incidents created
Demo incidents skipped
Demo activities created

Do not expose credentials or sensitive account details.

IMPORTANT:

Do not execute npm run seed against my actual development
or Atlas database.

Only validate provisioning through isolated automated tests.

I will perform the real development seed operation
independently after reviewing your implementation.

==================================================
13. AUTOMATED TESTING
==================================================

Use the existing Vitest, Supertest and MongoMemoryReplSet
infrastructure.

Maintain isolated test databases, generated credentials
and authenticated request agents.

Preserve all previous tests.

Add meaningful coverage for:

ASSIGNMENT

- Assign active user.
- Assign yourself.
- Reassign to another active user.
- Unassign an assigned incident.
- Reject inactive assignee.
- Reject nonexistent assignee.
- Reject malformed assignee identifier.
- Reject assigning the existing assignee.
- Reject unassigning an unassigned incident.
- Reject assignment on resolved incident.
- Reject missing revision.
- Reject stale revision.
- Reject unsupported request fields.
- Allow reassignment from an inactive previous assignee.

STATUS TRANSITIONS

- OPEN to INVESTIGATING.
- OPEN directly to RESOLVED.
- INVESTIGATING to RESOLVED.
- RESOLVED to INVESTIGATING.
- Reject RESOLVED to OPEN.
- Reject INVESTIGATING to OPEN.
- Reject identical target status.
- Reject invalid status values.
- Reject missing resolution note.
- Reject empty or whitespace-only resolution note.
- Reject oversized resolution note.
- Reject missing reopening reason.
- Reject invalid reopening reason.
- Verify resolvedAt is generated by the server.
- Verify resolution fields are cleared on reopening.
- Verify previous resolution details remain in history.
- Verify multiple resolution and reopening cycles.

ACTIVITY TIMELINE

- Retrieve incident activities.
- Verify deterministic revision ordering.
- Verify pagination metadata.
- Verify empty page behavior.
- Verify safe actor information.
- Verify inactive actor history remains accessible.
- Verify assignment changes contain correct values.
- Verify resolution and reopening details.
- Verify deleted incident history returns 404.
- Verify unknown incident history returns 404.
- Verify failed operations generate no activity.
- Verify no sensitive user fields are returned.

AUTHENTICATION AND AUTHORIZATION

- Unauthenticated lifecycle requests rejected.
- Missing CSRF token rejected.
- Incorrect CSRF token rejected.
- Invalid origin rejected.
- Inactive account rejected.
- Both members and admins can perform valid lifecycle
  operations.

TRANSACTION AND CONCURRENCY

- Simultaneous resolution.
- Simultaneous assignment.
- Concurrent editing and resolution.
- Concurrent reassignment and status modification.
- Concurrent deletion and lifecycle mutation.
- Activity insertion failure rolls back assignment.
- Activity insertion failure rolls back resolution.
- Activity insertion failure rolls back reopening.
- Successful operations increment revisions exactly once.
- Duplicate activity revisions remain impossible.

SEED DATA

- Four demonstration accounts.
- Twenty-four demonstration incident fixtures.
- Eight incidents per status.
- At least five affected services.
- All severity levels represented.
- Valid activity histories.
- Correct historical timestamps.
- Correct reporter and assignee references.
- Valid resolution durations.
- Consecutive activity revisions.
- Repeated seeding creates no duplicates.
- Modified seeded incidents remain unchanged.
- Deleted seeded incidents remain deleted.
- Existing unrelated records remain untouched.
- Interrupted provisioning can be safely retried.
- Existing production and verification seed guards
  remain effective.

Use controlled timestamps where required.

Avoid flaky tests and arbitrary timing delays.

Do not set an artificial test count target.

Report actual test counts and meaningful coverage.

==================================================
14. MANUAL VERIFICATION WORKFLOW
==================================================

Update docs/TESTING.md with a complete, executable
PowerShell manual verification workflow compatible
with the existing application.

Use the configured development origin and existing
session and CSRF behavior.

The workflow should demonstrate:

1. Obtain CSRF token.
2. Login as a member.
3. Retrieve active users.
4. Create an unassigned incident.
5. Assign an engineer.
6. Reassign the incident.
7. Unassign the incident.
8. Assign the incident again.
9. Begin investigation.
10. Resolve with a valid resolution note.
11. Verify resolvedAt and resolutionNote.
12. Attempt editing the resolved incident.
13. Confirm HTTP 409.
14. Reopen with a reason.
15. Verify cleared current resolution information.
16. Resolve the incident again.
17. Retrieve its complete activity timeline.
18. Confirm all historical resolution information.
19. Attempt a stale revision update.
20. Confirm HTTP 409.
21. Verify an invalid transition is rejected.
22. Verify an invalid operation produces no new activity.
23. Login as administrator.
24. Soft-delete the test incident.
25. Verify its activity endpoint returns HTTP 404.

Use returned IDs and revisions dynamically.

Avoid hardcoded database identifiers.

Keep passwords out of command history.

Also document:

- Safe development seed execution.
- Required environment variables.
- Expected output on first and subsequent seed runs.
- How to inspect incidents and activities in Atlas.
- How to verify activity revision integrity.

Do not execute these manual workflows against my actual
development environment.

Leave independent verification pending.

==================================================
15. TECHNICAL DOCUMENTATION
==================================================

Document the completed lifecycle using a Mermaid
state diagram.

Document:

- Allowed and rejected status transitions
- Assignment rules
- Lifecycle validation
- Resolution timestamp behavior
- Reopening behavior
- Activity model and response DTO
- Timeline ordering and pagination
- Transaction boundaries
- Revision conflict handling
- Seed data generation
- Seed idempotency and safety
- Historical timestamp handling
- Relationship between incidents, users and activities

Include example sanitized API requests and responses.

Explain:

- Why lifecycle operations have dedicated endpoints.
- Why activity history is stored separately.
- Why revision checks are necessary alongside transactions.
- Why reopening clears current resolution fields.
- Why previous resolution history must remain available.
- How database transactions prevent partial writes.
- How simultaneous engineer actions are handled.

Document the actual implementation and avoid claiming
features that have not been completed.

==================================================
16. QUALITY AND VERIFICATION
==================================================

Run:

npm.cmd run typecheck
npm.cmd run lint
npm.cmd test
npm.cmd run build
npm.cmd audit
npm.cmd audit --omit=dev
git diff --check

Run applicable isolated smoke checks.

Ensure:

- All previously passing tests remain successful.
- All new lifecycle tests pass.
- No existing authentication regressions.
- No Phase 3 CRUD regressions.
- Existing soft-deletion behavior is preserved.
- Existing transaction guarantees are maintained.
- Production build succeeds.
- Existing health endpoint remains available.
- No unnecessary dependencies are introduced.
- No known dependency security regressions.
- No secrets or credentials are exposed.
- Documentation accurately reflects the implementation.

Do not use npm audit fix --force.

Do not introduce unnecessary dependencies.

Do not weaken type checking, linting, authorization,
validation or test assertions.

Do not replace database integrity tests with mocks.

Do not modify my .env file.

Do not execute seed operations against real development,
verification or production databases.

Do not modify generated extension files or unrelated
workspace configuration.

==================================================
17. COMPLETION REPORT
==================================================

After implementation, provide:

A. Summary of completed functionality.

B. Files created and modified.

C. Final lifecycle transition matrix.

D. API endpoint summary.

E. Assignment and reassignment behavior.

F. Resolution and reopening behavior.

G. Transaction and concurrency implementation.

H. Activity timeline implementation.

I. Demo data distribution and expected seed output.

J. Existing and new automated test counts.

K. Actual verification command results.

L. Security audit results.

M. Bugs encountered and their resolutions.

N. Documentation updates.

O. Confirmation that the original Phase 4 prompt has
been preserved inside the Phase 4 document.

P. Manual verification instructions.

Q. Remaining limitations and pending work.

R. Important technical interview questions with
concise answers.

S. Recommended conventional Git commit messages.

T. Phase 4 acceptance assessment.

Clearly distinguish:

- Implemented functionality
- Automated verification
- Independent manual verification
- Pending work
- Known limitations

Begin Phase 4 implementation now.

If CodeZero requires an execution plan, provide a concise
Phase 4 implementation plan for approval.

Do not redesign the approved architecture.

Do not begin Phase 5.
Do not implement frontend screens yet.
Do not automatically commit, push or merge.
```

</details>
