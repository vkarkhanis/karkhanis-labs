import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { LIBRARY, namesOf, partsOf, SITE_PAGES, TEST_CASES, toId, WEB } from './parts.ts';

interface CatalogueModule {
  readonly catalogue: readonly { readonly id: string; readonly family: string }[];
}

/**
 * Lists what is missing or unfinished, for every algorithm in the built library.
 * `root` is the `utilities/` folder.
 */
export async function findProblems(root: string): Promise<string[]> {
  const read = (path: string) => readFileSync(join(root, path), 'utf8');
  const { exports } = JSON.parse(read(`${LIBRARY}/package.json`)) as {
    exports: Record<string, { default: string }>;
  };
  const load = (entry: string) =>
    import(
      /* @vite-ignore */ pathToFileURL(join(root, LIBRARY, exports[entry]?.default ?? entry)).href
    ) as Promise<object>;

  const { catalogue } = (await load('./catalogue')) as CatalogueModule;
  const families = Object.keys(exports).flatMap((entry) =>
    entry.startsWith('./steps/') ? [entry.slice('./steps/'.length)] : [],
  );
  const sitePages = read(SITE_PAGES);
  const problems: string[] = [];
  const known = new Set<string>();

  for (const family of families) {
    const normal = Object.keys(await load(`./${family}`)).map(toId);
    const withSteps = Object.keys(await load(`./steps/${family}`)).map(toId);
    const listed = catalogue.filter((entry) => entry.family === family).map(({ id }) => id);

    for (const id of new Set([...listed, ...normal])) {
      known.add(id);
      const report = (problem: string) => problems.push(`${id}: ${problem}`);

      if (!listed.includes(id)) report(`has no ${family} entry in the catalogue`);
      if (!normal.includes(id)) report(`is not exported from src/${family}/index.ts`);
      if (!withSteps.includes(id)) report(`is not exported from src/steps/${family}.ts`);
      for (const path of Object.values(partsOf(namesOf(family, id)))) {
        if (!existsSync(join(root, path))) report(`has no ${path}`);
      }
      if (!sitePages.includes(`algorithms/${id}.html`)) report(`is not listed in ${SITE_PAGES}`);
    }
  }

  for (const { id, family } of catalogue) {
    if (!families.includes(family)) problems.push(`${id}: ${family} has no entry point`);
  }
  for (const file of readdirSync(join(root, WEB))) {
    const [, id] = /^(.+)\.html$/.exec(file) ?? [];
    if (id !== undefined && id !== 'index' && !known.has(id)) {
      problems.push(`${id}: has a lesson page, but is not in the library`);
    }
  }
  return [...problems, ...findUnfinished(root)];
}

/** Lists every `TODO(<algorithm>)` left in the library, its test cases and the lessons. */
function findUnfinished(root: string): string[] {
  const folders = [
    `${LIBRARY}/src`,
    `${LIBRARY}/__tests__`,
    TEST_CASES,
    `${WEB}/src`,
    `${WEB}/__tests__`,
    `${WEB}/e2e`,
  ];
  const files = [
    ...readdirSync(join(root, WEB)).flatMap((file) =>
      file.endsWith('.html') ? [`${WEB}/${file}`] : [],
    ),
    ...folders.flatMap((folder) =>
      readdirSync(join(root, folder), { recursive: true, withFileTypes: true }).flatMap((entry) =>
        entry.isFile() ? [join(entry.parentPath, entry.name).slice(root.length + 1)] : [],
      ),
    ),
  ];

  return files.flatMap((file) =>
    readFileSync(join(root, file), 'utf8')
      .split('\n')
      .flatMap((line, index) => {
        const [, id] = /TODO\(([a-z][a-z0-9-]*)\)/.exec(line) ?? [];
        return id === undefined ? [] : [`${id}: is unfinished at ${file}:${index + 1}`];
      }),
  );
}
