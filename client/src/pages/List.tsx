import { useRef } from 'react';
import { Pagination, sizes } from '../components/Pagination.js';
import { useQuery } from '@tanstack/react-query';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { Plus, Inbox } from 'lucide-react';
import { incidentPage, listQuery } from '@incidentflow/shared/incidents';
import { Avatar } from '../App.js';
import { request } from '../api/client.js';
import { SeverityBadge, StatusIndicator, Timestamp, Loading, Failure, label } from '../components/ui.js';

export function List() {
  const [params, setParams] = useSearchParams();
  const heading = useRef<HTMLHeadingElement>(null);
  const page = listQuery.safeParse({ page: params.get('page') ?? undefined }).data?.page ?? 1;
  const requested = Number(params.get('limit'));
  const limit = sizes.includes(requested) ? requested : 10;
  function search(next: number, size = limit) {
    const copy = new URLSearchParams(params);
    copy.set('page', String(next));
    copy.set('limit', String(size));
    return '?' + copy.toString();
  }
  function go(next: number, size = limit) {
    setParams(search(next, size));
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView?.({ block: 'start' });
  }
  const query = useQuery({ queryKey: ['incidents', { page, limit }],
    queryFn: async ({ signal }) => incidentPage.parse(await request('/incidents?page=' + page + '&limit=' + limit, { signal })) });
  const info = query.data?.pagination;
  const target = info && !query.isFetching ? Math.min(page, Math.max(1, info.totalPages)) : page;
  if ('?' + params.toString() !== search(target)) return <Navigate replace to={search(target)} />;
  return <>
    <div className="row mb-7"><h1 className="scroll-mt-6" ref={heading} tabIndex={-1}>Incidents</h1>
      <Link className="btn primary" to="/incidents/new"><Plus />New incident</Link></div>
    {query.isPending ? <Loading /> : query.error ? <Failure error={query.error} retry={() => void query.refetch()} /> :
      !query.data.data.length ? <section className="empty"><Inbox /><h2>No incidents yet</h2>
        <Link className="underline" to="/incidents/new">Create your first incident</Link></section> :
      <div className="gridbox">
        <div className="entry headings">{['Incident','Severity','Status','Assignee','Created'].map(h => <span key={h}>{h}</span>)}</div>
        {query.data.data.map(i => <article className="entry" key={i.id}>
          <div><Link state={{ listSearch: search(page) }} to={'/incidents/' + i.id}>{i.title}</Link><p>{label(i.affectedService)}</p></div>
          <SeverityBadge value={i.severity} /><StatusIndicator value={i.status} />
          <span className="person">{i.assignee ? <><Avatar name={i.assignee.name} />{i.assignee.name}</> : 'Unassigned'}</span>
          <Timestamp value={i.createdAt} />
        </article>)}
      </div>}
    {info && info.total > 0 && <Pagination info={info} go={go} />}
  </>;
}
