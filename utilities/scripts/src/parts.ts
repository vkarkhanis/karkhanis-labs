/** The names one algorithm goes by. */
export interface Names {
  /** `topological-sort` */
  readonly id: string;
  /** `graphs` */
  readonly family: string;
  /** `topologicalSort` */
  readonly camel: string;
  /** `TopologicalSort` */
  readonly pascal: string;
  /** `Topological sort` */
  readonly title: string;
  /** `Graphs` */
  readonly familyPascal: string;
}

const capitalise = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const toPascal = (id: string) => id.split('-').map(capitalise).join('');

export function namesOf(family: string, id: string): Names {
  const pascal = toPascal(id);
  return {
    id,
    family,
    pascal,
    camel: pascal.charAt(0).toLowerCase() + pascal.slice(1),
    title: capitalise(id.replaceAll('-', ' ')),
    familyPascal: toPascal(family),
  };
}

/** `topologicalSort` to `topological-sort`. */
export const toId = (functionName: string) =>
  functionName.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);

export const LIBRARY = 'packages/algorithms';
export const WEB = 'apps/algorithms-web';
export const TEST_CASES = 'test-cases/algorithms';
export const CATALOGUE = `${LIBRARY}/src/catalogue/index.ts`;
/** The website's list of pages. Its tests fail if a page is missing from it. */
export const SITE_PAGES = '../interactive/apps/site-tests/e2e/pages.ts';

/**
 * The files every algorithm has. Keys are template names in `templates/`. Paths, here and in the
 * rest of the scripts, start from `utilities/`.
 */
export const partsOf = ({ id, family, pascal }: Names): Record<string, string> => ({
  'algorithm.ts': `${LIBRARY}/src/${family}/${id}.ts`,
  'algorithm.test.ts': `${LIBRARY}/__tests__/${id}.test.ts`,
  'cases.json': `${TEST_CASES}/${id}.json`,
  'page.html': `${WEB}/${id}.html`,
  'page.tsx': `${WEB}/src/pages/${id}.tsx`,
  'Lesson.tsx': `${WEB}/src/${family}/${pascal}Lesson.tsx`,
  'frames.ts': `${WEB}/src/${family}/${id}-frames.ts`,
  'example.ts': `${WEB}/src/${family}/${id}.example.ts`,
  'lesson.test.tsx': `${WEB}/__tests__/${id}-lesson.test.tsx`,
  'browser.spec.ts': `${WEB}/e2e/${id}.spec.ts`,
});

/** Marks something the author still has to write. */
export const unfinished = (id: string) => `TODO(${id})`;
