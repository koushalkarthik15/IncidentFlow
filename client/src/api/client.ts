import { z } from 'zod';

const failure = z.object({
  requestId: z.string().optional(),
  error: z.union([z.string(), z.object({
    code: z.string(), currentRevision: z.number().optional(),
    fields: z.record(z.string(), z.array(z.string())).optional(),
  })]),
});
const messages: Record<string, string> = {
  REVISION_CONFLICT: 'Another team member updated this incident. Review the latest changes before continuing.',
  INVALID_TRANSITION: 'This status change is no longer available.',
  INCIDENT_RESOLVED: 'Reopen this incident before making changes.',
  INVALID_ASSIGNEE: 'Choose an active engineer.',
  NO_CHANGES: 'No changes to save.',
};
const statuses: Record<number, string> = {
  400: 'Invalid request or incident ID.', 401: 'Your session has expired. Sign in again.',
  403: 'Action denied. Check your permissions or refresh the page.',
  404: 'This incident is unavailable.', 409: 'The incident has changed.',
  422: 'Check the supplied values.', 429: 'Too many attempts. Please try again later.',
};

export class ApiError extends Error {
  constructor(readonly status: number, readonly code?: string, readonly currentRevision?: number,
    readonly requestId?: string, readonly fields?: Record<string, string[]>) {
    super(messages[code ?? ''] ?? statuses[status] ?? 'Request failed. Please try again later.');
  }
}

let token: Promise<string> | undefined;
let generation = 0;
export function resetSession(value?: string) {
  generation++;
  token = value ? Promise.resolve(value) : undefined;
}
const csrf = z.object({ data: z.object({ csrfToken: z.string().min(1) }) });
function getToken() {
  return token ??= request('/auth/csrf').then(value => csrf.parse(value).data.csrfToken)
    .catch(error => { token = undefined; throw error; });
}

type Options = { method?: 'POST' | 'PATCH' | 'DELETE'; body?: unknown; signal?: AbortSignal };
export async function request(path: string, options: Options = {}): Promise<unknown> {
  const epoch = generation;
  const headers = new Headers();
  if (options.method) headers.set('X-CSRF-Token', await getToken());
  if (epoch !== generation) throw new Error('Session changed.');
  if (options.body !== undefined) headers.set('Content-Type', 'application/json');
  const response = await fetch('/api/v1' + path, {
    method: options.method, credentials: 'same-origin', headers, signal: options.signal,
    body: JSON.stringify(options.body),
  }).catch(() => { throw new Error('Connection unavailable. Check your network.'); });
  const data: unknown = response.status === 204 ? undefined : await response.json().catch(() => null);
  if (generation !== epoch) throw new Error('Session changed.');
  if (!response.ok) {
    if (response.status === 403) token = undefined;
    if (response.status === 401 && !['/auth/login', '/auth/me'].includes(path)) {
      window.dispatchEvent(new Event('session-ended'));
    }
    const parsed = failure.safeParse(data).data;
    const detail = typeof parsed?.error === 'object' ? parsed.error : undefined;
    throw new ApiError(response.status, detail?.code, detail?.currentRevision, parsed?.requestId, detail?.fields);
  }
  return data;
}

export function explain(error: unknown) {
  return error instanceof ApiError ? error.message : 'Unable to complete the request. Check your connection.';
}
