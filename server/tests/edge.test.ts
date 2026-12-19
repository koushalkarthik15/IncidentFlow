import { randomBytes } from 'node:crypto';
import request from 'supertest';
import { expect, it } from 'vitest';
import { createApp } from '../src/app.js';

it('keeps health public and replaces forwarding headers only for authenticated edge traffic', async () => {
  const key = randomBytes(32).toString('hex');
  const app = createApp(() => true, undefined, undefined, false, key);
  app.get('/probe', (req, res) => { res.json({ ip: req.ip, secure: req.secure }); });
  await request(app).get('/api/v1/health').expect(200);
  await request(app).get('/api/v1/auth/csrf').expect(403);
  await request(app).get('/probe').set('X-Edge-Secret', key).expect(403);
  const result = await request(app).get('/probe').set({
    'X-Edge-Secret': key, 'X-Edge-IP': '192.0.2.1',
    'X-Forwarded-For': '192.0.2.5', 'X-Forwarded-Proto': 'http',
  }).expect(200);
  expect(result.body).toEqual({ ip: '192.0.2.1', secure: true });
});
