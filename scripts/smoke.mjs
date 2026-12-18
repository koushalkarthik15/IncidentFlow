import assert from 'node:assert/strict';
import { healthSchema } from '@incidentflow/shared';

const base = 'http://127.0.0.1:' + (process.env.SMOKE_PORT || '5173');
const get = path => fetch(base + path, {
  headers: { Accept: 'text/html' }, signal: AbortSignal.timeout(5000),
});
const health = await get('/api/v1/health');
assert.equal(health.status, 200);
assert.equal(healthSchema.parse(await health.json()).status, 'ok');
const missing = await get('/api/missing');
assert.equal(missing.status, 404);
assert.ok(missing.headers.get('x-request-id'));
assert.deepEqual(await missing.json(), {
  error: 'Not found', requestId: missing.headers.get('x-request-id'),
});
const page = await get('/deep/link');
assert.equal(page.status, 200);
assert.match(await page.text(), /IncidentFlow/);
console.info('Passed health, API error and SPA routing checks on', base);
