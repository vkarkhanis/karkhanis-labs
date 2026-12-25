import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { format, resolveConfig } from 'prettier';
import {
  CATALOGUE,
  LIBRARY,
  namesOf,
  partsOf,
  SITE_PAGES,
  unfinished,
  type Names,
} from './parts.ts';

const TEMPLATES = join(import.meta.dirname, '../templates');
// Every part starts with a letter, so the function name can be turned back into the id.
const VALID_NAME = /^[a-z][a-z0-9]*(-[a-z][a-z0-9]*)*$/;

export interface NewAlgorithm {
  readonly family: string;
  readonly id: string;
  readonly newFamily: boolean;
}

/**
 * Creates every part of an algorithm, marked as unfinished. Returns the paths it wrote.
 * `root` is the `utilities/` folder. Throws before writing anything if the request is wrong.
 */
export async function createAlgorithm(
  root: string,
  { family, id, newFamily }: NewAlgorithm,
): Promise<string[]> {
  for (const name of [family, id]) {
    if (!VALID_NAME.test(name)) {
      throw new Error(`"${name}" must be lower-case words joined by hyphens, like merge-sort.`);
    }
  }

  const names = namesOf(family, id);
  const index = `${LIBRARY}/src/${family}/index.ts`;
  const steps = `${LIBRARY}/src/steps/${family}.ts`;
  const exists = (path: string) => existsSync(join(root, path));
  const read = (path: string) => readFileSync(join(root, path), 'utf8');

  if (newFamily && exists(`${LIBRARY}/src/${family}`)) {
    throw new Error(`"${family}" is already in use. Leave out --new-family to add to it.`);
  }
  if (!newFamily && !exists(steps)) {
    throw new Error(`There is no "${family}" family. Add --new-family to create it.`);
  }

  // Everything is worked out here first, so a problem cannot leave half an algorithm behind.
  const files = new Map<string, string>();
  const create = (path: string, template: string) => {
    if (exists(path) || files.has(path)) throw new Error(`${path} already exists.`);
    files.set(path, fill(template, names));
  };
  const edit = (path: string, change: (text: string) => string) =>
    files.set(path, change(files.get(path) ?? read(path)));

  if (newFamily) {
    create(`${LIBRARY}/src/${family}/types.ts`, 'family-types.ts');
    create(steps, 'family-steps.ts');
    files.set(index, '');
    edit(`${LIBRARY}/package.json`, (text) => addEntryPoints(text, family));
    edit(CATALOGUE, (text) => replaceOnce(text, /(export type Family =[^;]+)/, `$1 | '${family}'`));
  }
  for (const [template, path] of Object.entries(partsOf(names))) create(path, template);
  edit(index, (text) => addExport(text, fill('export.ts', names)));
  edit(steps, (text) => addExport(text, fill('steps-export.ts', names)));
  edit(CATALOGUE, (text) => addToList(text, fill('catalogue-entry.ts', names)));
  edit(SITE_PAGES, (text) => addToList(text, fill('site-page.ts', names)));

  for (const [path, text] of files) files.set(path, await tidy(join(root, path), text));
  for (const [path, text] of files) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
  return [...files.keys()];
}

/** Reads a template and fills in its {{names}}. A family can have its own version of a template. */
function fill(template: string, names: Names): string {
  const own = join(TEMPLATES, names.family, `${template}.tmpl`);
  const path = existsSync(own) ? own : join(TEMPLATES, 'default', `${template}.tmpl`);
  const values: Record<string, string> = { ...names, unfinished: unfinished(names.id) };
  return readFileSync(path, 'utf8').replace(/{{(\w+)}}/g, (_, key: string) => {
    const value = values[key];
    if (value === undefined) throw new Error(`${path} uses {{${key}}}, which does not exist.`);
    return value;
  });
}

function addEntryPoints(manifest: string, family: string): string {
  const parsed = JSON.parse(manifest) as { exports: Record<string, object> };
  for (const [entry, file] of [
    [`./${family}`, `${family}/index`],
    [`./steps/${family}`, `steps/${family}`],
  ] as const) {
    parsed.exports[entry] = { types: `./dist/${file}.d.ts`, default: `./dist/${file}.js` };
  }
  return JSON.stringify(parsed, null, 2);
}

/** Adds an export to the end of a file, and the import it needs to the start. */
function addExport(text: string, addition: string): string {
  const [importLine = '', ...rest] = addition.split('\n');
  return `${importLine}\n${text}\n${rest.join('\n')}`;
}

/** Adds an entry to the array that ends a file. */
const addToList = (text: string, entry: string) => replaceOnce(text, /\];\s*$/, `${entry}];\n`);

function replaceOnce(text: string, pattern: RegExp, replacement: string): string {
  if (!pattern.test(text)) throw new Error(`Could not find ${pattern.source} in a file to edit.`);
  return text.replace(pattern, replacement);
}

const tidy = async (path: string, text: string) =>
  format(text, { ...(await resolveConfig(path)), filepath: path });
