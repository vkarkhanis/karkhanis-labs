import { defineConfig } from 'vitest/config';

// Tests the package file named by PACKAGE_FILE. `pnpm release:pack` makes the file, then runs this.
export default defineConfig({
  test: { environment: 'node', include: ['package-tests/*.test.ts'], hookTimeout: 60_000 },
});
