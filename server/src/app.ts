import express from 'express';
import { join } from 'node:path';
import { healthSchema } from '@incidentflow/shared';
import { errors, requestContext } from './middleware.js';

export function createApp(isConnected: () => boolean, staticRoot?: string) {
  const app = express();
  app.disable('x-powered-by');
  app.use(requestContext);
  app.use('/api', express.json({ limit: '100kb' }));
  app.get('/api/v1/health', (_req, res) => {
    const ready = isConnected();
    res.set('Cache-Control', 'no-store').status(ready ? 200 : 503).json(
      healthSchema.parse(ready
        ? { status: 'ok', database: 'connected' }
        : { status: 'unavailable', database: 'disconnected' }),
    );
  });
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
