import { randomBytes } from 'node:crypto';
import { MongoMemoryReplSet } from 'mongodb-memory-server-core';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest';
import { activityPage, incidentDto, incidentPage } from '@incidentflow/shared/incidents';
import { dashboardActivity, dashboardResponse } from '@incidentflow/shared/dashboard';
import { getActivity, getSummary } from '../src/modules/dashboard/dashboard.service.js';
import { createApp } from '../src/app.js';
import { accountRoutes } from '../src/modules/auth/auth.routes.js';
import { users } from '../src/modules/users/user.model.js';
import { provision } from '../src/modules/users/provision.js';
import { incidents } from '../src/modules/incidents/incident.model.js';
import { activities } from '../src/modules/activities/activity.model.js';

const db = mongoose.createConnection();
const User = users(db);
const Incident = incidents(db);
const Activity = activities(db);
const origin = 'http://localhost:5173';
const base = '/api/v1/incidents';
const password = randomBytes(24).toString('hex');
const body = {
  title: 'Checkout unavailable', description: 'Customers cannot complete checkout.',
  affectedService: 'PAYMENTS', severity: 'SEV1',
};
const unknownId = '000000000000000000000001';
let app: ReturnType<typeof createApp>;
let replica: MongoMemoryReplSet;

async function login(alias: string) {
  const agent = request.agent(app);
  const start = await agent.get('/api/v1/auth/csrf').expect(200);
  const result = await agent.post('/api/v1/auth/login').set('Origin', origin)
    .set('X-CSRF-Token', start.body.data.csrfToken)
    .send({ email: alias + '@incidentflow.example', password }).expect(200);
  const headers = { Origin: origin, 'X-CSRF-Token': result.body.data.csrfToken as string };
  return {
    agent, id: result.body.data.user.id as string,
    change: (id: string, path: 'assignee' | 'status', input: object) =>
      agent.patch(base + '/' + id + '/' + path).set(headers).send(input),
    create: (data: object = body) => agent.post(base).set(headers).send(data),
    edit: (id: string, input: object) => agent.patch(base + '/' + id).set(headers).send(input),
    remove: (id: string, revision: number) =>
      agent.delete(base + '/' + id).set(headers).query({ expectedRevision: revision }),
  };
}

let member: Awaited<ReturnType<typeof login>>;
let admin: typeof member;
beforeAll(async () => {
  replica = await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: 'wiredTiger' } });
  const uri = replica.getUri('incidentflow_dev');
  await db.openUri(uri);
  await provision(db, {
    NODE_ENV: 'development', ALLOW_DEMO_SEED: 'true', MONGODB_URI: uri, DEMO_PASSWORD: password,
  });
  const accounts = await accountRoutes(db, {
    NODE_ENV: 'test', PORT: 3000, MONGODB_URI: uri, SESSION_SECRET: randomBytes(32).toString('hex'),
    APP_ORIGIN: origin, TRUST_PROXY: 'false',
  });
  app = createApp(() => db.readyState === 1, undefined, accounts);
  member = await login('member1');
  admin = await login('admin');
}, 180000);

beforeEach(async () => {
  await Activity.deleteMany({});
  await Incident.deleteMany({});
  await User.updateMany({}, { isActive: true });
  await User.updateOne({ _id: admin.id }, { role: 'ADMIN' });
});

afterAll(async () => {
  await db.close();
  await replica?.stop();
});

async function create() {
  return incidentDto.parse((await member.create().expect(201)).body.data);
}

function error(response: request.Response, code: string) {
  expect(response.body.error.code).toBe(code);
  expect(response.body.requestId).toBeTruthy();
  expect(response.body.requestId).toBe(response.headers['x-request-id']);
}

it('protects daily activity and returns an empty calendar for both roles', async () => {
  const path = '/api/v1/dashboard/activity';
  await request(app).get(path).expect(401);
  for (const actor of [member, admin]) {
    const result = await actor.agent.get(path).expect(200);
    const { data } = dashboardActivity.parse(result.body);
    expect(data).toHaveLength(30);
    expect(data.every(day => day.count === 0)).toBe(true);
  }
});

it('counts incident creations across UTC midnight and excludes deleted, earlier and future records', async () => {
  const now = new Date('2026-01-02T12:00:00.000Z');
  const fixture = (createdAt: string, deletedAt: Date | null = null) =>
    ({ ...body, reporter: member.id, createdAt: new Date(createdAt), deletedAt });
  await Incident.insertMany([
    fixture('2025-12-03T23:59:59.999Z'), fixture('2025-12-04T00:00:00Z'),
    fixture('2025-12-31T23:59:59.999Z'), fixture('2026-01-01T00:00:00Z'),
    fixture('2026-01-01T00:01:00Z'), fixture('2026-01-01T01:00:00Z', now),
    fixture('2026-01-02T12:00:00Z'), fixture('2026-01-02T12:00:00.001Z'),
  ], { timestamps: false });
  const { data } = await getActivity(db, now);
  expect(data).toHaveLength(30);
  expect(data[0]).toEqual({ date: '2025-12-04', count: 1 });
  expect(data.slice(1, 27).every(day => day.count === 0)).toBe(true);
  expect(data.slice(-3)).toEqual([
    { date: '2025-12-31', count: 1 }, { date: '2026-01-01', count: 2 }, { date: '2026-01-02', count: 1 },
  ]);
  expect(new Set(data.map(day => day.date)).size).toBe(30);
  expect(data.map(day => day.date)).toEqual(data.map(day => day.date).sort());
});

const summaryPath = '/api/v1/dashboard/summary';
const emptyMetrics = {
  activeIncidents: 0, criticalActiveIncidents: 0, resolvedIncidents: 0, averageResolutionMinutes: null,
};

async function summary(actor: typeof member) {
  const response = await actor.agent.get(summaryPath).expect('Cache-Control', 'no-store').expect(200);
  return dashboardResponse.parse(response.body).data;
}

it('protects dashboard metrics from anonymous and deactivated accounts', async () => {
  await request(app).get(summaryPath).expect(401);
  const other = await login('member2');
  await User.updateOne({ _id: other.id }, { isActive: false });
  await other.agent.get(summaryPath).expect(401);
});

it('returns a strict empty dashboard to members and admins with one rolling UTC window', async () => {
  for (const actor of [member, admin]) {
    const result = await summary(actor);
    expect(result).toMatchObject(emptyMetrics);
    expect(result.generatedAt).toBe(result.windowEnd);
    expect(Date.parse(result.windowEnd) - Date.parse(result.windowStart)).toBe(2592000000);
  }
});

it('includes both UTC endpoints and excludes old, future, deleted and unresolved durations', async () => {
  const now = new Date('2026-12-19T12:00:00.000Z');
  const start = new Date('2026-11-19T12:00:00.000Z');
  const old = new Date('2026-08-01T00:00:00.000Z');
  const common = { ...body, reporter: member.id, createdAt: old };
  const resolved = { ...common, status: 'RESOLVED' };
  await Incident.insertMany([
    { ...common, status: 'OPEN' },
    { ...common, status: 'INVESTIGATING', severity: 'SEV2' },
    { ...common, status: 'OPEN', deletedAt: now },
    { ...resolved, resolvedAt: start, createdAt: new Date('2026-11-19T11:30:00Z') },
    { ...resolved, resolvedAt: now, createdAt: new Date('2026-12-19T10:59:00Z') },
    { ...resolved, resolvedAt: new Date('2026-11-19T11:59:59.999Z') },
    { ...resolved, resolvedAt: new Date('2026-12-19T12:00:00.001Z') },
    { ...resolved, resolvedAt: now, deletedAt: now },
    { ...resolved, resolvedAt: null },
  ], { timestamps: false });
  expect(await getSummary(db, now)).toEqual({
    activeIncidents: 2, criticalActiveIncidents: 1,
    resolvedIncidents: 2, averageResolutionMinutes: 45.5,
    generatedAt: now.toISOString(), windowStart: start.toISOString(), windowEnd: now.toISOString(),
  });
});

it('moves a critical incident through resolution, reopening, re-resolution and deletion', async () => {
  const row = await create();
  expect(await summary(admin)).toMatchObject({ ...emptyMetrics, activeIncidents: 1, criticalActiveIncidents: 1 });
  await member.change(row.id, 'status', {
    expectedRevision: 1, status: 'RESOLVED', note: 'Restored checkout',
  }).expect(200);
  expect(await summary(member)).toMatchObject({ resolvedIncidents: 1, activeIncidents: 0, criticalActiveIncidents: 0 });
  await member.change(row.id, 'status', {
    expectedRevision: 2, status: 'INVESTIGATING', note: 'Errors returned',
  }).expect(200);
  expect(await summary(member)).toMatchObject({ ...emptyMetrics, activeIncidents: 1, criticalActiveIncidents: 1 });
  const updated = await member.change(row.id, 'status', {
    expectedRevision: 3, status: 'RESOLVED', note: 'Replaced failed gateway',
  }).expect(200);
  const latest = incidentDto.parse(updated.body.data);
  const result = await summary(admin);
  expect(result.resolvedIncidents).toBe(1);
  expect(result.averageResolutionMinutes).toBe((Date.parse(latest.resolvedAt!) - Date.parse(row.createdAt)) / 60000);
  await admin.remove(row.id, 4).expect(204);
  expect(await summary(member)).toMatchObject(emptyMetrics);
});

it('derives the reporter, defaults protected fields and records one creation', async () => {
  const row = await create();
  expect(row).toMatchObject({
    ...body, revision: 1, status: 'OPEN', assignee: null, reporter: { id: member.id },
    resolvedAt: null, resolutionNote: null,
  });
  expect((await admin.agent.get(base + '/' + row.id).expect(200)).body.data).toEqual(row);
  const events = await Activity.find().lean();
  expect(events).toHaveLength(1);
  expect(events[0]?.actorId.toString()).toBe(member.id);
  expect(events[0]?.incidentId.toString()).toBe(row.id);
  expect(events[0]).toMatchObject({ action: 'INCIDENT_CREATED', incidentRevision: 1 });
  expect(events[0]?.changes).toContainEqual({ field: 'title', previousValue: null, newValue: body.title });
  const { actorId, action, incidentRevision, incidentId, changes } = events[0]!;
  await expect(Activity.create({ actorId, action, incidentRevision, incidentId, changes }))
    .rejects.toMatchObject({ code: 11000 });
});

it('allows admin creation and preserves safe inactive historical references', async () => {
  const third = await User.findOne({ email: 'member2@incidentflow.example' }).orFail();
  const res = await admin.create({ ...body, assigneeId: third.id }).expect(201);
  const row = incidentDto.parse(res.body.data);
  expect(row.reporter.id).toBe(admin.id);
  expect(row.assignee?.id).toBe(third.id);
  await User.updateOne({ _id: third._id }, { isActive: false });
  const detail = await member.agent.get(base + '/' + row.id).expect(200);
  expect(incidentDto.parse(detail.body.data).assignee?.isActive).toBe(false);
  for (const assigneeId of [third.id, unknownId]) {
    error(await member.create({ ...body, assigneeId }).expect(422), 'INVALID_ASSIGNEE');
  }
  expect(await Activity.countDocuments()).toBe(1);
});

it('rejects invalid or protected create inputs before writing anything', async () => {
  for (const data of [{}, { ...body, title: '    short '.slice(0, 6) },
    { ...body, description: null }, { ...body, severity: 'SEV5' }, { ...body, affectedService: 'ALL' },
    { ...body, reporter: admin.id }, { ...body, id: unknownId }, { ...body, status: 'RESOLVED' },
    { ...body, revision: 12 }, { ...body, extra: true }, { ...body, assigneeId: { $ne: null } },
    { ...body, $set: { title: 'Injected' } }]) {
    error(await member.create(data).expect(422), 'VALIDATION_ERROR');
  }
  expect(await Incident.countDocuments()).toBe(0);
  expect(await Activity.countDocuments()).toBe(0);
});

it('paginates visible records with deterministic ties and bounded queries', async () => {
  const empty = (await member.agent.get(base).expect(200)).body;
  expect(empty).toEqual({ data: [], pagination: {
    page: 1, limit: 20, total: 0, totalPages: 0, hasNext: false, hasPrevious: false,
  } });
  const ids = [(await create()).id, (await create()).id, (await create()).id].sort().reverse();
  await Incident.collection.updateMany({}, { $set: { createdAt: new Date(0) } });
  const page = incidentPage.parse((await member.agent.get(base + '?limit=2').expect(200)).body);
  expect(page.data.map(row => row.id)).toEqual(ids.slice(0, 2));
  expect(page.pagination).toMatchObject({ total: 3, totalPages: 2, hasNext: true });
  const next = (await member.agent.get(base + '?limit=2&page=2').expect(200)).body;
  expect(next.data[0].id).toBe(ids[2]);
  expect(next.pagination).toMatchObject({ hasPrevious: true, hasNext: false });
  expect((await member.agent.get(base + '?limit=50&page=2').expect(200)).body.data).toEqual([]);
  for (const query of ['limit=51', 'limit=0', 'page=0', 'page=-1', 'page=1.2', 'limit=',
    'page=1&page=2', 'page[$gt]=1', 'limit[]=1', '$where=x', 'status=UNKNOWN', 'severity=SEV5',
    'status=OPEN&status=OPEN', 'severity[]=SEV1', 'search[$ne]=x', 'search=x&search=y',
    'search=', 'search=%20', 'search=' + 'x'.repeat(101), 'extra=OPEN']) {
    error(await member.agent.get(base + '?' + query).expect(422), 'VALIDATION_ERROR');
  }
});

it('searches indexed words in both fields and combines filters without deleted records', async () => {
  const add = async (title: string, description: string, severity: string) =>
    incidentDto.parse((await member.create({ ...body, title, description, severity }).expect(201)).body.data);
  const first = await add('Payment gateway', 'Requests delayed', 'SEV1');
  const second = await add('Checkout failing', 'Payment failures', 'SEV2');
  const third = await add('Payment retries', 'High latency', 'SEV1');
  const removed = await add('Payment outage', 'Provider offline', 'SEV1');
  await admin.remove(removed.id, 1).expect(204);
  await member.change(second.id, 'status', { expectedRevision: 1, status: 'INVESTIGATING' }).expect(200);
  const find = async (query: Record<string, string | number>) =>
    incidentPage.parse((await member.agent.get(base).query(query).expect(200)).body);
  const ids = async (query: Record<string, string>) => (await find(query)).data.map(row => row.id);
  expect(await ids({ status: 'OPEN' })).toEqual([third.id, first.id]);
  expect(await ids({ severity: 'SEV2' })).toEqual([second.id]);
  expect(await ids({ search: '  -PAYMENT! ' })).toEqual([third.id, second.id, first.id]);
  expect(await ids({ search: 'payment', status: 'INVESTIGATING' })).toEqual([second.id]);
  expect(await ids({ search: 'payment', severity: 'SEV1' })).toEqual([third.id, first.id]);
  expect(await ids({ search: 'paym' })).toEqual([]);
  expect(await ids({ search: '!!!' })).toEqual([]);
  const filters = { search: 'payment', status: 'OPEN', severity: 'SEV1', limit: 1 };
  const page = await find(filters);
  expect(page.pagination).toMatchObject({ total: 2, totalPages: 2, hasNext: true });
  expect(page.data[0]?.id).toBe(third.id);
  expect((await find({ ...filters, page: 2 })).data[0]?.id).toBe(first.id);
  await member.agent.get(base + '/' + first.id + '/activities?status=OPEN').expect(422);
  const plan = await Incident.find({ deletedAt: null, $text: { $search: 'payment' } })
    .sort({ createdAt: -1, _id: -1 }).explain('queryPlanner');
  expect(JSON.stringify(plan)).toContain('title_text_description_text');
});

it('distinguishes malformed and missing identifiers', async () => {
  error(await member.agent.get(base + '/invalid').expect(400), 'INVALID_ID');
  error(await member.agent.get(base + '/' + unknownId).expect(404), 'INCIDENT_NOT_FOUND');
  await member.edit(unknownId, { expectedRevision: 1, severity: 'SEV3' }).expect(404);
});

it('normalizes edits and writes one ordered diff for the entire revision', async () => {
  const { id } = await create();
  const res = await admin.edit(id, {
    expectedRevision: 1, title: '  ' + body.title, severity: 'SEV2', affectedService: 'API',
  }).expect(200);
  expect(res.body.data).toMatchObject({ revision: 2, severity: 'SEV2', affectedService: 'API' });
  const event = await Activity.findOne({ incidentRevision: 2 }).lean().orFail();
  expect(event.action).toBe('INCIDENT_UPDATED');
  expect(event.actorId.toString()).toBe(admin.id);
  expect(event.changes).toEqual([
    { field: 'affectedService', previousValue: 'PAYMENTS', newValue: 'API' },
    { field: 'severity', previousValue: 'SEV1', newValue: 'SEV2' },
  ]);
  const stale = await member.edit(id, { expectedRevision: 1, severity: 'SEV4' }).expect(409);
  error(stale, 'REVISION_CONFLICT');
  expect(stale.body.error.currentRevision).toBe(2);
  expect(await Activity.countDocuments()).toBe(2);
});

it('rejects empty, stale-state, protected and no-op edits without history', async () => {
  const { id } = await create();
  error(await member.edit(id, { expectedRevision: 1 }).expect(422), 'EMPTY_PATCH');
  error(await member.edit(id, { expectedRevision: 1, title: ' ' + body.title }).expect(422), 'NO_CHANGES');
  for (const data of [{ title: 'Missing revision' }, { expectedRevision: 0 }, { expectedRevision: '1' },
    ...['reporter', 'assignee', 'assigneeId', 'status', 'deletedAt', 'deletedBy', 'createdAt',
      'updatedAt', 'revision', 'resolutionNote', 'resolvedAt', '$set'].map(key =>
      ({ expectedRevision: 1, severity: 'SEV2', [key]: null }))]) {
    await member.edit(id, data).expect(422);
  }
  await Incident.updateOne({ _id: id }, { status: 'RESOLVED' });
  error(await member.edit(id, { expectedRevision: 1, severity: 'SEV4' }).expect(409), 'INCIDENT_RESOLVED');
  expect(await Activity.countDocuments()).toBe(1);
  expect((await Incident.findById(id).orFail()).revision).toBe(1);
});

it('restricts deletion and hides the retained record from both roles', async () => {
  const { id } = await create();
  error(await member.remove(id, 1).expect(403), 'FORBIDDEN');
  error(await admin.remove(id, 2).expect(409), 'REVISION_CONFLICT');
  await admin.remove(id, 0).expect(422);
  expect((await admin.remove(id, 1).expect(204)).text).toBe('');
  const row = await Incident.findById(id).orFail();
  expect(row.deletedAt).toBeInstanceOf(Date);
  expect(row.deletedBy?.toString()).toBe(admin.id);
  expect(row.revision).toBe(2);
  for (const user of [member, admin]) {
    await user.agent.get(base + '/' + id).expect(404);
    const result = await user.agent.get(base).expect(200);
    expect(result.body.pagination.total).toBe(0);
    expect(result.body.data).toEqual([]);
    await user.edit(id, { expectedRevision: 2, title: 'Cannot edit' }).expect(404);
  }
  await admin.remove(id, 2).expect(404);
  const event = await Activity.findOne({ incidentRevision: 2 }).orFail();
  expect(event.actorId.toString()).toBe(admin.id);
  expect(event.action).toBe('INCIDENT_DELETED');
  expect(await Activity.countDocuments()).toBe(2);
});

it('uses genuine sessions, CSRF, origin and current role checks', async () => {
  error(await request(app).get(base).expect(401), 'UNAUTHENTICATED');
  const { agent } = member;
  await agent.post(base).set('Origin', origin).send(body).expect(403);
  await member.create().set('X-CSRF-Token', 'bad').expect(403);
  await member.create().set('Origin', 'https://other.example').expect(403);
  const { id } = await create();
  await User.updateOne({ _id: admin.id }, { role: 'MEMBER' });
  await admin.remove(id, 1).expect(403);
  const other = await login('member3');
  await User.updateOne({ _id: other.id }, { isActive: false });
  await other.agent.get(base).expect(401);
  expect(await Activity.countDocuments()).toBe(1);
});

it.each(['create', 'edit', 'delete'])('rolls back %s when MongoDB rejects history', async kind => {
  const id = kind === 'create' ? null : (await create()).id;
  const before = await Incident.find().lean();
  const events = await Activity.find().lean();
  const collection = Activity.collection.name;
  await db.db!.command({ collMod: collection, validator: { incidentRevision: { $lt: 0 } } });
  try {
    const response = !id ? await member.create() : kind === 'edit'
      ? await member.edit(id, { expectedRevision: 1, severity: 'SEV4' })
      : await admin.remove(id, 1);
    expect(response.status).toBe(500);
    error(response, 'INTERNAL_ERROR');
    expect(response.body.error.message).toBe('Internal error');
  } finally {
    await db.db!.command({ collMod: collection, validator: {} });
  }
  expect(await Incident.find().lean()).toEqual(before);
  expect(await Activity.find().lean()).toEqual(events);
});

it('allows one winner when two users submit the same revision', async () => {
  const { id } = await create();
  for (const user of [member, admin]) {
    expect((await user.agent.get(base + '/' + id)).body.data.revision).toBe(1);
  }
  const results = await Promise.all([
    member.edit(id, { expectedRevision: 1, severity: 'SEV2' }),
    admin.edit(id, { expectedRevision: 1, severity: 'SEV3' }),
  ]);
  expect(results.map(r => r.status).sort()).toEqual([200, 409]);
  const winner = results.find(r => r.status === 200)!;
  const loser = results.find(r => r.status === 409)!;
  error(loser, 'REVISION_CONFLICT');
  expect(loser.body.error.currentRevision).toBe(2);
  expect(await Incident.findById(id).lean()).toMatchObject({ revision: 2, severity: winner.body.data.severity });
  expect(await Activity.countDocuments()).toBe(2);
  expect((await Activity.findOne({ incidentRevision: 2 }).orFail()).changes[0]?.newValue)
    .toBe(winner.body.data.severity);
});

function assign(id: string, revision: number, assigneeId: string | null, actor = member) {
  return actor.change(id, 'assignee', { expectedRevision: revision, assigneeId });
}

function move(id: string, revision: number, status: string, note?: string, actor = member) {
  return actor.change(id, 'status', { expectedRevision: revision, status, note });
}

function timeline(id: string, actor = member) {
  return actor.agent.get(base + '/' + id + '/activities');
}

const fixed = 'Rolled back the gateway and checked order completion.';
const reason = 'Timeouts returned on the secondary gateway.';

it('tracks self-assignment, reassignment from an inactive user, and removal', async () => {
  const { id } = await create();
  const other = await login('member2');
  const result = await assign(id, 1, member.id).expect(200);
  expect(result.body.data).toMatchObject({ assignee: { id: member.id }, status: 'OPEN', severity: 'SEV1' });
  await assign(id, 2, other.id, other).expect(200);
  await User.updateOne({ _id: other.id }, { isActive: false });
  await move(id, 3, 'INVESTIGATING').expect(200);
  await assign(id, 4, admin.id, admin).expect(200);
  const cleared = await assign(id, 5, null).expect(200);
  expect(cleared.body.data).toMatchObject({ assignee: null, revision: 6, status: 'INVESTIGATING' });
  const page = activityPage.parse((await timeline(id).expect(200)).body);
  expect(page.data.map(event => event.incidentRevision)).toEqual([6, 5, 4, 3, 2, 1]);
  expect(page.data[0]?.changes).toEqual([{ field: 'assigneeId', previousValue: admin.id, newValue: null }]);
  expect(page.data[1]?.changes).toEqual([{ field: 'assigneeId', previousValue: other.id, newValue: admin.id }]);
  expect(page.data[2]?.action).toBe('INVESTIGATION_STARTED');
  expect(page.data[3]?.actor).toMatchObject({ id: other.id, isActive: false });
  expect(page.data[4]?.action).toBe('ASSIGNMENT_CHANGED');
  expect(page.data[4]?.changes).toEqual([{ field: 'assigneeId', previousValue: null, newValue: member.id }]);
});

it('rejects invalid assignment inputs, inactive users, stale revisions and no-ops', async () => {
  const { id } = await create();
  for (const input of [{ assigneeId: null }, { expectedRevision: 1 },
    { expectedRevision: 1, assigneeId: 'bad' }, { expectedRevision: 1, assigneeId: admin.id, severity: 'SEV2' }]) {
    error(await member.change(id, 'assignee', input).expect(422), 'VALIDATION_ERROR');
  }
  const inactive = await User.findOneAndUpdate({ email: 'member2@incidentflow.example' },
    { isActive: false }, { returnDocument: 'after' }).orFail();
  for (const target of [unknownId, inactive._id.toString()]) {
    error(await assign(id, 1, target).expect(422), 'INVALID_ASSIGNEE');
  }
  error(await assign(id, 1, null).expect(422), 'NO_CHANGES');
  await assign(id, 1, member.id).expect(200);
  error(await assign(id, 2, member.id).expect(422), 'NO_CHANGES');
  error(await assign(id, 1, admin.id).expect(409), 'REVISION_CONFLICT');
  await move(id, 2, 'RESOLVED', fixed).expect(200);
  error(await assign(id, 3, null).expect(409), 'INCIDENT_RESOLVED');
  expect(await Activity.countDocuments()).toBe(3);
});

it('resolves directly and preserves each resolution across repeated reopenings', async () => {
  const { id } = await create();
  await assign(id, 1, admin.id).expect(200);
  const dates: string[] = [];
  for (const revision of [2, 4, 6]) {
    const note = fixed + ' Cycle ' + revision;
    const start = Date.now();
    const row = incidentDto.parse((await move(id, revision, 'RESOLVED', '  ' + note + '  ', admin).expect(200)).body.data);
    expect(row).toMatchObject({ status: 'RESOLVED', revision: revision + 1, resolutionNote: note,
      assignee: { id: admin.id }, reporter: { id: member.id } });
    expect(Date.parse(row.resolvedAt!)).toBeGreaterThanOrEqual(start);
    expect(Date.parse(row.resolvedAt!)).toBeLessThanOrEqual(Date.now());
    dates.push(row.resolvedAt!);
    if (revision === 6) break;
    const reopened = await move(id, revision + 1, 'INVESTIGATING', ' ' + reason).expect(200);
    expect(reopened.body.data).toMatchObject({ resolutionNote: null, resolvedAt: null,
      status: 'INVESTIGATING', revision: revision + 2, assignee: { id: admin.id }, reporter: { id: member.id } });
  }
  const { data } = activityPage.parse((await timeline(id, admin).expect(200)).body);
  const resolutions = data.filter(event => event.action === 'INCIDENT_RESOLVED').reverse();
  expect(resolutions.map(e => e.changes[1]?.newValue)).toEqual(dates);
  expect(data[0]?.note).toBe(fixed + ' Cycle 6');
  expect(data[3]).toMatchObject({ action: 'INCIDENT_REOPENED', note: reason, changes: [
    { field: 'status', previousValue: 'RESOLVED', newValue: 'INVESTIGATING' },
    { field: 'resolvedAt', previousValue: dates[0], newValue: null },
    { field: 'resolutionNote', previousValue: fixed + ' Cycle 2', newValue: null },
  ] });
});

it('enforces the transition matrix and state-dependent note limits', async () => {
  const { id } = await create();
  error(await move(id, 1, 'OPEN').expect(409), 'INVALID_TRANSITION');
  for (const input of [{ status: 'RESOLVED' }, { status: 'CLOSED', expectedRevision: 1 },
    ...['reporter', 'resolvedAt', 'revision', 'previousStatus', 'title'].map(key =>
      ({ expectedRevision: 1, status: 'INVESTIGATING', [key]: 'ignored' }))]) {
    await member.change(id, 'status', input).expect(422);
  }
  await move(id, 1, 'INVESTIGATING').expect(200);
  for (const target of ['OPEN', 'INVESTIGATING']) {
    error(await move(id, 2, target).expect(409), 'INVALID_TRANSITION');
  }
  for (const note of [undefined, '', '     ', '1234', 'x'.repeat(2001)]) {
    error(await move(id, 2, 'RESOLVED', note).expect(422), 'VALIDATION_ERROR');
  }
  await move(id, 2, 'RESOLVED', 'x'.repeat(2000)).expect(200);
  for (const target of ['OPEN', 'RESOLVED']) {
    error(await move(id, 3, target).expect(409), 'INVALID_TRANSITION');
  }
  for (const note of [undefined, '    ', '1234', 'x'.repeat(1001)]) {
    error(await move(id, 3, 'INVESTIGATING', note).expect(422), 'VALIDATION_ERROR');
  }
  await move(id, 3, 'INVESTIGATING', 'x'.repeat(1000)).expect(200);
  expect(await Activity.countDocuments()).toBe(4);
  expect((await Incident.findById(id).orFail()).revision).toBe(4);
});

it('paginates safe activity DTOs and normalizes historical assignment labels', async () => {
  const { id } = await create();
  await assign(id, 1, admin.id).expect(200);
  await Activity.collection.updateOne({ incidentRevision: 2 }, { $set: { action: 'INCIDENT_ASSIGNED' } });
  const page = activityPage.parse((await timeline(id).query({ limit: 1 }).expect(200)).body);
  expect(page.pagination).toEqual({ page: 1, limit: 1, total: 2, totalPages: 2, hasNext: true, hasPrevious: false });
  expect(page.data[0]?.action).toBe('ASSIGNMENT_CHANGED');
  expect(Object.keys(page.data[0]!.actor).sort()).toEqual(['id', 'isActive', 'name', 'role']);
  expect((await timeline(id).query({ page: 2, limit: 1 })).body.data[0].incidentRevision).toBe(1);
  expect((await timeline(id).query({ page: 3, limit: 1 })).body.data).toEqual([]);
  for (const query of [{ limit: 51 }, { page: 0 }, { extra: true }]) await timeline(id).query(query).expect(422);
  await timeline('bad').expect(400);
  await timeline(unknownId).expect(404);
  await admin.remove(id, 2).expect(204);
  await timeline(id).expect(404);
  await timeline(id, admin).expect(404);
  await assign(id, 3, null).expect(404);
  await move(id, 3, 'INVESTIGATING').expect(404);
});

it('uses session, origin, CSRF and active account middleware on lifecycle paths', async () => {
  const { id } = await create();
  const path = base + '/' + id;
  await request(app).get(path + '/activities').expect(401);
  const guest = request.agent(app);
  const token = (await guest.get('/api/v1/auth/csrf')).body.data.csrfToken;
  await guest.patch(path + '/status').set('Origin', origin).set('X-CSRF-Token', token).expect(401);
  await member.agent.patch(path + '/status').set('Origin', origin).expect(403);
  await assign(id, 1, admin.id).set('X-CSRF-Token', 'bad').expect(403);
  await move(id, 1, 'INVESTIGATING').set('Origin', 'https://other.example').expect(403);
  const other = await login('member3');
  await User.updateOne({ _id: other.id }, { isActive: false });
  await assign(id, 1, admin.id, other).expect(401);
  expect(await Activity.countDocuments()).toBe(1);
});

it.each(['assignment', 'resolution', 'reopening'])('aborts %s if its activity cannot be inserted', async kind => {
  const { id } = await create();
  if (kind === 'reopening') await move(id, 1, 'RESOLVED', fixed).expect(200);
  const before = await Incident.findById(id).lean();
  const history = await Activity.find().sort('incidentRevision').lean();
  const collMod = Activity.collection.name;
  await db.db!.command({ collMod, validator: { incidentRevision: { $lt: 0 } } });
  try {
    const response = kind === 'assignment' ? await assign(id, 1, admin.id)
      : kind === 'resolution' ? await move(id, 1, 'RESOLVED', fixed)
      : await move(id, 2, 'INVESTIGATING', reason);
    expect(response.status).toBe(500);
    error(response, 'INTERNAL_ERROR');
  } finally {
    await db.db!.command({ collMod, validator: {} });
  }
  expect(await Incident.findById(id).lean()).toEqual(before);
  expect(await Activity.find().sort('incidentRevision').lean()).toEqual(history);
});

it.each(['resolve', 'assign', 'edit', 'reassign', 'delete'])('serializes competing %s and lifecycle writes', async kind => {
  const { id } = await create();
  if (kind === 'reassign') await assign(id, 1, member.id).expect(200);
  const revision = kind === 'reassign' ? 2 : 1;
  const left = kind === 'assign' || kind === 'reassign' ? assign(id, revision, admin.id)
    : kind === 'edit' ? member.edit(id, { expectedRevision: revision, title: 'Gateway degraded' })
    : move(id, revision, 'RESOLVED', fixed);
  const right = kind === 'delete' ? admin.remove(id, revision)
    : kind === 'assign' ? assign(id, revision, member.id, admin)
    : move(id, revision, 'RESOLVED', reason, admin);
  const pair = await Promise.all([left, right]);
  const winners = pair.filter(result => result.status < 300);
  expect(winners).toHaveLength(1);
  const deleted = winners[0]!.status === 204;
  const loser = pair.find(result => result.status >= 400)!;
  expect(loser.status).toBe(deleted ? 404 : 409);
  error(loser, deleted ? 'INCIDENT_NOT_FOUND' : 'REVISION_CONFLICT');
  if (!deleted) expect(loser.body.error.currentRevision).toBe(revision + 1);
  const row = await Incident.findById(id).orFail();
  expect(row.revision).toBe(revision + 1);
  expect(Boolean(row.deletedAt)).toBe(deleted);
  expect(await Activity.countDocuments()).toBe(revision + 1);
  const event = await Activity.findOne({ incidentRevision: revision + 1 }).orFail();
  if (deleted) expect(event.action).toBe('INCIDENT_DELETED');
  else if (row.status === 'RESOLVED') expect(event.note).toBe(row.resolutionNote);
  else if (kind === 'edit') expect(event.changes[0]?.newValue).toBe(row.title);
  else expect(event.changes[0]?.newValue).toBe(row.assignee?.toString());
});
