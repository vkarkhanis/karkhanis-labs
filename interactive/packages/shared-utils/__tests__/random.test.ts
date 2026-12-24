import { describe, it, expect } from 'vitest';
import { SeededRandom } from '../src/random';

describe('SeededRandom', () => {
  it('should produce deterministic sequences from the same seed', () => {
    const rng1 = new SeededRandom(12345);
    const rng2 = new SeededRandom(12345);
    const seq1 = Array.from({ length: 10 }, () => rng1.next());
    const seq2 = Array.from({ length: 10 }, () => rng2.next());
    expect(seq1).toEqual(seq2);
  });

  it('should produce different sequences from different seeds', () => {
    const rng1 = new SeededRandom(12345);
    const rng2 = new SeededRandom(54321);
    const seq1 = Array.from({ length: 10 }, () => rng1.next());
    const seq2 = Array.from({ length: 10 }, () => rng2.next());
    expect(seq1).not.toEqual(seq2);
  });

  it('should produce values in [0, 1)', () => {
    const rng = new SeededRandom(42);
    for (let i = 0; i < 1000; i++) {
      const val = rng.next();
      expect(val).toBeGreaterThanOrEqual(0);
      expect(val).toBeLessThan(1);
    }
  });

  it('should handle negative seeds', () => {
    const rng = new SeededRandom(-100);
    const val = rng.next();
    expect(val).toBeGreaterThanOrEqual(0);
    expect(val).toBeLessThan(1);
  });

  it('should handle zero seed', () => {
    const rng = new SeededRandom(0);
    const val = rng.next();
    expect(val).toBeGreaterThanOrEqual(0);
    expect(val).toBeLessThan(1);
  });

  it('should handle very large seeds', () => {
    const rng = new SeededRandom(9999999999);
    const val = rng.next();
    expect(val).toBeGreaterThanOrEqual(0);
    expect(val).toBeLessThan(1);
  });

  describe('nextInt', () => {
    it('should produce integers within the given range', () => {
      const rng = new SeededRandom(42);
      for (let i = 0; i < 100; i++) {
        const val = rng.nextInt(1, 10);
        expect(val).toBeGreaterThanOrEqual(1);
        expect(val).toBeLessThanOrEqual(10);
        expect(Number.isInteger(val)).toBe(true);
      }
    });

    it('should return the only value when min equals max', () => {
      const rng = new SeededRandom(42);
      expect(rng.nextInt(5, 5)).toBe(5);
    });

    it('should produce deterministic integers from the same seed', () => {
      const rng1 = new SeededRandom(99);
      const rng2 = new SeededRandom(99);
      const seq1 = Array.from({ length: 10 }, () => rng1.nextInt(0, 100));
      const seq2 = Array.from({ length: 10 }, () => rng2.nextInt(0, 100));
      expect(seq1).toEqual(seq2);
    });
  });

  describe('randomFn', () => {
    it('should return a function', () => {
      const rng = new SeededRandom(42);
      const fn = rng.randomFn();
      expect(typeof fn).toBe('function');
    });

    it('should produce values in [0, 1) when called', () => {
      const rng = new SeededRandom(42);
      const fn = rng.randomFn();
      for (let i = 0; i < 100; i++) {
        const val = fn();
        expect(val).toBeGreaterThanOrEqual(0);
        expect(val).toBeLessThan(1);
      }
    });

    it('should advance the internal state of the RNG', () => {
      const rng = new SeededRandom(42);
      const fn = rng.randomFn();
      const val1 = fn();
      const val2 = fn();
      expect(val1).not.toBe(val2);
    });
  });
});
