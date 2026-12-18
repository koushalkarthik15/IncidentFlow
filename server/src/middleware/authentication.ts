import type { RequestHandler } from 'express';
import type { Role } from '@incidentflow/shared/auth';
import type { Users } from '../modules/users/user.model.js';
import { reject } from '../middleware.js';
import { invalidate } from './session.js';

export function requireAuthentication(model: Users): RequestHandler {
  return async (req, res, next) => {
    const id = req.session.userId;
    if (!id) return reject(res, 401, 'Authentication required');
    const user = /^[a-f0-9]{24}$/.test(id)
      ? await model.findOne({ _id: id, isActive: true }).lean() : null;
    if (!user) {
      await invalidate(req, res);
      return reject(res, 401, 'Authentication required');
    }
    req.user = { id, name: user.name, email: user.email, role: user.role };
    next();
  };
}

export function requireRole(role: Role): RequestHandler {
  return (req, res, next) => {
    if (!req.user) return reject(res, 401, 'Authentication required');
    if (req.user.role !== role) return reject(res, 403, 'Forbidden');
    next();
  };
}
