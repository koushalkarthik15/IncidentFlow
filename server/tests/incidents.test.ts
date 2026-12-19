import { randomBytes } from 'node:crypto';
import { MongoMemoryReplSet } from 'mongodb-memory-server-core';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest';
import { incidentDto, incidentPage } from '@incidentflow/shared/incidents';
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
    'page=1&page=2', 'page[$gt]=1', 'limit[]=1', '$where=x', 'status=OPEN']) {
    error(await member.agent.get(base + '?' + query).expect(422), 'VALIDATION_ERROR');
  }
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
