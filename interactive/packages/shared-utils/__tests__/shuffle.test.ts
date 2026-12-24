import { describe, it, expect } from 'vitest';
import { shuffle } from '../src/shuffle';

describe('shuffle', () => {
  it('should return a new array of the same length', () => {
    const input = [1, 2, 3, 4, 5];
    const result = shuffle(input);
    expect(result).toHaveLength(input.length);
  });

  it('should not mutate the original array', () => {
    const input = [1, 2, 3, 4, 5];
    const copy = [...input];
    shuffle(input);
    expect(input).toEqual(copy);
  });

  it('should contain the same elements as the input', () => {
    const input = [10, 20, 30, 40, 50];
    const result = shuffle(input);
    expect(result.sort((a, b) => a - b)).toEqual(input.sort((a, b) => a - b));
  });

  it('should handle an empty array', () => {
    const result = shuffle([]);
    expect(result).toEqual([]);
  });

  it('should handle a single-element array', () => {
    const result = shuffle([42]);
    expect(result).toEqual([42]);
  });

  it('should produce a deterministic result with a fixed random function', () => {
    const input = [1, 2, 3, 4, 5];
    // Always returns 0.5
    const fixedRandom = () => 0.5;
    const result1 = shuffle(input, fixedRandom);
    const result2 = shuffle(input, fixedRandom);
    expect(result1).toEqual(result2);
  });

  it('should use the provided random function', () => {
    const input = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    let callCount = 0;
    const customRandom = () => {
      callCount++;
      return Math.random();
    };
    shuffle(input, customRandom);
    // Fisher-Yates calls random (length - 1) times
    expect(callCount).toBe(input.length - 1);
  });

  it('should work with string arrays', () => {
    const input = ['a', 'b', 'c', 'd'];
    const result = shuffle(input);
    expect(result).toHaveLength(4);
    expect(result.sort()).toEqual(['a', 'b', 'c', 'd']);
  });

  it('should work with object arrays', () => {
    const input = [{ id: 1 }, { id: 2 }, { id: 3 }];
    const result = shuffle(input);
    expect(result).toHaveLength(3);
    const ids = result.map((o) => o.id).sort();
    expect(ids).toEqual([1, 2, 3]);
  });

  it('should actually shuffle (statistical check)', () => {
    // Run many shuffles and verify not all results are identical
    const input = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    const results = new Set<string>();
    for (let i = 0; i < 50; i++) {
      results.add(JSON.stringify(shuffle(input)));
    }
    // Extremely unlikely all 50 are the same
    expect(results.size).toBeGreaterThan(1);
  });
});
