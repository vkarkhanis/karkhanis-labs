import { naturalOrder, type Comparator } from '../core/compare.js';
import { fail, succeed, type Result } from '../core/result.js';
import type { OnSortStep, SortOptions } from './types.js';

/**
 * Merges neighbouring sorted runs of 1, 2, 4, 8... items until one run holds everything.
 * Working up from single items needs no recursion, so long lists cannot overflow the stack.
 */
export function runMergeSort<T>(
  items: Iterable<T>,
  options: SortOptions<T> = {},
  onStep?: OnSortStep,
): Result<T[]> {
  // The Sort type only allows leaving `compare` out for types that naturalOrder accepts.
  const compare = options.compare ?? (naturalOrder as unknown as Comparator<T>);
  let source = [...items];
  let target = new Array<T>(source.length);
  const { length } = source;

  for (let runLength = 1; runLength < length; runLength *= 2) {
    if (RECORD_STEPS) onStep?.({ type: 'pass', runLength });

    for (let start = 0; start < length; start += 2 * runLength) {
      const middle = Math.min(start + runLength, length);
      const end = Math.min(start + 2 * runLength, length);
      let left = start;
      let right = middle;

      for (let to = start; to < end; to++) {
        let takeLeft = right >= end;
        if (left < middle && right < end) {
          const order = compare(source[left] as T, source[right] as T);
          if (RECORD_STEPS) onStep?.({ type: 'compare', left, right });
          // Equal items take the left one, which keeps their original order.
          takeLeft = order <= 0;
          if (!takeLeft && !(order > 0)) {
            return fail(
              'INVALID_INPUT',
              'Two items could not be put in order. Objects need a compare function, and it must return a number.',
            );
          }
        }

        const from = takeLeft ? left++ : right++;
        target[to] = source[from] as T;
        if (RECORD_STEPS) onStep?.({ type: 'place', from, to });
      }
    }

    [source, target] = [target, source];
  }

  return succeed(source);
}
