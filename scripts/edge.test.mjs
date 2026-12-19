import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { onRequest } from '../functions/api/[[path]].js';

const origin = 'https://example.pages.dev';
const env = { API_ORIGIN: 'https://example.onrender.com', EDGE_SECRET: randomBytes(32).toString('hex') };
const request = new globalThis.Request(origin + '/api/v1/incidents?page=2', {
  headers: { 'CF-Connecting-IP': '192.0.2.5', Origin: origin, Cookie: 'other=no; incidentflow.sid=example',
    'X-Edge-IP': 'discard', 'X-CSRF-Token': 'test' },
});

test('Pages restricts the target, keeps the session cookie and never follows redirects', async t => {
  const upstream = t.mock.method(globalThis, 'fetch', async () =>
    new globalThis.Response(null, { status: 204, headers: { 'Set-Cookie': 'incidentflow.sid=next; Secure' } }));
  assert.equal((await onRequest({ request, env: {} })).status, 502);
  assert.equal(upstream.mock.callCount(), 0);
  const result = await onRequest({ request, env: { ...env, API_ORIGIN: env.API_ORIGIN + '/' } });
  const [url, options] = upstream.mock.calls[0].arguments;
  assert.equal(url, env.API_ORIGIN + '/api/v1/incidents?page=2');
  assert.equal(options.redirect, 'manual');
  assert.equal(options.headers.get('X-Edge-IP'), '192.0.2.5');
  assert.equal(options.headers.get('Origin'), origin);
  assert.equal(options.headers.get('X-CSRF-Token'), 'test');
  assert.equal(options.headers.get('Cookie'), 'incidentflow.sid=example');
  assert.equal(result.status, 204);
  assert.equal(result.headers.get('Set-Cookie'), 'incidentflow.sid=next; Secure');
  assert.equal(result.headers.get('Cache-Control'), 'no-store');
});
