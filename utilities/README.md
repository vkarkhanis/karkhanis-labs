# Utilities

Libraries for developers. This is its own pnpm workspace, separate from `interactive/`.

| Folder                  | What it holds                                                 |
| ----------------------- | ------------------------------------------------------------- |
| `packages/algorithms`   | The algorithms library. It has merge sort so far.             |
| `apps/algorithms-web`   | The lesson pages, at `/algorithms` on the website             |
| `scripts`               | Creates and checks the parts of each algorithm                |
| `test-cases/algorithms` | Inputs and expected results, shared by every language version |
| `documents/algorithms`  | The v1 plan and test cases                                    |

## Commands

You need pnpm 9 and Node.js 22 (22.13 or later) or 24 and later. Run these from `utilities/`:

| Command                | What it does                                                   |
| ---------------------- | -------------------------------------------------------------- |
| `pnpm install`         | Installs the tools                                             |
| `pnpm build`           | Compiles every package to `dist/`                              |
| `pnpm typecheck`       | Checks types, including tests                                  |
| `pnpm lint`            | Checks code rules and formatting                               |
| `pnpm format`          | Fixes formatting                                               |
| `pnpm algorithm:new`   | Creates an algorithm. See below.                               |
| `pnpm algorithm:check` | Lists missing or unfinished parts of any algorithm             |
| `pnpm test:coverage`   | Runs unit tests with the 85% coverage gate                     |
| `pnpm test:e2e`        | Builds the lessons, then tests them in a browser               |
| `pnpm test:package`    | Builds and packs the library, then uses it in an empty project |

## Add an algorithm

```bash
pnpm algorithm:new sorting bubble-sort
```

This creates every part from the templates in `scripts/templates/`: code, tests, shared test cases, catalogue entry and lesson. It also adds the page to the website tests. For a new group of algorithms, add `--new-family`:

```bash
pnpm algorithm:new graphs dijkstra --new-family
```

1. Replace every `TODO(<name>)`. The tests fail until the algorithm works.
2. Run `pnpm algorithm:check`. It lists anything missing or unfinished, and runs on every pull request.
3. Run the other checks in [CONTRIBUTING.md](../.github/CONTRIBUTING.md#release-checks).

To give a family its own version of a template, put it in `scripts/templates/<family>/`. Sorting has this. Every sort's unit test also uses `describeSort`, which tests what all sorts have in common.

## The lessons

`apps/algorithms-web` plays the steps that the library reports. Run `pnpm build` first, then `pnpm --filter @ki/algorithms-web dev`, and open `/algorithms/`.

| Part                      | What it does                                                          |
| ------------------------- | --------------------------------------------------------------------- |
| `<algorithm id>.html`     | One page, with its own title and description                          |
| `src/pages/`              | Puts the lesson, facts and code example on a page                     |
| `src/player/`             | Play, pause, back, next, step slider and speed. Every lesson uses it. |
| `src/sorting/*-frames.ts` | Turns the library's steps into what each frame shows and says         |

- The build goes to `/algorithms/` in the repository root. Git ignores it, and Firebase builds it before every deploy.
- Unit tests use the built library, so run `pnpm build` after changing it.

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

- Firebase does not publish this folder, only the built lessons. `interactive/apps/site-tests` tests that.
- Relative imports need the `.js` ending, for example `./core/result.js`. Node needs it to load the published files.
- TypeScript stays on 6.0 until `typescript-eslint` supports version 7.
- The package is marked private and uses a working name until its npm name is chosen.
