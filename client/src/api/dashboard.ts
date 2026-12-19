import { useQuery } from '@tanstack/react-query';
import { dashboardActivity, dashboardResponse } from '@incidentflow/shared/dashboard';
import { request } from './client.js';

export const summaryKey = ['dashboard', 'summary'] as const;
export const activityKey = ['dashboard', 'activity'] as const;

export function useActivity() {
  return useQuery({ queryKey: activityKey, queryFn: async ({ signal }) =>
    dashboardActivity.parse(await request('/dashboard/activity', { signal })).data });
}

export function useSummary() {
  return useQuery({ queryKey: summaryKey, queryFn: async ({ signal }) =>
    dashboardResponse.parse(await request('/dashboard/summary', { signal })).data });
}
