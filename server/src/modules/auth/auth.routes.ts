import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { loginSchema, type LoginResponse, type UserSummary } from '@incidentflow/shared/auth';
import type { Connection } from 'mongoose';
import type { AppConfig } from '../../config.js';
import { reject } from '../../middleware.js';
import { requireAuthentication } from '../../middleware/authentication.js';
import { csrf, newToken } from '../../middleware/csrf.js';
import { expiration, invalidate, sessionAction, sessions } from '../../middleware/session.js';
import { users } from '../users/user.model.js';
import { createVerifier } from './password.js';
import { incidentRoutes } from '../incidents/incident.routes.js';
import { dashboardRoutes } from '../dashboard/dashboard.routes.js';

export async function accountRoutes(connection: Connection, config: AppConfig) {
  const model = users(connection);
  await model.init();
  const verify = await createVerifier(model);
  const { middleware, store } = await sessions(connection, config);
  const authenticated = requireAuthentication(model);
  const limit = rateLimit({
    windowMs: 15 * 60_000, limit: 10, standardHeaders: 'draft-7', legacyHeaders: false,
    skipSuccessfulRequests: true,
    requestWasSuccessful: (_req, res) => res.statusCode !== 401,
    handler: (_req, res) => reject(res, 429, 'Too many attempts'),
  });
  const router = Router();
  router.get('/auth/csrf', rateLimit({
    windowMs: 60_000, limit: 60, standardHeaders: 'draft-7', legacyHeaders: false,
    handler: (_req, res) => reject(res, 429, 'Too many requests'),
  }));
  router.use(middleware, expiration, csrf(config.APP_ORIGIN));
  router.use('/incidents', await incidentRoutes(connection, authenticated));
  router.use('/dashboard', dashboardRoutes(connection, authenticated));
  router.get('/auth/csrf', (req, res) => {
    req.session.startedAt ??= Date.now();
    req.session.csrfToken ??= newToken();
    res.json({ data: { csrfToken: req.session.csrfToken } });
  });
  router.post('/auth/login', limit, async (req, res) => {
    const input = loginSchema.safeParse(req.body);
    if (!input.success) return reject(res, 422, 'Invalid login request');
    const user = await verify(input.data);
    if (!user) return reject(res, 401, 'Invalid credentials');
    await sessionAction(req, 'regenerate');
    const csrfToken = newToken();
    Object.assign(req.session, { userId: user.id, startedAt: Date.now(), csrfToken });
    await sessionAction(req, 'save');
    res.json({ data: { user, csrfToken } } satisfies LoginResponse);
  });
  router.get('/auth/me', authenticated, (req, res) => {
    res.json({ data: req.user });
  });
  router.post('/auth/logout', authenticated, async (req, res) => {
    await invalidate(req, res);
    res.status(204).end();
  });
  router.get('/users', authenticated, async (_req, res) => {
    const active = await model.find({ isActive: true }).select('name role isActive')
      .sort({ name: 1, _id: 1 }).lean();
    const data: UserSummary[] = active.map(({ _id, name, role, isActive }) =>
      ({ id: _id.toString(), name, role, isActive }));
    res.json({ data });
  });
  return { router, store, authenticated };
}
