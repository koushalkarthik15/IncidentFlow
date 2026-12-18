import assert from 'node:assert/strict';
import { healthSchema } from '@incidentflow/shared';

const port = process.argv[2] || process.env.SMOKE_PORT || '5173';
assert.match(port, /^\d{1,5}$/);
const base = 'http://127.0.0.1:' + port;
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
const html = await page.text();
assert.match(html, /IncidentFlow/);
const entry = html.match(/src="(\/(?:assets\/index-[^"]+\.js|src\/main\.tsx))"/);
assert.ok(entry, 'Missing React entry point');
const script = await get(entry[1]);
assert.equal(script.status, 200);
assert.match(script.headers.get('content-type') || '', /javascript/);
console.info('Passed health, API error and SPA routing checks on', base);
