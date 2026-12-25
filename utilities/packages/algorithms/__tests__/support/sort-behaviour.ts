import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { Result } from '../../src/index.js';
import type { Sort } from '../../src/sorting/index.js';
import type { SortStep, SortWithSteps } from '../../src/steps/sorting.js';
import shared from '../../../../test-cases/algorithms/sorting.json' with { type: 'json' };

export const ascending = (a: number, b: number) => a - b;
const descending = (a: number, b: number) => b - a;

export function valueOf<T>(result: Result<T>): T {
  if (!result.ok) throw new Error(result.error.message);
  return result.value;
}

export function recordSteps<T>(
  sortWithSteps: SortWithSteps,
  items: readonly T[],
  compare: (a: T, b: T) => number,
) {
  const steps: SortStep[] = [];
  const value = valueOf(sortWithSteps(items, { compare }, (step) => steps.push(step)));
  return { steps, value };
}

interface SortUnderTest {
  readonly sort: Sort;
  readonly sortWithSteps: SortWithSteps;
  /** Cases from this sort's own JSON file. */
  readonly cases: typeof shared.cases;
  /** Whether equal items must keep their original order. */
  readonly stable: boolean;
}

/** Tests everything that all sorts have in common. */
export function describeSort(name: string, { sort, sortWithSteps, cases, stable }: SortUnderTest) {
  describe(`${name}, like every sort`, () => {
    it.each([...shared.cases, ...cases])('$name', ({ input, order, expected }) => {
      const compare = order === 'descending' ? descending : ascending;
      expect(sort(input, { compare })).toStrictEqual({ ok: true, value: expected });
    });

    it('sorts numbers, text and dates without a comparator', () => {
      expect(valueOf(sort([10, 9, 1]))).toEqual([1, 9, 10]);
      expect(valueOf(sort(['pear', 'apple']))).toEqual(['apple', 'pear']);
      expect(valueOf(sort([new Date(2), new Date(1)]))).toEqual([new Date(1), new Date(2)]);
    });

    it('accepts a set and the entries of a map', () => {
      expect(valueOf(sort(new Set([3, 1, 2])))).toEqual([1, 2, 3]);
      const minutes = new Map([
        ['Physics', 90],
        ['Algebra', 60],
      ]);
      const sorted = valueOf(sort(minutes, { compare: (a, b) => a[1] - b[1] }));
      expect(sorted[0]).toEqual(['Algebra', 60]);
    });

    it("returns a new array holding the caller's own objects", () => {
      const [physics, algebra] = [{ minutes: 90 }, { minutes: 60 }];
      const lectures = Object.freeze([physics, algebra]);
      const sorted = valueOf(sort(lectures, { compare: (a, b) => a.minutes - b.minutes }));
      expect(sorted[0]).toBe(algebra);
      expect(sorted[1]).toBe(physics);

      const one = [1];
      expect(valueOf(sort(one))).not.toBe(one);
    });

    it.each([
      ['NaN', () => NaN],
      ['nothing', () => undefined as unknown as number],
    ])('fails when the comparator returns %s', (_, compare) => {
      expect(sort([1, 2], { compare })).toMatchObject({
        ok: false,
        error: { code: 'INVALID_INPUT' },
      });
    });

    it('fails for a number that has no order', () => {
      expect(sort([3, NaN, 1])).toMatchObject({ ok: false, error: { code: 'INVALID_INPUT' } });
    });

    it('fails for objects without a comparator, which plain JavaScript allows', () => {
      const lectures = [{ minutes: 90 }, { minutes: 60 }] as unknown as number[];
      expect(sort(lectures)).toMatchObject({ ok: false, error: { code: 'INVALID_INPUT' } });
      expect(sort([null, null] as unknown as number[])).toMatchObject({ ok: false });
    });

    it("passes the comparator's own exception through", () => {
      const problem = new Error('from the caller');
      const compare = () => {
        throw problem;
      };
      expect(() => sort([1, 2], { compare })).toThrow(problem);
    });

    it('matches the built-in sort on random items, and leaves the input alone', async () => {
      const item = fc.record({ key: fc.integer({ min: 0, max: 20 }), id: fc.nat() });
      const compare = (a: { key: number }, b: { key: number }) => a.key - b.key;
      await fc.assert(
        fc.property(fc.array(item, { maxLength: 200 }), (items) => {
          const before = [...items];
          const sorted = valueOf(sort(items, { compare }));
          const expected = [...items].sort(compare);
          if (stable) {
            expect(sorted).toEqual(expected);
          } else {
            expect(sorted.map(({ key }) => key)).toEqual(expected.map(({ key }) => key));
            expect(new Set(sorted)).toEqual(new Set(items));
          }
          expect(items).toEqual(before);
        }),
        { numRuns: 500 },
      );
    });

    it('gives the same answer when it reports steps', async () => {
      await fc.assert(
        fc.property(fc.array(fc.integer(), { maxLength: 100 }), (items) => {
          const { steps, value } = recordSteps(sortWithSteps, items, ascending);
          expect(value).toEqual(valueOf(sort(items)));
          if (items.length > 1) expect(steps).not.toHaveLength(0);
        }),
      );
    });
  });
}
