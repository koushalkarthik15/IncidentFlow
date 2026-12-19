import { Router, type RequestHandler } from 'express';
import type { Connection } from 'mongoose';
import type { DashboardResponse } from '@incidentflow/shared/dashboard';
import { getActivity, getSummary } from './dashboard.service.js';

export function dashboardRoutes(db: Connection, authenticated: RequestHandler) {
  const router = Router();
  router.get('/activity', authenticated, async (_req, res) => {
    res.json(await getActivity(db));
  });
  router.get('/summary', authenticated, async (_req, res) => {
    res.json({ data: await getSummary(db) } satisfies DashboardResponse);
  });
  return router;
}
