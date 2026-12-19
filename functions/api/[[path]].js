/* global URL, Response, Headers, fetch, console */
// Pages Functions run only for /api/*; static assets stay on the CDN.
export async function onRequest({ request, env }) {
  const url = new URL(request.url);
  const ip = request.headers.get('CF-Connecting-IP');
  const unavailable = reason => {
    console.error('IncidentFlow proxy:', reason);
    return Response.json({ error: 'API unavailable' }, {
      status: 502, headers: { 'Cache-Control': 'no-store' },
    });
  };
  const origin = env.API_ORIGIN?.trim().replace(/\/$/, '').toLowerCase();
  const secret = env.EDGE_SECRET?.trim();
  if (!origin || !/^https:\/\/[a-z0-9-]+\.onrender\.com$/.test(origin)) {
    return unavailable('Missing or invalid API_ORIGIN');
  }
  if (!secret || !/^[a-f\d]{64,}$/i.test(secret)) return unavailable('Missing or invalid EDGE_SECRET');
  if (!ip) return unavailable('Missing CF-Connecting-IP');
  if (url.protocol !== 'https:' || !url.pathname.startsWith('/api/v1/')) {
    return new Response(null, { status: 404 });
  }
  const headers = new Headers({ 'X-Edge-Secret': secret, 'X-Edge-IP': ip });
  for (const name of ['Origin', 'Content-Type', 'X-CSRF-Token', 'Accept']) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  const session = request.headers.get('Cookie')?.split(/;\s*/)
    .find(cookie => cookie.startsWith('incidentflow.sid='));
  if (session) headers.set('Cookie', session);
  try {
    const response = await fetch(origin + url.pathname + url.search, {
      method: request.method, headers, redirect: 'manual',
      body: ['GET', 'HEAD'].includes(request.method) ? undefined : request.body,
    });
    if (response.status >= 300 && response.status < 400) return unavailable('Unexpected Render redirect');
    const result = new Response(response.body, response);
    result.headers.set('Cache-Control', 'no-store');
    return result;
  } catch {
    return unavailable('Render fetch or response handling failed');
  }
}
