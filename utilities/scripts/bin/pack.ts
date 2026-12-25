import { resolve } from 'node:path';
import { packLibrary } from '../src/release.ts';

try {
  const { file, files, commit } = packLibrary(resolve(import.meta.dirname, '../..'));
  const list = files.map(({ path, size }) => `  ${path} (${size} bytes)`).join('\n');
  process.stdout.write(`${list}\n\nBuilt and tested ${file}.\n`);
  if (commit === null) {
    process.stdout.write('It cannot be published, because there are uncommitted changes.\n');
  }
} catch (error) {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
}
