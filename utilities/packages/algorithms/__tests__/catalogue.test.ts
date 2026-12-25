import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { catalogue } from '../src/catalogue/index.js';
import * as sorting from '../src/sorting/index.js';
import * as sortingSteps from '../src/steps/sorting.js';

const families = { sorting: { normal: sorting, steps: sortingSteps } };
const toId = (name: string) => name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
const ids = (family: string) =>
  catalogue.filter((entry) => entry.family === family).map(({ id }) => id);

describe.each(Object.entries(families))('%s', (family, { normal, steps }) => {
  it('has a catalogue entry for every algorithm, and no others', () => {
    expect(ids(family).sort()).toEqual(Object.keys(normal).map(toId).sort());
  });

  it('has every algorithm in the lesson build', () => {
    expect(Object.keys(steps)).toEqual(expect.arrayContaining(Object.keys(normal)));
  });
});

it('has shared test cases for every algorithm', () => {
  const missing = catalogue.filter(({ id }) => {
    const file = new URL(`../../../test-cases/algorithms/${id}.json`, import.meta.url);
    return !existsSync(file);
  });
  expect(missing).toEqual([]);
});

it('says when to use and avoid every algorithm', () => {
  for (const { useWhen, avoidWhen } of catalogue) {
    expect(useWhen).not.toHaveLength(0);
    expect(avoidWhen).not.toHaveLength(0);
  }
});
