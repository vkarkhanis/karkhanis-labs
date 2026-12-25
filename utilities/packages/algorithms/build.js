import { readdir, rm } from 'node:fs/promises';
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

/** Each family has one file in src/steps, such as sorting.ts. */
const stepFiles = await readdir('src/steps');
const families = stepFiles.map((file) => file.replace('.ts', ''));

await rm('dist', { recursive: true, force: true });
await Promise.all([
  build({
    ...shared,
    entryPoints: [
      'src/index.ts',
      'src/catalogue/index.ts',
      ...families.map((family) => `src/${family}/index.ts`),
    ],
    define: { RECORD_STEPS: 'false' },
  }),
  build({
    ...shared,
    entryPoints: families.map((family) => `src/steps/${family}.ts`),
    chunkNames: 'steps/[name]-[hash]',
    define: { RECORD_STEPS: 'true' },
  }),
]);
