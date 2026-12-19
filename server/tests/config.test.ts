import { randomBytes } from 'node:crypto';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { readConfig } from '../src/config.js';

beforeEach(() => {
  vi.stubEnv('SESSION_SECRET', randomBytes(32).toString('hex'));
  vi.stubEnv('APP_ORIGIN', 'http://localhost:5173');
  vi.stubEnv('NODE_ENV', 'test');
  vi.stubEnv('TRUST_PROXY', 'false');
});
afterEach(() => { vi.unstubAllEnvs(); });

it('requires an explicit environment and HTTPS in production', () => {
  vi.stubEnv('MONGODB_URI', 'mongodb://127.0.0.1:27017/isolated_test');
  vi.stubEnv('PORT', '3000');
  vi.stubEnv('NODE_ENV', undefined);
  expect(readConfig).toThrow('Invalid authentication configuration');
  vi.stubEnv('NODE_ENV', 'production');
  expect(readConfig).toThrow('Invalid authentication configuration');
  vi.stubEnv('APP_ORIGIN', 'https://app.example');
  vi.stubEnv('EDGE_SECRET', undefined);
  expect(readConfig).toThrow('Invalid authentication configuration');
  vi.stubEnv('EDGE_SECRET', randomBytes(32).toString('hex'));
  expect(readConfig().NODE_ENV).toBe('production');
  vi.stubEnv('TRUST_PROXY', 'true');
  expect(readConfig).toThrow('Invalid authentication configuration');
});

it('defaults the port and accepts a local MongoDB address', () => {
  vi.stubEnv('PORT', undefined);
  vi.stubEnv('MONGODB_URI', 'mongodb://127.0.0.1:27017/isolated_test');
  expect(readConfig().PORT).toBe(3000);
});

it('rejects malformed database settings without echoing input', () => {
  vi.stubEnv('PORT', '3000');
  vi.stubEnv('MONGODB_URI', 'invalid');
  expect(readConfig).toThrow(/^Invalid PORT or MONGODB_URI$/);
});

it('rejects an out-of-range port', () => {
  vi.stubEnv('PORT', '65536');
  vi.stubEnv('MONGODB_URI', 'mongodb://127.0.0.1:27017/isolated_test');
  expect(readConfig).toThrow(/^Invalid PORT or MONGODB_URI$/);
});
