import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ActivityChart } from '../src/components/ActivityChart.js';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { App } from '../src/App.js';
import { duration } from '../src/lib/format.js';
import { resetSession } from '../src/api/client.js';

const id = 'b'.repeat(24);
const actor = { id, name: 'Sample Member', role: 'MEMBER', isActive: true };
const date = new Date().toISOString();
const row = { id, title: 'Gateway incident', description: 'Gateway is timing out', reporter: actor,
  assignee: null, severity: 'SEV1', status: 'OPEN', revision: 1, affectedService: 'API',
  resolvedAt: null, resolutionNote: null, createdAt: date, updatedAt: date };
const pagination = { page: 1, limit: 5, total: 1, totalPages: 1, hasNext: false, hasPrevious: false };
const metrics = { activeIncidents: 16, criticalActiveIncidents: 4, resolvedIncidents: 0,
  averageResolutionMinutes: null, generatedAt: date, windowStart: date, windowEnd: date };

function mount(from?: string, fail = false) {
  const cache = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
  const fetcher = vi.fn(async (url: string, init: RequestInit) => {
    if (url.endsWith('/me')) return Response.json({ data: { id, name: actor.name, role: actor.role, email: 'a@example.com' } });
    if (url.endsWith('/activity')) return Response.json({ data: calendar });
    if (url.endsWith('/summary')) {
      if (fail) { fail = false; return Response.json({}, { status: 500 }); }
      return Response.json({ data: metrics });
    }
    if (url.includes('?page=')) return Response.json({ data: url.includes('activities') ? [] : [row], pagination });
    if (url.endsWith('/users')) return Response.json({ data: [actor] });
    if (url.endsWith('/csrf')) return Response.json({ data: { csrfToken: crypto.randomUUID() } });
    return Response.json({ data: init.method === 'PATCH' ? { ...row, status: 'INVESTIGATING', revision: 2 } : row });
  });
  vi.stubGlobal('fetch', fetcher);
  render(<QueryClientProvider client={cache}><MemoryRouter initialEntries={[{ pathname: '/login', state: { from } }]}>
    <App /></MemoryRouter></QueryClientProvider>);
  return { cache, fetcher };
}

afterEach(() => { cleanup(); vi.unstubAllGlobals(); resetSession(); });

const calendar = Array.from({ length: 30 }, (_, i) => ({
  date: new Date(Date.UTC(2026, 3, i + 1)).toISOString().slice(0, 10), count: 0,
}));

it('reports a zero calendar without affecting recent incidents', async () => {
  mount();
  await screen.findByText('No incidents created in this period');
  await screen.findByText(row.title);
});

it('exposes UTC counts to keyboard and screen reader users', async () => {
  const data = calendar.map((day, i) => ({ ...day, count: i === 2 ? 7 : 0 }));
  vi.stubGlobal('fetch', async () => Response.json({ data }));
  render(<QueryClientProvider client={new QueryClient()}><ActivityChart /></QueryClientProvider>);
  const slider = await screen.findByRole('slider');
  fireEvent.change(slider, { target: { value: '2' } });
  expect(slider.getAttribute('aria-valuetext')).toBe('Apr 3, 2026 · 7 incidents');
  expect(screen.getAllByRole('listitem')).toHaveLength(30);
  expect(screen.getByText('7 incidents created')).toBeTruthy();
});

it('lands on Overview and invalidates metrics and recent incidents after investigation', async () => {
  const { cache, fetcher } = mount();
  await screen.findByRole('heading', { name: 'Overview' });
  await screen.findByText('16');
  expect(screen.getByText('4')).toBeTruthy();
  expect(screen.getByText('0')).toBeTruthy();
  expect(screen.getByText('N/A')).toBeTruthy();
  fireEvent.click(await screen.findByText(row.title));
  expect(fetcher.mock.calls.some(([url]) => url.endsWith('incidents?page=1&limit=5'))).toBe(true);
  fireEvent.click(await screen.findByText('Start investigation'));
  await waitFor(() => expect(cache.getQueryState(['dashboard','summary'])?.isInvalidated).toBe(true));
  expect(cache.getQueryState(['incidents',{ page: 1, limit: 5 }])?.isInvalidated).toBe(true);
  fireEvent.click(screen.getByRole('link', { name: 'Overview' }));
  await screen.findByText('Recent incidents');
});

it('rejects external redirects and retries metrics independently', async () => {
  mount('//example.org', true);
  await screen.findByText(row.title);
  fireEvent.click(await screen.findByText('Retry'));
  await screen.findByText('16');
});

it('returns to a protected editor destination', async () => {
  mount('/incidents/' + id + '/edit');
  await screen.findByDisplayValue(row.title);
});

it('formats elapsed time without losing the distinction between zero and missing', () => {
  expect([null,0,0.1,15,95,1500].map(duration)).toEqual(['N/A','0m','<1m','15m','1h 35m','1d 1h']);
});
