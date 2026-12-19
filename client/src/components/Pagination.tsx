import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { IncidentPage } from '@incidentflow/shared/incidents';

export const sizes = [10, 20, 50];

export function pageNumbers(page: number, last: number) {
  if (last <= 7) return Array.from({ length: last }, (_, i) => i + 1);
  if (page <= 4) return [1, 2, 3, 4, 5, null, last];
  if (page >= last - 3) return [1, null, last - 4, last - 3, last - 2, last - 1, last];
  return [1, null, page - 1, page, page + 1, null, last];
}

export function Pagination({ info, go }: {
  info: IncidentPage['pagination'];
  go: (page: number, limit?: number) => void;
}) {
  const { page, totalPages, limit, total, hasPrevious, hasNext } = info;
  return <nav aria-label="Incident pages" className="pager">
    <span aria-live="polite">Showing {(page - 1) * limit + 1}–{Math.min(page * limit, total)} of {total} {total === 1 ? 'incident' : 'incidents'}</span>
    <label>Rows per page
      <select value={limit} onChange={e => go(1, Number(e.target.value))}>
        {sizes.map(size => <option key={size}>{size}</option>)}
      </select>
    </label>
    <div className="pages">
      <button disabled={!hasPrevious} onClick={() => go(page - 1)}><ChevronLeft />Previous</button>
      <div className="numbers">
        {pageNumbers(page, totalPages).map((n, i) => n === null
          ? <span aria-hidden key={'gap' + i}>…</span>
          : <button key={n} aria-label={'Page ' + n} aria-current={n === page ? 'page' : undefined}
              onClick={() => n !== page && go(n)}>{n}</button>)}
      </div>
      <button disabled={!hasNext} onClick={() => go(page + 1)}>Next<ChevronRight /></button>
    </div>
  </nav>;
}
