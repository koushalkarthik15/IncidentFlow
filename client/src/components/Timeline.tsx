import { useInfiniteQuery } from '@tanstack/react-query';
import { activityPage, type IncidentDto } from '@incidentflow/shared/incidents';
import { request } from '../api/client.js';
import { useUsers } from '../api/incidents.js';
import { Avatar } from '../App.js';
import { Failure, Loading, Timestamp } from './ui.js';

const verbs = {
  INCIDENT_CREATED: 'created this incident', INCIDENT_UPDATED: 'updated this incident',
  INCIDENT_DELETED: 'deleted this incident', ASSIGNMENT_CHANGED: 'changed the assignment',
  INVESTIGATION_STARTED: 'started investigating', INCIDENT_RESOLVED: 'resolved this incident',
  INCIDENT_REOPENED: 'reopened this incident',
};

export function Timeline({ incident }: { incident: IncidentDto }) {
  const users = useUsers();
  const history = useInfiniteQuery({
    queryKey: ['history', incident.id], initialPageParam: 1,
    queryFn: async ({ signal, pageParam }) => activityPage.parse(await request(
      '/incidents/' + incident.id + '/activities?page=' + pageParam + '&limit=20', { signal })),
    getNextPageParam: ({ pagination }) => pagination.hasNext ? pagination.page + 1 : undefined,
  });
  const events = [...new Map(history.data?.pages.flatMap(p => p.data.map(e => [e.id,e] as const))).values()];
  const names = [incident.reporter, incident.assignee, ...users.data ?? [], ...events.map(e => e.actor)];
  const person = (id: string | null) => id ? names.find(u => u?.id === id)?.name ?? 'Unavailable user' : 'Unassigned';
  return <section className="timeline"><h2>Activity</h2>
    {history.isPending && <Loading />}
    <Failure error={history.error} retry={() => void history.refetch()} />
    {history.isSuccess && !events.length && <p>No activity recorded.</p>}
    <ol>{events.map(e => {
      const assigned = e.changes.find(c => c.field === 'assigneeId');
      return <li key={e.id}><Avatar name={e.actor.name} /><div>
        <strong>{e.actor.name}</strong> {verbs[e.action]}
        <div className="meta">Rev {e.incidentRevision} · <Timestamp withTime value={e.createdAt} /></div>
        {assigned && <p>{person(assigned.previousValue)} → {person(assigned.newValue)}</p>}
        {e.changes.filter(c => c.field !== 'assigneeId' && e.action !== 'INCIDENT_CREATED' && c.field !== 'resolutionNote').map(c =>
          <p key={c.field}>{c.field.replace(/([A-Z])/g,' $1').toLowerCase()} · {c.previousValue ?? 'None'} → {c.newValue ?? 'None'}</p>)}
        {e.note && <blockquote>{e.note}</blockquote>}
      </div></li>;
    })}</ol>
    {history.hasNextPage && <button disabled={history.isFetchingNextPage} onClick={() => void history.fetchNextPage()}>
      {history.isFetchingNextPage ? 'Loading…' : 'Load more'}</button>}
  </section>;
}
