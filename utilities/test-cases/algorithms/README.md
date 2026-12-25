# Shared test cases

Every language version of the library runs these files, so they all give the same answers.

| File              | Used by         |
| ----------------- | --------------- |
| `sorting.json`    | Every sort      |
| `merge-sort.json` | Merge sort only |

- `order` is `ascending` or `descending`.
- `stable` items sort by `key` alone. The expected list shows equal keys in their original order.
- `mostComparisons` is the most comparisons allowed for any list of that size.
