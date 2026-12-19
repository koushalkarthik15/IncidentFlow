import { type ClientSession, type Connection, Types } from 'mongoose';
import {
  activityDto, status, type ActivityPage, type AssignmentInput, type StatusInput,
  editableFields, incidentDto, type ActivityAction, type ActivityChange,
  type CreateIncident, type EditIncident, type IncidentPage, type ListQuery,
} from '@incidentflow/shared/incidents';
import { assignmentChange, creationChanges, transition } from './lifecycle.js';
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

  async function summariesFor(ids: Types.ObjectId[], session?: ClientSession) {
    const people = await User.find({ _id: { $in: ids } }).select('name role isActive')
      .session(session ?? null).lean();
    return new Map(people.map(({ _id, name, role, isActive }) =>
      [_id.toString(), { id: _id.toString(), name, role, isActive }]));
  }

  async function present(rows: Incident[], session?: ClientSession) {
    const ids = rows.flatMap(row => row.assignee ? [row.reporter, row.assignee] : [row.reporter]);
    const summaries = await summariesFor(ids, session);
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
    changes: ActivityChange[], session: ClientSession, note: string | null = null) {
    await new Activity({
      incidentId: row._id, actorId, action, changes, note, incidentRevision: row.revision,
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
      await record(row, actorId, 'INCIDENT_CREATED', creationChanges(input), session);
      return (await present([row], session))[0]!;
    });
  }

  async function list({ page, limit, search, status: state, severity }: ListQuery): Promise<IncidentPage> {
    // Treat quotes and negation as separators, not MongoDB search syntax.
    const words = search?.replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
    const filter = {
      deletedAt: null,
      ...(state && { status: state }),
      ...(severity && { severity }),
      ...(search && { $text: { $search: words ?? '' } }),
    };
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

  async function timeline(id: string, { page, limit }: ListQuery): Promise<ActivityPage> {
    const row = await Incident.findOne({ _id: id, deletedAt: null }).select('revision').lean();
    if (!row) throw missing();
    // Freeze the upper bound at the visible revision, including during concurrent deletion.
    const filter = { incidentId: row._id, incidentRevision: { $lte: row.revision } };
    const total = await Activity.countDocuments(filter);
    const totalPages = Math.ceil(total / limit);
    const events = page > totalPages ? [] : await Activity.find(filter)
      .sort({ incidentRevision: -1 }).skip((page - 1) * limit).limit(limit).lean();
    const actors = events.length ? await summariesFor(events.map(event => event.actorId)) : undefined;
    const data = events.map(event => {
      const action: string = event.action;
      return activityDto.parse({
        id: event._id.toString(), incidentId: event.incidentId.toString(),
        actor: actors?.get(event.actorId.toString()),
        action: action === 'INCIDENT_ASSIGNED' ? 'ASSIGNMENT_CHANGED' : action,
        changes: event.changes.map(({ field, previousValue, newValue }) =>
          ({ field, previousValue, newValue })),
        note: event.note ?? null, incidentRevision: event.incidentRevision,
        createdAt: event.createdAt.toISOString(),
      });
    });
    return { data, pagination: {
      page, limit, total, totalPages, hasNext: page < totalPages, hasPrevious: page > 1,
    } };
  }

  type Mutation = { kind: 'edit'; input: EditIncident }
    | { kind: 'assign'; input: AssignmentInput }
    | { kind: 'status'; input: StatusInput }
    | { kind: 'delete'; input: { expectedRevision: number } };
  function mutate(id: string, actorId: string, mutation: Mutation) {
    return db.transaction(async session => {
      const row = await Incident.findOne({ _id: id, deletedAt: null }).session(session);
      if (!row) throw missing();
      const revision = mutation.input.expectedRevision;
      if (row.revision !== revision) throw conflict(row.revision);
      const changes: ActivityChange[] = [];
      const fields: Record<string, string | Date | Types.ObjectId | null> = {};
      let action: ActivityAction;
      let note: string | null = null;
      if (mutation.kind === 'status') {
        const change = transition({
          status: status.parse(row.status), resolvedAt: row.resolvedAt ?? null,
          resolutionNote: row.resolutionNote ?? null,
        }, mutation.input, new Date());
        Object.assign(fields, change.fields);
        changes.push(...change.changes);
        action = change.action;
        note = change.note;
      } else if (mutation.kind === 'assign') {
        if (row.status === 'RESOLVED') {
          throw new ApiError(409, 'INCIDENT_RESOLVED', 'Reopen the incident before assigning it.');
        }
        const target = mutation.input.assigneeId?.toLowerCase() ?? null;
        if (target && !await User.exists({ _id: target, isActive: true }).session(session)) {
          throw new ApiError(422, 'INVALID_ASSIGNEE', 'Assignee must be an active user.');
        }
        changes.push(assignmentChange(row.assignee?.toString() ?? null, target));
        fields.assignee = target ? new Types.ObjectId(target) : null;
        action = 'ASSIGNMENT_CHANGED';
      } else if (mutation.kind === 'edit') {
        action = 'INCIDENT_UPDATED';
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
        action = 'INCIDENT_DELETED';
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
        status: row.status,
      }, { $set: fields, $inc: { revision: 1 } }, {
        session, returnDocument: 'after', runValidators: true,
      });
      if (!updated) throw conflict(row.revision);
      await record(updated, actorId, action, changes, session, note);
      if (mutation.kind !== 'delete') return (await present([updated], session))[0]!;
    });
  }

  return { create, list, detail, mutate, timeline };
}
