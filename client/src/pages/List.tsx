import { useRef } from 'react';
import { Pagination, sizes } from '../components/Pagination.js';
import { useIncidents } from '../api/incidents.js';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { Plus, Inbox } from 'lucide-react';
import { IncidentFilters, type Filters } from '../components/IncidentFilters.js';
import { listQuery, severity, status, searchText } from '@incidentflow/shared/incidents';
import { IncidentTable } from '../components/IncidentTable.js';
import { Loading, Failure } from '../components/ui.js';

export function List() {
  const [params, setParams] = useSearchParams();
  const heading = useRef<HTMLHeadingElement>(null);
  function single(key: string) {
    const values = params.getAll(key);
    return values.length === 1 ? values[0] : undefined;
  }
  const page = listQuery.safeParse({ page: single('page') }).data?.page ?? 1;
  const limit = sizes.find(size => String(size) === single('limit')) ?? 10;
  const filters: Filters = {
    search: searchText.safeParse(single('search')).data,
    status: status.safeParse(single('status')).data,
    severity: severity.safeParse(single('severity')).data,
  };
  const filtered = Object.values(filters).some(Boolean);
  function search(next: number, size = limit, values = filters) {
    const copy = new URLSearchParams(params);
    for (const key of ['search','status','severity'] as const) {
      const value = values[key];
      if (value) copy.set(key, value);
      else copy.delete(key);
    }
    copy.set('page', String(next));
    copy.set('limit', String(size));
    return '?' + copy.toString();
  }
  function commit(values: Filters, replace = false) {
    setParams(search(1, limit, values), { replace });
  }
  function go(next: number, size = limit) {
    setParams(search(next, size));
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView?.({ block: 'start' });
  }
  const query = useIncidents({ page, limit, ...filters });
  const info = query.data?.pagination;
  const target = info && !query.isFetching ? Math.min(page, Math.max(1, info.totalPages)) : page;
  if ('?' + params.toString() !== search(target)) return <Navigate replace to={search(target)} />;
  return <>
    <div className="row mb-7"><h1 className="scroll-mt-6" ref={heading} tabIndex={-1}>Incidents</h1>
      <Link className="btn primary" to="/incidents/new"><Plus />New incident</Link></div>
    <IncidentFilters filters={filters} commit={commit} />
    {query.isPending ? <Loading /> : query.error ? <Failure error={query.error} retry={() => void query.refetch()} /> :
      !query.data.data.length && filtered ? <section className="empty"><h2>No incidents match your filters.</h2>
        <button onClick={() => commit({})}>Clear filters</button></section> :
      !query.data.data.length ? <section className="empty"><Inbox /><h2>No incidents yet</h2>
        <Link className="underline" to="/incidents/new">Create your first incident</Link></section> :
      <IncidentTable rows={query.data.data} listSearch={search(page)} />}
    {info && info.total > 0 && <Pagination info={info} go={go} />}
  </>;
}
