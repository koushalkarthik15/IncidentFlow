import { afterEach, expect, it, vi } from 'vitest';
import { request, resetSession } from '../src/api/client.js';
import { login } from '../src/api/auth.js';

afterEach(() => {
  resetSession();
  vi.unstubAllGlobals();
});

it('rotates the in-memory token after login and accepts empty logout responses', async () => {
  const first = crypto.randomUUID();
  const renewed = crypto.randomUUID();
  const user = { id: '1', name: 'Test Member', email: 'member@example.com', role: 'MEMBER' };
  const fetcher = vi.fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json({ data: { csrfToken: first } }))
    .mockResolvedValueOnce(Response.json({ data: { user, csrfToken: renewed } }))
    .mockResolvedValueOnce(new Response(null, { status: 204 }));
  vi.stubGlobal('fetch', fetcher);
  expect(await login({ email: user.email, password: crypto.randomUUID() })).toEqual(user);
  expect(await request('/auth/logout', { method: 'POST' })).toBeUndefined();
  expect(fetcher).toHaveBeenCalledTimes(3);
  const token = (index: number) => new Headers(fetcher.mock.calls[index]?.[1]?.headers).get('X-CSRF-Token');
  expect(token(1) === first).toBe(true);
  expect(token(2) === renewed).toBe(true);
});

it('reports a stale revision without replaying the request', async () => {
  const fetcher = vi.fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json({ data: { csrfToken: crypto.randomUUID() } }))
    .mockResolvedValueOnce(Response.json({
      error: { code: 'REVISION_CONFLICT', currentRevision: 4 }, requestId: 'example',
    }, { status: 409 }));
  vi.stubGlobal('fetch', fetcher);
  await expect(request('/incidents/example', { method: 'PATCH', body: { expectedRevision: 3 } }))
    .rejects.toMatchObject({ status: 409, code: 'REVISION_CONFLICT', currentRevision: 4, requestId: 'example' });
  expect(fetcher).toHaveBeenCalledTimes(2);
});
