import { randomUUID } from 'node:crypto';
import type { ErrorRequestHandler, RequestHandler, Response } from 'express';

export function reject(res: Response, status: number, error: string) {
  res.status(status).json({ error, requestId: res.getHeader('X-Request-Id') });
}

export const requestContext: RequestHandler = (req, res, next) => {
  const requestId = randomUUID();
  res.setHeader('X-Request-Id', requestId);
  res.once('finish', () => console.info(JSON.stringify({
    requestId, method: req.method, status: res.statusCode,
  })));
  next();
};

export const errors: ErrorRequestHandler = (err, _req, res, next) => {
  if (res.headersSent) return next(err);
  const status = err?.status === 400 ? 400 : err?.status === 413 ? 413 : 500;
  res.status(status).json({
    error: status === 500 ? 'Internal error' : 'Invalid request',
    requestId: res.getHeader('X-Request-Id'),
  });
};
