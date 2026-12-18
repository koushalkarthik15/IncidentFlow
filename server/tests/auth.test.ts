import { randomBytes } from 'node:crypto';
import { MongoMemoryReplSet } from 'mongodb-memory-server-core';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';
import { accountRoutes } from '../src/modules/auth/auth.routes.js';
import { requireRole } from '../src/middleware/authentication.js';
import { users } from '../src/modules/users/user.model.js';
import { provision, seedConfig } from '../src/modules/users/provision.js';
import { lifetime } from '../src/middleware/session.js';

const origin = 'http://localhost:5173';
const password = ' ' + randomBytes(20).toString('hex') + ' ';
const member = 'member1@incidentflow.example';
const admin = 'admin@incidentflow.example';
const db = mongoose.createConnection();
const model = users(db);
const env = {
  NODE_ENV: 'development', ALLOW_DEMO_SEED: 'true',
  DEMO_PASSWORD: password, MONGODB_URI: '',
};
let replica: MongoMemoryReplSet;
let app: ReturnType<typeof createApp>;
let accounts: Awaited<ReturnType<typeof accountRoutes>>;

beforeAll(async () => {
  replica = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  env.MONGODB_URI = replica.getUri('incidentflow_dev');
  await db.openUri(env.MONGODB_URI);
  await provision(db, env);
}, 180000);

afterAll(async () => {
  await db.close();
  await replica?.stop();
});

beforeEach(async () => {
  await model.updateOne({ email: admin }, { role: 'ADMIN', isActive: true });
  await model.updateOne({ email: member }, { role: 'MEMBER', isActive: true });
  accounts = await accountRoutes(db, {
    NODE_ENV: 'test', SESSION_SECRET: randomBytes(32).toString('hex'),
    PORT: 3000, APP_ORIGIN: origin, TRUST_PROXY: 'false', MONGODB_URI: env.MONGODB_URI,
  });
  accounts.router.get('/test-role', accounts.authenticated, requireRole('ADMIN'),
    (_req, res) => { res.sendStatus(204); });
  app = createApp(() => true, undefined, accounts);
});

const base = '/api/v1';
const login = base + '/auth/login';
const logout = base + '/auth/logout';
const me = base + '/auth/me';
const list = base + '/users';
const role = base + '/test-role';
const csrf = base + '/auth/csrf';
const cookie = (r: request.Response) => String(r.headers['set-cookie']?.[0]).split(';')[0]!;
async function client() {
  const agent = request.agent(app);
  const response = await agent.get(csrf).expect(200).expect('Cache-Control', 'no-store');
  const token = response.body.data.csrfToken as string;
  const post = (path: string, key = token) => agent.post(path)
    .set('Origin', origin).set('X-CSRF-Token', key);
  const signIn = (email = member) => post(login).send({ email, password }).expect(200);
  return { agent, token, post, signIn, original: cookie(response) };
}

it('provisions four independent hashes and preserves changes on rerun', async () => {
  expect(await model.countDocuments()).toBe(4);
  expect(await model.countDocuments({ role: 'ADMIN' })).toBe(1);
  expect(await model.countDocuments({ role: 'MEMBER' })).toBe(3);
  expect((await model.findOne())?.passwordHash).toBeUndefined();
  await model.updateOne({ email: admin }, { role: 'MEMBER', isActive: false });
  const snapshot = () => model.find().sort('_id').select('+passwordHash').lean();
  const before = await snapshot();
  expect(new Set(before.map(u => u.passwordHash)).size).toBe(4);
  expect(before.every(u => u.passwordHash.startsWith('$argon2id$'))).toBe(true);
  expect(await provision(db, env)).toBe(0);
  expect(await snapshot()).toEqual(before);
});

it('refuses unsafe targets, missing opt-in and invalid passwords', () => {
  for (const override of [
    { NODE_ENV: 'production' }, { ALLOW_DEMO_SEED: undefined }, { ALLOW_DEMO_SEED: 'false' },
    { DEMO_PASSWORD: undefined }, { DEMO_PASSWORD: randomBytes(3).toString('hex') },
    { MONGODB_URI: replica.getUri('incidentflow_verify') },
    { MONGODB_URI: replica.getUri('production') },
  ]) expect(() => seedConfig({ ...env, ...override })).toThrow();
});

it('refuses conflicting seed identity without updating it', async () => {
  const other = 'changed@incidentflow.example';
  await model.updateOne({ email: admin }, { email: other });
  try {
    await expect(provision(db, env)).rejects.toThrow('conflict');
    expect(await model.countDocuments({ email: other })).toBe(1);
  } finally {
    await model.updateOne({ email: other }, { email: admin });
  }
});

it('checks the connected database and SRV identity before model initialization', async () => {
  const other = db.useDb('incidentflow_verify');
  await expect(provision(other, env)).rejects.toThrow('Development database mismatch');
  expect(other.modelNames()).not.toContain('User');
  const host = 'demo.example.mongodb.net';
  await expect(provision(db, {
    ...env, ALLOW_ATLAS_SEED: 'true', ATLAS_SEED_ALLOWED_HOST: host,
    MONGODB_URI: 'mongodb+srv://' + host + '/incidentflow_dev',
  })).rejects.toThrow('Development database mismatch');
  expect(await provision(db, env)).toBe(0);
  expect(await model.countDocuments()).toBe(4);
});

it('requires authentication and checks current account details', async () => {
  const { agent, original, token, signIn, post } = await client();
  await agent.get(me).expect(401);
  await agent.get(list).expect(401);
  const result = await signIn('  MEMBER1@incidentflow.example ');
  const sid = cookie(result);
  expect(sid).not.toEqual(original);
  expect(result.headers['set-cookie']?.[0]).toMatch(/HttpOnly; SameSite=Lax/);
  const { user, csrfToken } = result.body.data;
  expect(Object.keys(user).sort()).toEqual(['email', 'id', 'name', 'role']);
  expect(user.email).toBe(member);
  expect(csrfToken).not.toEqual(token);
  await request(app).get(me).set('Cookie', original).expect(401);
  await request(app).get(me).set('Cookie', sid).expect(200, { data: user });
  await agent.get(role).expect(403);
  const response = await agent.get(list).expect(200);
  expect(response.body.data).toHaveLength(4);
  for (const item of response.body.data) {
    expect(Object.keys(item).sort()).toEqual(['id', 'isActive', 'name', 'role']);
  }
  await agent.post(logout).set('Origin', origin).expect(403);
  await post(logout).expect(403);
  const out = await post(logout, csrfToken).expect(204);
  expect(out.text).toBe('');
  expect(cookie(out)).toBe('incidentflow.sid=');
  await request(app).get(me).set('Cookie', sid).expect(401);
});

it('revokes admin rights and destroys a disabled user session immediately', async () => {
  const { signIn, agent } = await client();
  await signIn(admin);
  await agent.get(role).expect(204);
  await model.updateOne({ email: admin }, { role: 'MEMBER' });
  await agent.get(role).expect(403);
  await model.updateOne({ email: admin }, { isActive: false });
  await agent.get(me).expect(401);
  const other = await client();
  await other.signIn();
  expect((await other.agent.get(list).expect(200)).body.data).toHaveLength(3);
  await model.updateOne({ email: admin }, { isActive: true });
  await agent.get(me).expect(401);
});

it('binds CSRF to the session and checks exact origin', async () => {
  const { agent, token, post } = await client();
  expect(token).toMatch(/^[a-f0-9]{64}$/);
  expect((await agent.get(csrf)).body.data.csrfToken).toBe(token);
  await agent.post(login).set('Origin', origin).expect(403);
  await post(login, 'bad').expect(403);
  await post(login, (await client()).token).expect(403);
  await post(login).set('Origin', 'https://other.example').expect(403);
  await agent.post(login).set('X-CSRF-Token', token).expect(403);
});

it('validates strict login input and redacts malformed JSON', async () => {
  const { post } = await client();
  for (const input of [{}, [], { email: member }, { email: 'bad', password },
    { email: member, password, role: 'ADMIN' }]) {
    const result = await post(login).send(input).expect(422);
    expect(result.body.requestId).toBeTruthy();
    expect(result.text).not.toContain(password);
  }
  await post(login).type('json').send('{').expect(400);
});

it('returns one generic failure and keeps secrets out of request logs', async () => {
  const log = vi.spyOn(console, 'info').mockImplementation(() => {});
  try {
    const { post, token, original } = await client();
    await model.updateOne({ email: admin }, { isActive: false });
    for (const email of [member, admin, 'unknown@incidentflow.example']) {
      const res = await post(login).send({
        email, password: email === member ? password.trim() : password,
      }).expect(401);
      expect(res.body).toEqual({ error: 'Invalid credentials', requestId: expect.any(String) });
    }
    const output = JSON.stringify(log.mock.calls);
    for (const value of [password.trim(), member, token, original, '$argon2']) {
      expect(output.includes(value)).toBe(false);
    }
  } finally { log.mockRestore(); }
});

it.each(['idle', 'absolute', 'rolling'])('enforces %s session policy before TTL removal', async mode => {
  const { signIn, agent } = await client();
  const sid = decodeURIComponent(cookie(await signIn()).split('=')[1]!).slice(2).split('.')[0]!;
  const collection = await accounts.store.collectionP;
  const stored = await collection.findOne({ _id: sid });
  expect(stored).toBeTruthy();
  const data = JSON.parse(String(stored!.session));
  expect(Object.keys(data).sort()).toEqual(['cookie', 'csrfToken', 'startedAt', 'userId']);
  const hour = 3600_000;
  data.startedAt = Date.now() - (mode === 'absolute' ? lifetime + 1 : 23 * hour);
  data.cookie.expires = new Date(data.startedAt + 8 * hour).toISOString();
  const expires = new Date(Date.now() + (mode === 'idle' ? -1 : hour));
  await collection.updateOne({ _id: sid }, { $set: { session: JSON.stringify(data), expires } });
  if (mode === 'rolling') {
    await agent.get(me).expect(200);
    const touched = await collection.findOne({ _id: sid });
    expect(touched!.expires!.getTime()).toBeLessThanOrEqual(data.startedAt + lifetime + 1000);
    return;
  }
  await agent.get(me).expect(401);
  if (mode === 'absolute') expect(await collection.findOne({ _id: sid })).toBeNull();
});

it('bounds anonymous token requests independently of the login limit', async () => {
  const { agent, signIn } = await client();
  for (let i = 1; i < 60; i++) await agent.get(csrf).expect(200);
  await agent.get(csrf).expect(429);
  await signIn();
}, 30000);

it('limits only failures while keeping other endpoints available', async () => {
  const { signIn, agent, post } = await client();
  const key = (await signIn()).body.data.csrfToken;
  const fail = () => post(login, key).send({ email: member, password: password.trim() });
  for (let i = 0; i < 10; i++) await fail().expect(401);
  await fail().expect(429).expect('Retry-After', /\d+/);
  await agent.get(me).expect(200);
  await agent.get(base + '/health').expect(200);
}, 30000);

it('starts with an independent limiter for a new app', async () => {
  await (await client()).signIn();
});

it('only accepts forwarded HTTPS from a trusted proxy for production cookies', async () => {
  const production = await accountRoutes(db, {
    NODE_ENV: 'production', SESSION_SECRET: randomBytes(32).toString('hex'),
    PORT: 3000, APP_ORIGIN: 'https://app.example', TRUST_PROXY: 'loopback',
    MONGODB_URI: env.MONGODB_URI,
  });
  const direct = createApp(() => true, undefined, production);
  const proxy = createApp(() => true, undefined, production, 'loopback');
  const insecure = await request(direct).get(csrf).set('X-Forwarded-Proto', 'https');
  expect(insecure.headers['set-cookie']).toBeUndefined();
  const secure = await request(proxy).get(csrf).set('X-Forwarded-Proto', 'https').expect(200);
  const header = secure.headers['set-cookie']?.[0];
  expect(header).toContain('Secure');
  expect(header).toContain('Path=/');
  expect(header).not.toContain('Domain=');
});
