import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, useLocation, useNavigate } from 'react-router-dom';
import { List } from '../src/pages/List.js';
import { pageNumbers } from '../src/components/Pagination.js';
import { timestamp } from '../src/lib/format.js';

function History() {
  const navigate = useNavigate();
  const location = useLocation();
  return <><output>{location.search}</output>
    <button onClick={() => navigate(-1)}>Back</button>
    <button onClick={() => navigate(1)}>Forward</button></>;
}

function mount(search = '', total = 24) {
  const requests: string[] = [];
  vi.stubGlobal('fetch', async (url: string) => {
    requests.push(url);
    const params = new URL(url, 'http://localhost').searchParams;
    const page = Number(params.get('page'));
    const limit = Number(params.get('limit'));
    const totalPages = Math.ceil(total / limit);
    const date = new Date().toISOString();
    const data = Array.from({ length: Math.min(limit, total - (page - 1) * limit) }, (_, i) => {
      const index = (page - 1) * limit + i + 1;
      const id = String(index).padStart(24, '0');
      return { id, title: 'Incident ' + index, description: 'Delayed checkout', severity: 'SEV1',
        affectedService: 'API', status: 'OPEN', revision: 1, createdAt: date, updatedAt: date,
        resolvedAt: null, resolutionNote: null, assignee: null,
        reporter: { id, name: 'Test Member', role: 'MEMBER', isActive: true } };
    });
    return Response.json({ data, pagination: { page, limit, total, totalPages,
      hasNext: page < totalPages, hasPrevious: page > 1 } });
  });
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } })}>
    <MemoryRouter initialEntries={['/incidents' + search]}><History /><List /></MemoryRouter>
  </QueryClientProvider>);
  return requests;
}

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it('requests server pages and restores URL history', async () => {
  const requests = mount('?keep=yes');
  await screen.findByText('Showing 1–10 of 24 incidents');
  expect(screen.getByText('Previous').hasAttribute('disabled')).toBe(true);
  fireEvent.click(screen.getByText('Next'));
  await screen.findByText('Incident 11');
  expect(requests.at(-1)).toBe('/api/v1/incidents?page=2&limit=10');
  expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Incidents' }));
  fireEvent.click(screen.getByLabelText('Page 3'));
  await screen.findByText('Showing 21–24 of 24 incidents');
  expect(screen.getByText('Next').hasAttribute('disabled')).toBe(true);
  expect(screen.getByLabelText('Page 3').getAttribute('aria-current')).toBe('page');
  fireEvent.click(screen.getByText('Back'));
  await screen.findByText('Incident 11');
  fireEvent.click(screen.getByText('Forward'));
  await screen.findByText('Incident 21');
  fireEvent.click(screen.getByText('Previous'));
  await screen.findByText('?keep=yes&page=2&limit=10');
});

it('restores a deep link and resets page when changing sizes', async () => {
  const requests = mount('?page=2&limit=20');
  await screen.findByText('Incident 21');
  expect(requests[0]).toBe('/api/v1/incidents?page=2&limit=20');
  fireEvent.change(screen.getByLabelText('Rows per page'), { target: { value: '50' } });
  await screen.findByText('Showing 1–24 of 24 incidents');
  expect(requests.at(-1)).toBe('/api/v1/incidents?page=1&limit=50');
  cleanup();
  mount('?page=1&limit=50');
  await screen.findByText('Incident 24');
});

it('recovers when deletion removes the last page', async () => {
  const requests = mount('?page=3&limit=10', 20);
  await screen.findByText('Showing 11–20 of 20 incidents');
  expect(requests.at(-1)).toBe('/api/v1/incidents?page=2&limit=10');
});

it('returns to page one after the last incident disappears', async () => {
  mount('?page=4&limit=10', 0);
  await screen.findByText('?page=1&limit=10');
  await screen.findByText('No incidents yet');
  expect(screen.queryByLabelText('Incident pages')).toBeNull();
});

it('bounds the page window and formats dates in local time', () => {
  expect(pageNumbers(50,100)).toEqual([1,null,49,50,51,null,100]);
  const value = new Date(2026,11,18,14,35).toISOString();
  expect(timestamp(value).text).toBe('Dec 18, 2026');
  expect(timestamp(value,true).text.replace(/\s/g,' ')).toBe('Dec 18, 2026 · 2:35 PM');
});
