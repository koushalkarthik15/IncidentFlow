import { afterEach, expect, it, vi } from 'vitest';
import { render, cleanup, screen, fireEvent } from '@testing-library/react';
import { QueryClientProvider, QueryClient } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { App } from '../src/App.js';
import { validNote } from '../src/components/Actions.js';
import { resetSession } from '../src/api/client.js';

const id = 'a'.repeat(24);
const actor = { id, name: 'Sample Engineer', role: 'MEMBER', isActive: true };
const date = new Date().toISOString();
const item = { id, title: 'Delayed notifications', description: 'Messages arriving late', severity: 'SEV2',
  status: 'OPEN', reporter: actor, assignee: null, revision: 7, affectedService: 'API',
  resolutionNote: null, resolvedAt: null, createdAt: date, updatedAt: date };
const pagination = { page: 1, limit: 20, total: 1, totalPages: 1, hasNext: false, hasPrevious: false };

function mount(path: string, admin = false, resolved = false, empty = false, investigating = false) {
  const calls: unknown[] = [];
  vi.stubGlobal('fetch', vi.fn(async (url: string, options: RequestInit) => {
    if (url.endsWith('/me')) return Response.json({ data: {
      id, name: actor.name, email: 'test@example.com', role: admin ? 'ADMIN' : 'MEMBER',
    } });
    if (url.endsWith('/csrf')) return Response.json({ data: { csrfToken: crypto.randomUUID() } });
    if (url.endsWith('/users')) return Response.json({ data: [actor] });
    if (url.includes('/activities')) return Response.json({ pagination, data: [{
      id, incidentId: id, actor, action: 'INCIDENT_REOPENED', createdAt: date, incidentRevision: 7,
      changes: [{ field: 'status', previousValue: 'RESOLVED', newValue: 'INVESTIGATING' }], note: 'Delays returned',
    }] });
    if (url.includes('?page=')) return Response.json({ pagination, data: empty ? [] : [item] });
    if (options.method === 'PATCH') {
      calls.push(JSON.parse(String(options.body)));
      return Response.json({ error: { code: 'REVISION_CONFLICT', currentRevision: 8 } }, { status: 409 });
    }
    return Response.json({ data: resolved ? { ...item, status: 'RESOLVED', resolvedAt: date, resolutionNote: 'Queue drained' }
      : investigating ? { ...item, status: 'INVESTIGATING' } : item });
  }));
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <MemoryRouter initialEntries={[path]}><App /></MemoryRouter></QueryClientProvider>);
  return calls;
}

afterEach(() => { cleanup(); vi.unstubAllGlobals(); resetSession(); });

it('lists incident links', async () => {
  mount('/incidents');
  expect((await screen.findByText(item.title)).getAttribute('href')).toBe('/incidents/' + id);
});
it('provides an empty state', async () => {
  mount('/incidents', false, false, true);
  await screen.findByText('No incidents yet');
});
it('requires valid incident content', async () => {
  mount('/incidents/new');
  fireEvent.click(await screen.findByText('Create incident'));
  await screen.findByText('Enter 5–150 characters.');
  await screen.findByText('Enter 10–5000 characters.');
});
it('shows member actions and history without deletion', async () => {
  mount('/incidents/' + id);
  await screen.findByText('Start investigation');
  await screen.findByText('Resolve incident');
  expect(screen.getByText('Start investigation').classList.contains('primary')).toBe(true);
  expect(screen.getByText('Resolve incident').classList.contains('primary')).toBe(false);
  await screen.findByText('Delays returned');
  expect(screen.queryByText('Delete incident')).toBeNull();
});
it('allows admins to reopen or delete resolved incidents without editing', async () => {
  mount('/incidents/' + id, true, true);
  await screen.findByText('Reopen incident');
  expect(screen.getByText('Reopen incident').classList.contains('primary')).toBe(true);
  await screen.findByText('Delete incident');
  expect(screen.queryByText('Edit incident')).toBeNull();
  expect(screen.queryByText('Resolve incident')).toBeNull();
});
it('sends only changes and original revision and retains conflicting draft', async () => {
  const calls = mount('/incidents/' + id + '/edit');
  const input = await screen.findByDisplayValue(item.title);
  fireEvent.change(input, { target: { value: 'Revised description title' } });
  fireEvent.click(screen.getByText('Save changes'));
  await screen.findByText(/Review latest revision/);
  expect(calls).toEqual([{ title: 'Revised description title', expectedRevision: 7 }]);
  expect(screen.getByDisplayValue('Revised description title')).toBe(input);
});
it('prioritizes resolution during investigation and copies the full ID', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal('navigator', { clipboard: { writeText } });
  mount('/incidents/' + id, false, false, false, true);
  expect((await screen.findByText('Resolve incident')).classList.contains('primary')).toBe(true);
  fireEvent.click(screen.getByText('aaaaaa…aaaa'));
  expect(screen.getByText(id)).toBeTruthy();
  fireEvent.click(screen.getByText('Copy ID'));
  expect(writeText).toHaveBeenCalledWith(id);
  await screen.findByText('ID copied');
});
it.each([1000,2000])('checks trimmed note boundaries at %i', max => {
  expect(validNote('  x  ',max)).toBe(false);
  expect(validNote('notes',max)).toBe(true);
  expect(validNote('x'.repeat(max+1),max)).toBe(false);
});
