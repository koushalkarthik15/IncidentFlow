# Phase 5 · Frontend design and API integration

In progress on main. Independent verification pending. No related commit recorded.

## Approved approach

Record Phase 4 evidence, then build the black Geist design system and session-aware client. Integrate incident management and activity history with the existing contracts. Verify the integrated workspace before reporting results. Analytics and search remain deferred.

## Production build correction

<details>
<summary>Corrective prompt</summary>

```text
can u fix it or should i run npm install
```

</details>

The installed Geist and Geist Mono packages provide `index.css` and omit `latin.css`. CodeZero changed both imports in `client/src/styles.css` and reran `npm.cmd run build`. All workspaces built successfully without reinstalling dependencies. Vite emitted local WOFF2 files for both fonts. Rollup warned about Zod comment annotations and a 709.18 kB minified JavaScript chunk.

<details>
<summary>Complete original Phase 5 development prompt</summary>

```text
Phase 1, Phase 1.1, Phase 2, Phase 3 and Phase 4
implementation have been completed.

I have independently executed the Phase 4 manual lifecycle
verification workflow.

The following results were confirmed:

- Incident creation succeeded.
- Assignment, reassignment and unassignment succeeded.
- Investigation succeeded.
- Resolution and reopening succeeded.
- Second resolution succeeded.
- Activity history contained consecutive revisions 1–9.
- Previous resolution information was preserved.
- Rejected operations did not modify activity history.
- Editing a resolved incident returned HTTP 409.
- Stale revision submission returned HTTP 409.
- Invalid status transition returned HTTP 409.
- Administrator soft deletion succeeded.
- Accessing deleted incident history returned HTTP 404.

Update documentation with these confirmed results.

Do not claim additional independent verification that
I have not explicitly confirmed.

Proceed to Phase 5: Frontend Design and API Integration.

Follow the approved IncidentFlow architecture and existing
backend contracts.

This phase is especially important because the application
will be evaluated through its user interface and complete
end-to-end functionality.

The visual direction has been approved.

I want a premium, minimal, professional, Vercel-inspired
dark SaaS interface for IncidentFlow.

The application should feel like a real engineering and
incident management product.

Use Vercel's black visual aesthetic and Geist typography
as design references while creating an original IncidentFlow
identity.

Avoid generic AI-generated dashboard styling.

Before implementation, inspect:

- Existing client workspace
- Existing React and Vite configuration
- Existing Tailwind CSS configuration
- Shared TypeScript and Zod contracts
- Authentication endpoints and CSRF behavior
- Incident endpoints
- Activity timeline endpoint
- Existing pagination contracts
- Error response formats
- Phase 2, Phase 3 and Phase 4 documentation
- Existing development and testing workflows

If managed development branches are supported, use:

code0/incidentflow-phase-five

Preserve previous implementation work.

Do not automatically commit, push or merge changes.

==================================================
0. PERMANENT DOCUMENTATION REQUIREMENTS
==================================================

Continue the established phase documentation convention.

Create:

docs/phases/phase-05-frontend.md

Update:

docs/phases/README.md
docs/DEVELOPMENT_LOG.md
docs/ARCHITECTURE.md
docs/TESTING.md
docs/AI_USAGE.md
README.md

Preserve this COMPLETE original Phase 5 user-provided
prompt inside a collapsible Markdown section.

Document subsequent corrective prompts separately.

Document:

- Approved visual direction
- Design system and design tokens
- Frontend architecture
- Component hierarchy
- API integration decisions
- Authentication lifecycle
- State management
- Dependencies and their purpose
- Accessibility considerations
- Responsive design decisions
- Files created and modified
- Technical challenges
- Bugs encountered and resolutions
- Automated testing results
- Manual verification instructions
- Independent verification status
- Known limitations
- AI assistance
- Important interview concepts
- Related commits when available

Never expose credentials, API secrets, authentication
cookies, CSRF token values or sensitive local environment
information.

Never fabricate screenshots, testing outcomes or manual
verification results.

Maintain concise documentation and link detailed phase
records from the main README.

==================================================
1. PHASE 5 IMPLEMENTATION SCOPE
==================================================

Implement the complete frontend for all currently available
Phase 2, Phase 3 and Phase 4 backend functionality.

Required features:

- Login page
- Session restoration
- Protected routes
- Logout
- Application navigation
- Incident listing
- Pagination
- Incident creation
- Incident details
- Incident editing
- Assignment and reassignment
- Unassignment
- Investigation workflow
- Resolution workflow
- Reopening workflow
- Activity timeline
- Administrator-only soft deletion
- Revision conflict handling
- Loading states
- Empty states
- Error states
- Notifications
- Responsive layouts
- Accessible keyboard interactions

Defer the following to Phase 6:

- Dashboard summary API
- Dashboard analytics
- Dashboard metrics
- Advanced incident search
- Combined status and severity filtering
- Optional charts

Do not introduce unavailable navigation destinations,
fake functionality or nonfunctional placeholder buttons.

Until Phase 6, use the incidents page as the authenticated
landing page.

Design the navigation so the Overview destination can
be added cleanly during Phase 6.

Do not introduce new backend functionality unless a
concrete integration defect prevents correct frontend
operation.

If a backend contract issue is found, explain the issue
and implement the smallest compatible correction.

==================================================
2. APPROVED VISUAL DIRECTION
==================================================

Design IncidentFlow as a professional dark engineering
SaaS platform with a restrained monochromatic aesthetic.

Primary references:

- Vercel dashboard visual language
- Linear's information density
- Modern engineering incident management tools

Use original IncidentFlow branding and layout decisions.

The application should look deliberate, cohesive and
production-ready.

Design principles:

- True black page background
- Subtle charcoal surfaces
- Thin neutral borders
- High-quality typography
- Clear visual hierarchy
- Consistent spacing
- Compact but comfortable information density
- Restrained use of color
- Minimal decoration
- Strong contrast
- Clear interactions
- Consistent components across all pages

Avoid:

- Purple gradients
- Blue gradients
- Gradient buttons
- Glassmorphism
- Neon glow effects
- Excessive shadows
- Excessive rounded corners
- Oversized decorative headings
- Large decorative hero sections
- Decorative background blobs
- Floating decorative shapes
- Emoji-based interface icons
- Excessive cards nested inside cards
- Unnecessary pill-shaped containers
- Random accent colors
- Fake live indicators
- Fake statistics
- Unnecessary illustrations
- Generic template-style dashboards
- Excessive animations
- Visual clutter

Every visible element must have a clear purpose.

==================================================
3. DESIGN TOKENS
==================================================

Create a centralized, reusable design token system using
CSS custom properties and the existing Tailwind CSS 4
configuration.

Use the following visual baseline.

Page background:
#000000

Primary surface:
#0A0A0A

Secondary surface:
#111111

Elevated surface:
#141414

Hover surface:
#171717

Default border:
#262626

Strong border:
#3F3F46

Primary foreground:
#EDEDED

Secondary foreground:
#A1A1AA

Muted foreground:
#8B8B95

Primary button background:
#FAFAFA

Primary button foreground:
#090909

Focus indicator:
#A1A1AA

Use semantic design token names instead of scattering
hardcoded color values through components.

Verify readable contrast and adjust individual semantic
colors when necessary.

Avoid introducing unnecessary light-mode infrastructure.

The approved MVP is dark-mode-first.

==================================================
4. TYPOGRAPHY
==================================================

Use Geist Sans as the primary application font.

Use Geist Mono for:

- Incident identifiers
- Revision numbers
- Technical timestamps
- Technical metadata
- Selected numeric values
- Code-like values

Prefer locally bundled fonts through compatible packages
such as:

@fontsource-variable/geist
@fontsource-variable/geist-mono

Ensure the application does not depend on an external
font CDN at runtime.

Suggested typography scale:

Page title:
26–30px
Weight 550–650
Slightly negative letter spacing

Section heading:
16–18px
Weight 550–600

Body:
14px
Weight 400–500

Table content:
13–14px

Supporting text:
12–13px

Technical metadata:
12–13px Geist Mono

Use comfortable line heights.

Use consistent font weights and spacing.

Avoid excessive bold text and all-uppercase body labels.

==================================================
5. ICONOGRAPHY AND BRANDING
==================================================

Use lucide-react for consistent outline icons.

Use approximately:

- 14–16px for inline icons
- 16–18px for controls
- 20–24px for important navigation icons

Create a small original IncidentFlow logo using a simple
monochrome SVG.

The logo may combine a pulse or incident waveform with
a minimal geometric mark.

Use the same logo in:

- Login page
- Application header
- Browser favicon where appropriate

Display IncidentFlow using Geist Sans with a refined
wordmark treatment.

Do not copy the Vercel logo.

Do not use the default Vite or React logo.

==================================================
6. LAYOUT AND NAVIGATION
==================================================

Use a Vercel-inspired top navigation layout.

Avoid a permanently large sidebar for an application
with only a few primary destinations.

Desktop layout:

- Full-width application header.
- Centered content container.
- Maximum content width approximately 1280–1440px.
- Responsive horizontal padding.
- Header height approximately 60–68px.
- Subtle bottom border.
- IncidentFlow logo and wordmark on the left.
- Primary navigation beside the brand.
- Authenticated user menu on the right.
- User initials avatar.
- Display authenticated name and role.
- Logout action inside an accessible dropdown.

Navigation must clearly communicate the active route.

Use subtle background or underline treatments.

Keep header content aligned with the main content.

Use breadcrumbs on detail and editing pages.

Design for:

- Large desktop screens
- Standard laptops
- Tablets
- Mobile phones

Avoid unnecessary horizontal scrolling.

Use consistent page-level spacing.

==================================================
7. FRONTEND ARCHITECTURE
==================================================

Preserve the existing technology stack:

- React 19
- TypeScript
- Vite
- Tailwind CSS 4
- React Router 7
- TanStack Query 5
- Existing shared Zod contracts

Add only necessary compatible dependencies.

Use:

- React Hook Form
- Compatible Zod resolver
- Lucide React
- Geist Sans and Geist Mono packages

Use an accessible headless component library for dialogs
and dropdowns if it materially improves accessibility and
reduces implementation complexity.

Avoid unnecessary UI framework dependencies.

Prefer reusable application components.

Suggested structure:

client/src/
  app/
    router.tsx
    providers.tsx

  api/
    client.ts
    auth.ts
    incidents.ts
    activities.ts
    users.ts

  components/
    ui/
      Button.tsx
      Input.tsx
      Textarea.tsx
      Select.tsx
      Dialog.tsx
      Dropdown.tsx
      Avatar.tsx
      Skeleton.tsx
      EmptyState.tsx
      ErrorState.tsx
      Toast.tsx
      Pagination.tsx

    layout/
      AppLayout.tsx
      AppHeader.tsx
      UserMenu.tsx
      Breadcrumbs.tsx

  features/
    auth/
    incidents/
    activities/

  pages/
    LoginPage.tsx
    IncidentsPage.tsx
    IncidentDetailsPage.tsx
    CreateIncidentPage.tsx
    EditIncidentPage.tsx
    NotFoundPage.tsx

  hooks/
  lib/
  styles/

Adapt the exact structure to the existing project.

Avoid unnecessary abstraction, excessively large components
and duplicate source-of-truth definitions.

Keep UI components reusable without creating a custom
component framework.

==================================================
8. API CLIENT AND DATA ACCESS
==================================================

Implement a centralized typed API client.

Use relative /api/v1 URLs.

Preserve the existing Vite development proxy and
same-origin production deployment.

Use native fetch unless the project already requires
another HTTP client.

Requirements:

- Consistent request handling.
- JSON serialization and parsing.
- Proper cookie-based session handling.
- Support for HTTP 204 responses.
- Typed successful responses.
- Structured API error normalization.
- Support existing backend error response formats.
- CSRF token attachment for state-changing operations.
- Network error handling.
- AbortSignal support where appropriate.
- No hardcoded backend production hostname.
- No credentials in logs.

Reuse shared response contracts and Zod schemas.

Do not duplicate backend business constants.

Use safe parsing for application-critical API responses.

Support errors containing:

- HTTP status
- Error code
- Human-readable message
- Field validation errors
- Current revision
- Request identifier

Never display raw stack traces or internal database
errors to end users.

==================================================
9. AUTHENTICATION AND SESSION MANAGEMENT
==================================================

Integrate the existing authentication API.

GET /api/v1/auth/csrf
POST /api/v1/auth/login
GET /api/v1/auth/me
POST /api/v1/auth/logout
GET /api/v1/users

Implement session-based authentication using the existing
HTTP-only session cookie.

Do not introduce JWT storage.

Never store authentication credentials, passwords,
session cookies or CSRF tokens in localStorage.

Keep CSRF tokens in memory.

Authentication workflow:

1. Restore authenticated user through /auth/me.
2. Obtain a CSRF token when required.
3. Submit login using the current CSRF token.
4. Capture the renewed token after successful login.
5. Use the renewed token for subsequent mutations.
6. Restore session correctly after refreshing the page.
7. Obtain a new CSRF token after refresh when needed.
8. Clear authentication state and protected query caches
   on logout.
9. Redirect unauthenticated users to login.
10. Return users to a safe intended internal route after
    successful authentication.

Avoid duplicate unnecessary CSRF requests.

Prevent automatic login request retry loops.

Handle session expiration gracefully.

Distinguish invalid login credentials from expiration
of an existing authenticated session.

Do not automatically replay sensitive or potentially
destructive mutations following authentication failures.

Ensure protected information is not visible after logout.

==================================================
10. LOGIN PAGE
==================================================

Create a minimal, polished login experience.

Use:

- True black background.
- Centered content.
- IncidentFlow icon and wordmark.
- Approximately 360–400px maximum form width.
- Clear login heading.
- Short supporting text.
- Email input.
- Password input.
- Accessible show/hide password control.
- White full-width sign-in button.
- Subtle borders.
- Appropriate keyboard focus.
- Inline validation messages.
- Loading state during authentication.

Suggested copy:

"Sign in to IncidentFlow"

"Access your team's incident workspace."

Do not include:

- Fake OAuth providers
- Registration links
- Forgot-password links
- Remember-me controls without functionality
- Marketing illustrations
- Testimonials
- Hardcoded demo credentials
- Fake uptime statistics

Use correct autocomplete attributes for login fields.

Support form submission using Enter.

Prevent duplicate submissions.

Handle invalid credentials and rate limiting gracefully.

==================================================
11. INCIDENT LIST PAGE
==================================================

Create a professional incident management listing page.

Suggested layout:

Header:
- Incidents
- Brief supporting text where useful
- Primary white "+ New incident" button

Content:
- Responsive incident table
- Pagination controls
- Meaningful empty states

Desktop table columns:

- Incident
- Severity
- Status
- Assignee
- Created

Incident column:

- Incident title
- Affected service as secondary information
- Optional compact technical identifier

Use ellipsis only where appropriate.

Ensure full incident titles remain accessible.

Make incident titles accessible navigation links.

Use subtle row separators.

Use restrained hover states.

Avoid heavy table borders and unnecessary vertical lines.

Use real backend data.

GET /api/v1/incidents?page=1&limit=20

Use existing backend pagination metadata.

Preserve current page in URL search parameters.

Handle out-of-range pages after deletion.

Show useful pagination information.

Do not add nonfunctional search or filter controls.

Search and filtering are implemented during Phase 6.

Show meaningful loading skeletons matching the final layout.

Provide an empty state with a relevant create action.

Support error recovery with a retry option.

For mobile screens, provide a compact stacked incident
layout preserving severity, status, assignee and title.

==================================================
12. SEVERITY AND STATUS COMPONENTS
==================================================

Create reusable SeverityBadge and StatusIndicator
components.

Severity visual language:

SEV1:
- Critical
- Restrained red foreground and tinted background

SEV2:
- High
- Restrained orange foreground and tinted background

SEV3:
- Medium
- Restrained amber foreground and tinted background

SEV4:
- Low
- Neutral foreground and muted background

Use compact typography and subtle borders.

Avoid large oversaturated badges.

Status visual language:

OPEN:
- Amber indicator
- Label: Open

INVESTIGATING:
- Blue indicator
- Label: Investigating

RESOLVED:
- Green indicator
- Label: Resolved

Use text labels alongside color indicators.

Do not depend exclusively on color to communicate meaning.

Use identical semantic components throughout the app.

==================================================
13. CREATE INCIDENT PAGE
==================================================

Implement:

/incidents/new

Use a focused, professional form layout.

Include:

- Breadcrumb navigation
- Page heading
- Incident title
- Description
- Affected service
- Severity
- Optional assignee
- Cancel action
- Create incident action

Use the existing shared validation schema.

Use React Hook Form and compatible Zod integration.

Provide:

- Clear labels
- Helpful placeholders
- Required field indications
- Inline validation
- Accessible error messages
- Character limits where useful
- Disabled pending submission
- Preserved input when requests fail

Retrieve active users from the existing users endpoint.

Include an explicit Unassigned option.

Display human-readable service names while submitting
the correct backend enum values.

Do not allow users to specify reporter, initial status,
revision, timestamps or protected fields.

After successful creation:

- Refresh relevant incident queries.
- Navigate to the newly created incident.
- Display a concise success notification.

Do not automatically retry uncertain creation requests.

==================================================
14. INCIDENT DETAILS PAGE
==================================================

Implement:

/incidents/:id

This should be one of the strongest screens in the
application.

Use a clear two-column desktop layout.

Main content approximately 65–70% width.

Secondary details approximately 30–35% width.

Main content:

- Breadcrumbs
- Incident title
- Severity
- Status
- Description
- Resolution summary when applicable
- Activity timeline

Secondary details:

- Status
- Severity
- Affected service
- Assignee
- Reporter
- Created timestamp
- Updated timestamp
- Current revision
- Available lifecycle actions

Keep information grouped logically.

Avoid unnecessary duplication of metadata.

Display the incident identifier in a compact format
with a functional copy action.

Do not invent sequential incident IDs that do not
exist in the backend.

If displaying a shortened ObjectId, preserve access
to the complete canonical identifier.

Use relative time for quick scanning and make exact
timestamps available.

Render user-generated text as plain text.

Preserve description line breaks.

Ensure long descriptions, names and service values
wrap correctly.

On mobile, stack important actions and details in
a logical reading order.

==================================================
15. EDIT INCIDENT PAGE
==================================================

Implement:

/incidents/:id/edit

Reuse the incident form component where appropriate.

Allow editing:

- Title
- Description
- Severity
- Affected service

Do not expose protected fields through the edit form.

Prepopulate existing incident values.

Track modified fields.

Send only permitted modified values and expectedRevision.

Disable submission when no meaningful changes exist.

Use the revision captured when editing began.

Do not silently replace the user's expected revision
when a background query refreshes.

Reject editing resolved incidents in the UI consistently
with backend behavior.

Show useful validation and conflict messages.

After successful editing:

- Refresh the appropriate queries.
- Navigate back to incident details.
- Display a concise success notification.

==================================================
16. ASSIGNMENT WORKFLOW
==================================================

Implement assignment controls using:

PATCH /api/v1/incidents/:id/assignee

Support:

- Assign
- Assign to me
- Reassign
- Unassign

Use active users retrieved from the API.

Provide clear indication of the current assignee.

Represent users with initials-based avatars and readable
names.

Avoid unnecessary external avatar services.

Prevent meaningless assignment operations.

Handle a previous assignee who has become inactive.

Disable assignment operations for resolved incidents.

Include the correct expectedRevision.

Refresh incident details, incident lists and activity
history after successful assignment changes.

==================================================
17. INCIDENT LIFECYCLE WORKFLOW
==================================================

Integrate:

PATCH /api/v1/incidents/:id/status

Available actions must depend on the current incident
status.

OPEN:

- Start investigation
- Resolve incident

INVESTIGATING:

- Resolve incident

RESOLVED:

- Reopen incident

Do not display invalid transition actions.

Implement a focused resolution dialog containing:

- Clear heading
- Brief explanation
- Required resolution note
- Validation
- Cancel action
- Confirm resolution action

Implement a reopening dialog containing:

- Clear heading
- Required reopening reason
- Validation
- Cancel action
- Confirm reopening action

Use existing backend note length constraints.

Resolution note:
5–2000 trimmed characters.

Reopening reason:
5–1000 trimmed characters.

Include expectedRevision in every mutation.

Use accessible dialogs with:

- Focus management
- Escape handling
- Focus restoration
- Keyboard navigation
- Appropriate ARIA labeling

Preserve entered notes when a request fails.

After successful lifecycle operations:

- Refresh incident details.
- Refresh the activity timeline.
- Invalidate relevant incident list queries.
- Display an appropriate success notification.

Display resolution notes and resolution timestamps
for currently resolved incidents.

==================================================
18. ACTIVITY TIMELINE
==================================================

Implement an attractive, restrained vertical incident
activity timeline.

Integrate:

GET /api/v1/incidents/:id/activities

Use real activity data.

Display:

- Actor name
- Actor initials or appropriate event icon
- Human-readable activity description
- Timestamp
- Relevant previous and new values
- Resolution notes
- Reopening reasons
- Revision information where useful

Translate backend enum values into natural language.

Examples:

"Daniel Kim created this incident."

"Maya Rao assigned the incident to Leila Hassan."

"Leila Hassan started investigating."

"Daniel Kim changed severity from SEV2 to SEV1."

"Leila Hassan resolved the incident."

"Maya Rao reopened the incident."

Render appropriate descriptions for assignment,
reassignment and unassignment.

Resolve user identifiers using available safe user
information where possible.

Provide a meaningful fallback for unavailable users.

Do not invent names for missing historical users.

Use:

- Subtle vertical connector
- Small consistent event markers
- Clear spacing
- Muted timestamps
- Readable change summaries
- Restrained visual treatment for notes

Preserve the backend revision ordering.

Support server-side activity pagination.

Use a functional "Load more" interaction if appropriate.

Prevent duplicated timeline entries across pages.

Do not create fake comment composers or unsupported
activity creation controls.

==================================================
19. ADMINISTRATOR SOFT DELETION
==================================================

Implement:

DELETE /api/v1/incidents/:id?expectedRevision=...

Only administrators should see the delete action.

Place deletion in a clearly separated overflow menu
or secondary destructive action.

Use an accessible confirmation dialog.

Include:

- Incident title
- Clear deletion explanation
- Cancel action
- Destructive confirmation button

Explain that the incident will disappear from normal
application views.

Do not claim permanent physical deletion.

Handle HTTP 204 correctly.

After successful deletion:

- Remove stale cached incident data.
- Invalidate the incident list.
- Navigate to the incident listing.
- Display confirmation.

The frontend visibility rules must complement the
existing backend authorization.

Do not change backend permission rules.

==================================================
20. OPTIMISTIC CONCURRENCY AND CONFLICT HANDLING
==================================================

The backend already implements expectedRevision.

Integrate this correctly throughout the frontend.

Every mutation must use the revision corresponding
to the state on which the user's action was based.

Handle HTTP 409 REVISION_CONFLICT explicitly.

Display a useful message such as:

"This incident was updated by another team member.
Review the latest changes before continuing."

Provide an action to retrieve the latest incident.

Preserve unsaved edits and notes whenever practical.

Do not silently overwrite the latest server state.

Do not automatically retry with a newer revision.

Do not automatically replace dirty form values during
background refetches.

Distinguish revision conflicts from:

- Invalid transitions
- Resolved incident restrictions
- Validation errors
- Permission failures
- Missing or deleted incidents

Document a manual two-tab concurrency verification
workflow.

==================================================
21. TANSTACK QUERY AND STATE MANAGEMENT
==================================================

Use TanStack Query for server state.

Create consistent query keys for:

- Current authenticated user
- Active users
- Incident lists
- Individual incident details
- Incident activity history

Keep query keys extensible for Phase 6 search and
filtering.

Use mutation hooks for:

- Login
- Logout
- Create incident
- Edit incident
- Assign incident
- Change status
- Delete incident

Invalidate only relevant cached queries after mutations.

Avoid unnecessary network requests and repeated fetching.

Use appropriate stale times and retry behavior.

Disable automatic retries for mutations whose outcome
may already have been committed by the server.

Do not retry 401, 403, 404 or validation errors blindly.

Clear protected cached data when authentication ends.

Ensure data from a previous user cannot appear after
another user logs in.

Use React local state for transient interface behavior.

Use URL parameters for pagination.

Do not introduce Redux or another global state library
without a demonstrated need.

==================================================
22. LOADING, EMPTY AND ERROR STATES
==================================================

Implement complete interface states.

Loading:

- Session restoration
- Login submission
- Incident list skeletons
- Incident details skeletons
- User loading
- Activity timeline loading
- Mutation pending states

Empty states:

- No incidents
- No available assignees
- No activity records
- Empty pagination results

Errors:

- Network unavailable
- Invalid credentials
- Session expired
- Forbidden action
- Incident unavailable
- Validation failure
- Revision conflict
- Rate limiting
- Server errors

Use concise, helpful, professional copy.

Provide retry actions where appropriate.

Avoid exposing technical server internals.

Use a consistent toast system for short-lived success
notifications.

Use inline errors for validation and actionable failures.

Avoid excessive notifications.

==================================================
23. RESPONSIVE DESIGN AND ACCESSIBILITY
==================================================

Test the interface at approximately:

- 1440px desktop
- 1280px laptop
- 1024px tablet landscape
- 768px tablet
- 390px mobile
- 320px narrow mobile

Ensure:

- No unintended horizontal overflow.
- Forms remain usable.
- Dialogs fit small screens.
- Incident metadata wraps appropriately.
- Tables adapt to smaller screens.
- Navigation remains accessible.
- Buttons remain reachable.
- Long incident titles do not break layouts.
- Technical identifiers do not overflow.
- Visible keyboard focus indicators.
- Accessible keyboard navigation.
- Semantic HTML.
- Proper form labels.
- Accessible dropdowns and dialogs.
- Sufficient text contrast.
- Adequate mobile touch targets.
- Reduced-motion preferences are respected.

Use subtle transitions approximately 120–180ms.

Avoid unnecessary animation and layout shifts.

==================================================
24. FRONTEND TESTING
==================================================

Preserve all existing backend tests.

Add focused frontend tests using compatible tooling
where practical.

Consider React Testing Library, Vitest and an appropriate
DOM environment.

Prioritize behavior over snapshots.

Cover:

- Login form validation.
- Authentication restoration.
- Protected route redirection.
- Successful login.
- Invalid credential presentation.
- Logout clears protected state.
- Incident list rendering.
- Empty list handling.
- Incident creation validation.
- Correct incident status actions.
- Resolved incident edit restrictions.
- Administrator-only deletion visibility.
- Expected revision submission.
- Conflict handling.
- Preservation of unsaved form values.
- Resolution note validation.
- Reopening reason validation.
- Activity timeline rendering.
- HTTP 204 handling.

Use isolated fixtures for automated frontend tests.

Do not connect automated tests to real Atlas databases.

Do not introduce production mock data.

Do not weaken existing tests to accommodate frontend
changes.

==================================================
25. VISUAL AND BROWSER VERIFICATION
==================================================

If browser automation or visual inspection tools are
available, use them to verify the rendered UI.

Inspect:

- Login page
- Incident list
- Incident details
- Creation form
- Editing form
- Assignment controls
- Resolution dialog
- Reopening dialog
- Activity timeline
- Mobile layout
- Error states

Use an isolated testing environment and synthetic test
accounts for automated browser verification.

Check:

- Visual spacing
- Typography consistency
- Alignment
- Text wrapping
- Color contrast
- Overflow
- Loading behavior
- Navigation
- Interaction behavior
- Browser console errors
- API integration

Fix visual defects discovered during verification.

Do not claim visual verification if a browser is
unavailable.

Document any remaining browser checks for me to
perform independently.

Do not use my actual Atlas database for automated
browser mutations.

==================================================
26. VERIFICATION COMMANDS
==================================================

Execute:

npm.cmd run typecheck
npm.cmd run lint
npm.cmd test
npm.cmd run build
npm.cmd audit
npm.cmd audit --omit=dev
git diff --check

Run applicable development and compiled smoke checks.

Ensure frontend tests are included in the appropriate
root testing command.

Verify:

- Existing backend tests still pass.
- New frontend tests pass.
- Strict TypeScript compilation succeeds.
- Production build succeeds.
- No dependency security regressions.
- No accidental credential exposure.
- SPA deep linking works.
- Browser refresh preserves authentication correctly.
- Existing development proxy remains functional.
- Existing health API remains functional.

Do not use npm audit fix --force.

Do not suppress legitimate errors or warnings.

Do not modify my .env file.

Do not execute seed commands against actual development,
verification or production databases.

==================================================
27. INDEPENDENT VERIFICATION DOCUMENTATION
==================================================

Add a Phase 5 manual browser verification section to
docs/TESTING.md.

Include:

1. Start the development server.
2. Open the frontend using the configured APP_ORIGIN.
3. Login as a member.
4. Refresh and confirm session persistence.
5. Navigate through the incident list.
6. Create an incident.
7. Edit its severity and description.
8. Assign an engineer.
9. Reassign and unassign.
10. Start investigation.
11. Resolve with a note.
12. Inspect the activity timeline.
13. Reopen with a reason.
14. Resolve again.
15. Confirm all previous history is preserved.
16. Open the same incident in two tabs.
17. Verify stale revision conflict handling using
    an editable incident.
18. Confirm member deletion controls are unavailable.
19. Logout.
20. Login as an administrator.
21. Delete the test incident.
22. Confirm it disappears from normal application views.
23. Confirm direct access to the deleted incident fails.
24. Verify desktop and mobile layouts.
25. Verify browser console and network behavior.

Leave independent verification pending until I complete
these checks.

==================================================
28. COMPLETION REPORT
==================================================

After implementation, provide:

A. Completed screens and functionality.

B. Final frontend directory structure.

C. Design system and visual decisions.

D. Dependencies added and justification.

E. Authentication and CSRF integration.

F. API integration architecture.

G. TanStack Query cache strategy.

H. Revision conflict handling.

I. Responsive design decisions.

J. Accessibility improvements.

K. Automated test results with actual counts.

L. Browser and visual verification results.

M. Security audit results.

N. Technical issues encountered and resolutions.

O. Documentation updates.

P. Confirmation that the complete original Phase 5
prompt has been preserved.

Q. Instructions to launch and independently verify
the frontend.

R. Remaining limitations.

S. Important technical interview questions and
concise answers.

T. Suggested conventional Git commit messages.

U. Phase 5 acceptance assessment.

Clearly distinguish implemented functionality,
automated verification, independent manual verification
and pending work.

==================================================
29. FINAL IMPLEMENTATION INSTRUCTIONS
==================================================

Prioritize visual quality, consistency, functional
correctness and maintainability.

The final interface should feel like a polished
engineering SaaS application.

Use the approved Vercel-inspired black aesthetic
consistently throughout every screen.

Do not settle for a generic default Tailwind interface.

Keep the visual design calm, intentional and professional.

Avoid scope creep.

Do not redesign the existing backend architecture.

Do not introduce unavailable or fake functionality.

Do not begin Phase 6.

Do not automatically commit, push or merge changes.

If the CodeZero workflow requires an execution plan,
provide a concise Phase 5 implementation plan for
approval before implementation.

Otherwise, begin implementation now.
```

</details>
