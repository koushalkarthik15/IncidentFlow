import session from 'express-session';
import MongoStore from 'connect-mongo';
import type { Request, Response, RequestHandler } from 'express';
import type { Connection } from 'mongoose';
import type { AppConfig } from '../config.js';
import { reject } from '../middleware.js';

const name = 'incidentflow.sid';
const idle = 8 * 3600_000;
export const lifetime = 24 * 3600_000;

export function sessionAction(req: Request, action: 'destroy' | 'regenerate' | 'save') {
  return new Promise<void>((resolve, rejectAction) => {
    req.session[action](error => error ? rejectAction(error) : resolve());
  });
}

export async function invalidate(req: Request, res: Response) {
  const { secure, sameSite, path, httpOnly } = req.session.cookie;
  await sessionAction(req, 'destroy');
  res.clearCookie(name, { secure: secure === true, sameSite, path, httpOnly });
}

export async function sessions(connection: Connection, config: AppConfig) {
  // Mongoose and connect-mongo resolve separate minor releases of driver 7.
  type Client = NonNullable<Parameters<typeof MongoStore.create>[0]['client']>;
  const store = MongoStore.create({
    client: connection.getClient() as unknown as Client,
    dbName: connection.name, autoRemove: 'native', ttl: idle / 1000,
  });
  await store.collectionP;
  const middleware = session({
    name, store, secret: config.SESSION_SECRET,
    resave: false, saveUninitialized: false, rolling: true,
    cookie: {
      maxAge: idle, httpOnly: true, sameSite: 'lax', path: '/',
      secure: config.NODE_ENV === 'production',
    },
  });
  return { middleware, store };
}

export const expiration: RequestHandler = async (req, res, next) => {
  const { startedAt, cookie, userId, csrfToken } = req.session;
  if (userId || csrfToken || startedAt !== undefined) {
    const remaining = (startedAt ?? 0) + lifetime - Date.now();
    // MongoStore.get filters idle expiry before TTL cleanup. Its touch updates
    // the indexed expires field, not the serialized cookie's original date.
    if (!Number.isFinite(startedAt) || !csrfToken || remaining <= 0) {
      await invalidate(req, res);
      return reject(res, 401, 'Authentication required');
    }
    // Express resets maxAge from originalMaxAge when touching a rolling session.
    cookie.originalMaxAge = Math.min(idle, remaining);
  }
  next();
};
