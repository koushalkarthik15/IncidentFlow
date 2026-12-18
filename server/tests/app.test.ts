import { fileURLToPath } from 'node:url';
import request from 'supertest';
import { expect, it } from 'vitest';
import { healthSchema } from '@incidentflow/shared';
import { createApp } from '../src/app.js';

it.each([true, false])('reports database readiness %s', async ready => {
  const response = await request(createApp(() => ready))
    .get('/api/v1/health').expect(ready ? 200 : 503);
  expect(healthSchema.parse(response.body)).toEqual(ready
    ? { status: 'ok', database: 'connected' }
    : { status: 'unavailable', database: 'disconnected' });
  expect(response.headers['x-request-id']).toBeTruthy();
});

it('keeps API errors out of the SPA fallback', async () => {
  const root = fileURLToPath(new URL('../../client/', import.meta.url));
  const api = request(createApp(() => true, root));
  await api.get('/deep/link').accept('html').expect(200, /IncidentFlow/);
  for (const path of ['/api', '/api/v1/missing']) {
    const response = await api.get(path).accept('html').expect(404);
    expect(response.body).toEqual({
      error: 'Not found', requestId: response.headers['x-request-id'],
    });
  }
  await api.get('/missing.js').expect(404);
  await api.post('/api/example').type('json').send('{').expect(400);
});

it('keeps exception details private', async () => {
  const api = request(createApp(() => { throw new Error('private'); }));
  const response = await api.get('/api/v1/health').expect(500);
  expect(response.text).not.toContain('private');
});
