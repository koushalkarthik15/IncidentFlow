# Phase 6 · Overview dashboard, search and filtering

**Implementation complete.** Independent verification pending. The approved run uses main at Phase 5.1 commit `51f7915`. No Phase 6 commit yet.

## Objective and approved plan

Give engineers a reliable summary of current workload and recent resolutions, then make incidents discoverable through server-side search and filters. The approved sequence covers the summary, indexed search, responsive Overview, URL-based filters and integration verification. The developer requested the optional creation chart after the mandatory features passed automated checks.

## Summary API

Active members and administrators can call `GET /api/v1/dashboard/summary`. The existing session and active-user checks reject anonymous and inactive users with HTTP 401. A successful response uses HTTP 200, the existing no-store policy and a strict `data` object.

| Field | Definition |
| --- | --- |
| activeIncidents | All open and investigating incidents, regardless of age |
| criticalActiveIncidents | Active incidents with severity SEV1 |
| resolvedIncidents | Currently resolved incidents with latest resolution in the reporting window |
| averageResolutionMinutes | Mean elapsed minutes from original creation to latest resolution for the same group |
| generatedAt, windowEnd | Same server UTC instant, captured once per request |
| windowStart | Exactly 30 × 24 hours before windowEnd |

Both endpoints are inclusive. Future resolutions and missing timestamps do not qualify. Reopening moves an incident back into active counts. Resolving again includes all time since creation, including time previously spent resolved. This measures elapsed time, not engineer effort.

## Design and files

CodeZero added the strict Zod contract in `shared/src/dashboard.ts` and exported it from `shared/package.json`. The existing router in `server/src/modules/auth/auth.routes.ts` mounts `server/src/modules/dashboard/dashboard.routes.ts`. Its companion `dashboard.service.ts` matches non-deleted incidents, then uses one conditional MongoDB group and removes the internal group key. A single group computes all four scalar values without returning incident documents to Node. This still examines live incidents. No new index, dependency or persistent analytics store was added.

**Why use null?** Returning zero for excluded records would bias the average. MongoDB ignores null inputs to the average. With no qualifying resolutions the API returns null, while a genuine zero-minute resolution remains numeric. When the group has no documents, the service supplies zero counts and a null average.

## Verification

CodeZero extended `server/tests/incidents.test.ts` with four tests using Supertest and an isolated MongoMemoryReplSet. A fixed reference time includes durations of 30 and 61 minutes at the two boundaries for an expected 45.5-minute average. Fixtures one millisecond outside either boundary, deleted records and a missing resolution date are excluded. Authenticated lifecycle requests cover reopening, resolving again and deletion.

- `npm.cmd run typecheck` and `npm.cmd run lint` passed.
- `npm.cmd test` passed 79 server tests in seven files and 18 client tests in four files.
- Independent verification is pending. In an authenticated development browser, open the summary URL and compare its data against non-deleted incidents using the returned window boundaries. No live database was used for automated checks.

## Activity, search and client integration

The summary uses existing indexes. The separate authenticated `GET /api/v1/dashboard/activity` groups non-deleted creations from midnight UTC 29 days ago through now. Its data array contains 30 chronological date/count pairs, including zeros. Today is partial. This counts incidents once on creation, regardless of later lifecycle events. The chart uses CSS bars, a keyboard slider, daily readout and textual equivalents without an extra library.

In `shared/src/incidents.ts` and the incident model, routes and service, the list accepts an optional trimmed search of 1–100 characters and exact status and severity enums. Example `GET /api/v1/incidents?search=payment&status=OPEN&severity=SEV1&page=1&limit=10`. The API defaults to 20 and the UI to 10. Timeline pagination stays strict. Duplicate and unsupported inputs fail validation.

MongoDB text search indexes title and description. Punctuation including quotes and minus signs becomes whitespace. English stemming, stop words and OR matching apply. Partial words, typo correction and autocomplete are unsupported. The isolated query planner test identified the text index. Search still sorts by creation time and ID descending and can require a separate sort. The existing deletedAt equality prefix supports the default ordered scan. Additional status and severity indexes would consume storage and add write work without measured benefit at this scale.

Under `client/src`, App.tsx restores safe destinations. pages/Dashboard.tsx uses api/dashboard.ts, components/ActivityChart.tsx, components/IncidentTable.tsx and lib/format.ts. The existing black and Geist styles in styles.css adapt metrics from four columns to two or one. pages/List.tsx and components/IncidentFilters.tsx commit URL filters on Enter or after 300 ms. Navigation cancels timers. api/incidents.ts keys lists by committed inputs and passes abort signals. Writes invalidate lists including recent rows. Creation and deletion refresh the chart. Those operations, severity edits and status changes refresh the summary. Logout clears protected caches.

## Final checks

CodeZero extended server/tests/incidents.test.ts and added client/tests/dashboard.test.tsx and filters.test.tsx. The initial 79/18 results above predate search and chart work. After removing the unused chart variable, lint and typecheck passed. The root tests passed 82 server and 27 client tests. The production build succeeded with a 732.25 kB minified chunk warning. CodeZero could not reach the audit endpoint. The developer reported both full and production audits passed locally.

No isolated running target was established for live smoke checks or browser inspection. Automated health and SPA fallback tests passed. Proxy, compiled serving and the [manual checklist](../TESTING.md#phase-6-browser-verification) remain independently unverified.

<details>
<summary>Follow-up requests</summary>

```text
they both passed implement the chart
```

```text
remove it and mark it done
```

</details>

<details>
<summary>Complete original Phase 6 development prompt</summary>

```text
Phase 1 through Phase 5.1 implementation have been completed.

Proceed to Phase 6: Overview Dashboard, Search, Filtering
and Dashboard API Integration.

This is the final major feature development phase of
IncidentFlow.

Preserve the approved application architecture, existing
backend functionality, authentication, transaction
guarantees, incident lifecycle, optimistic concurrency,
activity history, Phase 5 frontend and Phase 5.1 usability
improvements.

Continue using the approved Vercel-inspired black visual
design, Geist typography and existing reusable components.

Before implementation, inspect:

- Existing repository and Git status
- Approved architecture and phase documentation
- Current shared incident contracts
- Incident database model and indexes
- Incident listing implementation
- Existing API error handling
- Authentication middleware
- React Router configuration
- TanStack Query configuration and query keys
- Existing pagination component
- Current design tokens and reusable UI components
- Existing test infrastructure

If managed development branches are available, use:

code0/incidentflow-phase-six

Ensure Phase 6 starts from the completed Phase 5.1 work.

Do not discard existing changes or start from an outdated
branch.

Do not automatically commit, push or merge.

==================================================
0. PERMANENT DEVELOPMENT DOCUMENTATION
==================================================

Continue the established phase documentation convention.

Create:

docs/phases/phase-06-dashboard-search.md

Update:

docs/phases/README.md
docs/DEVELOPMENT_LOG.md
docs/ARCHITECTURE.md
docs/TESTING.md
docs/AI_USAGE.md
README.md

Preserve this COMPLETE original user-provided Phase 6
prompt in a collapsible Markdown section.

Document subsequent corrective prompts separately.

Record:

- Development objectives
- Original prompt
- Approved implementation plan
- API contracts
- MongoDB aggregation design
- Search strategy and limitations
- Index decisions
- Dashboard metric definitions
- Frontend architecture
- Query caching and invalidation
- Visual design decisions
- Files introduced or modified
- Problems encountered and resolutions
- Actual automated test results
- Manual verification instructions
- Independent verification status
- Known limitations
- AI contributions
- Important interview concepts
- Related commits when available

Never fabricate test results, dates, screenshots,
independent verification or development activities.

Do not expose secrets, environment credentials, connection
strings containing credentials or authentication data.

Keep the root README concise.

Keep AI_USAGE.md focused on the strongest 3–5 genuine
CodeZero-assisted activities for the Frigga assessment.

==================================================
1. PHASE 6 IMPLEMENTATION SCOPE
==================================================

Implement the following mandatory features:

- Authenticated Overview dashboard
- Dashboard summary API
- MongoDB aggregation-based metrics
- Active incident count
- Critical active incident count
- Resolved incident count
- Average resolution time
- Recent incidents section
- Incident text search
- Status filtering
- Severity filtering
- Combined search and filtering
- URL-based search and filter persistence
- Integration with existing pagination
- Dashboard cache invalidation
- Responsive dashboard interface
- Automated backend and frontend tests
- Updated documentation

Optional enhancement:

- One understated incident activity chart covering
  the last 30 days, only after mandatory functionality
  is complete and verified.

Do not implement:

- WebSockets
- Real-time subscriptions
- Email notifications
- Advanced reporting systems
- Export functionality
- Custom date range selectors
- Multiple dashboard charts
- SLA management
- User administration
- Multi-tenancy
- External analytics services
- New authentication mechanisms
- Unrelated backend restructuring

Keep the scope appropriate for the original internship
assessment.

==================================================
2. OVERVIEW ROUTING AND NAVIGATION
==================================================

Introduce an authenticated Overview page.

Follow the approved route:

/dashboard

Use the navigation label:

Overview

The authenticated navigation should contain:

IncidentFlow    Overview    Incidents         User menu

Requirements:

- Make Overview the default authenticated landing page.
- Preserve existing protected route behavior.
- Preserve safe navigation to intended internal routes.
- Preserve the existing session restoration workflow.
- Preserve incident detail and edit page deep links.
- Keep existing incident list URLs functional.
- Ensure navigation active states are correct.
- Update the logo navigation destination appropriately.
- Preserve logout and protected cache cleanup.
- Maintain accessible mobile navigation.

After a normal successful login, navigate to /dashboard.

If the user originally requested a valid protected
incident route, return them to that route after login.

Update existing internal redirect validation to account
for /dashboard without introducing open redirects.

Do not display unavailable navigation destinations.

==================================================
3. DASHBOARD SUMMARY API
==================================================

Implement:

GET /api/v1/dashboard/summary

Access:

- Authenticated active MEMBER
- Authenticated active ADMIN

Use existing authentication and session middleware.

Use the existing modular backend structure.

Suggested organization:

server/src/modules/dashboard/
  dashboard.routes.ts
  dashboard.service.ts

Add a controller only if consistent with the existing
project conventions.

Add shared dashboard response validation contracts in:

shared/src/dashboard.ts

Use strict TypeScript types and shared Zod validation.

Implement exactly the four approved mandatory business
metrics.

1. activeIncidents

Number of currently non-deleted incidents whose status
is OPEN or INVESTIGATING.

2. criticalActiveIncidents

Number of currently non-deleted incidents whose severity
is SEV1 and whose status is OPEN or INVESTIGATING.

3. resolvedIncidents

Number of currently RESOLVED, non-deleted incidents
whose resolvedAt falls within the last 30 days.

4. averageResolutionMinutes

Average elapsed time in minutes between createdAt and
the latest resolvedAt for the same group of incidents
used by resolvedIncidents.

The API must also return:

- generatedAt
- windowStart
- windowEnd

Example response with illustrative values:

{
  "data": {
    "activeIncidents": 16,
    "criticalActiveIncidents": 4,
    "resolvedIncidents": 8,
    "averageResolutionMinutes": 95.5,
    "generatedAt": "2026-12-19T12:00:00.000Z",
    "windowStart": "2026-11-19T12:00:00.000Z",
    "windowEnd": "2026-12-19T12:00:00.000Z"
  }
}

Align the exact response envelope with existing project
conventions.

Do not hardcode these illustrative values.

==================================================
4. METRIC CALCULATION RULES
==================================================

Apply the following business rules consistently:

- Exclude soft-deleted incidents from every metric.
- Current active counts are not restricted to 30 days.
- Historical resolution metrics use the last 30 days.
- Use a single server-generated reference time per request.
- Use UTC timestamps.
- Define and document the time window boundaries.
- Exclude future resolution timestamps.
- Never include unresolved incidents in resolution averages.
- Return zero for empty counts.
- Return null for averageResolutionMinutes when no
  qualifying resolved incidents exist.
- Never return NaN or Infinity.
- Preserve meaningful numeric precision.

Reopening behavior:

When an incident is reopened, it must immediately stop
contributing to the resolved count and resolution average.

It must contribute to active counts again when appropriate.

When resolved again, use its latest resolution timestamp
and original creation timestamp.

The elapsed duration includes time previously spent
in resolved status, according to the approved MVP metric
definition.

Document this limitation explicitly.

Use MongoDB aggregation pipelines.

Prefer a maintainable single aggregation where practical.

Evaluate conditional aggregation or $facet based on the
existing schema and query requirements.

Do not fetch all incident documents into Node.js merely
to calculate dashboard metrics.

Do not introduce a separate analytics collection,
scheduled jobs or caching infrastructure.

==================================================
5. INCIDENT SEARCH API
==================================================

Extend the existing endpoint:

GET /api/v1/incidents

Preserve all existing response contracts and pagination
behavior.

Support the following parameters:

search
status
severity
page
limit

Example:

GET /api/v1/incidents?search=payment&status=OPEN&severity=SEV1&page=1&limit=10

Implement the approved MongoDB text search strategy.

Create a text index covering:

- title
- description

Use MongoDB word-based text search.

Document its characteristics:

- Word-based matching
- Language and stemming behavior
- No guaranteed partial-word matching
- No typo tolerance
- No autocomplete

Do not introduce Atlas Search infrastructure.

Do not use unrestricted user-controlled regular expressions.

Do not directly spread request query objects into
MongoDB filters.

Normalize search input using the existing validation
conventions.

Treat ordinary user input as search text.

Handle punctuation and special characters predictably.

Document how MongoDB text search syntax is handled.

Ensure search results exclude soft-deleted incidents.

Preserve deterministic ordering:

createdAt descending
_id descending

Maintain the approved newest-first ordering even when
search is active.

Return accurate pagination metadata for matching records.

Use identical search and filter conditions for document
retrieval and total count calculations.

==================================================
6. SEARCH AND FILTER VALIDATION
==================================================

Extend the existing shared listQuery schema.

Preserve compatibility with existing application requests.

Validation requirements:

search:
- Optional
- Trim whitespace
- 1–100 characters when supplied

status:
- Optional
- OPEN
- INVESTIGATING
- RESOLVED

severity:
- Optional
- SEV1
- SEV2
- SEV3
- SEV4

page:
- Positive integer
- Default 1

limit:
- Positive integer
- Maximum 50
- Preserve existing API default behavior
- Preserve Phase 5.1 frontend default of 10

Reject:

- Unsupported query properties
- Invalid enum values
- Nested query objects
- Duplicate parameters with ambiguous values
- Array parameters
- Malformed pagination values
- Invalid database operators
- Excessively long search strings

Use existing centralized API error conventions.

Ensure all previously valid pagination-only requests
continue working.

Examples to support:

/api/v1/incidents?page=1&limit=10

/api/v1/incidents?search=payment

/api/v1/incidents?status=OPEN

/api/v1/incidents?severity=SEV1

/api/v1/incidents?status=INVESTIGATING&severity=SEV2

/api/v1/incidents?search=database&status=OPEN&severity=SEV3&page=1&limit=20

==================================================
7. DATABASE INDEXES AND PERFORMANCE
==================================================

Inspect existing indexes before adding new indexes.

Preserve the existing default incident listing index.

Add the approved title and description text index.

Evaluate whether the following indexes are justified
for current filtering queries:

- deletedAt, status, createdAt, _id
- deletedAt, severity, createdAt, _id

Avoid redundant indexes and speculative optimization.

Document:

- Which queries each index supports
- Why index field order matters
- Additional write and storage overhead
- Text search limitations
- Any query-performance limitations for the MVP

Where practical, inspect representative query execution
plans using isolated test data.

Do not claim measured performance improvements without
evidence.

Avoid N+1 user population queries.

Do not introduce Redis or additional services.

==================================================
8. OVERVIEW DASHBOARD VISUAL DESIGN
==================================================

Preserve the existing approved Vercel-inspired black
design system.

Continue using:

- True black page background
- Subtle charcoal surfaces
- Thin neutral borders
- Geist Sans
- Geist Mono
- Lucide React icons
- White primary buttons
- Restrained status colors
- Existing spacing and radius tokens
- Existing application header

Use the current application container width and alignment.

The dashboard should feel like part of the existing
application.

Do not introduce a second visual design system.

Suggested page layout:

1. Header

Overview
Monitor your team's incident activity.

Right-aligned:
+ New incident

2. Metrics

Four equally weighted metrics in one horizontal row
on desktop.

3. Optional incident activity chart.

4. Recent incidents section.

5. View all incidents navigation.

Avoid excessive whitespace and oversized dashboard cards.

Prefer a refined, information-dense layout.

Do not introduce:

- Gradients
- Neon glows
- Decorative illustrations
- Random colorful icons
- Oversized metric cards
- Fake performance trends
- Fake percentage changes
- Unsupported real-time indicators
- Arbitrary health scores
- Decorative sparklines using generated data

Every displayed number must come from an actual
backend response.

==================================================
9. DASHBOARD METRIC COMPONENTS
==================================================

Create reusable metric components.

Display the following four metrics:

A. Active incidents

Value:
activeIncidents

Supporting label:
Open and investigating

B. Critical incidents

Value:
criticalActiveIncidents

Supporting label:
Active SEV1 incidents

C. Resolved incidents

Value:
resolvedIncidents

Supporting label:
Last 30 days

D. Avg. resolution time

Value:
averageResolutionMinutes

Supporting label:
Last 30 days

Format elapsed durations professionally.

Examples:

0 minutes → 0m
15 minutes → 15m
95 minutes → 1h 35m
1500 minutes → 1d 1h
null → N/A

Handle positive sub-minute durations clearly.

Avoid misleading precision.

Use consistent numerical alignment.

Use subtle visual emphasis for critical incidents.

Responsive layout:

- Four columns on desktop
- Two columns on tablets
- One or two columns on narrow mobile screens,
  depending on available space

Support skeleton loading states and metric error recovery.

Do not make metrics clickable unless the destination
can accurately reproduce the represented dataset.

For example:

Clicking Critical must not show resolved SEV1 incidents.

Do not introduce misleading filter shortcuts merely
to make dashboard cards interactive.

==================================================
10. RECENT INCIDENTS SECTION
==================================================

Display the five most recently created non-deleted
incidents.

Reuse:

GET /api/v1/incidents?page=1&limit=5

Use the existing incident table components or extract
a reusable presentation component where appropriate.

Display:

- Incident title
- Affected service
- Severity
- Status
- Assignee
- Creation date or relative time

Allow navigation to actual incident details.

Include a functional "View all incidents" link.

Preserve existing severity badges, status indicators,
avatars and date formatting.

Do not duplicate table implementation unnecessarily.

Provide:

- Loading state
- Empty state
- Network error state
- Retry action
- Responsive mobile presentation

The recent incident list and dashboard metrics should
be independently recoverable if one request fails.

==================================================
11. OPTIONAL INCIDENT ACTIVITY CHART
==================================================

Only implement this section after all mandatory
dashboard, search and filtering functionality has been
completed and verified.

If time or complexity becomes a concern, defer the chart
and report it as an optional enhancement.

Implement at most one chart.

Recommended chart:

Incident activity — Last 30 days

Display the number of non-deleted incidents created
per UTC calendar day.

Use actual MongoDB aggregation data.

Do not derive a historical chart from the current
paginated incident list.

Do not manufacture sample data in production.

If implemented, introduce a separate authenticated
endpoint such as:

GET /api/v1/dashboard/activity

Keep the mandatory dashboard summary response limited
to its four business metrics and metadata.

Requirements:

- Return 30 clearly defined UTC calendar-day buckets.
- Include days with zero incidents.
- Maintain chronological ordering.
- Exclude soft-deleted incidents.
- Clearly explain the chart's date coverage.
- Handle empty datasets.
- Use actual dates and actual counts.

Visual design:

- Minimal single-series line or bar chart
- White or muted neutral chart color
- Subtle grid lines
- Compact readable axes
- Useful accessible tooltips
- Responsive dimensions
- No gradients
- No random colorful legends
- No unnecessary animation

Use a lightweight compatible implementation.

Avoid introducing a large dependency solely for one
optional chart unless justified.

Provide an accessible textual summary or equivalent
data representation.

Do not allow chart implementation to compromise the
mandatory functionality or verification quality.

==================================================
12. INCIDENT SEARCH INTERFACE
==================================================

Add a professional search and filtering toolbar above
the existing incident table.

Suggested desktop layout:

[ Search incidents... ] [ All statuses ] [ All severities ] [ Clear filters ]

Use the existing design system and component conventions.

Search input:

- Lucide search icon
- Placeholder: Search incidents
- Accessible label
- Clear input action
- Maximum length 100
- Approximately 300ms debounce
- Immediate submission on Enter where appropriate
- Trim whitespace
- Reset page to 1 when the committed search changes

Use server-side search.

Avoid sending a request for every keystroke.

Use TanStack Query cancellation and AbortSignal support
where available.

Prevent older search responses from replacing newer
results.

Do not reset input focus during query transitions.

Maintain responsive, stable layout while results update.

==================================================
13. STATUS AND SEVERITY FILTERS
==================================================

Implement status filtering:

All statuses
Open
Investigating
Resolved

Implement severity filtering:

All severities
SEV1 · Critical
SEV2 · High
SEV3 · Medium
SEV4 · Low

Use existing shared enums and display labels.

Allow search, status and severity to work together.

Selecting a filter should:

- Update the URL.
- Reset page to 1.
- Preserve the selected page size.
- Preserve other active filters.
- Trigger a server-side request.
- Update the displayed results.
- Update pagination totals.

Provide a clear and discoverable Clear filters action.

Only show or enable Clear filters when at least one
search or filter is active.

Clearing filters should:

- Remove search, status and severity from the URL.
- Return to page 1.
- Preserve the current page size.
- Restore the complete incident list.

Visually distinguish empty search results from a workspace
containing no incidents.

Example filtered empty state:

"No incidents match your filters."

Provide a Clear filters action.

==================================================
14. URL STATE AND PAGINATION
==================================================

Preserve the Phase 5.1 pagination improvements.

Use URL search parameters as the source of truth for
committed search and filter state.

Example:

/incidents?search=payment&status=OPEN&severity=SEV1&page=1&limit=10

Requirements:

- Refresh preserves search and filters.
- Browser back and forward navigation works correctly.
- Filtered links can be shared.
- Changing pages preserves all active filters.
- Changing page size preserves active filters.
- Changing search resets page to 1.
- Changing status resets page to 1.
- Changing severity resets page to 1.
- Invalid URL state is normalized safely.
- No infinite navigation or refetch loops.
- Pending debounce callbacks must not overwrite newer
  browser navigation or cleared filters.

Preserve existing:

- Numbered pagination
- Previous and Next buttons
- Page size selector
- Page range summary
- Accessible labels
- Responsive pagination
- Automatic page correction after deletion

Use history replacement appropriately for frequent
debounced search edits.

Avoid creating a browser history entry for every
typed character.

Preserve incident list context when navigating to
details and returning where practical.

Do not perform client-side filtering on a single
server-paginated response.

==================================================
15. TANSTACK QUERY AND CACHE CONSISTENCY
==================================================

Review existing query keys and mutation invalidation
before modifying them.

Provide consistent query keys for:

- Dashboard summary
- Dashboard recent incidents
- Optional dashboard activity chart
- Filtered incident lists
- Incident details
- Incident activity history

Include all relevant committed search and pagination
parameters in incident list query keys.

Ensure different filter combinations do not share
incorrect cached results.

Reuse existing incident-list query patterns where
possible.

After successful mutations, invalidate relevant data.

Incident creation:
- Incident lists
- Dashboard summary
- Recent incidents
- Optional activity chart

Incident editing:
- Affected incident details
- Incident lists
- Activity history
- Dashboard summary when severity changes
- Recent incidents where applicable

Assignment:
- Incident details
- Incident lists
- Activity history
- Recent incidents where applicable

Status transitions:
- Incident details
- Incident lists
- Activity history
- Dashboard summary
- Recent incidents

Resolution:
- Refresh dashboard resolution metrics
- Refresh active and critical counts

Reopening:
- Refresh dashboard active metrics
- Refresh resolution metrics

Soft deletion:
- Remove affected detail and activity caches
- Refresh incident lists
- Refresh dashboard summary
- Refresh recent incidents
- Refresh optional activity chart

Avoid duplicate requests and unnecessary global cache
invalidations.

Clear protected dashboard and incident query data
when authentication ends.

Preserve existing session expiry and revision conflict
handling.

Do not introduce polling or WebSocket infrastructure.

==================================================
16. BACKEND AUTOMATED TESTING
==================================================

Use the existing isolated MongoMemoryReplSet, Vitest
and Supertest infrastructure.

Preserve all previous tests.

Create deterministic test data with controlled timestamps.

Dashboard tests:

- Authenticated member can access dashboard.
- Authenticated administrator can access dashboard.
- Unauthenticated access is rejected.
- Inactive account is rejected.
- Empty database returns zero counts.
- Empty resolution group returns null average.
- OPEN incidents contribute to active count.
- INVESTIGATING incidents contribute to active count.
- RESOLVED incidents do not contribute to active count.
- Active SEV1 incidents contribute to critical count.
- Resolved SEV1 incidents do not contribute to critical count.
- Recently resolved incidents are counted.
- Old resolutions outside the reporting window are excluded.
- Active incidents older than 30 days are still counted.
- Soft-deleted incidents are excluded from all metrics.
- Reopened incidents leave the resolved group.
- Re-resolved incidents use their latest resolution time.
- Average resolution calculation is numerically correct.
- UTC window boundaries behave consistently.
- Response timestamps are valid.
- Future resolution timestamps are handled correctly.

Search and filtering tests:

- Search by title.
- Search by description.
- Matching word-based search behavior.
- Status-only filtering.
- Severity-only filtering.
- Search combined with status.
- Search combined with severity.
- Search, status and severity combined.
- Pagination with search and filters.
- Correct filtered totals.
- Stable newest-first ordering.
- Empty search result.
- Deleted incidents excluded.
- Unknown status rejected.
- Unknown severity rejected.
- Excessively long search rejected.
- Invalid pagination rejected.
- Unsupported query properties rejected.
- Nested operator-like query parameters rejected.
- Existing unfiltered listing behavior preserved.

If the optional chart is implemented:

- Correct daily aggregation.
- Missing days represented as zero.
- Exactly 30 calendar-day buckets.
- Chronological ordering.
- Soft-deleted incidents excluded.

Do not duplicate production business logic inside tests
to calculate expected values.

Use explicit expected counts and durations from
controlled fixtures.

==================================================
17. FRONTEND AUTOMATED TESTING
==================================================

Use the existing frontend test infrastructure.

Add focused behavior tests for:

- Default authenticated Overview landing.
- Overview navigation.
- Intended route restoration.
- Correct dashboard metric rendering.
- Zero values.
- Null resolution duration.
- Duration formatting.
- Dashboard loading state.
- Dashboard error recovery.
- Recent incident navigation.
- Search input interaction.
- Debounced search.
- Filter selection.
- Clearing filters.
- Combined query construction.
- Resetting pagination after filter changes.
- Preserving page size.
- Preserving filters during page navigation.
- URL state restoration.
- No matching incident results.
- Dashboard cache invalidation after lifecycle changes.
- Responsive navigation where practical.

Use controlled timers for debounce behavior.

Avoid flaky timing-dependent assertions.

Do not weaken existing authentication, CRUD, lifecycle
or pagination tests.

Do not introduce production mock data.

==================================================
18. RESPONSIVE AND ACCESSIBILITY VERIFICATION
==================================================

Inspect the rendered application using browser tools if
available.

Verify approximately:

1440px desktop
1280px laptop
1024px tablet
768px tablet
390px mobile
320px narrow mobile

Review:

- Overview metric alignment
- Navigation active states
- Dashboard card readability
- Long metric values
- Recent incident table
- Search and filter toolbar wrapping
- Mobile filter controls
- Pagination usability
- Empty and error states
- Keyboard navigation
- Screen-reader labels
- Focus visibility
- Text contrast
- Loading transitions
- No unintended horizontal overflow
- Browser console errors

Preserve the existing black design system.

Use the same styling conventions for new components.

Do not claim browser verification if browser tools
are unavailable.

Document remaining manual checks.

==================================================
19. PERFORMANCE AND IMPLEMENTATION QUALITY
==================================================

Keep the implementation maintainable and proportionate
to the internship assessment.

Avoid:

- Fetching all incidents into frontend memory.
- Fetching all incidents into Node.js for analytics.
- Recalculating dashboard data in React.
- Client-side filtering of a paginated subset.
- Unnecessary dependencies.
- Duplicate business constants.
- Unnecessary global state.
- Repeated API requests.
- Unbounded user-controlled query operations.
- Unnecessary component rerenders.
- Artificially complex abstractions.

Use existing reusable components and utilities.

Maintain strict TypeScript typing.

Keep shared contracts browser-compatible.

Avoid unnecessary refactoring outside Phase 6.

==================================================
20. VERIFICATION COMMANDS
==================================================

Execute:

npm.cmd run typecheck
npm.cmd run lint
npm.cmd test
npm.cmd run build
npm.cmd audit
npm.cmd audit --omit=dev
git diff --check

Run applicable isolated development and production
smoke checks.

Verify:

- All existing backend tests remain successful.
- All existing frontend tests remain successful.
- New dashboard tests pass.
- New search and filtering tests pass.
- Existing Phase 5.1 pagination remains functional.
- Existing authentication remains functional.
- Existing incident lifecycle remains functional.
- Production build succeeds.
- No dependency security regressions.
- No secrets are introduced.
- SPA deep linking continues working.
- API proxy behavior remains functional.

Do not use npm audit fix --force.

Do not suppress test failures or security warnings.

Do not modify my .env file.

Do not execute seed commands against my real development,
Atlas verification or production databases.

Use isolated test databases and synthetic fixtures
for automated testing.

==================================================
21. INDEPENDENT MANUAL VERIFICATION
==================================================

Update docs/TESTING.md with an executable Phase 6
manual verification checklist.

Include:

1. Login as a member.
2. Confirm Overview is the default landing page.
3. Verify all four metrics against actual database data.
4. Confirm recent incidents match the newest five records.
5. Create an OPEN SEV1 incident.
6. Confirm active count increases by one.
7. Confirm critical count increases by one.
8. Change severity to SEV2.
9. Confirm critical count decreases by one.
10. Begin investigation.
11. Confirm the incident remains active.
12. Resolve the incident.
13. Confirm active count decreases.
14. Confirm resolved count increases.
15. Verify resolution average updates.
16. Reopen the incident.
17. Verify dashboard metrics update correctly.
18. Test search by title.
19. Test search by description.
20. Filter by status.
21. Filter by severity.
22. Combine search and filters.
23. Change page with filters active.
24. Change page size.
25. Refresh the browser and verify URL persistence.
26. Verify browser back and forward navigation.
27. Clear filters.
28. Verify empty search results.
29. Login as administrator.
30. Delete the test incident.
31. Confirm it disappears from dashboard metrics,
    recent incidents and search results.
32. Verify dashboard and filters on mobile.

Provide MongoDB Atlas aggregation examples for independent
metric reconciliation.

Document expected changes rather than assuming a fixed
database size.

Do not perform these checks against my actual Atlas
database.

Leave independent verification pending.

==================================================
22. COMPLETION REPORT
==================================================

After implementation, provide:

A. Summary of completed functionality.

B. Files created and modified.

C. Dashboard API contract.

D. Explanation of the MongoDB aggregation pipeline.

E. Metric calculation and time window definitions.

F. Search implementation and limitations.

G. Database index decisions.

H. URL search and pagination behavior.

I. TanStack Query cache invalidation strategy.

J. Visual design and responsive implementation.

K. Whether the optional chart was implemented or deferred.

L. Actual automated test counts and results.

M. Security audit results.

N. Browser verification results.

O. Technical issues encountered and resolutions.

P. Documentation updates.

Q. Confirmation that the complete original Phase 6
prompt is preserved in the phase document.

R. Manual verification instructions.

S. Remaining limitations.

T. Important interview questions and concise answers.

U. Recommended conventional Git commit messages.

V. Final Phase 6 acceptance assessment.

Clearly distinguish:

- Completed implementation
- Automated verification
- Independent manual verification
- Pending work
- Known limitations

Begin Phase 6 implementation now.

If CodeZero requires a development plan before execution,
provide a concise Phase 6 plan for approval.

Do not redesign the existing application.

Do not begin Phase 7.

Do not automatically commit, push or merge changes.
```

</details>
