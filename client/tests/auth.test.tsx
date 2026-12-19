import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { App } from '../src/App.js';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

const user = { id: '1', name: 'Test Member', email: 'member@example.com', role: 'MEMBER' };
function mount() {
  const cache = new QueryClient();
  render(<QueryClientProvider client={cache}><MemoryRouter initialEntries={['/incidents']}><App /></MemoryRouter></QueryClientProvider>);
  return cache;
}

it('redirects guests, validates credentials and distinguishes login failures', async () => {
  const fetcher = vi.fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json({}, { status: 401 }))
    .mockResolvedValueOnce(Response.json({ data: { csrfToken: crypto.randomUUID() } }))
    .mockResolvedValueOnce(Response.json({}, { status: 401 }));
  vi.stubGlobal('fetch', fetcher);
  mount();
  const submit = await screen.findByRole('button', { name: 'Sign in' });
  fireEvent.click(submit);
  await screen.findByText('Enter a valid email address.');
  expect(fetcher).toHaveBeenCalledTimes(1);
  fireEvent.change(screen.getByRole('textbox'), { target: { value: user.email } });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: crypto.randomUUID() } });
  fireEvent.click(submit);
  await screen.findByText('Incorrect email or password.');
});

it('restores identity then clears protected data on logout', async () => {
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    if (url.endsWith('/logout')) return new Response(null, { status: 204 });
    if (url.endsWith('/csrf')) return Response.json({ data: { csrfToken: crypto.randomUUID() } });
    return Response.json({ data: user });
  }));
  const cache = mount();
  fireEvent.click(await screen.findByLabelText('Account'));
  cache.setQueryData(['private'], true);
  fireEvent.click(screen.getByText('Sign out'));
  await screen.findByText('Sign in to IncidentFlow');
  await waitFor(() => expect(cache.getQueryData(['private'])).toBeUndefined());
});
