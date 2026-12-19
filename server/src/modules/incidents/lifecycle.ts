import {
  editableFields, type ActivityAction, type ActivityChange, type CreateIncident,
  type IncidentStatus, type StatusInput,
} from '@incidentflow/shared/incidents';
import { ApiError } from '../../middleware.js';

export function creationChanges(input: CreateIncident): ActivityChange[] {
  const changes: ActivityChange[] = editableFields.map(field => ({
    field, previousValue: null, newValue: input[field],
  }));
  changes.push({ field: 'status', previousValue: null, newValue: 'OPEN' });
  if (input.assigneeId) changes.push({
    field: 'assigneeId', previousValue: null, newValue: input.assigneeId.toLowerCase(),
  });
  return changes;
}

export function assignmentChange(previousValue: string | null, newValue: string | null): ActivityChange {
  if (previousValue === newValue) throw new ApiError(422, 'NO_CHANGES', 'Assignee is unchanged.');
  return { field: 'assigneeId', previousValue, newValue };
}

export type LifecycleState = {
  status: IncidentStatus;
  resolvedAt: Date | null;
  resolutionNote: string | null;
};

export function transition(current: LifecycleState, input: Pick<StatusInput, 'status' | 'note'>,
  now: Date): { fields: LifecycleState; changes: ActivityChange[]; action: ActivityAction; note: string | null } {
  const { status } = input;
  if (status === current.status || status === 'OPEN') {
    throw new ApiError(409, 'INVALID_TRANSITION', 'This status transition is not allowed.');
  }
  const changes: ActivityChange[] = [
    { field: 'status', previousValue: current.status, newValue: status },
  ];
  const fields: LifecycleState = { status, resolutionNote: null, resolvedAt: null };
  if (current.status === 'OPEN' && status === 'INVESTIGATING') {
    if (input.note !== undefined) {
      throw new ApiError(422, 'VALIDATION_ERROR', 'Starting an investigation does not accept a note.');
    }
    return { fields, changes, action: 'INVESTIGATION_STARTED', note: null };
  }

  const resolving = status === 'RESOLVED';
  const note = input.note?.trim();
  const max = resolving ? 2000 : 1000;
  if (!note || note.length < 5 || note.length > max) {
    throw new ApiError(422, 'VALIDATION_ERROR', resolving
      ? 'Provide a resolution note of 5 to 2000 characters.'
      : 'Provide a reopening reason of 5 to 1000 characters.');
  }
  if (resolving) {
    fields.resolvedAt = now;
    fields.resolutionNote = note;
  }
  changes.push(
    { field: 'resolvedAt', previousValue: current.resolvedAt?.toISOString() ?? null,
      newValue: fields.resolvedAt?.toISOString() ?? null },
    { field: 'resolutionNote', previousValue: current.resolutionNote, newValue: fields.resolutionNote },
  );
  return { fields, changes, note, action: resolving ? 'INCIDENT_RESOLVED' : 'INCIDENT_REOPENED' };
}
