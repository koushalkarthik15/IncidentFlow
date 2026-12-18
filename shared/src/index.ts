import { z } from 'zod';

export const healthSchema = z.object({
  status: z.enum(['ok', 'unavailable']),
  database: z.enum(['connected', 'disconnected']),
}).strict().refine(value => (value.status === 'ok') === (value.database === 'connected'));
export type Health = z.infer<typeof healthSchema>;
