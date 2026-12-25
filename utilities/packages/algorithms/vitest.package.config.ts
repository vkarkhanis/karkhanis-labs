import { defineConfig } from 'vitest/config';

// Tests the packed file in dist/, so run it with `pnpm test:package`, which builds first.
export default defineConfig({
  test: { environment: 'node', include: ['package-tests/*.test.ts'], hookTimeout: 60_000 },
});
