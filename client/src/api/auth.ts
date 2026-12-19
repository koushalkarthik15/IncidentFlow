import { authenticatedUserSchema, type Login } from '@incidentflow/shared/auth';
import { z } from 'zod';
import { ApiError, request, resetSession } from './client.js';

const identity = z.object({ data: authenticatedUserSchema });
const signedIn = z.object({ data: z.object({ user: authenticatedUserSchema, csrfToken: z.string().min(1) }) });

export async function restore(signal: AbortSignal) {
  try {
    return identity.parse(await request('/auth/me', { signal })).data;
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}

export async function login(body: Login) {
  const { data } = signedIn.parse(await request('/auth/login', { method: 'POST', body }));
  resetSession(data.csrfToken);
  return data.user;
}

export const logout = () => request('/auth/logout', { method: 'POST' });
