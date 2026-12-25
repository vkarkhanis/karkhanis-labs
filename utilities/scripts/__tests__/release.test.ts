import { createHash } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, expect, it, vi } from 'vitest';
import { findReleaseProblems, planRelease } from '../src/release.ts';
import { releaseWorkspace, type ReleaseWorkspace } from './release-workspace.ts';

afterEach(() => vi.unstubAllEnvs());

const FILE = 'release/library.tgz';
const RECORD = 'release/tested.json';

/** Ready to publish, with a stand-in for the tested package file. */
function setUp() {
  const release = releaseWorkspace();
  mkdirSync(join(release.root, 'release'));
  release.write(FILE, 'package');
  recordTest(release, release.git('rev-parse', 'HEAD').trim());
  return release;
}

const recordTest = (release: ReleaseWorkspace, commit: string | null) =>
  release.write(
    RECORD,
    JSON.stringify({
      file: FILE,
      sha256: createHash('sha256').update('package').digest('hex'),
      commit,
    }),
  );

it('finds nothing wrong when everything is ready, and publishes the tested file', () => {
  const { root } = setUp();
  expect(findReleaseProblems(root)).toEqual([]);
  expect(planRelease(root)).toEqual({
    name: '@ki/algorithms',
    version: '1.2.0',
    args: [
      'publish',
      join(root, FILE),
      '--access',
      'public',
      '--registry',
      'https://registry.npmjs.org/',
    ],
  });
});

it.each<[string, (release: ReleaseWorkspace) => void, string[]]>([
  [
    'the package is private',
    (release) => {
      release.setManifest({ private: true });
      release.commit();
      release.git('tag', '--force', 'algorithms-v1.2.0');
      release.git('push', '--quiet', 'origin', 'main');
      recordTest(release, release.git('rev-parse', 'HEAD').trim());
    },
    ['@ki/algorithms is marked private in packages/algorithms/package.json.'],
  ],
  [
    'a file is changed',
    ({ write }) => write('README.md', 'changed'),
    ['There are uncommitted changes.'],
  ],
  ['a file is new', ({ write }) => write('new.md', 'new'), ['There are uncommitted changes.']],
  [
    'the commit has no tag',
    ({ git }) => git('tag', '--delete', 'algorithms-v1.2.0'),
    ['This commit has no algorithms-v1.2.0 tag.'],
  ],
  [
    'the only tag is for the website',
    ({ git }) => {
      git('tag', '--delete', 'algorithms-v1.2.0');
      git('tag', 'v1.2.0');
    },
    ['This commit has no algorithms-v1.2.0 tag.'],
  ],
  [
    'the tag has another version',
    ({ git }) => {
      git('tag', '--delete', 'algorithms-v1.2.0');
      git('tag', 'algorithms-v1.2.1');
      git('tag', 'algorithms-v1.3.0');
    },
    ['The package version is 1.2.0, but the tag is algorithms-v1.2.1, algorithms-v1.3.0.'],
  ],
  [
    'the commit is only in the local main',
    (release) => {
      release.write('README.md', 'changed');
      release.commit();
      release.git('tag', '--force', 'algorithms-v1.2.0');
      recordTest(release, release.git('rev-parse', 'HEAD').trim());
    },
    ['This commit is not in main on GitHub.'],
  ],
  [
    'the version is on npm',
    ({ npmAnswers }) => npmAnswers({ output: '"1.2.0"', status: 0 }),
    ['@ki/algorithms 1.2.0 is already on npm.'],
  ],
  [
    'npm cannot be reached',
    ({ npmAnswers }) => npmAnswers({ output: '{ "error": { "code": "ENOTFOUND" } }', status: 1 }),
    ['Could not ask npm whether @ki/algorithms 1.2.0 is already published.'],
  ],
  [
    'nothing was packed',
    ({ remove }) => remove(RECORD),
    ['There is no tested package file. Run "pnpm release:pack" again.'],
  ],
  [
    'the package file is gone',
    ({ remove }) => remove(FILE),
    ['The tested package file is missing. Run "pnpm release:pack" again.'],
  ],
  [
    'the package file is not the tested one',
    ({ write }) => write(FILE, 'another package'),
    ['The package file has changed since it was tested. Run "pnpm release:pack" again.'],
  ],
  [
    'the package was built with uncommitted changes',
    (release) => recordTest(release, null),
    ['The package file was built with uncommitted changes. Run "pnpm release:pack" again.'],
  ],
  [
    'the package was built from another commit',
    (release) => recordTest(release, 'another'),
    ['The package file was built from another commit. Run "pnpm release:pack" again.'],
  ],
])('stops when %s', (_, change, problems) => {
  const release = setUp();
  change(release);
  expect(findReleaseProblems(release.root)).toEqual(problems);
});

it('lists every problem at once', () => {
  const release = setUp();
  release.setManifest({ private: true, version: '1.3.0' });
  release.remove(RECORD);
  release.npmAnswers({ output: '', status: 1 });
  expect(findReleaseProblems(release.root)).toHaveLength(5);
});

it('accepts a new version of a published package when npm prints nothing', () => {
  const release = setUp();
  release.npmAnswers({ output: '', status: 0 });
  expect(findReleaseProblems(release.root)).toEqual([]);
});

it('accepts an older commit that is in main', () => {
  const release = setUp();
  release.write('README.md', 'later work');
  release.commit();
  release.git('push', '--quiet', 'origin', 'main');
  release.git('checkout', '--quiet', 'algorithms-v1.2.0');
  expect(findReleaseProblems(release.root)).toEqual([]);
});

it('fails when GitHub cannot be reached', () => {
  const release = setUp();
  release.git('remote', 'set-url', 'origin', '/nowhere');
  expect(() => findReleaseProblems(release.root)).toThrow('git fetch');
});
