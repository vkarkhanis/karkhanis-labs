import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { createAlgorithm } from '../src/create.ts';

const USAGE = 'Use: pnpm algorithm:new <family> <name> [--new-family]';

try {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { 'new-family': { type: 'boolean', default: false } },
  });
  const [family, id, ...others] = positionals;
  if (family === undefined || id === undefined || others.length > 0) throw new Error(USAGE);

  const root = resolve(import.meta.dirname, '../..');
  const files = await createAlgorithm(root, { family, id, newFamily: values['new-family'] });
  process.stdout.write(`Created or changed:\n  ${files.join('\n  ')}\n
Next, replace every TODO(${id}). Then run "pnpm algorithm:check".\n`);
} catch (error) {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
}
