import { z } from 'zod';

export const dashboardSummary = z.strictObject({
  activeIncidents: z.int().nonnegative(),
  criticalActiveIncidents: z.int().nonnegative(),
  resolvedIncidents: z.int().nonnegative(),
  averageResolutionMinutes: z.number().finite().nullable(),
  generatedAt: z.iso.datetime(),
  windowStart: z.iso.datetime(),
  windowEnd: z.iso.datetime(),
});

export const dashboardResponse = z.strictObject({ data: dashboardSummary });
export type DashboardSummary = z.infer<typeof dashboardSummary>;
export type DashboardResponse = z.infer<typeof dashboardResponse>;

export const activityDays = 30;
export const dashboardActivity = z.strictObject({
  data: z.array(z.strictObject({
    date: z.iso.date(),
    count: z.int().nonnegative(),
  })).length(activityDays),
});
export type DashboardActivity = z.infer<typeof dashboardActivity>;
