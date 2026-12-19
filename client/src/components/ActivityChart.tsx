import { useState } from 'react';
import type { DashboardActivity } from '@incidentflow/shared/dashboard';
import { useActivity } from '../api/dashboard.js';
import { Failure } from './ui.js';

const short = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const full = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' });

export function ActivityChart() {
  const query = useActivity();
  return <section className="activity-chart" aria-labelledby="activity-heading">
    <h2 id="activity-heading">Incident activity</h2>
    <p className="text-xs">New incidents · Last 30 days in UTC, including today so far</p>
    {query.isPending ? <div role="status" className="h-40 animate-pulse bg-hover" aria-label="Loading activity" /> :
      query.error ? <Failure error={query.error} retry={() => void query.refetch()} /> :
      <Bars days={query.data} />}
  </section>;
}

function Bars({ days }: { days: DashboardActivity['data'] }) {
  const [selected, select] = useState(days.length - 1);
  const [hover, highlight] = useState<number | null>(null);
  const index = hover ?? selected;
  const total = days.reduce((sum, d) => sum + d.count, 0);
  const peak = Math.max(...days.map(d => d.count));
  function description(i: number) {
    const d = days[i]!;
    return full.format(new Date(d.date)) + ' · ' + d.count + (d.count === 1 ? ' incident' : ' incidents');
  }
  return <figure>
    <figcaption className="row text-xs my-4">
      <span>{total ? total + (total === 1 ? ' incident created' : ' incidents created') : 'No incidents created in this period'}</span>
      <span className="font-mono text-sub" aria-hidden>{description(index)}</span>
    </figcaption>
    <div className="activity-plot">
      <span className="axis" aria-hidden>{peak || 1}</span>
      <div className="bars" aria-hidden>
        {days.map((d, i) => <span key={d.date} className={i === index ? 'selected' : ''}
          style={{ height: (100 * d.count / (peak || 1)) + '%' }} />)}
      </div>
      <input type="range" min={0} max={days.length - 1} value={selected}
        aria-label="Daily incident creations in UTC" aria-valuetext={description(selected)}
        onChange={e => { highlight(null); select(Number(e.target.value)); }}
        onKeyDown={() => highlight(null)}
        onPointerMove={e => {
          if (e.pointerType !== 'mouse' || e.buttons) return;
          const rect = e.currentTarget.getBoundingClientRect();
          highlight(Math.max(0, Math.min(days.length - 1, Math.floor((e.clientX - rect.left) / rect.width * days.length))));
        }}
        onPointerLeave={() => highlight(null)} onBlur={() => highlight(null)} />
    </div>
    <div className="row text-xs font-mono text-muted mt-2" aria-hidden>
      {[0, 9, 19, 29].map(i => <span key={i}>{short.format(new Date(days[i]!.date))}</span>)}
    </div>
    <ul className="sr-only">{days.map((d, i) => <li key={d.date}>{description(i)}</li>)}</ul>
  </figure>;
}
