import { randomBytes } from 'node:crypto';
import { expect, it } from 'vitest';
import { seedConfig } from '../src/modules/users/provision.js';

// Configuration only. Never resolve or connect to an SRV address.
const host = 'demo.example.mongodb.net';
const uri = (database: string) => 'mongodb+srv://' + host + '/' + database;
const atlas = {
  NODE_ENV: 'development',
  ALLOW_DEMO_SEED: 'true',
  ALLOW_ATLAS_SEED: 'true',
  ATLAS_SEED_ALLOWED_HOST: host,
  DEMO_PASSWORD: randomBytes(24).toString('hex'),
  MONGODB_URI: uri('incidentflow_dev') + '?retryWrites=true&w=majority&appName=Demo',
};

it('accepts an explicitly approved Atlas development target', () => {
  expect(() => seedConfig(atlas)).not.toThrow();
});

it('keeps both local targets independent of Atlas permissions', () => {
  for (const local of ['localhost', '127.0.0.1']) {
    expect(() => seedConfig({
      ...atlas, ALLOW_ATLAS_SEED: 'false', ATLAS_SEED_ALLOWED_HOST: undefined,
      MONGODB_URI: 'mongodb://' + local + ':27017/incidentflow_dev',
    })).not.toThrow();
  }
});

const rejected: [string, NodeJS.ProcessEnv][] = [
  ['missing Atlas opt-in', { ALLOW_ATLAS_SEED: undefined }],
  ['disabled Atlas opt-in', { ALLOW_ATLAS_SEED: 'false' }],
  ['missing demo opt-in', { ALLOW_DEMO_SEED: undefined }],
  ['missing password', { DEMO_PASSWORD: undefined }],
  ['production environment', { NODE_ENV: 'production' }],
  ['missing host', { ATLAS_SEED_ALLOWED_HOST: undefined }],
  ['different cluster', { ATLAS_SEED_ALLOWED_HOST: 'other.example.mongodb.net' }],
  ['host suffix only', { ATLAS_SEED_ALLOWED_HOST: 'example.mongodb.net' }],
  ['non-Atlas host', {
    ATLAS_SEED_ALLOWED_HOST: 'demo.example.org',
    MONGODB_URI: 'mongodb+srv://demo.example.org/incidentflow_dev',
  }],
  ['database override', { MONGODB_URI: uri('incidentflow_dev?dbName=production') }],
  ['normalized path', { MONGODB_URI: uri('production/../incidentflow_dev') }],
  ['omitted database', { MONGODB_URI: uri('') }],
  ['production database', { MONGODB_URI: uri('production') }],
  ['verification database', { MONGODB_URI: uri('incidentflow_verify') }],
  ['test database', { MONGODB_URI: uri('test') }],
  ['unknown database', { MONGODB_URI: uri('incidentflow_dev_copy') }],
];

it.each(rejected)('rejects %s', (_label, changes) => {
  expect(() => seedConfig({ ...atlas, ...changes })).toThrow('Development seed configuration rejected');
});
