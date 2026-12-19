import { listLocation } from '../lib/listLocation.js';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useLocation } from 'react-router-dom';
import { z } from 'zod';
import { userSummarySchema } from '@incidentflow/shared/auth';
import { incidentPage, type ListQuery, incidentDto, type CreateIncident, type EditIncident, type AssignmentInput, type StatusInput } from '@incidentflow/shared/incidents';
import { request } from './client.js';

import { activityKey, summaryKey } from './dashboard.js';

export function useIncidents(input: ListQuery) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(input)) {
    if (value !== undefined) params.set(key, String(value));
  }
  return useQuery({ queryKey: ['incidents', input],
    queryFn: async ({ signal }) => incidentPage.parse(await request('/incidents?' + params, { signal })) });
}

const result = z.object({ data: incidentDto });
export function useUsers() {
  return useQuery({ queryKey: ['users'], queryFn: async ({ signal }) =>
    z.object({ data: userSummarySchema.array() }).parse(await request('/users', { signal })).data });
}

type Write = { kind: 'create'; body: CreateIncident } |
  { kind: 'edit'; body: EditIncident } | { kind: 'assignee'; body: AssignmentInput } |
  { kind: 'status'; body: StatusInput } | { kind: 'delete'; expectedRevision: number };

export function useWrite(id = '', done?: () => void) {
  const cache = useQueryClient();
  const navigate = useNavigate();
  const { state } = useLocation();
  const base = '/incidents/' + id;
  return useMutation({
    retry: false,
    mutationFn: async (action: Write) => {
      if (action.kind === 'delete') {
        await request(base + '?expectedRevision=' + action.expectedRevision, { method: 'DELETE' });
        return null;
      }
      const create = action.kind === 'create';
      const path = create ? '/incidents' : base + (action.kind === 'edit' ? '' : '/' + action.kind);
      return result.parse(await request(path, { method: create ? 'POST' : 'PATCH', body: action.body })).data;
    },
    onSuccess: async (data, action) => {
      await cache.cancelQueries({ queryKey: ['incident', id] });
      if (data) {
        cache.setQueryData(['incident', data.id], data);
        void cache.invalidateQueries({ queryKey: ['history', data.id] });
      } else {
        cache.removeQueries({ queryKey: ['incident', id] });
        cache.removeQueries({ queryKey: ['history', id] });
      }
      void cache.invalidateQueries({ queryKey: ['incidents'] });
      if (action.kind === 'create' || action.kind === 'delete') {
        void cache.invalidateQueries({ queryKey: activityKey });
      }
      if (action.kind !== 'assignee' && (action.kind !== 'edit' || action.body.severity !== undefined)) {
        void cache.invalidateQueries({ queryKey: summaryKey });
      }
      done?.();
      if (['create','edit','delete'].includes(action.kind)) {
        navigate(data ? '/incidents/' + data.id : listLocation(state), { replace: true, state });
      }
      const message = { create: 'Incident created', edit: 'Changes saved', delete: 'Incident deleted',
        status: 'Status updated', assignee: 'Assignment updated' }[action.kind];
      window.dispatchEvent(new CustomEvent('notice', { detail: message }));
    },
  });
}
