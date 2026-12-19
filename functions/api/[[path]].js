/* global URL, Response, Headers, fetch */
// Pages Functions run only for /api/*; static assets stay on the CDN.
export async function onRequest({ request, env }) {
  const url = new URL(request.url);
  const ip = request.headers.get('CF-Connecting-IP');
  const unavailable = () => Response.json({ error: 'API unavailable' }, {
    status: 502, headers: { 'Cache-Control': 'no-store' },
  });
  if (!/^https:\/\/[a-z0-9-]+\.onrender\.com$/.test(env.API_ORIGIN) ||
      !/^[a-f\d]{64,}$/i.test(env.EDGE_SECRET) || !ip) return unavailable();
  if (url.protocol !== 'https:' || !url.pathname.startsWith('/api/v1/')) {
    return new Response(null, { status: 404 });
  }
  const headers = new Headers({ 'X-Edge-Secret': env.EDGE_SECRET, 'X-Edge-IP': ip });
  for (const name of ['Origin', 'Content-Type', 'X-CSRF-Token', 'Accept']) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  const session = request.headers.get('Cookie')?.split(/;\s*/)
    .find(cookie => cookie.startsWith('incidentflow.sid='));
  if (session) headers.set('Cookie', session);
  try {
    const response = await fetch(env.API_ORIGIN + url.pathname + url.search, {
      method: request.method, headers, body: request.body, redirect: 'manual',
    });
    if (response.status >= 300 && response.status < 400) return unavailable();
    const result = new Response(response.body, response);
    result.headers.set('Cache-Control', 'no-store');
    return result;
  } catch {
    return unavailable();
  }
}
