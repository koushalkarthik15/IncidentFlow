import type { Connection } from 'mongoose';
import { activityDays, dashboardActivity, dashboardSummary, type DashboardSummary } from '@incidentflow/shared/dashboard';
import { incidents } from '../incidents/incident.model.js';

const windowMs = 30 * 24 * 60 * 60 * 1000;

export async function getActivity(db: Connection, now = new Date()) {
  const start = new Date(now);
  start.setUTCHours(0, 0, 0, 0);
  start.setUTCDate(start.getUTCDate() - activityDays + 1);
  const totals = await incidents(db).aggregate<{ _id: string; count: number }>([
    { $match: { deletedAt: null, createdAt: { $gte: start, $lte: now } } },
    { $group: {
      _id: { $dateToString: { date: '$createdAt', format: '%Y-%m-%d', timezone: 'UTC' } },
      count: { $sum: 1 },
    } },
  ]);
  const counts = new Map(totals.map(day => [day._id, day.count]));
  // Build the calendar in order, including days absent from the aggregate.
  const data = Array.from({ length: activityDays }, (_, index) => {
    const date = new Date(start.getTime() + index * 86400000).toISOString().slice(0, 10);
    return { date, count: counts.get(date) ?? 0 };
  });
  return dashboardActivity.parse({ data });
}
type Metrics = Omit<DashboardSummary, 'generatedAt' | 'windowStart' | 'windowEnd'>;

export async function getSummary(db: Connection, now = new Date()): Promise<DashboardSummary> {
  const start = new Date(now.getTime() - windowMs);
  const active = { $in: ['$status', ['OPEN', 'INVESTIGATING']] };
  const resolved = { $and: [
    { $eq: ['$status', 'RESOLVED'] },
    { $gte: ['$resolvedAt', start] },
    { $lte: ['$resolvedAt', now] },
  ] };
  const [metrics] = await incidents(db).aggregate<Metrics>([
    { $match: { deletedAt: null } },
    { $group: {
      _id: null,
      activeIncidents: { $sum: { $cond: [active, 1, 0] } },
      criticalActiveIncidents: { $sum: { $cond: [
        { $and: [active, { $eq: ['$severity', 'SEV1'] }] }, 1, 0,
      ] } },
      resolvedIncidents: { $sum: { $cond: [resolved, 1, 0] } },
      // MongoDB excludes nulls from the average, including reopened incidents.
      averageResolutionMinutes: { $avg: { $cond: [
        resolved, { $divide: [{ $subtract: ['$resolvedAt', '$createdAt'] }, 60000] }, null,
      ] } },
    } },
    { $project: { _id: 0 } },
  ]);
  const end = now.toISOString();
  return dashboardSummary.parse({
    ...metrics ?? {
      activeIncidents: 0, criticalActiveIncidents: 0,
      resolvedIncidents: 0, averageResolutionMinutes: null,
    },
    generatedAt: end, windowStart: start.toISOString(), windowEnd: end,
  });
}
