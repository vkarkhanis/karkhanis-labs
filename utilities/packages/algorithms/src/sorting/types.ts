import type { Comparable, Comparator } from '../core/compare.js';
import type { Result } from '../core/result.js';

export interface SortOptions<T> {
  /** Defaults to smallest first. Reverse the arguments for largest first. */
  readonly compare?: Comparator<T>;
}

/** `compare` is optional for numbers, text and dates, and required for everything else. */
export interface Sort {
  <T extends Comparable>(items: Iterable<T>, options?: SortOptions<T>): Result<T[]>;
  <T>(items: Iterable<T>, options: Required<SortOptions<T>>): Result<T[]>;
}

/** What a sort just did. Positions count from 0. */
export type SortStep =
  /** A new pass over all the items starts. It merges sorted runs of `runLength` items. */
  | { readonly type: 'pass'; readonly runLength: number }
  /** Compared the items at two positions in the list as it was when the pass started. */
  | { readonly type: 'compare'; readonly left: number; readonly right: number }
  /** Put the item that was at `from` when the pass started into position `to`. */
  | { readonly type: 'place'; readonly from: number; readonly to: number };

export type OnSortStep = (step: SortStep) => void;

/** A sort from the lesson build. Takes the same input as `Sort`, and reports each step. */
export interface SortWithSteps {
  <T extends Comparable>(
    items: Iterable<T>,
    options: SortOptions<T>,
    onStep: OnSortStep,
  ): Result<T[]>;
  <T>(items: Iterable<T>, options: Required<SortOptions<T>>, onStep: OnSortStep): Result<T[]>;
}
