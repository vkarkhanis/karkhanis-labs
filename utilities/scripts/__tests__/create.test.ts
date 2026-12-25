import { expect, it } from 'vitest';
import { createAlgorithm } from '../src/create.ts';
import { CATALOGUE, namesOf, partsOf, SITE_PAGES, toId } from '../src/parts.ts';
import { copyWorkspace } from './copy-workspace.ts';

it('names an algorithm in every style, and back again', () => {
  expect(namesOf('graphs', 'topological-sort')).toEqual({
    id: 'topological-sort',
    family: 'graphs',
    camel: 'topologicalSort',
    pascal: 'TopologicalSort',
    title: 'Topological sort',
    familyPascal: 'Graphs',
  });
  expect(toId('topologicalSort')).toBe('topological-sort');
});

it('adds an algorithm to a family, and changes only the lists it belongs in', async () => {
  const workspace = copyWorkspace();
  const before = workspace.snapshot();
  const written = await createAlgorithm(workspace.root, {
    family: 'sorting',
    id: 'bubble-sort',
    newFamily: false,
  });

  const lists = [
    'packages/algorithms/src/sorting/index.ts',
    'packages/algorithms/src/steps/sorting.ts',
    CATALOGUE,
    SITE_PAGES,
  ];
  expect(written).toEqual([...Object.values(partsOf(namesOf('sorting', 'bubble-sort'))), ...lists]);

  const after = workspace.snapshot();
  const changed = Object.keys(after).filter((file) => after[file] !== before[file]);
  expect(changed).toHaveLength(written.length);
  // Lists keep every line they had.
  for (const list of lists) {
    const lines = workspace.read(list).split('\n');
    const old =
      before[Object.keys(before).find((file) => file.endsWith(list.replace('../', '')))!]!;
    expect(lines).toEqual(expect.arrayContaining(old.split('\n')));
  }
});

it('creates a family with its own entry points', async () => {
  const workspace = copyWorkspace();
  await createAlgorithm(workspace.root, {
    family: 'graphs',
    id: 'breadth-first-search',
    newFamily: true,
  });
  const manifest = JSON.parse(workspace.read('packages/algorithms/package.json')) as {
    exports: object;
  };
  expect(manifest.exports).toMatchObject({
    './sorting': {},
    './graphs': { types: './dist/graphs/index.d.ts', default: './dist/graphs/index.js' },
    './steps/graphs': { types: './dist/steps/graphs.d.ts', default: './dist/steps/graphs.js' },
  });
  expect(workspace.read(CATALOGUE)).toContain("export type Family = 'sorting' | 'graphs';");

  // The family can now take another algorithm.
  await createAlgorithm(workspace.root, { family: 'graphs', id: 'dijkstra', newFamily: false });
  const index = workspace.read('packages/algorithms/src/graphs/index.ts');
  expect(index).toContain('export const breadthFirstSearch');
  expect(index).toContain('export const dijkstra');
});

it.each([
  ['a name with capitals', 'sorting', 'BubbleSort', false, /lower-case words/],
  ['a word starting with a digit', 'sorting', 'sort-2', false, /lower-case words/],
  ['a path', 'sorting', '../escape', false, /lower-case words/],
  ['a family with a bad name', 'Graphs', 'dijkstra', true, /lower-case words/],
  ['an algorithm that exists', 'sorting', 'merge-sort', false, /merge-sort\.ts already exists/],
  ['the name of the list page', 'sorting', 'index', false, /index\.ts already exists/],
  ['a file every family has', 'graphs', 'types', true, /types\.ts already exists/],
  ['a family that does not exist', 'graphs', 'dijkstra', false, /Add --new-family/],
  ['a new family that exists', 'sorting', 'bubble-sort', true, /Leave out --new-family/],
  ['a new family named like another folder', 'core', 'bubble-sort', true, /already in use/],
])('refuses %s, and changes nothing', async (_, family, id, newFamily, message) => {
  const workspace = copyWorkspace();
  const before = workspace.snapshot();
  await expect(createAlgorithm(workspace.root, { family, id, newFamily })).rejects.toThrow(message);
  expect(workspace.snapshot()).toEqual(before);
});

it('changes nothing if a file it must edit has an unexpected shape', async () => {
  const workspace = copyWorkspace();
  workspace.write(CATALOGUE, 'export const catalogue = [] as const;');
  const before = workspace.snapshot();
  await expect(
    createAlgorithm(workspace.root, { family: 'sorting', id: 'bubble-sort', newFamily: false }),
  ).rejects.toThrow('Could not find');
  expect(workspace.snapshot()).toEqual(before);
});
