import { z } from 'zod';
import { userSummarySchema } from './auth.js';

export const objectId = z.string().regex(/^[a-f\d]{24}$/i);
export const severity = z.enum(['SEV1', 'SEV2', 'SEV3', 'SEV4']);
export const status = z.enum(['OPEN', 'INVESTIGATING', 'RESOLVED']);
export const affectedService = z.enum(['PAYMENTS', 'API', 'AUTHENTICATION', 'DATABASE', 'NOTIFICATIONS']);
export const expectedRevision = z.int().positive();
export const assignmentInput = z.strictObject({ expectedRevision, assigneeId: objectId.nullable() });
export const statusInput = z.strictObject({ expectedRevision, status, note: z.string().trim().optional() });
export type AssignmentInput = z.infer<typeof assignmentInput>;
export type StatusInput = z.infer<typeof statusInput>;
export const editable = {
  title: z.string().trim().min(5).max(150),
  description: z.string().trim().min(10).max(5000),
  affectedService, severity,
};
export const editableFields = ['title', 'description', 'affectedService', 'severity'] as const;
export const createIncident = z.strictObject({
  ...editable, assigneeId: objectId.nullable().optional(),
});
export const editIncident = z.strictObject(editable).partial().extend({ expectedRevision })
  .refine(input => editableFields.some(field => input[field] !== undefined), 'EMPTY_PATCH');
const positiveDigits = z.string().regex(/^[1-9]\d*$/).transform(Number).pipe(expectedRevision);
export const deleteQuery = z.strictObject({ expectedRevision: positiveDigits });
export const paginationQuery = z.strictObject({
  page: positiveDigits.default(1),
  limit: positiveDigits.pipe(z.number().max(50)).default(20),
});
export const searchText = z.string().trim().min(1).max(100);
export const listQuery = paginationQuery.extend({
  search: searchText.optional(),
  status: status.optional(),
  severity: severity.optional(),
});
const summary = userSummarySchema.extend({ id: objectId });
export const incidentDto = z.strictObject({
  id: objectId, ...editable, status, reporter: summary, assignee: summary.nullable(),
  resolutionNote: z.string().nullable(), resolvedAt: z.iso.datetime().nullable(),
  revision: expectedRevision, createdAt: z.iso.datetime(), updatedAt: z.iso.datetime(),
});
export const incidentPage = z.strictObject({
  data: z.array(incidentDto),
  pagination: z.strictObject({
    page: expectedRevision, limit: expectedRevision.max(50), total: z.int().nonnegative(),
    totalPages: z.int().nonnegative(), hasNext: z.boolean(), hasPrevious: z.boolean(),
  }),
});
export const activityAction = z.enum([
  'INCIDENT_CREATED', 'INCIDENT_UPDATED', 'INCIDENT_DELETED',
  'ASSIGNMENT_CHANGED', 'INVESTIGATION_STARTED', 'INCIDENT_RESOLVED', 'INCIDENT_REOPENED',
]);
export const changeField = z.enum([...editableFields, 'status', 'assigneeId',
  'deletedAt', 'deletedBy', 'resolutionNote', 'resolvedAt']);
const value = z.string().max(5000).nullable();
export const activityChange = z.strictObject({
  field: changeField, previousValue: value, newValue: value,
});
export type Severity = z.infer<typeof severity>;
export type IncidentStatus = z.infer<typeof status>;
export type AffectedService = z.infer<typeof affectedService>;
export type ObjectIdString = z.infer<typeof objectId>;
export type ExpectedRevision = z.infer<typeof expectedRevision>;
export type CreateIncident = z.infer<typeof createIncident>;
export type EditIncident = z.infer<typeof editIncident>;
export type DeleteQuery = z.infer<typeof deleteQuery>;
export type ListQuery = z.infer<typeof listQuery>;
export type IncidentDto = z.infer<typeof incidentDto>;
export type IncidentPage = z.infer<typeof incidentPage>;
export type ActivityAction = z.infer<typeof activityAction>;
export type ActivityChange = z.infer<typeof activityChange>;
export const activityDto = z.strictObject({
  id: objectId, incidentId: objectId, actor: summary, action: activityAction,
  changes: z.array(activityChange).min(1).max(10), note: z.string().max(5000).nullable(),
  incidentRevision: expectedRevision, createdAt: z.iso.datetime(),
});
export const activityPage = z.strictObject({
  data: z.array(activityDto), pagination: incidentPage.shape.pagination,
});
export type ActivityDto = z.infer<typeof activityDto>;
export type ActivityPage = z.infer<typeof activityPage>;
