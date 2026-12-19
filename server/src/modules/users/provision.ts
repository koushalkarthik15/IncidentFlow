import { z } from 'zod';
import type { Connection } from 'mongoose';
import { passwordSchema } from '@incidentflow/shared/auth';
import { users } from './user.model.js';
import { hashPassword } from '../auth/password.js';

export const demo = [
  ['admin', 'Maya Rao'],
  ['member1', 'Daniel Kim'],
  ['member2', 'Leila Hassan'],
  ['member3', 'Noah Patel'],
].map(([alias, name], index) => ({
  _id: '66000000000000000000000' + index,
  name, email: alias + '@incidentflow.example',
  role: index === 0 ? 'ADMIN' as const : 'MEMBER' as const,
}));

const localTarget = /^mongodb:\/\/(?:127\.0\.0\.1|localhost)(?::\d{1,5})?\/incidentflow_dev(?:\?replicaSet=[\w.-]+)?$/;
const atlasHost = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+mongodb\.net$/i;

function approvedAtlasTarget(uri: string, allowedHost: string | undefined) {
  if (!allowedHost || !atlasHost.test(allowedHost) ||
      !/^mongodb\+srv:\/\/[^/?#\s]+\/incidentflow_dev(?:\?[^#\s]*)?$/.test(uri) ||
      !URL.canParse(uri)) return false;

  const target = new URL(uri);
  if (target.hostname !== allowedHost || target.port || target.pathname !== '/incidentflow_dev') {
    return false;
  }
  // Permit common Atlas options without allowing database or TLS overrides.
  for (const key of target.searchParams.keys()) {
    if (!['retrywrites', 'w', 'appname', 'authsource', 'readpreference'].includes(key.toLowerCase())) {
      return false;
    }
  }
  return true;
}

export const demoAccountIds = demo.map(account => account._id);

export function seedConfig(env: NodeJS.ProcessEnv) {
  const parsed = z.object({
    NODE_ENV: z.literal('development'),
    ALLOW_DEMO_SEED: z.literal('true'),
    DEMO_PASSWORD: passwordSchema,
    MONGODB_URI: z.string(),
  }).safeParse(env);
  if (!parsed.success || !(localTarget.test(parsed.data.MONGODB_URI) ||
      (env.ALLOW_ATLAS_SEED === 'true' &&
       approvedAtlasTarget(parsed.data.MONGODB_URI, env.ATLAS_SEED_ALLOWED_HOST)))) {
    throw new Error('Development seed configuration rejected');
  }
  return parsed.data;
}

export async function provision(connection: Connection, env: NodeJS.ProcessEnv) {
  const config = seedConfig(env);
  const target = new URL(config.MONGODB_URI);
  // SRV discovery can select a replica member with a different hostname.
  const srvHost = connection.getClient().options.srvHost;
  const matchesHost = target.protocol === 'mongodb+srv:'
    ? srvHost === target.hostname
    : !srvHost && connection.host === target.hostname && connection.port === Number(target.port || 27017);
  if (!matchesHost || connection.name !== 'incidentflow_dev' ||
      connection.db?.databaseName !== 'incidentflow_dev') {
    throw new Error('Development database mismatch');
  }
  const model = users(connection);
  await model.init();
  const missing = [];
  for (const account of demo) {
    const matches = await model.find({ $or: [{ _id: account._id }, { email: account.email }] });
    if (!matches.length) missing.push(account);
    else if (matches.length !== 1 || matches[0]?.id !== account._id ||
             matches[0]?.email !== account.email) {
      throw new Error('Demo account conflict');
    }
  }
  for (const account of missing) {
    const passwordHash = await hashPassword(config.DEMO_PASSWORD);
    try {
      await model.create({ ...account, passwordHash });
    } catch (error) {
      if ((error as { code?: number }).code === 11000) throw new Error('Demo account conflict');
      throw error;
    }
  }
  return missing.length;
}
