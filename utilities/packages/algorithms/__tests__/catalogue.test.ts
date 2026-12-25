import { expect, it } from 'vitest';
import { catalogue } from '../src/catalogue/index.js';

// `pnpm algorithm:check` tests that every algorithm has an entry.

it('lists each algorithm once', () => {
  const ids = catalogue.map(({ id }) => id);
  expect(new Set(ids).size).toBe(ids.length);
});

it('says when to use and avoid every algorithm', () => {
  for (const { useWhen, avoidWhen } of catalogue) {
    expect(useWhen).not.toHaveLength(0);
    expect(avoidWhen).not.toHaveLength(0);
  }
});
