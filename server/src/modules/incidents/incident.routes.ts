import { Router, type RequestHandler } from 'express';
import type { Connection } from 'mongoose';
import { z } from 'zod';
import {
  createIncident, editIncident, objectId, deleteQuery, listQuery, paginationQuery, assignmentInput, statusInput,
} from '@incidentflow/shared/incidents';
import { ApiError } from '../../middleware.js';
import { requireRole } from '../../middleware/authentication.js';
import { incidentService } from './incident.service.js';

const invalid = () => new ApiError(422, 'VALIDATION_ERROR', 'Invalid incident request.');
function parse<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (result.success) return result.data;
  if (result.error.issues.some(issue => issue.message === 'EMPTY_PATCH')) {
    throw new ApiError(422, 'EMPTY_PATCH', 'Provide at least one editable field.');
  }
  throw invalid();
}

export async function incidentRoutes(db: Connection, authenticated: RequestHandler) {
  const service = await incidentService(db);
  const router = Router();
  router.use(authenticated);
  router.param('id', (_req, _res, next, id) => {
    if (!objectId.safeParse(id).success) return next(new ApiError(400, 'INVALID_ID', 'Invalid incident ID.'));
    next();
  });
  router.post('/', async (req, res) => {
    if (Object.keys(req.query).length) throw invalid();
    const input = parse(createIncident, req.body);
    const data = await service.create(input, req.user!.id);
    res.status(201).json({ data });
  });
  router.get('/', async (req, res) => {
    res.json(await service.list(parse(listQuery, req.query)));
  });
  router.get('/:id', async (req, res) => {
    if (Object.keys(req.query).length) throw invalid();
    res.json({ data: await service.detail(req.params.id) });
  });
  router.get('/:id/activities', async (req, res) => {
    res.json(await service.timeline(req.params.id, parse(paginationQuery, req.query)));
  });
  router.patch('/:id/assignee', async (req, res) => {
    if (Object.keys(req.query).length) throw invalid();
    const input = parse(assignmentInput, req.body);
    res.json({ data: await service.mutate(req.params.id, req.user!.id, { kind: 'assign', input }) });
  });
  router.patch('/:id/status', async (req, res) => {
    if (Object.keys(req.query).length) throw invalid();
    const input = parse(statusInput, req.body);
    res.json({ data: await service.mutate(req.params.id, req.user!.id, { kind: 'status', input }) });
  });
  router.patch('/:id', async (req, res) => {
    if (Object.keys(req.query).length) throw invalid();
    const input = parse(editIncident, req.body);
    const data = await service.mutate(req.params.id, req.user!.id, { kind: 'edit', input });
    res.json({ data });
  });
  router.delete('/:id', requireRole('ADMIN'), async (req, res) => {
    const { id } = req.params;
    if (typeof id !== 'string') throw new ApiError(400, 'INVALID_ID', 'Invalid incident ID.');
    if (req.body !== undefined) throw invalid();
    const input = parse(deleteQuery, req.query);
    await service.mutate(id, req.user!.id, { kind: 'delete', input });
    res.status(204).end();
  });
  return router;
}
