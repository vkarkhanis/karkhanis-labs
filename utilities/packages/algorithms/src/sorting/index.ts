import { runMergeSort } from './merge-sort.js';
import type { Sort, SortOptions } from './types.js';

export type { Comparable, Comparator } from '../core/compare.js';
export type { Sort, SortOptions } from './types.js';

/**
 * Sorts into a new array. Equal items keep their original order.
 *
 * Takes O(n log n) time for any input, and O(n) extra space.
 * Fails with `INVALID_INPUT` when a comparison does not give a number.
 *
 * @example
 * mergeSort([5, 2, 9, 1]); // { ok: true, value: [1, 2, 5, 9] }
 * mergeSort(lectures, { compare: (a, b) => a.minutes - b.minutes });
 */
export const mergeSort: Sort = <T>(items: Iterable<T>, options?: SortOptions<T>) =>
  runMergeSort(items, options);
