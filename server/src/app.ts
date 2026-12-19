import express from 'express';
import { isIP } from 'node:net';
import { timingSafeEqual } from 'node:crypto';
import { join } from 'node:path';
import { healthSchema } from '@incidentflow/shared';
import { errors, requestContext } from './middleware.js';
import type { accountRoutes } from './modules/auth/auth.routes.js';

export function createApp(isConnected: () => boolean, staticRoot?: string,
  accounts?: Awaited<ReturnType<typeof accountRoutes>>, trustProxy: false | 'loopback' = false,
  edgeSecret?: string) {
  const app = express();
  app.set('trust proxy', edgeSecret ? 1 : trustProxy);
  app.disable('x-powered-by');
  app.use(requestContext);
  app.use('/api', (_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  }, express.json({ limit: '100kb' }));
  app.get('/api/v1/health', (_req, res) => {
    const ready = isConnected();
    res.set('Cache-Control', 'no-store').status(ready ? 200 : 503).json(
      healthSchema.parse(ready
        ? { status: 'ok', database: 'connected' }
        : { status: 'unavailable', database: 'disconnected' }),
    );
  });
  // Health is public for Render. Only the authenticated Pages function
  // may supply the browser IP and HTTPS scheme used by sessions and limits.
  if (edgeSecret) {
    const expected = Buffer.from(edgeSecret);
    app.use((req, res, next) => {
      const received = Buffer.from(req.get('X-Edge-Secret') ?? '');
      const ip = req.get('X-Edge-IP') ?? '';
      if (received.length !== expected.length || !timingSafeEqual(received, expected) || !isIP(ip)) {
        res.status(403).json({ error: 'Forbidden' });
        return;
      }
      req.headers['x-forwarded-for'] = ip;
      req.headers['x-forwarded-proto'] = 'https';
      delete req.headers['x-edge-secret'];
      next();
    });
  }
  if (accounts) app.use('/api/v1', accounts.router);
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Not found', requestId: res.getHeader('X-Request-Id') });
  });
  if (staticRoot) {
    app.use(express.static(staticRoot));
    app.get(/.*/, (req, res, next) => {
      if (!req.accepts('html') || req.path.includes('.')) return next();
      res.sendFile(join(staticRoot, 'index.html'));
    });
  }
  app.use(errors);
  return app;
}
