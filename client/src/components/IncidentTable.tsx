import { Link } from 'react-router-dom';
import type { IncidentDto } from '@incidentflow/shared/incidents';
import { Avatar } from '../App.js';
import { SeverityBadge, StatusIndicator, Timestamp, label } from './ui.js';

export function IncidentTable({ rows, listSearch }: { rows: IncidentDto[]; listSearch?: string }) {
  return <div className="gridbox">
    <div className="entry headings">{['Incident','Severity','Status','Assignee','Created'].map(h => <span key={h}>{h}</span>)}</div>
    {rows.map(i => <article className="entry" key={i.id}>
      <div><Link state={{ listSearch }} to={'/incidents/' + i.id}>{i.title}</Link><p>{label(i.affectedService)}</p></div>
      <SeverityBadge value={i.severity} /><StatusIndicator value={i.status} />
      <span className="person">{i.assignee ? <><Avatar name={i.assignee.name} />{i.assignee.name}</> : 'Unassigned'}</span>
      <Timestamp value={i.createdAt} />
    </article>)}
  </div>;
}
