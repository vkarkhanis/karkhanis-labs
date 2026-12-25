import { runMergeSort } from '../sorting/merge-sort.js';
import type { OnSortStep, SortOptions, SortStep, SortWithSteps } from '../sorting/types.js';

export type { OnSortStep, SortOptions, SortStep, SortWithSteps } from '../sorting/types.js';

/** The library's own merge sort, which also reports each step. For lessons and comparisons. */
export const mergeSort: SortWithSteps = <T>(
  items: Iterable<T>,
  options: SortOptions<T>,
  onStep: OnSortStep,
) => runMergeSort(items, options, onStep);

export interface SortCounts {
  readonly comparisons: number;
  readonly moves: number;
}

export function countSortSteps(steps: Iterable<SortStep>): SortCounts {
  let comparisons = 0;
  let moves = 0;
  for (const { type } of steps) {
    if (type === 'compare') comparisons++;
    if (type === 'place') moves++;
  }
  return { comparisons, moves };
}
