import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { LIBRARY } from './parts.ts';

const TAG_PREFIX = 'algorithms-v';
const REGISTRY = ['--registry', 'https://registry.npmjs.org/'];

/** Git ignores this folder. It holds the package file and a record of what was tested. */
const RELEASE = 'release';
const RECORD = `${RELEASE}/tested.json`;

/** Written only after the package file passes its tests. */
interface TestedPackage {
  readonly file: string;
  readonly sha256: string;
  /** The commit it was built from, or null if there were uncommitted changes. */
  readonly commit: string | null;
}

/** Runs a command and returns what it printed. Throws if it fails. */
function run(cwd: string, command: string, args: string[], env = {}): string {
  const { status, stdout, stderr } = tryRun(cwd, command, args, env);
  if (status !== 0) throw new Error(`${command} ${args.join(' ')} failed:\n${stdout}${stderr}`);
  return stdout.trim();
}

function tryRun(cwd: string, command: string, args: string[], env = {}) {
  const { error, ...result } = spawnSync(command, args, {
    cwd,
    encoding: 'utf8',
    env: { ...process.env, ...env },
  });
  if (error) throw error;
  return result;
}

const readManifest = (root: string) =>
  JSON.parse(readFileSync(join(root, LIBRARY, 'package.json'), 'utf8')) as {
    name: string;
    version: string;
    private?: boolean;
  };

const hash = (path: string) => createHash('sha256').update(readFileSync(path)).digest('hex');

/** The current commit, or null if there are uncommitted changes. */
const cleanCommit = (root: string) =>
  run(root, 'git', ['status', '--porcelain']) === ''
    ? run(root, 'git', ['rev-parse', 'HEAD'])
    : null;

/**
 * Builds the library's package file and tests that exact file.
 * `root` is the `utilities/` folder. Returns the file's path and what is in it.
 */
export function packLibrary(root: string) {
  const library = join(root, LIBRARY);
  // Removed first, so a failure cannot leave an older file that looks tested.
  rmSync(join(root, RELEASE), { recursive: true, force: true });
  mkdirSync(join(root, RELEASE));

  const commit = cleanCommit(root);
  run(library, 'npm', ['run', 'build']);
  const [packed] = JSON.parse(
    run(library, 'npm', ['pack', '--json', '--pack-destination', join(root, RELEASE)]),
  ) as [{ filename: string; files: { path: string; size: number }[] }];

  const file = `${RELEASE}/${packed.filename}`;
  const sha256 = hash(join(root, file));
  run(library, 'npm', ['run', 'test:package'], { PACKAGE_FILE: join(root, file) });

  const record: TestedPackage = { file, sha256, commit };
  writeFileSync(join(root, RECORD), `${JSON.stringify(record, null, 2)}\n`);
  return { file, files: packed.files, commit };
}

/** Lists every reason not to publish the library. An empty list means it is ready. */
export function findReleaseProblems(root: string): string[] {
  const { name, version, private: locked } = readManifest(root);
  const problems: string[] = [];

  if (locked) problems.push(`${name} is marked private in ${LIBRARY}/package.json.`);

  const commit = cleanCommit(root);
  if (commit === null) problems.push('There are uncommitted changes.');

  const tag = `${TAG_PREFIX}${version}`;
  const tags = run(root, 'git', ['tag', '--points-at', 'HEAD', '--list', `${TAG_PREFIX}*`]);
  if (tags === '') {
    problems.push(`This commit has no ${tag} tag.`);
  } else if (!tags.split('\n').includes(tag)) {
    problems.push(
      `The package version is ${version}, but the tag is ${tags.replaceAll('\n', ', ')}.`,
    );
  }

  if (!isInMain(root)) problems.push('This commit is not in main on GitHub.');

  const published = isPublished(root, `${name}@${version}`);
  if (published === undefined) {
    problems.push(`Could not ask npm whether ${name} ${version} is already published.`);
  } else if (published) {
    problems.push(`${name} ${version} is already on npm.`);
  }

  const packageProblem = checkPackage(root, commit);
  if (packageProblem) problems.push(`${packageProblem} Run "pnpm release:pack" again.`);
  return problems;
}

function isInMain(root: string): boolean {
  // Fetched first, because the local copy of main can be out of date.
  run(root, 'git', ['fetch', '--quiet', 'origin', '+refs/heads/main:refs/remotes/origin/main']);
  return tryRun(root, 'git', ['merge-base', '--is-ancestor', 'HEAD', 'origin/main']).status === 0;
}

/** Whether npm has this version, or undefined if npm did not give a clear answer. */
function isPublished(root: string, version: string): boolean | undefined {
  const { status, stdout } = tryRun(root, 'npm', [
    'view',
    version,
    'version',
    '--json',
    ...REGISTRY,
  ]);
  // Some npm versions print nothing when the package exists without this version.
  if (status === 0) return stdout.trim() !== '';
  return stdout.includes('"E404"') ? false : undefined;
}

function checkPackage(root: string, commit: string | null): string | undefined {
  if (!existsSync(join(root, RECORD))) return 'There is no tested package file.';
  const tested = readRecord(root);
  if (!existsSync(join(root, tested.file))) return 'The tested package file is missing.';
  if (hash(join(root, tested.file)) !== tested.sha256) {
    return 'The package file has changed since it was tested.';
  }
  if (tested.commit === null) return 'The package file was built with uncommitted changes.';
  if (commit !== null && tested.commit !== commit) {
    return 'The package file was built from another commit.';
  }
  return undefined;
}

const readRecord = (root: string) =>
  JSON.parse(readFileSync(join(root, RECORD), 'utf8')) as TestedPackage;

/** What will be published, and the command that does it. Check for problems first. */
export function planRelease(root: string) {
  const { name, version } = readManifest(root);
  const file = join(root, readRecord(root).file);
  return { name, version, args: ['publish', file, '--access', 'public', ...REGISTRY] };
}
