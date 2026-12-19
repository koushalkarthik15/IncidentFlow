import { type ClientSession, type Connection, Types } from 'mongoose';
import {
  editableFields, incidentDto, type ActivityAction, type ActivityChange,
  type CreateIncident, type EditIncident, type IncidentPage, type ListQuery,
} from '@incidentflow/shared/incidents';
import { incidents } from './incident.model.js';
import { activities } from '../activities/activity.model.js';
import { users } from '../users/user.model.js';
import { ApiError } from '../../middleware.js';

type Incident = ReturnType<ReturnType<typeof incidents>['hydrate']>;
const missing = () => new ApiError(404, 'INCIDENT_NOT_FOUND', 'Incident not found.');
const conflict = (revision: number) => new ApiError(409, 'REVISION_CONFLICT',
  'This incident was updated by another user.', revision);

export async function incidentService(db: Connection) {
  const Incident = incidents(db);
  const Activity = activities(db);
  const User = users(db);
  await Incident.init();
  await Activity.init();
  const indexes = await Activity.listIndexes();
  if (!indexes.some(i => i.unique && i.key.incidentId === 1 && i.key.incidentRevision === 1 &&
    Object.keys(i.key).length === 2 && !i.partialFilterExpression)) {
    throw new Error('Missing unique incident revision index');
  }

  async function present(rows: Incident[], session?: ClientSession) {
    const ids = rows.flatMap(row => [row.reporter, row.assignee]).filter(Boolean);
    const people = await User.find({ _id: { $in: ids } }).select('name role isActive')
      .session(session ?? null).lean();
    const summaries = new Map(people.map(({ _id, name, role, isActive }) =>
      [_id.toString(), { id: _id.toString(), name, role, isActive }]));
    return rows.map(row => incidentDto.parse({
      id: row._id.toString(), title: row.title, description: row.description,
      affectedService: row.affectedService, severity: row.severity, status: row.status,
      reporter: summaries.get(row.reporter.toString()),
      assignee: row.assignee ? summaries.get(row.assignee.toString()) : null,
      resolutionNote: row.resolutionNote, resolvedAt: row.resolvedAt?.toISOString() ?? null,
      revision: row.revision, createdAt: row.createdAt.toISOString(), updatedAt: row.updatedAt.toISOString(),
    }));
  }

  async function record(row: Incident, actorId: string, action: ActivityAction,
    changes: ActivityChange[], session: ClientSession) {
    await new Activity({
      incidentId: row._id, actorId, action, changes, incidentRevision: row.revision,
    }).save({ session });
  }

  function create(input: CreateIncident, actorId: string) {
    return db.transaction(async session => {
      const { assigneeId, ...fields } = input;
      if (assigneeId && !await User.exists({ _id: assigneeId, isActive: true }).session(session)) {
        throw new ApiError(422, 'INVALID_ASSIGNEE', 'Assignee must be an active user.');
      }
      const row = await new Incident({
        ...fields, reporter: actorId, assignee: assigneeId ?? null,
      }).save({ session });
      const changes: ActivityChange[] = editableFields.map(field => ({
        field, previousValue: null, newValue: row[field],
      }));
      changes.push({ field: 'status', previousValue: null, newValue: row.status });
      if (row.assignee) changes.push({
        field: 'assigneeId', previousValue: null, newValue: row.assignee.toString(),
      });
      await record(row, actorId, 'INCIDENT_CREATED', changes, session);
      return (await present([row], session))[0]!;
    });
  }

  async function list({ page, limit }: ListQuery): Promise<IncidentPage> {
    const filter = { deletedAt: null };
    const total = await Incident.countDocuments(filter);
    const totalPages = Math.ceil(total / limit);
    const rows = page > totalPages ? [] : await Incident.find(filter)
      .sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit);
    return {
      data: rows.length ? await present(rows) : [],
      pagination: { page, limit, total, totalPages, hasNext: page < totalPages, hasPrevious: page > 1 },
    };
  }

  async function detail(id: string) {
    const row = await Incident.findOne({ _id: id, deletedAt: null });
    if (!row) throw missing();
    return (await present([row]))[0]!;
  }

  type Mutation = { kind: 'edit'; input: EditIncident } | { kind: 'delete'; input: { expectedRevision: number } };
  function mutate(id: string, actorId: string, mutation: Mutation) {
    return db.transaction(async session => {
      const row = await Incident.findOne({ _id: id, deletedAt: null }).session(session);
      if (!row) throw missing();
      const revision = mutation.input.expectedRevision;
      if (row.revision !== revision) throw conflict(row.revision);
      const changes: ActivityChange[] = [];
      const fields: Record<string, string | Date | Types.ObjectId> = {};
      if (mutation.kind === 'edit') {
        if (row.status === 'RESOLVED') {
          throw new ApiError(409, 'INCIDENT_RESOLVED', 'Resolved incidents cannot be edited.');
        }
        for (const field of editableFields) {
          const value = mutation.input[field];
          if (value === undefined || value === row[field]) continue;
          changes.push({ field, previousValue: row[field], newValue: value });
          fields[field] = value;
        }
        if (!changes.length) throw new ApiError(422, 'NO_CHANGES', 'No fields changed.');
      } else {
        const now = new Date();
        fields.deletedAt = now;
        fields.deletedBy = new Types.ObjectId(actorId);
        changes.push(
          { field: 'deletedAt', previousValue: null, newValue: now.toISOString() },
          { field: 'deletedBy', previousValue: null, newValue: actorId },
        );
      }

      // A write conflict causes the driver to rerun the entire callback on a fresh snapshot.
      const updated = await Incident.findOneAndUpdate({
        _id: id, revision, deletedAt: null,
        ...(mutation.kind === 'edit' ? { status: row.status } : {}),
      }, { $set: fields, $inc: { revision: 1 } }, {
        session, returnDocument: 'after', runValidators: true,
      });
      if (!updated) throw conflict(row.revision);
      await record(updated, actorId, mutation.kind === 'edit' ? 'INCIDENT_UPDATED' : 'INCIDENT_DELETED',
        changes, session);
      if (mutation.kind === 'edit') return (await present([updated], session))[0]!;
    });
  }

  return { create, list, detail, mutate };
}
