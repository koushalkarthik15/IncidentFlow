import { useLayoutEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { status, severity, type ListQuery } from '@incidentflow/shared/incidents';
import { label, ranks } from './ui.js';

export type Filters = Pick<ListQuery, 'status' | 'severity' | 'search'>;

export function IncidentFilters({ filters, commit }: {
  filters: Filters; commit: (values: Filters, replace?: boolean) => void;
}) {
  const location = useLocation();
  const [draft, setDraft] = useState(filters.search ?? '');
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const input = useRef<HTMLInputElement>(null);
  useLayoutEffect(() => {
    setDraft(filters.search ?? '');
    return () => clearTimeout(timer.current);
  }, [location.key, filters.search]);

  function submit(value: string, replace = false) {
    clearTimeout(timer.current);
    const search = value.trim() || undefined;
    if (search !== filters.search) commit({ ...filters, search }, replace);
    else setDraft(search ?? '');
  }
  function choose(next: Filters) {
    clearTimeout(timer.current);
    commit({ ...filters, search: draft.trim() || undefined, ...next });
  }
  return <form className="filters" role="search" onSubmit={e => { e.preventDefault(); submit(draft); }}>
    <div className="relative min-w-0">
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
      <input ref={input} aria-label="Search incidents" placeholder="Search incidents" maxLength={100}
        className="px-10" value={draft} onChange={e => {
          const value = e.target.value;
          setDraft(value);
          clearTimeout(timer.current);
          timer.current = setTimeout(() => submit(value, true), 300);
        }} />
      {draft && <button type="button" className="absolute right-0 inset-y-0 border-0 bg-transparent"
        aria-label="Clear search" onClick={() => { submit(''); input.current?.focus(); }}><X /></button>}
    </div>
    <select aria-label="Status" value={filters.status ?? ''}
      onChange={e => choose({ status: status.safeParse(e.target.value).data })}>
      <option value="">All statuses</option>
      {status.options.map(s => <option value={s} key={s}>{label(s)}</option>)}
    </select>
    <select aria-label="Severity" value={filters.severity ?? ''}
      onChange={e => choose({ severity: severity.safeParse(e.target.value).data })}>
      <option value="">All severities</option>
      {severity.options.map(s => <option value={s} key={s}>{s} · {ranks[s]}</option>)}
    </select>
    <button type="button" disabled={!draft && !Object.values(filters).some(Boolean)}
      onClick={() => { clearTimeout(timer.current); setDraft(''); commit({}); }}>Clear filters</button>
  </form>;
}
