import { defineConfig } from '@playwright/test';

const PORT = 3200;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  timeout: 30000,
  retries: 1,
  use: {
    baseURL: `http://localhost:${PORT}`,
    headless: true,
    screenshot: 'only-on-failure',
  },
  // Tests the built pages. Fails if the port is taken, so another checkout is never tested.
  webServer: {
    command: `pnpm build && pnpm preview --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}/algorithms/`,
    reuseExistingServer: false,
    timeout: 60000,
  },
});
