import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { readConfig } from './config.js';
import { connect, connected, disconnect } from './db.js';

async function start() {
  const { PORT, MONGODB_URI } = readConfig();
  const root = import.meta.url.endsWith('.js')
    ? fileURLToPath(new URL('../../client/dist/', import.meta.url)) : undefined;
  await connect(MONGODB_URI);
  const host = root ? '0.0.0.0' : '127.0.0.1';
  const server = createApp(connected, root).listen(PORT, host, () => {
    console.info('IncidentFlow listening on port', PORT);
  });
  let closing = false;
  function shutdown() {
    if (closing) return;
    closing = true;
    const timeout = setTimeout(() => process.exit(1), 10000);
    timeout.unref();
    server.close(() => {
      disconnect().catch(() => { process.exitCode = 1; });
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
  console.error('Startup failed. Check PORT, MONGODB_URI and database availability.');
  process.exitCode = 1;
  await disconnect().catch(() => undefined);
});
