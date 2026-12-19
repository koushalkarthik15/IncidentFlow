import { Link } from 'react-router-dom';
import { ArrowRight, Plus } from 'lucide-react';
import { useSummary } from '../api/dashboard.js';
import { useIncidents } from '../api/incidents.js';
import { IncidentTable } from '../components/IncidentTable.js';
import { ActivityChart } from '../components/ActivityChart.js';
import { Failure, Loading } from '../components/ui.js';
import { duration } from '../lib/format.js';

function Metric({ title, value, hint, critical }: {
  title: string; value: number | string; hint: string; critical?: boolean;
}) {
  return <div className="metric">
    <dt>{title}</dt>
    <dd className={critical && value ? 'text-critical' : 'text-ink'}>{value}</dd>
    <dd className="text-xs text-sub">{hint}</dd>
  </div>;
}

function Metrics() {
  const query = useSummary();
  if (query.isPending) return <div className="metrics" role="status" aria-label="Loading metrics">
    {[1,2,3,4].map(i => <div className="metric animate-pulse" key={i}><div className="h-20 bg-hover" /></div>)}
  </div>;
  if (query.error) return <Failure error={query.error} retry={() => void query.refetch()} />;
  const data = query.data;
  return <dl className="metrics" aria-label="Incident metrics">
    <Metric title="Active incidents" value={data.activeIncidents} hint="Open and investigating" />
    <Metric title="Critical incidents" value={data.criticalActiveIncidents} hint="Active SEV1 incidents" critical />
    <Metric title="Resolved incidents" value={data.resolvedIncidents} hint="Last 30 days" />
    <Metric title="Avg. resolution time" value={duration(data.averageResolutionMinutes)} hint="Last 30 days" />
  </dl>;
}

function Recent() {
  const query = useIncidents({ page: 1, limit: 5 });
  if (query.isPending) return <Loading />;
  if (query.error) return <Failure error={query.error} retry={() => void query.refetch()} />;
  return query.data.data.length ? <IncidentTable rows={query.data.data} /> :
    <p className="empty">No incidents yet</p>;
}

export function Dashboard() {
  return <>
    <div className="row mb-7">
      <div><h1>Overview</h1><p>Monitor your team’s incident activity.</p></div>
      <Link className="btn primary" to="/incidents/new"><Plus />New incident</Link>
    </div>
    <Metrics />
    <ActivityChart />
    <section className="mt-9">
      <div className="row mb-4"><h2>Recent incidents</h2>
        <Link className="flex items-center gap-2 text-sub hover:text-ink py-2" to="/incidents">View all incidents<ArrowRight /></Link>
      </div>
      <Recent />
    </section>
  </>;
}
