/**
 * Creates a deep clone of the given value using structured cloning.
 * Falls back to JSON parse/stringify for environments without structuredClone.
 *
 * Suitable for plain objects, arrays, and JSON-serializable data (game states).
 * Does NOT support functions, Map, Set, Date, RegExp, etc.
 *
 * @param value - The value to deep clone
 * @returns A deep copy of the value
 */
export function deepClone<T>(value: T): T {
  if (value === null || value === undefined) {
    return value;
  }

  if (typeof value !== 'object') {
    return value;
  }

  return JSON.parse(JSON.stringify(value)) as T;
}
