/** Negative when `a` comes first, positive when `b` comes first, 0 when they are equal. */
export type Comparator<T> = (a: T, b: T) => number;

/** Types with an order of their own, so they need no comparator. */
export type Comparable = number | string | bigint | Date;

/**
 * Smallest first. Text is ordered by character code, so "Z" comes before "a".
 * Returns NaN for values that have no order, such as NaN, an invalid date or a plain object.
 */
export function naturalOrder<T extends Comparable>(a: T, b: T): number {
  if (a < b) return -1;
  if (a > b) return 1;
  if (!(a <= b)) return NaN;
  // JavaScript compares plain objects as text, so they would all look equal.
  return typeof a === 'object' && !(a instanceof Date) ? NaN : 0;
}
