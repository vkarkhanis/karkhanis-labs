import { execFileSync } from 'node:child_process';
import {
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { build } from 'vite';

const PACKAGE = resolve(import.meta.dirname, '..');
const CASES = resolve(PACKAGE, '../../test-cases/algorithms');
const TSC = createRequire(import.meta.url).resolve('typescript/bin/tsc');

/** An empty project outside the workspace, with only the packed library installed. */
let project: string;
let installed: string;

const run = (command: string, args: string[], cwd = project) =>
  execFileSync(command, args, { cwd, encoding: 'utf8', stdio: 'pipe' });

/** Runs every shared sorting case with the `mergeSort` in scope, and prints the result. */
const useLibrary = `
  const { cases } = JSON.parse(readFileSync(${JSON.stringify(join(CASES, 'sorting.json'))}, 'utf8'));
  for (const { name, input, order, expected } of cases) {
    const compare = order === 'descending' ? (a, b) => b - a : (a, b) => a - b;
    const result = mergeSort(input, { compare });
    if (JSON.stringify(result.value) !== JSON.stringify(expected)) throw new Error(name);
  }
  console.log(cases.length, catalogue[0].id, JSON.stringify(mergeSort([5, 2, 9, 1])));
`;
const printed = /^[1-9]\d* merge-sort {"ok":true,"value":\[1,2,5,9\]}\n$/;

beforeAll(() => {
  project = realpathSync(mkdtempSync(join(tmpdir(), 'algorithms-package-')));
  run('npm', ['pack', '--pack-destination', project], PACKAGE);
  const [file] = readdirSync(project);
  if (file === undefined) throw new Error('npm pack made no file');

  writeFileSync(join(project, 'package.json'), '{ "name": "consumer", "private": true }');
  run('npm', ['install', '--offline', '--no-audit', '--no-fund', `./${file}`]);
  installed = join(project, 'node_modules/@ki/algorithms');
});

afterAll(() => rmSync(project, { recursive: true, force: true }));

describe('the packed library', () => {
  it('loads with import', () => {
    writeFileSync(
      join(project, 'main.mjs'),
      `import { readFileSync } from 'node:fs';
       import { catalogue } from '@ki/algorithms/catalogue';
       import { mergeSort } from '@ki/algorithms/sorting';
       ${useLibrary}`,
    );
    expect(run('node', ['main.mjs'])).toMatch(printed);
  });

  it('loads with require', () => {
    writeFileSync(
      join(project, 'main.cjs'),
      `const { readFileSync } = require('node:fs');
       const { catalogue } = require('@ki/algorithms/catalogue');
       const { mergeSort } = require('@ki/algorithms/sorting');
       ${useLibrary}`,
    );
    expect(run('node', ['main.cjs'])).toMatch(printed);
  });

  it('builds with Vite', async () => {
    writeFileSync(
      join(project, 'web.js'),
      `import { mergeSort } from '@ki/algorithms/sorting';
       console.log(JSON.stringify(mergeSort([5, 2, 9, 1])));`,
    );
    await build({
      root: project,
      configFile: false,
      logLevel: 'error',
      build: {
        lib: { entry: 'web.js', formats: ['es'], fileName: () => 'web.mjs' },
        outDir: 'web',
      },
    });
    expect(run('node', ['web/web.mjs'])).toBe('{"ok":true,"value":[1,2,5,9]}\n');
  });

  it('gives TypeScript users the right types', () => {
    writeFileSync(
      join(project, 'types.mts'),
      `import type { Result } from '@ki/algorithms';
       import { mergeSort } from '@ki/algorithms/sorting';
       import { mergeSort as withSteps, type SortStep } from '@ki/algorithms/steps/sorting';

       const lectures = [{ minutes: 90 }, { minutes: 60 }];
       export const numbers: Result<number[]> = mergeSort([5, 2]);
       export const sorted: Result<{ minutes: number }[]> = mergeSort(lectures, {
         compare: (a, b) => a.minutes - b.minutes,
       });
       export const steps: SortStep[] = [];
       withSteps([5, 2], {}, (step) => steps.push(step));

       // @ts-expect-error Objects have no order of their own, so compare is required.
       mergeSort(lectures);
       // @ts-expect-error The normal build does not report steps.
       mergeSort([5, 2], {}, () => {});
       // @ts-expect-error The lesson build needs compare for objects too.
       withSteps(lectures, {}, () => {});`,
    );
    const options = ['--strict', '--noEmit', '--module', 'nodenext', '--target', 'es2022'];
    expect(run('node', [TSC, ...options, 'types.mts'])).toBe('');
  });

  // Every step is an object with a `type`, and nothing else in the library is.
  it('has step code in the lesson build only', () => {
    const withSteps = readdirSync(join(installed, 'dist'), { recursive: true, encoding: 'utf8' })
      .filter((file) => file.endsWith('.js'))
      .filter((file) => /type: "/.test(readFileSync(join(installed, 'dist', file), 'utf8')));
    expect(withSteps).toContain('steps/sorting.js');
    expect(withSteps.filter((file) => !file.startsWith('steps/'))).toEqual([]);
  });

  it('contains only the built files, and depends on nothing', () => {
    expect(readdirSync(installed).sort()).toEqual(['dist', 'package.json']);
    const manifest: unknown = JSON.parse(readFileSync(join(installed, 'package.json'), 'utf8'));
    expect(manifest).not.toHaveProperty('dependencies');
    expect(readdirSync(join(project, 'node_modules')).filter((name) => name[0] !== '.')).toEqual([
      '@ki',
    ]);
  });
});
