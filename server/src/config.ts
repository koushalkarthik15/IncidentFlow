import { z } from 'zod';

export const mongoUri = z.string().regex(/^mongodb(?:\+srv)?:\/\/\S+$/);
const origin = z.url({ protocol: /^https?$/ }).refine(value => new URL(value).origin === value);
const secret = z.string().regex(/^[a-f0-9]{64,}$/i);
export type AppConfig = ReturnType<typeof readConfig>;

export function readConfig() {
  const result = z.object({
    PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    MONGODB_URI: mongoUri,
  }).safeParse(process.env);
  if (!result.success) throw new Error('Invalid PORT or MONGODB_URI');
  const auth = z.object({
    NODE_ENV: z.enum(['development', 'test', 'production']),
    SESSION_SECRET: secret,
    APP_ORIGIN: origin,
    TRUST_PROXY: z.enum(['false', 'loopback']).default('false'),
    EDGE_SECRET: secret.optional(),
  }).safeParse(process.env);
  if (!auth.success || (auth.data.NODE_ENV === 'production' &&
    (!auth.data.APP_ORIGIN.startsWith('https://') || !auth.data.EDGE_SECRET ||
      auth.data.EDGE_SECRET === auth.data.SESSION_SECRET))) {
    throw new Error('Invalid authentication configuration');
  }
  return { ...result.data, ...auth.data };
}
