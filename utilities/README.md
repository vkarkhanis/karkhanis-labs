# Utilities

Libraries for developers. This is its own pnpm workspace, separate from `interactive/`.

| Folder                  | What it holds                                                 |
| ----------------------- | ------------------------------------------------------------- |
| `packages/algorithms`   | The algorithms library. It has merge sort so far.             |
| `test-cases/algorithms` | Inputs and expected results, shared by every language version |
| `documents/algorithms`  | The v1 plan and test cases                                    |

## Commands

You need pnpm 9 and Node.js 22 (22.13 or later) or 24 and later. Run these from `utilities/`:

| Command              | What it does                                                   |
| -------------------- | -------------------------------------------------------------- |
| `pnpm install`       | Installs the tools                                             |
| `pnpm build`         | Compiles every package to `dist/`                              |
| `pnpm typecheck`     | Checks types, including tests                                  |
| `pnpm lint`          | Checks code rules and formatting                               |
| `pnpm format`        | Fixes formatting                                               |
| `pnpm test:coverage` | Runs unit tests with the 85% coverage gate                     |
| `pnpm test:package`  | Builds and packs the library, then uses it in an empty project |

## The algorithms package

| Import                         | What it gives you                                                 |
| ------------------------------ | ----------------------------------------------------------------- |
| `@ki/algorithms`               | The `Result` types                                                |
| `@ki/algorithms/sorting`       | Sorting functions                                                 |
| `@ki/algorithms/catalogue`     | Facts about each algorithm: speed, memory, when to use it         |
| `@ki/algorithms/steps/sorting` | The same sorts, reporting each step. For lessons and comparisons. |

```ts
import { mergeSort } from '@ki/algorithms/sorting';

const result = mergeSort(lectures, { compare: (a, b) => a.minutes - b.minutes });
if (result.ok) console.log(result.value);
```

`build.js` makes two builds from one source. Put step code behind `if (RECORD_STEPS)`, so the normal build leaves it out and stays fast.

## Good to know

- Firebase does not publish this folder. `interactive/apps/site-tests` tests that.
- Relative imports need the `.js` ending, for example `./core/result.js`. Node needs it to load the published files.
- TypeScript stays on 6.0 until `typescript-eslint` supports version 7.
- The package is marked private and uses a working name until its npm name is chosen.
