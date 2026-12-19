import { useQuery } from '@tanstack/react-query';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { Plus, ChevronLeft, ChevronRight, Inbox } from 'lucide-react';
import { incidentPage, listQuery } from '@incidentflow/shared/incidents';
import { Avatar } from '../App.js';
import { request } from '../api/client.js';
import { SeverityBadge, StatusIndicator, Timestamp, Loading, Failure, label } from '../components/ui.js';

export function List() {
  const [params] = useSearchParams();
  const page = listQuery.safeParse({ page: params.get('page') ?? undefined }).data?.page ?? 1;
  const query = useQuery({ queryKey: ['incidents', { page, limit: 20 }],
    queryFn: async ({ signal }) => incidentPage.parse(await request('/incidents?page=' + page + '&limit=20', { signal })) });
  const info = query.data?.pagination;
  if (info && page > Math.max(1, info.totalPages)) return <Navigate replace to={'?page=' + Math.max(1,info.totalPages)} />;
  return <>
    <div className="row mb-7"><h1>Incidents</h1>
      <Link className="btn primary" to="/incidents/new"><Plus />New incident</Link></div>
    {query.isPending ? <Loading /> : query.error ? <Failure error={query.error} retry={() => void query.refetch()} /> :
      !query.data.data.length ? <section className="empty"><Inbox /><h2>No incidents yet</h2>
        <Link className="underline" to="/incidents/new">Create your first incident</Link></section> :
      <div className="gridbox">
        <div className="entry headings">{['Incident','Severity','Status','Assignee','Created'].map(h => <span key={h}>{h}</span>)}</div>
        {query.data.data.map(i => <article className="entry" key={i.id}>
          <div><Link to={'/incidents/' + i.id}>{i.title}</Link><p>{label(i.affectedService)}</p></div>
          <SeverityBadge value={i.severity} /><StatusIndicator value={i.status} />
          <span className="person">{i.assignee ? <><Avatar name={i.assignee.name} />{i.assignee.name}</> : 'Unassigned'}</span>
          <Timestamp value={i.createdAt} />
        </article>)}
      </div>}
    {info && info.total > 0 && <div className="row mt-5 text-sub text-xs">
      <span>{info.total} incidents · Page {page} of {info.totalPages}</span>
      <div className="flex gap-2">
        {info.hasPrevious && <Link className="btn" aria-label="Previous page" to={'?page=' + (page-1)}><ChevronLeft /></Link>}
        {info.hasNext && <Link className="btn" aria-label="Next page" to={'?page=' + (page+1)}><ChevronRight /></Link>}
      </div></div>}
  </>;
}
