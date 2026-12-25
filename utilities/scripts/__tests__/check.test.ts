import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { findProblems } from '../src/check.ts';
import { namesOf, partsOf, SITE_PAGES } from '../src/parts.ts';
import { copyWorkspace } from './copy-workspace.ts';

const mergeSortEntry = { id: 'merge-sort', family: 'sorting' };

/** The real workspace, with a small stand-in for the built library. */
function setUp({
  catalogue = [mergeSortEntry],
  normal = ['mergeSort'],
  steps = ['mergeSort'],
} = {}) {
  const workspace = copyWorkspace();
  const dist = 'packages/algorithms/dist';
  const toExports = (names: string[]) => names.map((name) => `export const ${name} = 0;`).join('');
  for (const folder of ['catalogue', 'sorting', 'steps']) {
    mkdirSync(join(workspace.root, dist, folder), { recursive: true });
  }
  workspace.write(
    `${dist}/catalogue/index.js`,
    `export const catalogue = ${JSON.stringify(catalogue)};`,
  );
  workspace.write(`${dist}/sorting/index.js`, toExports(normal));
  workspace.write(`${dist}/steps/sorting.js`, toExports(steps));
  return workspace;
}

it('finds nothing wrong with the real workspace', async () => {
  expect(await findProblems(setUp({ steps: ['mergeSort', 'countSortSteps'] }).root)).toEqual([]);
});

it.each(Object.values(partsOf(namesOf('sorting', 'merge-sort'))))(
  'notices that %s is missing',
  async (path) => {
    const workspace = setUp();
    workspace.remove(path);
    expect(await findProblems(workspace.root)).toEqual([`merge-sort: has no ${path}`]);
  },
);

it('notices an algorithm that is missing from the library or its lists', async () => {
  expect(await findProblems(setUp({ catalogue: [] }).root)).toEqual([
    'merge-sort: has no sorting entry in the catalogue',
  ]);
  expect(await findProblems(setUp({ normal: [] }).root)).toEqual([
    'merge-sort: is not exported from src/sorting/index.ts',
  ]);
  expect(await findProblems(setUp({ steps: [] }).root)).toEqual([
    'merge-sort: is not exported from src/steps/sorting.ts',
  ]);

  const workspace = setUp();
  workspace.write(SITE_PAGES, 'export const PAGES = [];');
  expect(await findProblems(workspace.root)).toEqual([
    `merge-sort: is not listed in ${SITE_PAGES}`,
  ]);
});

it('notices a family without an entry point', async () => {
  const catalogue = [mergeSortEntry, { id: 'dijkstra', family: 'graphs' }];
  expect(await findProblems(setUp({ catalogue }).root)).toEqual([
    'dijkstra: graphs has no entry point',
  ]);
});

it('notices a lesson page for an algorithm that does not exist', async () => {
  const workspace = setUp();
  workspace.write('apps/algorithms-web/bogo-sort.html', '');
  expect(await findProblems(workspace.root)).toEqual([
    'bogo-sort: has a lesson page, but is not in the library',
  ]);
});

it('says where unfinished parts are', async () => {
  const workspace = setUp();
  workspace.write('apps/algorithms-web/src/sorting/notes.ts', '// one\n// TODO(merge-sort): two');
  workspace.write('test-cases/algorithms/notes.json', '"TODO(merge-sort)"');
  expect(await findProblems(workspace.root)).toEqual([
    'merge-sort: is unfinished at test-cases/algorithms/notes.json:1',
    'merge-sort: is unfinished at apps/algorithms-web/src/sorting/notes.ts:2',
  ]);
});

it('looks for unfinished text in every part', async () => {
  const workspace = setUp();
  const parts = Object.values(partsOf(namesOf('sorting', 'merge-sort')));
  for (const path of parts) workspace.write(path, 'TODO(merge-sort)');
  const problems = await findProblems(workspace.root);
  expect(problems.sort()).toEqual(
    parts.map((path) => `merge-sort: is unfinished at ${path}:1`).sort(),
  );
});
