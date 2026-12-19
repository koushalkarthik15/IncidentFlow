import { randomBytes } from 'node:crypto';
import { MongoMemoryReplSet } from 'mongodb-memory-server-core';
import mongoose from 'mongoose';
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest';
import { affectedService, severity } from '@incidentflow/shared/incidents';
import { users } from '../src/modules/users/user.model.js';
import { incidents } from '../src/modules/incidents/incident.model.js';
import { activities } from '../src/modules/activities/activity.model.js';
import { incidentService } from '../src/modules/incidents/incident.service.js';
import { incidentFixtures } from '../src/scripts/incident-fixtures.js';
import { seedDevelopment } from '../src/scripts/seed-development.js';
import { initializeReview } from '../src/scripts/review-workspace.js';
import { demoAccountIds, provision } from '../src/modules/users/provision.js';

const db = mongoose.createConnection();
const Incident = incidents(db);
const Activity = activities(db);
const User = users(db);
const reference = new Date('2026-01-31T12:00:00Z');
const env = {
  MONGODB_URI: '', DEMO_PASSWORD: randomBytes(24).toString('hex'),
  NODE_ENV: 'development', ALLOW_DEMO_SEED: 'true',
};
let replica: MongoMemoryReplSet;
beforeAll(async () => {
  replica = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  env.MONGODB_URI = replica.getUri('incidentflow_dev');
  await db.openUri(env.MONGODB_URI);
  await Incident.init();
  await Activity.init();
}, 180000);

beforeEach(async () => {
  await Incident.deleteMany({});
  await Activity.deleteMany({});
  await User.deleteMany({});
});
afterAll(async () => {
  await db.close();
  await replica?.stop();
});

it('isolates reviewer data, preserves history and refuses a second initialization', async () => {
  const review = db.useDb('incidentflow_review');
  await expect(initializeReview(db, env.DEMO_PASSWORD)).rejects.toThrow('Wrong database');
  await initializeReview(review, env.DEMO_PASSWORD);
  expect(await users(review).countDocuments()).toBe(4);
  expect(await incidents(review).countDocuments()).toBe(24);
  expect(await activities(review).countDocuments()).toBe(71);
  await expect(initializeReview(review, env.DEMO_PASSWORD)).rejects.toThrow('already populated');
});

it('creates a balanced dataset with replayable, time-ordered histories', async () => {
  const result = await seedDevelopment(db, env, reference);
  const rows = await Incident.find().lean();
  const history = await Activity.find().sort('incidentRevision').lean();
  expect(history).toHaveLength(71);
  expect(result).toEqual({ accountsCreated: 4, accountsSkipped: 0,
    incidentsCreated: 24, incidentsSkipped: 0, activitiesCreated: history.length });
  expect(await User.countDocuments()).toBe(4);
  expect(rows).toHaveLength(24);
  expect(new Set(rows.map(row => row.title)).size).toBe(24);
  expect(new Set(rows.map(row => row.affectedService))).toEqual(new Set(affectedService.options));
  expect(new Set(rows.map(row => row.severity))).toEqual(new Set(severity.options));
  for (const status of ['OPEN', 'INVESTIGATING', 'RESOLVED']) {
    expect(rows.filter(row => row.status === status)).toHaveLength(8);
  }
  expect(rows.some(row => !row.assignee)).toBe(true);
  expect(rows.some(row => row.assignee)).toBe(true);
  const durations = new Set<number>();
  let reresolved = 0;
  for (const row of rows) {
    expect(demoAccountIds).toContain(row.reporter.toString());
    if (row.assignee) expect(demoAccountIds).toContain(row.assignee.toString());
    const events = history.filter(event => event.incidentId.equals(row._id));
    expect(events).toHaveLength(row.revision);
    expect(events[0]?.action).toBe('INCIDENT_CREATED');
    expect(events[0]?.actorId.equals(row.reporter)).toBe(true);
    expect(events[0]?.createdAt).toEqual(row.createdAt);
    expect(events.at(-1)?.createdAt).toEqual(row.updatedAt);
    expect(row.createdAt.getTime()).toBeGreaterThan(reference.getTime() - 30 * 86400000);
    const state: Record<string, string | null | undefined> = {};
    for (const [index, event] of events.entries()) {
      expect(event.incidentRevision).toBe(index + 1);
      expect(demoAccountIds).toContain(event.actorId.toString());
      expect(event.createdAt.getTime()).toBeLessThanOrEqual(reference.getTime());
      if (index) expect(event.createdAt.getTime()).toBeGreaterThan(events[index - 1]!.createdAt.getTime());
      for (const change of event.changes) {
        expect(change.previousValue).toBe(state[change.field] ?? null);
        state[change.field] = change.newValue;
      }
    }
    for (const field of ['title', 'description', 'severity', 'affectedService', 'status', 'resolutionNote'] as const) {
      expect(state[field] ?? null).toBe(row[field]);
    }
    expect(state.assigneeId ?? null).toBe(row.assignee?.toString() ?? null);
    expect(state.resolvedAt ?? null).toBe(row.resolvedAt?.toISOString() ?? null);
    if (row.status === 'RESOLVED') {
      expect(row.resolvedAt).toEqual(row.updatedAt);
      expect(events.at(-1)?.action).toBe('INCIDENT_RESOLVED');
      const elapsed = row.resolvedAt!.getTime() - row.createdAt.getTime();
      expect(elapsed).toBeGreaterThan(0);
      durations.add(elapsed);
      if (events.some(event => event.action === 'INCIDENT_REOPENED')) reresolved++;
    }
  }
  expect(durations.size).toBeGreaterThan(1);
  expect(reresolved).toBeGreaterThanOrEqual(2);
}, 60000);

it('preserves accounts, changes, deletions, unrelated records and all history on rerun', async () => {
  await provision(db, env);
  const passwords = async () => (await User.find().select('+passwordHash').sort('_id')).map(u => u.passwordHash);
  const original = await passwords();
  const service = await incidentService(db);
  const actor = demoAccountIds[0]!;
  await service.create({ title: 'Operator filed incident', description: 'Original operator description',
    severity: 'SEV3', affectedService: 'API' }, actor);
  const first = await seedDevelopment(db, env, reference);
  expect(first.accountsCreated).toBe(0);
  expect(first.incidentsCreated).toBe(24);
  const [one, two] = incidentFixtures(reference);
  const id = one!.incident._id;
  await service.mutate(id, actor, { kind: 'edit', input: { expectedRevision: 1, title: 'Edited by operator' } });
  await service.mutate(id, actor, { kind: 'assign', input: { expectedRevision: 2, assigneeId: actor } });
  await service.mutate(id, actor, { kind: 'status', input: { expectedRevision: 3, status: 'INVESTIGATING' } });
  await service.mutate(two!.incident._id, actor, {
    kind: 'delete', input: { expectedRevision: two!.incident.revision },
  });
  const rows = await Incident.find().sort('_id').lean();
  const events = await Activity.find().sort('_id').lean();
  expect(rows).toHaveLength(25);
  expect(await seedDevelopment(db, env)).toEqual({ accountsCreated: 0, accountsSkipped: 4,
    incidentsCreated: 0, incidentsSkipped: 24, activitiesCreated: 0 });
  expect(await Incident.find().sort('_id').lean()).toEqual(rows);
  expect(await Activity.find().sort('_id').lean()).toEqual(events);
  expect((await passwords()).every((hash, i) => hash === original[i])).toBe(true);
}, 60000);

it('rolls back an interrupted fixture and resumes at the missing record', async () => {
  const blocked = incidentFixtures(reference)[1]!;
  const collMod = Activity.collection.name;
  await db.db!.command({ collMod, validator: { incidentId: { $ne: new mongoose.Types.ObjectId(blocked.incident._id) } } });
  try {
    await expect(seedDevelopment(db, env, reference)).rejects.toMatchObject({ code: 121 });
  } finally {
    await db.db!.command({ collMod, validator: {} });
  }
  expect(await Incident.countDocuments()).toBe(1);
  expect(await Activity.countDocuments({ incidentId: blocked.incident._id })).toBe(0);
  const retry = await seedDevelopment(db, env, reference);
  expect(retry.incidentsCreated).toBe(23);
  expect(retry.incidentsSkipped).toBe(1);
  expect(await Incident.countDocuments()).toBe(24);
}, 60000);

it('does not assign new fixtures to an inactive demo account or reactivate it', async () => {
  await provision(db, env);
  const target = incidentFixtures(reference)[1]!.incident;
  await User.updateOne({ _id: target.assignee }, { isActive: false });
  await expect(seedDevelopment(db, env, reference)).rejects.toThrow('Inactive demo assignee');
  expect(await Incident.findById(target._id)).toBeNull();
  expect((await User.findById(target.assignee).orFail()).isActive).toBe(false);
}, 30000);

it('refuses unrelated deterministic IDs and unsafe seed environments', async () => {
  for (const override of [{ NODE_ENV: 'production' }, { ALLOW_DEMO_SEED: 'false' },
    { MONGODB_URI: replica.getUri('incidentflow_verify') }]) {
    await expect(seedDevelopment(db, { ...env, ...override })).rejects.toThrow('configuration rejected');
  }
  expect(await User.countDocuments()).toBe(0);
  const { incident } = incidentFixtures(reference)[0]!;
  await Incident.create({ ...incident, title: 'Unrelated report' });
  await expect(seedDevelopment(db, env, reference)).rejects.toThrow('Demo incident conflict');
  expect((await Incident.findById(incident._id).orFail()).title).toBe('Unrelated report');
  expect(await Activity.countDocuments()).toBe(0);
}, 30000);
