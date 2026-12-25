import { rm } from 'node:fs/promises';
import { build } from 'esbuild';

/** @type {import('esbuild').BuildOptions} */
const shared = {
  bundle: true,
  splitting: true,
  format: 'esm',
  platform: 'neutral',
  target: 'es2022',
  // Removes the code behind RECORD_STEPS when it is false.
  minifySyntax: true,
  outbase: 'src',
  outdir: 'dist',
  logLevel: 'warning',
};

await rm('dist', { recursive: true, force: true });
await Promise.all([
  build({
    ...shared,
    entryPoints: ['src/index.ts', 'src/sorting/index.ts', 'src/catalogue/index.ts'],
    define: { RECORD_STEPS: 'false' },
  }),
  build({
    ...shared,
    entryPoints: ['src/steps/sorting.ts'],
    chunkNames: 'steps/[name]-[hash]',
    define: { RECORD_STEPS: 'true' },
  }),
]);
