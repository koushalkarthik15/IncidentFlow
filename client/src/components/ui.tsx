import { timestamp } from '../lib/format.js';
import { listLocation } from '../lib/listLocation.js';
import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import type { Severity, IncidentStatus } from '@incidentflow/shared/incidents';
import { ApiError, explain } from '../api/client.js';

export function label(value: string) {
  return value === 'API' ? value : value.charAt(0) + value.slice(1).toLowerCase();
}
export const ranks = { SEV1: 'Critical', SEV2: 'High', SEV3: 'Medium', SEV4: 'Low' };
export function SeverityBadge({ value }: { value: Severity }) {
  return <span className={'badge ' + value} title={ranks[value]}>{value}</span>;
}
export function StatusIndicator({ value }: { value: IncidentStatus }) {
  return <span className={'state ' + value}>{label(value)}</span>;
}
export function Timestamp({ value, withTime = false }: { value: string; withTime?: boolean }) {
  const { title, text } = timestamp(value, withTime);
  return <time title={title} dateTime={value}>{text}</time>;
}
export function Crumbs({ title, id }: { title: string; id?: string }) {
  const { state } = useLocation();
  const [expanded, setExpanded] = useState(false);
  return <div className="crumb"><Link to={listLocation(state)}>Incidents</Link><ChevronRight />
    {id ? <button className="min-w-0 border-0 bg-transparent px-1" title={id}
      aria-label={(expanded ? 'Shorten ID ' : 'Show full ID ') + id}
      aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
      <span>{expanded ? id : id.slice(0, 6) + '…' + id.slice(-4)}</span>
    </button> : title}</div>;
}
export function Loading() {
  return <div role="status" className="stack" aria-label="Loading">{[1,2,3,4].map(i =>
    <div key={i} className="h-16 animate-pulse rounded-md bg-secondary" />)}</div>;
}
export function Failure({ error, retry, id }: { error: unknown; retry?: () => void; id?: string }) {
  if (!error) return null;
  return <div role="alert">{explain(error)}
    {retry && <button className="ml-2" onClick={retry} type="button">Retry</button>}
    {id && error instanceof ApiError && error.code === 'REVISION_CONFLICT' &&
      <a className="underline block" href={'/incidents/' + id} target="_blank" rel="noreferrer">Review latest revision in a new tab</a>}
  </div>;
}
export function Toast() {
  const [message, set] = useState('');
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    function show(e: Event) {
      set((e as CustomEvent<string>).detail);
      clearTimeout(timer);
      timer = setTimeout(() => set(''), 3000);
    }
    window.addEventListener('notice', show);
    return () => { clearTimeout(timer); window.removeEventListener('notice', show); };
  }, []);
  return message ? <div role="status" className="toast">{message}</div> : null;
}
