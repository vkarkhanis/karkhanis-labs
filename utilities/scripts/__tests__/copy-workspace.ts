import {
  cpSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join, resolve } from 'node:path';
import { onTestFinished } from 'vitest';

const UTILITIES = resolve(import.meta.dirname, '../..');
const INTERACTIVE = resolve(UTILITIES, '../interactive');
const SKIP = new Set([
  'node_modules',
  'dist',
  'release',
  'coverage',
  'test-results',
  'playwright-report',
]);

/** Copies the real workspace to a temporary folder, so tests can change it. */
export function copyWorkspace() {
  const top = realpathSync(mkdtempSync(join(tmpdir(), 'algorithm-scripts-')));
  onTestFinished(() => rmSync(top, { recursive: true, force: true }));
  const root = join(top, 'utilities');
  cpSync(UTILITIES, root, { recursive: true, filter: (path) => !SKIP.has(basename(path)) });
  for (const file of ['.prettierrc', 'apps/site-tests/e2e/pages.ts']) {
    cpSync(join(INTERACTIVE, file), join(top, 'interactive', file));
  }

  const path = (file: string) => join(root, file);
  return {
    root,
    read: (file: string) => readFileSync(path(file), 'utf8'),
    write: (file: string, text: string) => writeFileSync(path(file), text),
    remove: (file: string) => rmSync(path(file)),
    /** Every file with its text, to see what changed. */
    snapshot: () =>
      Object.fromEntries(
        readdirSync(top, { recursive: true, withFileTypes: true })
          .filter((entry) => entry.isFile())
          .map((entry) => join(entry.parentPath, entry.name))
          .map((file) => [file, readFileSync(file, 'utf8')]),
      ),
    /** Uses the real workspace's installed tools. */
    linkTools: () => {
      symlinkSync(join(UTILITIES, 'node_modules'), path('node_modules'));
      const web = 'apps/algorithms-web/node_modules';
      cpSync(join(UTILITIES, web), path(web), { recursive: true, verbatimSymlinks: true });
    },
  };
}

export type Workspace = ReturnType<typeof copyWorkspace>;
