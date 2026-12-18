import { afterEach, expect, it, vi } from 'vitest';
import { readConfig } from '../src/config.js';

afterEach(() => { vi.unstubAllEnvs(); });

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
