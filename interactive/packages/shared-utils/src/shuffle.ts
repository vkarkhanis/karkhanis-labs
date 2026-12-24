/**
 * Fisher-Yates (Knuth) shuffle algorithm.
 * Returns a new shuffled array without mutating the original.
 *
 * @param array - The array to shuffle
 * @param randomFn - Optional custom random function (returns 0–1). Defaults to Math.random.
 * @returns A new shuffled copy of the array
 */
export function shuffle<T>(array: ReadonlyArray<T>, randomFn: () => number = Math.random): T[] {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(randomFn() * (i + 1));
    const temp = result[i]!;
    result[i] = result[j]!;
    result[j] = temp;
  }
  return result;
}
