import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { CATALOGUE, namesOf, partsOf, SITE_PAGES } from '../src/parts.ts';
import { copyWorkspace, type Workspace } from './copy-workspace.ts';

const LIBRARY = 'packages/algorithms';
const WEB = 'apps/algorithms-web';

function run(workspace: Workspace, folder: string, command: string, ...args: string[]) {
  const { status, stdout, stderr } = spawnSync(command, args, {
    cwd: join(workspace.root, folder),
    encoding: 'utf8',
    env: { ...process.env, NO_COLOR: '1' },
  });
  return { passed: status === 0, output: stdout + stderr };
}

const script = (workspace: Workspace, file: string, ...args: string[]) =>
  run(workspace, '.', 'node', '--experimental-strip-types', `scripts/bin/${file}`, ...args);

/** Runs an installed tool. */
const tool = (workspace: Workspace, folder: string, name: string, ...args: string[]) =>
  run(workspace, folder, join(workspace.root, 'node_modules/.bin', name), ...args);

function build(workspace: Workspace) {
  expect(run(workspace, LIBRARY, 'node', 'build.js')).toMatchObject({ passed: true });
  const types = tool(workspace, LIBRARY, 'tsc', '-p', 'tsconfig.build.json');
  expect(types).toMatchObject({ passed: true });
}

/** Stands in for the author: writes the algorithms and removes every reminder. */
function finish(workspace: Workspace) {
  for (const [family, id, from, to] of [
    ['sorting', 'bubble-sort', 'return succeed(sorted)', 'return succeed(sorted.sort(compare))'],
    ['graphs', 'reverse-visit', 'const value = [...items]', 'const value = [...items].reverse()'],
  ] as const) {
    const parts = partsOf(namesOf(family, id));
    for (const path of [
      ...Object.values(parts),
      `${LIBRARY}/src/${family}/index.ts`,
      CATALOGUE,
      SITE_PAGES,
    ]) {
      workspace.write(path, workspace.read(path).replaceAll(`TODO(${id})`, 'Finished'));
    }
    const source = parts['algorithm.ts']!;
    expect(workspace.read(source)).toContain(from);
    workspace.write(source, workspace.read(source).replace(from, to));
  }
  const cases = partsOf(namesOf('graphs', 'reverse-visit'))['cases.json']!;
  workspace.write(cases, workspace.read(cases).replace('"expected": [0]', '"expected": [2, 1, 3]'));
}

it('creates algorithms that compile, stay rejected until finished, and are then accepted', () => {
  const workspace = copyWorkspace();
  workspace.linkTools();

  expect(script(workspace, 'new.ts', 'sorting', 'bubble-sort')).toMatchObject({ passed: true });
  const created = script(workspace, 'new.ts', 'graphs', 'reverse-visit', '--new-family');
  expect(created).toMatchObject({ passed: true });
  expect(created.output).toContain('replace every TODO(reverse-visit)');

  build(workspace);
  for (const folder of [LIBRARY, WEB]) {
    expect(tool(workspace, folder, 'tsc').output).toBe('');
  }
  expect(tool(workspace, '.', 'eslint', 'packages', 'apps', '--max-warnings', '0').output).toBe('');
  expect(tool(workspace, '.', 'prettier', '--check', '.')).toMatchObject({ passed: true });

  // Unfinished: the tests fail, and so does the check.
  const failing = tool(workspace, LIBRARY, 'vitest', 'run');
  expect(failing.passed).toBe(false);
  expect(failing.output).toMatch(/FAIL.*bubble-sort\.test\.ts/);
  expect(failing.output).toMatch(/FAIL.*reverse-visit\.test\.ts/);
  const rejected = script(workspace, 'check.ts');
  expect(rejected.passed).toBe(false);
  expect(rejected.output).toContain('bubble-sort: is unfinished at');
  expect(rejected.output).toContain('reverse-visit: is unfinished at');
  expect(rejected.output).not.toMatch(/has no|is not/);

  finish(workspace);
  build(workspace);
  for (const folder of [LIBRARY, WEB]) {
    expect(tool(workspace, folder, 'vitest', 'run')).toMatchObject({ passed: true });
  }
  expect(script(workspace, 'check.ts')).toEqual({
    passed: true,
    output: expect.stringContaining('Every algorithm has all its parts.') as string,
  });
}, 120_000);

it('explains how to use algorithm:new', () => {
  const workspace = copyWorkspace();
  workspace.linkTools();
  for (const args of [[], ['sorting'], ['sorting', 'bubble', 'sort']]) {
    const { passed, output } = script(workspace, 'new.ts', ...args);
    expect(passed).toBe(false);
    expect(output).toContain('Use: pnpm algorithm:new <family> <name> [--new-family]');
  }
  expect(script(workspace, 'new.ts', 'sorting', 'merge-sort').output).toContain('already exists');
  expect(script(workspace, 'new.ts', '--family').passed).toBe(false);
});
