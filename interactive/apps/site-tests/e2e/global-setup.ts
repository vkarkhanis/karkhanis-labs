import { once } from 'node:events';
import { PORT } from '../playwright.config';
import { createHostingServer } from '../src/hosting';
import { SITE_ROOT } from './pages';

/** Starts the site for the run. Fails if the port is taken, so another checkout is never tested. */
export default async function globalSetup() {
  const server = createHostingServer(SITE_ROOT);
  server.listen(PORT, 'localhost');
  await once(server, 'listening');

  return () => {
    server.closeAllConnections();
    server.close();
  };
}
