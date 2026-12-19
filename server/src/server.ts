import './env.js';
import { accountRoutes } from './modules/auth/auth.routes.js';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { readConfig } from './config.js';
import { connect, connected, disconnect } from './db.js';

async function start() {
  const config = readConfig();
  const { PORT, MONGODB_URI } = config;
  const root = import.meta.url.endsWith('.js')
    ? fileURLToPath(new URL('../../client/dist/', import.meta.url)) : undefined;
  const db = await connect(MONGODB_URI);
  const accounts = await accountRoutes(db.connection, config);
  const host = config.NODE_ENV === 'production' ? '0.0.0.0' : '127.0.0.1';
  const proxy = config.TRUST_PROXY === 'loopback' ? 'loopback' : false;
  const edgeSecret = config.NODE_ENV === 'production' ? config.EDGE_SECRET : undefined;
  const server = createApp(connected, root, accounts, proxy, edgeSecret).listen(PORT, host, () => {
    console.info('IncidentFlow listening on port', PORT);
  });
  let closing = false;
  function shutdown() {
    if (closing) return;
    closing = true;
    const timeout = setTimeout(() => process.exit(1), 10000);
    timeout.unref();
    server.close(() => {
      // The store borrows Mongoose's pool. Close it only after HTTP drains.
      accounts.store.close().finally(disconnect).catch(() => { process.exitCode = 1; });
    });
  }
  server.on('error', () => {
    console.error('HTTP server failed');
    process.exitCode = 1;
    shutdown();
  });
  process.once('SIGTERM', shutdown);
  process.once('SIGINT', shutdown);
}

start().catch(async () => {
  console.error('Startup failed. Check environment configuration and database availability.');
  process.exitCode = 1;
  await disconnect().catch(() => undefined);
});
