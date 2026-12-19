import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import { Copy } from 'lucide-react';
import { incidentDto, objectId } from '@incidentflow/shared/incidents';
import type { AuthenticatedUser } from '@incidentflow/shared/auth';
import { z } from 'zod';
import { request } from '../api/client.js';
import { Crumbs, SeverityBadge, StatusIndicator, Failure, Loading, label, Timestamp } from '../components/ui.js';
import { Actions } from '../components/Actions.js';
import { Timeline } from '../components/Timeline.js';
import { Editor } from './Editor.js';

export function Details({ user, edit }: { user: AuthenticatedUser; edit?: boolean }) {
  const { id } = useParams();
  const valid = objectId.safeParse(id).success;
  const query = useQuery({ queryKey: ['incident', id], enabled: valid,
    queryFn: async ({ signal }) => z.object({ data: incidentDto }).parse(await request('/incidents/' + id, { signal })).data });
  if (!valid) return <p role="alert">Invalid incident ID.</p>;
  if (query.isPending) return <Loading />;
  if (query.error) return <><Crumbs title="Incident" /><Failure error={query.error} retry={() => void query.refetch()} /></>;
  const item = query.data;
  if (edit) return <Editor key={id} incident={item} />;
  async function copy() {
    let detail = 'ID copied';
    try { await navigator.clipboard.writeText(item.id); } catch { detail = 'Copy unavailable. Select the ID manually.'; }
    window.dispatchEvent(new CustomEvent('notice', { detail }));
  }
  return <>
    <Crumbs title="Incident" id={item.id} />
    <div className="detail">
      <section className="stack">
        <div className="flex items-center gap-4"><SeverityBadge value={item.severity} /><StatusIndicator value={item.status} /></div>
        <h1>{item.title}</h1>
        <p className="whitespace-pre-wrap text-ink">{item.description}</p>
        {item.resolvedAt && <section className="resolution"><h2>Resolved · <Timestamp value={item.resolvedAt} withTime /></h2>
          <p className="whitespace-pre-wrap">{item.resolutionNote}</p></section>}
      </section>
      <aside><div className="row"><h2>Details</h2><button onClick={() => void copy()}><Copy />Copy ID</button></div>
        <dl>{Object.entries({
          Service: label(item.affectedService), Assignee: item.assignee?.name ?? 'Unassigned',
          Reporter: item.reporter.name, Created: <Timestamp value={item.createdAt} />,
          Updated: <Timestamp value={item.updatedAt} />, Revision: item.revision,
        }).map(([name,value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
        <Actions key={item.id} user={user} item={item} />
      </aside>
      <Timeline incident={item} />
    </div>
  </>;
}
