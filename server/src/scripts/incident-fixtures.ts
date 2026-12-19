import { createIncident, type ActivityAction, type ActivityChange,
  type AffectedService, type Severity } from '@incidentflow/shared/incidents';
import { assignmentChange, creationChanges, transition, type LifecycleState } from '../modules/incidents/lifecycle.js';
import { demoAccountIds } from '../modules/users/provision.js';

// Array position is the stable fixture key. Keep existing rows in order.
type Scenario = [AffectedService, Severity, string, string, string?, string?, string?];
const scenarios: Scenario[] = [
  ['PAYMENTS', 'SEV1', 'Payment gateway timeouts at checkout',
    'Card authorizations in the east region exceed the gateway deadline on every third attempt.'],
  ['API', 'SEV2', 'Partner API rate limits trigger too early',
    'Partners receive 429 responses while their account usage is below the published quota.'],
  ['AUTHENTICATION', 'SEV2', 'Mobile refresh fails after device unlock',
    'Returning Android users are redirected to sign in when the app resumes from sleep.'],
  ['DATABASE', 'SEV3', 'Order history query scans archived rows',
    'The account history page takes six seconds when customers select the previous quarter.'],
  ['NOTIFICATIONS', 'SEV3', 'Shipping email queue backlog',
    'Dispatch emails are arriving after delivery because the outbound queue is growing faster than workers drain it.'],
  ['API', 'SEV4', 'Pagination link drops the locale parameter',
    'The second page of the catalog falls back to English for customers browsing in French.'],
  ['PAYMENTS', 'SEV2', 'Settlement reconciliation mismatch',
    'The finance export lists partial refunds twice for transactions spanning midnight UTC.'],
  ['DATABASE', 'SEV3', 'Reporting replica lag exceeds ten minutes',
    'Recent invoices are visible on the primary but absent from regional reports during bulk imports.'],

  ['AUTHENTICATION', 'SEV1', 'Intermittent sign-in failures after key rotation',
    'One identity worker rejects newly issued sessions. The team is comparing key cache versions.'],
  ['DATABASE', 'SEV1', 'Connection pool exhausted on batch workers',
    'The overnight import holds connections after cancellation. Engineers are tracing unclosed cursors.'],
  ['PAYMENTS', 'SEV2', 'Checkout retries leave pending orders',
    'A transaction times out between authorization and capture. Retried checkouts remain pending.'],
  ['NOTIFICATIONS', 'SEV3', 'Push delivery delayed for scheduled reminders',
    'Scheduler metrics show a growing delay between reminder creation and provider acknowledgement.'],
  ['API', 'SEV2', 'Deployment increases inventory API errors',
    'The new inventory serializer returns HTTP 500 for bundles with missing warehouse references.'],
  ['DATABASE', 'SEV4', 'Nightly backup verification runs slowly',
    'Verification finishes close to the maintenance deadline after a change to the compression profile.'],
  ['AUTHENTICATION', 'SEV3', 'Sign-out redirects to the wrong region',
    'Users on the EU portal land on the US sign-in page after ending a session.'],
  ['NOTIFICATIONS', 'SEV2', 'Receipts rejected by delivery provider',
    'The provider rejects a subset of receipts with non-ASCII customer names in the sender label.'],

  ['PAYMENTS', 'SEV1', 'Duplicate captures during gateway failover',
    'The secondary gateway accepts a retry before the first capture reaches the ledger.',
    'Persisted the capture key before dispatch and reconciled both gateways.',
    'Paused retries and reconciled the first affected batch.',
    'A second region reproduced the duplicate after retries resumed.'],
  ['API', 'SEV2', 'Search requests fail under peak traffic',
    'Search workers drop requests when the upstream fan-out exceeds the worker budget.',
    'Bounded fan-out and verified the peak load replay without dropped requests.',
    'Scaled the worker group and drained queued requests.',
    'The evening peak exhausted the larger worker group as well.'],
  ['AUTHENTICATION', 'SEV2', 'Expired signing cache blocks new sessions',
    'New browser sessions fail on workers created from a stale machine image.',
    'Rebuilt the image and verified sign-in on newly launched workers.'],
  ['DATABASE', 'SEV3', 'Invoice lookup regressed after index rebuild',
    'Invoice searches use a collection scan after the maintenance window.',
    'Restored the compound index and checked the winning query plan.'],
  ['NOTIFICATIONS', 'SEV4', 'Digest timestamps display UTC twice',
    'Weekly activity emails append a second time zone label to the summary header.',
    'Removed the duplicate formatter and reviewed rendered digest samples.'],
  ['PAYMENTS', 'SEV2', 'Refund webhook backlog after certificate renewal',
    'The provider stopped delivering refund confirmations after the webhook certificate changed.',
    'Installed the full certificate chain and replayed missed confirmations.'],
  ['API', 'SEV3', 'Catalog images return stale redirects',
    'Cached redirects still reference the retired image host after the catalog migration.',
    'Purged the stale cache entries and confirmed redirects reach the new host.'],
  ['NOTIFICATIONS', 'SEV4', 'Welcome emails show outdated support hours',
    'New customers receive the previous support schedule from a regional template.',
    'Published the corrected template and checked each supported locale.'],
];

type Event = {
  actorId: string; action: ActivityAction; changes: ActivityChange[];
  note: string | null; createdAt: Date; incidentRevision: number;
};

export function incidentFixtures(clock: Date) {
  return scenarios.map(([affectedService, severity, title, description, resolution, first, reason], i) => {
    const key = i.toString(16).padStart(2, '0');
    const id = '64' + key.padStart(22, '0');
    const creationId = '65' + key.padStart(22, '0');
    const reporter = demoAccountIds[i % 4]!;
    const engineer = demoAccountIds[(i + 1) % 4]!;
    const content = createIncident.parse({ title, description, affectedService, severity });
    const createdAt = new Date(clock.getTime() - (i + 1) * 86400000);
    const history: Event[] = [];
    const nextTime = () => new Date(createdAt.getTime() + history.length * (7 + i * 2) * 60000);
    let state: LifecycleState = { status: 'OPEN', resolvedAt: null, resolutionNote: null };
    let assignee: string | null = null;
    function append(actorId: string, action: ActivityAction, changes: ActivityChange[], note: string | null) {
      history.push({ actorId, action, changes, note, createdAt: nextTime(), incidentRevision: history.length + 1 });
    }
    function move(status: 'INVESTIGATING' | 'RESOLVED', note?: string) {
      const result = transition(state, { status, note }, nextTime());
      append(engineer, result.action, result.changes, result.note);
      state = result.fields;
    }
    append(reporter, 'INCIDENT_CREATED', creationChanges(content), null);
    if (i >= 8 || i % 3 !== 0) {
      assignee = engineer;
      append(reporter, 'ASSIGNMENT_CHANGED', [assignmentChange(null, engineer)], null);
    }
    if (i >= 8 && i < 22) move('INVESTIGATING');
    if (first && reason) {
      move('RESOLVED', first);
      move('INVESTIGATING', reason);
    }
    if (resolution) move('RESOLVED', resolution);
    return {
      incident: { _id: id, ...content, reporter, assignee, ...state, revision: history.length,
        createdAt, updatedAt: history[history.length - 1]!.createdAt },
      creationId, history,
    };
  });
}
