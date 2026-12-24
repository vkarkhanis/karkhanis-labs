/**
 * Seeded pseudo-random number generator using a linear congruential generator (LCG).
 * Produces deterministic sequences for reproducible tests and replays.
 */
export class SeededRandom {
  private state: number;

  /**
   * @param seed - Integer seed value. Same seed always produces the same sequence.
   */
  constructor(seed: number) {
    this.state = seed % 2147483647;
    if (this.state <= 0) {
      this.state += 2147483646;
    }
  }

  /**
   * Returns the next pseudo-random number in the range [0, 1).
   */
  next(): number {
    // Park-Miller LCG
    this.state = (this.state * 16807) % 2147483647;
    return (this.state - 1) / 2147483646;
  }

  /**
   * Returns a pseudo-random integer in the range [min, max] (inclusive).
   */
  nextInt(min: number, max: number): number {
    return Math.floor(this.next() * (max - min + 1)) + min;
  }

  /**
   * Returns a function compatible with Math.random for use with shuffle, etc.
   */
  randomFn(): () => number {
    return () => this.next();
  }
}
