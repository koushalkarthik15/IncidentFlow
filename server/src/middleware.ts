import { randomUUID } from 'node:crypto';
import type { ErrorRequestHandler, RequestHandler, Response } from 'express';

export class ApiError extends Error {
  constructor(readonly status: number, readonly code: string, message: string,
    readonly currentRevision?: number) {
    super(message);
  }
}

export function reject(res: Response, status: number, error: string) {
  const code = status === 401 ? 'UNAUTHENTICATED' : 'FORBIDDEN';
  res.status(status).json({
    error: res.locals.incident ? { code, message: error } : error,
    requestId: res.getHeader('X-Request-Id'),
  });
}

export const requestContext: RequestHandler = (req, res, next) => {
  res.locals.incident = /^\/api\/v1\/incidents(?:\/|$)/i.test(req.path);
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
  if (res.locals.incident) {
    const failure = err instanceof ApiError ? err : status === 500
      ? new ApiError(500, 'INTERNAL_ERROR', 'Internal error')
      : new ApiError(status, 'VALIDATION_ERROR', 'Invalid request');
    const { code, message, currentRevision } = failure;
    res.status(failure.status).json({
      error: { code, message, currentRevision }, requestId: res.getHeader('X-Request-Id'),
    });
    return;
  }
  res.status(status).json({
    error: status === 500 ? 'Internal error' : 'Invalid request',
    requestId: res.getHeader('X-Request-Id'),
  });
};
