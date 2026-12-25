import { describe, expect, it } from 'vitest';
import { naturalOrder } from '../src/core/compare.js';

describe('naturalOrder', () => {
  it.each([
    [1, 2, -1],
    [2, 1, 1],
    [2, 2, 0],
    [0, -0, 0],
    [-Infinity, Infinity, -1],
    ['apple', 'banana', -1],
    ['Z', 'a', -1],
    [5n, 3n, 1],
  ])('puts %o and %o in order: %i', (a, b, expected) => {
    expect(naturalOrder(a, b)).toBe(expected);
  });

  it('treats two dates at the same moment as equal', () => {
    expect(naturalOrder(new Date(5), new Date(5))).toBe(0);
    expect(naturalOrder(new Date(5), new Date(6))).toBe(-1);
  });

  it.each([
    [NaN, 1],
    [1, NaN],
    [new Date(NaN), new Date(1)],
    ['apple', 1],
  ])('gives NaN when %o and %o have no order', (a, b) => {
    expect(naturalOrder(a, b)).toBeNaN();
  });
});
