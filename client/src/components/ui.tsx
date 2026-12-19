import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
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
export function Timestamp({ value }: { value: string }) {
  const date = new Date(value);
  const minutes = Math.max(0, Math.floor((Date.now() - date.getTime()) / 60000));
  return <time title={date.toLocaleString()} dateTime={value}>{minutes < 1 ? 'Just now' : minutes < 60
    ? minutes + 'm ago' : minutes < 1440 ? Math.floor(minutes/60) + 'h ago' : date.toLocaleDateString()}</time>;
}
export function Crumbs({ title }: { title: string }) {
  return <div className="crumb"><Link to="/incidents">Incidents</Link><ChevronRight />{title}</div>;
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
