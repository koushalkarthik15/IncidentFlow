import { randomBytes, timingSafeEqual } from 'node:crypto';
import type { RequestHandler } from 'express';
import { reject } from '../middleware.js';

export const newToken = () => randomBytes(32).toString('hex');

export function csrf(origin: string): RequestHandler {
  return (req, res, next) => {
    const safe = ['GET', 'HEAD', 'OPTIONS'].includes(req.method);
    const source = req.get('Origin');
    if (source !== origin && (!safe || source !== undefined)) {
      return reject(res, 403, 'Forbidden');
    }
    if (!safe) {
      const token = req.get('X-CSRF-Token');
      const expected = req.session.csrfToken;
      if (!token || !expected || !/^[a-f0-9]{64}$/.test(token) || !/^[a-f0-9]{64}$/.test(expected) ||
          !timingSafeEqual(Buffer.from(token), Buffer.from(expected))) {
        return reject(res, 403, 'Forbidden');
      }
    }
    next();
  };
}
