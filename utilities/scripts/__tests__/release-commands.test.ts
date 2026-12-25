import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, expect, it, vi } from 'vitest';
import { packLibrary } from '../src/release.ts';
import { releaseWorkspace, type ReleaseWorkspace } from './release-workspace.ts';

afterEach(() => vi.unstubAllEnvs());

function run({ root }: ReleaseWorkspace, command: string, args: string[], input = '') {
  const { status, stdout, stderr } = spawnSync(command, args, {
    cwd: root,
    encoding: 'utf8',
    input,
    env: { ...process.env, NO_COLOR: '1' },
  });
  return { passed: status === 0, output: stdout + stderr };
}

const script = (release: ReleaseWorkspace, file: string, args: string[] = [], input?: string) =>
  run(release, 'node', ['--experimental-strip-types', `scripts/bin/${file}`, ...args], input);

it('releases a version from start to finish', () => {
  const release = releaseWorkspace();
  release.linkTools();
  for (const file of readdirSync(join(release.root, '.changeset'))) {
    if (file.endsWith('.md')) release.remove(`.changeset/${file}`);
  }
  release.write('.changeset/heap.md', "---\n'@ki/algorithms': minor\n---\n\nAdd heap sort.\n");

  // The version and changelog change for the library only.
  const versioned = run(release, join(release.root, 'node_modules/.bin/changeset'), ['version']);
  expect(versioned).toMatchObject({ passed: true });
  expect(release.read('packages/algorithms/package.json')).toContain('"version": "1.3.0"');
  expect(release.read('packages/algorithms/CHANGELOG.md')).toMatch(/## 1\.3\.0[^]*Add heap sort\./);
  expect(existsSync(join(release.root, 'apps/algorithms-web/CHANGELOG.md'))).toBe(false);
  expect(existsSync(join(release.root, '.changeset/heap.md'))).toBe(false);

  const early = script(release, 'pack.ts');
  expect(early).toMatchObject({ passed: true });
  expect(early.output).toContain('cannot be published, because there are uncommitted changes');

  release.commit();
  release.git('push', '--quiet', 'origin', 'main');
  release.git('tag', 'algorithms-v1.3.0');
  const stale = script(release, 'publish.ts');
  expect(stale.passed).toBe(false);
  expect(stale.output).toContain('built with uncommitted changes');

  const packed = script(release, 'pack.ts');
  expect(packed).toMatchObject({ passed: true });
  expect(packed.output).toContain('dist/sorting/index.js (');
  expect(packed.output).toContain('Built and tested release/ki-algorithms-1.3.0.tgz.');

  const command = `publish ${join(release.root, 'release/ki-algorithms-1.3.0.tgz')} --access public --registry https://registry.npmjs.org/`;
  const dryRun = script(release, 'publish.ts', ['--dry-run']);
  expect(dryRun).toMatchObject({ passed: true });
  expect(dryRun.output).toContain('Ready to publish @ki/algorithms 1.3.0. This was a dry run.');
  expect(release.published()).toBe(`${command} --dry-run\n`);

  // Anything but the version leaves it unpublished, and so does no answer.
  for (const answer of ['yes\n', '\n', '']) {
    const refused = script(release, 'publish.ts', [], answer);
    expect(refused.passed).toBe(false);
    expect(refused.output).toContain('Nothing was published.');
  }
  expect(release.published()).toBe(`${command} --dry-run\n`);

  expect(script(release, 'publish.ts', [], '1.3.0\n')).toMatchObject({ passed: true });
  expect(release.published()).toBe(`${command} --dry-run\n${command}\n`);
}, 120_000);

it('leaves no package that looks tested when its tests fail', () => {
  const release = releaseWorkspace();
  release.linkTools();
  packLibrary(release.root);
  expect(existsSync(join(release.root, 'release/tested.json'))).toBe(true);

  const source = 'packages/algorithms/src/sorting/merge-sort.ts';
  release.write(source, release.read(source).replace('order <= 0', 'order > 0'));
  const failed = script(release, 'pack.ts');
  expect(failed.passed).toBe(false);
  expect(failed.output).toContain('npm run test:package failed');
  expect(existsSync(join(release.root, 'release/tested.json'))).toBe(false);
}, 120_000);

it('refuses unknown options, and publishes nothing when there is a problem', () => {
  const release = releaseWorkspace();
  expect(script(release, 'publish.ts', ['--dryrun']).output).toContain("Unknown option '--dryrun'");
  const { passed, output } = script(release, 'publish.ts', [], '1.2.0\n');
  expect(passed).toBe(false);
  expect(output).toContain('There is no tested package file.');
  expect(release.published()).toBe('');
});
