import { afterEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, useLocation, useNavigate } from 'react-router-dom';
import { List } from '../src/pages/List.js';
import { IncidentFilters } from '../src/components/IncidentFilters.js';

function History() {
  const loc = useLocation();
  const navigate = useNavigate();
  return <><output>{loc.search}</output><button onClick={() => navigate(-1)}>Back</button></>;
}

function mount(search: string) {
  const requests: string[] = [];
  vi.stubGlobal('fetch', async (url: string) => {
    requests.push(url);
    const params = new URL(url, 'http://localhost').searchParams;
    const page = Number(params.get('page'));
    const limit = Number(params.get('limit'));
    const total = params.get('search') === 'missing' ? 0 : 42;
    const totalPages = Math.ceil(total / limit);
    const date = new Date().toISOString();
    const id = 'a'.repeat(24);
    const data = total ? [{ id, title: 'Payment failure', description: 'Gateway unavailable', severity: 'SEV1',
      affectedService: 'API', status: 'OPEN', reporter: { id, name: 'Test User', role: 'MEMBER', isActive: true },
      assignee: null, createdAt: date, updatedAt: date, revision: 1, resolvedAt: null, resolutionNote: null }] : [];
    return Response.json({ data, pagination: { page, limit, total, totalPages, hasNext: page < totalPages, hasPrevious: page > 1 } });
  });
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } })}>
    <MemoryRouter initialEntries={['/incidents' + search]}><History /><List /></MemoryRouter>
  </QueryClientProvider>);
  return requests;
}

afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });

it('debounces input and cancels stale searches on clear', () => {
  vi.useFakeTimers();
  const commit = vi.fn();
  render(<MemoryRouter><IncidentFilters filters={{}} commit={commit} /></MemoryRouter>);
  const input = screen.getByLabelText('Search incidents');
  fireEvent.change(input, { target: { value: 'pay' } });
  fireEvent.change(input, { target: { value: ' payment ' } });
  act(() => vi.advanceTimersByTime(299));
  expect(commit).not.toHaveBeenCalled();
  act(() => vi.advanceTimersByTime(1));
  expect(commit).toHaveBeenCalledWith({ search: 'payment' }, true);
  fireEvent.change(input, { target: { value: 'pending' } });
  fireEvent.click(screen.getByText('Clear filters'));
  act(() => vi.advanceTimersByTime(500));
  expect(commit).toHaveBeenCalledTimes(2);
  expect(commit).toHaveBeenLastCalledWith({});
});

it('restores filters, combines selections and retains page size and navigation history', async () => {
  const calls = mount('?page=2&limit=20&search=payment');
  await screen.findByText('Payment failure');
  expect(screen.getByDisplayValue('payment')).toBeTruthy();
  fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'OPEN' } });
  await screen.findByText('Showing 1–20 of 42 incidents');
  fireEvent.change(screen.getByLabelText('Severity'), { target: { value: 'SEV1' } });
  fireEvent.click(await screen.findByText('Next'));
  await screen.findByText('Showing 21–40 of 42 incidents');
  expect(calls.at(-1)).toBe('/api/v1/incidents?page=2&limit=20&search=payment&status=OPEN&severity=SEV1');
  fireEvent.change(screen.getByLabelText('Rows per page'), { target: { value: '10' } });
  await screen.findByText('Showing 1–10 of 42 incidents');
  expect(calls.at(-1)).toContain('page=1&limit=10&search=payment&status=OPEN&severity=SEV1');
  fireEvent.click(screen.getByText('Back'));
  await screen.findByText('Showing 21–40 of 42 incidents');
  fireEvent.click(screen.getByText('Clear filters'));
  await waitFor(() => expect(calls.at(-1)).toBe('/api/v1/incidents?page=1&limit=20'));
});

it('normalizes invalid URLs and submits a trimmed search immediately', async () => {
  const calls = mount('?severity=invalid&status=OPEN&status=RESOLVED&page=0&limit=99');
  await screen.findByText('?page=1&limit=10');
  const input = screen.getByLabelText('Search incidents');
  fireEvent.change(input, { target: { value: ' missing ' } });
  fireEvent.submit(screen.getByRole('search'));
  await screen.findByText('No incidents match your filters.');
  expect(calls.at(-1)).toBe('/api/v1/incidents?page=1&limit=10&search=missing');
  fireEvent.click(screen.getByLabelText('Clear search'));
  await screen.findByText('Payment failure');
});
