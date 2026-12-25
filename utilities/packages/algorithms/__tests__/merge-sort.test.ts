import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { mergeSort } from '../src/sorting/index.js';
import { countSortSteps, mergeSort as mergeSortWithSteps } from '../src/steps/sorting.js';
import own from '../../../test-cases/algorithms/merge-sort.json' with { type: 'json' };
import { ascending, describeSort, recordSteps, valueOf } from './support/sort-behaviour.js';

describeSort('mergeSort', {
  sort: mergeSort,
  sortWithSteps: mergeSortWithSteps,
  cases: own.cases,
  stable: true,
});

describe('mergeSort', () => {
  it('keeps equal items in their original order', () => {
    const { input, expected } = own.stable;
    const sorted = valueOf(mergeSort(input, { compare: (a, b) => a.key - b.key }));
    expect(sorted.map(({ id }) => id)).toEqual(expected);
  });

  it('sorts 100,000 items', () => {
    const items = Array.from({ length: 100_000 }, (_, i) => (i * 7919) % 100_003);
    expect(valueOf(mergeSort(items))).toEqual([...items].sort(ascending));
  });

  it('reports what it does, in order', () => {
    const { steps } = recordSteps(mergeSortWithSteps, ['b', 'a', 'c'], (a, b) =>
      a.localeCompare(b),
    );
    expect(steps).toEqual([
      { type: 'pass', runLength: 1 },
      { type: 'compare', left: 0, right: 1 },
      { type: 'place', from: 1, to: 0 },
      { type: 'place', from: 0, to: 1 },
      { type: 'place', from: 2, to: 2 },
      { type: 'pass', runLength: 2 },
      { type: 'compare', left: 0, right: 2 },
      { type: 'place', from: 0, to: 0 },
      { type: 'compare', left: 1, right: 2 },
      { type: 'place', from: 1, to: 1 },
      { type: 'place', from: 2, to: 2 },
    ]);
  });

  it('gives the sorted list when its steps are replayed', async () => {
    await fc.assert(
      fc.property(fc.array(fc.integer(), { maxLength: 100 }), (items) => {
        const { steps, value } = recordSteps(mergeSortWithSteps, items, ascending);
        let source = items;
        let target = [...items];
        for (const step of steps) {
          if (step.type === 'pass') {
            source = target;
            target = [...source];
          }
          if (step.type === 'place') target[step.to] = source[step.from] as number;
        }
        expect(target).toEqual(value);
      }),
    );
  });

  it('stays within the most comparisons allowed', async () => {
    const { size, limit } = own.mostComparisons;
    const items = fc.array(fc.integer(), { minLength: size, maxLength: size });
    await fc.assert(
      fc.property(items, (list) => {
        const { steps } = recordSteps(mergeSortWithSteps, list, ascending);
        const { comparisons, moves } = countSortSteps(steps);
        expect(comparisons).toBeLessThanOrEqual(limit);
        expect(moves).toBe(size * Math.log2(size));
      }),
    );
  });
});
