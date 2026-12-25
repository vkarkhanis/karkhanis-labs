import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { Result } from '../src/index.js';
import { mergeSort } from '../src/sorting/index.js';
import {
  countSortSteps,
  mergeSort as mergeSortWithSteps,
  type SortStep,
} from '../src/steps/sorting.js';
import mergeCases from '../../../test-cases/algorithms/merge-sort.json' with { type: 'json' };
import sortCases from '../../../test-cases/algorithms/sorting.json' with { type: 'json' };

const ascending = (a: number, b: number) => a - b;
const descending = (a: number, b: number) => b - a;

function valueOf<T>(result: Result<T>): T {
  if (!result.ok) throw new Error(result.error.message);
  return result.value;
}

function recordSteps<T>(items: readonly T[], compare: (a: T, b: T) => number) {
  const steps: SortStep[] = [];
  const value = valueOf(mergeSortWithSteps(items, { compare }, (step) => steps.push(step)));
  return { steps, value };
}

describe('mergeSort', () => {
  it.each([...sortCases.cases, ...mergeCases.cases])('$name', ({ input, order, expected }) => {
    const compare = order === 'descending' ? descending : ascending;
    expect(mergeSort(input, { compare })).toStrictEqual({ ok: true, value: expected });
  });

  it('keeps equal items in their original order', () => {
    const { input, expected } = mergeCases.stable;
    const sorted = valueOf(mergeSort(input, { compare: (a, b) => a.key - b.key }));
    expect(sorted.map(({ id }) => id)).toEqual(expected);
  });

  it('sorts numbers, text and dates without a comparator', () => {
    expect(valueOf(mergeSort([10, 9, 1]))).toEqual([1, 9, 10]);
    expect(valueOf(mergeSort(['pear', 'apple']))).toEqual(['apple', 'pear']);
    expect(valueOf(mergeSort([new Date(2), new Date(1)]))).toEqual([new Date(1), new Date(2)]);
  });

  it('accepts a set and the entries of a map', () => {
    expect(valueOf(mergeSort(new Set([3, 1, 2])))).toEqual([1, 2, 3]);
    const minutes = new Map([
      ['Physics', 90],
      ['Algebra', 60],
    ]);
    expect(valueOf(mergeSort(minutes, { compare: (a, b) => a[1] - b[1] }))[0]).toEqual([
      'Algebra',
      60,
    ]);
  });

  it("returns a new array holding the caller's own objects", () => {
    const [physics, algebra] = [{ minutes: 90 }, { minutes: 60 }];
    const lectures = Object.freeze([physics, algebra]);
    const sorted = valueOf(mergeSort(lectures, { compare: (a, b) => a.minutes - b.minutes }));
    expect(sorted[0]).toBe(algebra);
    expect(sorted[1]).toBe(physics);

    const one = [1];
    expect(valueOf(mergeSort(one))).not.toBe(one);
  });

  it.each([
    ['NaN', () => NaN],
    ['nothing', () => undefined as unknown as number],
  ])('fails when the comparator returns %s', (_, compare) => {
    expect(mergeSort([1, 2], { compare })).toMatchObject({
      ok: false,
      error: { code: 'INVALID_INPUT' },
    });
  });

  it('fails for a number that has no order', () => {
    expect(mergeSort([3, NaN, 1])).toMatchObject({ ok: false, error: { code: 'INVALID_INPUT' } });
  });

  it('fails for objects without a comparator, which plain JavaScript allows', () => {
    const lectures = [{ minutes: 90 }, { minutes: 60 }] as unknown as number[];
    expect(mergeSort(lectures)).toMatchObject({ ok: false, error: { code: 'INVALID_INPUT' } });
    expect(mergeSort([null, null] as unknown as number[])).toMatchObject({ ok: false });
  });

  it("passes the comparator's own exception through", () => {
    const problem = new Error('from the caller');
    const compare = () => {
      throw problem;
    };
    expect(() => mergeSort([1, 2], { compare })).toThrow(problem);
  });

  it('matches the built-in sort on random items, including ties, and leaves the input alone', async () => {
    const item = fc.record({ key: fc.integer({ min: 0, max: 20 }), id: fc.nat() });
    const compare = (a: { key: number }, b: { key: number }) => a.key - b.key;
    await fc.assert(
      fc.property(fc.array(item, { maxLength: 200 }), (items) => {
        const before = [...items];
        expect(valueOf(mergeSort(items, { compare }))).toEqual([...items].sort(compare));
        expect(items).toEqual(before);
      }),
      { numRuns: 500 },
    );
  });

  it('sorts 100,000 items', () => {
    const items = Array.from({ length: 100_000 }, (_, i) => (i * 7919) % 100_003);
    expect(valueOf(mergeSort(items))).toEqual([...items].sort(ascending));
  });
});

describe('mergeSort with steps', () => {
  it('reports what it does, in order', () => {
    expect(recordSteps(['b', 'a', 'c'], (a, b) => a.localeCompare(b)).steps).toEqual([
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

  it('gives the same answer as mergeSort, and replaying its steps does too', async () => {
    await fc.assert(
      fc.property(fc.array(fc.integer(), { maxLength: 100 }), (items) => {
        const { steps, value } = recordSteps(items, ascending);
        expect(value).toEqual(valueOf(mergeSort(items)));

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
    const { size, limit } = mergeCases.mostComparisons;
    const items = fc.array(fc.integer(), { minLength: size, maxLength: size });
    await fc.assert(
      fc.property(items, (list) => {
        const { comparisons, moves } = countSortSteps(recordSteps(list, ascending).steps);
        expect(comparisons).toBeLessThanOrEqual(limit);
        expect(moves).toBe(size * Math.log2(size));
      }),
    );
  });
});
