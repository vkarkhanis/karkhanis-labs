import { execFileSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { delimiter, join } from 'node:path';
import { vi } from 'vitest';
import { copyWorkspace } from './copy-workspace.ts';

const MANIFEST = 'packages/algorithms/package.json';
const NOT_FOUND = { output: '{ "error": { "code": "E404" } }', status: 1 };

/**
 * A copy of the workspace in its own Git repository, ready to publish: unlocked, with its commit
 * tagged and in main. npm is real, except that nothing reaches the registry.
 */
export function releaseWorkspace() {
  const workspace = copyWorkspace();
  const top = join(workspace.root, '..');

  // Keeps your own Git settings, such as signing and hooks, out of the tests.
  vi.stubEnv('GIT_CONFIG_GLOBAL', '/dev/null');
  for (const role of ['AUTHOR', 'COMMITTER']) {
    vi.stubEnv(`GIT_${role}_NAME`, 'Test');
    vi.stubEnv(`GIT_${role}_EMAIL`, 'test@example.invalid');
  }

  const tools = join(top, 'tools');
  const published = join(tools, 'published.txt');
  const realNpm = execFileSync('which', ['npm'], { encoding: 'utf8' }).trim();
  mkdirSync(tools);
  writeFileSync(
    join(tools, 'npm'),
    `#!/bin/sh
case "$1" in
  view) echo "$FAKE_VIEW_OUTPUT"; exit "$FAKE_VIEW_STATUS" ;;
  publish) echo "$@" >> '${published}' ;;
  *) exec '${realNpm}' "$@" ;;
esac
`,
  );
  chmodSync(join(tools, 'npm'), 0o755);
  vi.stubEnv('PATH', `${tools}${delimiter}${process.env.PATH}`);

  const git = (...args: string[]) =>
    execFileSync('git', args, { cwd: top, encoding: 'utf8', stdio: 'pipe' });
  const release = {
    ...workspace,
    git,
    commit: () => {
      git('add', '--all');
      git('commit', '--quiet', '--message', 'Change');
    },
    /** Changes the library's package.json. */
    setManifest: (changes: object) => {
      const manifest = JSON.parse(workspace.read(MANIFEST)) as object;
      workspace.write(MANIFEST, `${JSON.stringify({ ...manifest, ...changes }, null, 2)}\n`);
    },
    npmAnswers: ({ output, status }: { output: string; status: number }) => {
      vi.stubEnv('FAKE_VIEW_OUTPUT', output);
      vi.stubEnv('FAKE_VIEW_STATUS', String(status));
    },
    /** The arguments of every `npm publish`. */
    published: () => (existsSync(published) ? readFileSync(published, 'utf8') : ''),
  };

  writeFileSync(
    join(top, '.gitignore'),
    'node_modules\ndist\n/tools/\n/github/\n/utilities/release/\n',
  );
  git('init', '--quiet', '--initial-branch', 'main');
  git('init', '--quiet', '--bare', 'github');
  git('remote', 'add', 'origin', join(top, 'github'));
  release.setManifest({ version: '1.2.0', private: undefined });
  release.commit();
  git('push', '--quiet', 'origin', 'main');
  git('tag', 'algorithms-v1.2.0');
  release.npmAnswers(NOT_FOUND);
  return release;
}

export type ReleaseWorkspace = ReturnType<typeof releaseWorkspace>;
