# Utilities

Libraries for developers. This is its own pnpm workspace, separate from `interactive/`.

| Folder                  | What it holds                                                 |
| ----------------------- | ------------------------------------------------------------- |
| `packages/algorithms`   | The algorithms library. It has merge sort so far.             |
| `apps/algorithms-web`   | The lesson pages, at `/algorithms` on the website             |
| `scripts`               | Creates and checks algorithms, and releases the library       |
| `test-cases/algorithms` | Inputs and expected results, shared by every language version |
| `documents/algorithms`  | The v1 plan and test cases                                    |

## Commands

You need pnpm 9 and Node.js 22 (22.13 or later) or 24 and later. Run these from `utilities/`:

| Command                | What it does                                                  |
| ---------------------- | ------------------------------------------------------------- |
| `pnpm install`         | Installs the tools                                            |
| `pnpm build`           | Compiles every package to `dist/`                             |
| `pnpm typecheck`       | Checks types, including tests                                 |
| `pnpm lint`            | Checks code rules and formatting                              |
| `pnpm format`          | Fixes formatting                                              |
| `pnpm algorithm:new`   | Creates an algorithm. See below.                              |
| `pnpm algorithm:check` | Lists missing or unfinished parts of any algorithm            |
| `pnpm test:coverage`   | Runs unit tests with the 85% coverage gate                    |
| `pnpm test:e2e`        | Builds the lessons, then tests them in a browser              |
| `pnpm changeset`       | Records a change for the next version. See below.             |
| `pnpm release:version` | Sets the next version and writes the changelog                |
| `pnpm release:pack`    | Builds the package file, then uses it in an empty project     |
| `pnpm release:publish` | Publishes that file to npm. `--dry-run` only runs the checks. |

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
3. Run `pnpm changeset` and choose **minor**.
4. Run the other checks in [CONTRIBUTING.md](../.github/CONTRIBUTING.md#release-checks).

To give a family its own version of a template, put it in `scripts/templates/<family>/`. Sorting has this. Every sort's unit test also uses `describeSort`, which tests what all sorts have in common.

## Release a version

Every pull request that changes the library runs `pnpm changeset` and commits the file it creates.

| Change                                                                                        | Choose |
| --------------------------------------------------------------------------------------------- | ------ |
| Bug fix, or faster with the same results                                                      | patch  |
| New algorithm, family or optional setting                                                     | minor  |
| Removed or renamed export, changed input or result, or a different answer when there is a tie | major  |

To release:

1. On a branch from `stage`, run `pnpm release:version`. Merge the new version and changelog to `stage`.
2. Do UAT and the [release checks](../.github/CONTRIBUTING.md#release-checks) on `stage`.
3. Tag that commit, for example `algorithms-v1.1.0`, and push the tag. Then merge `stage` to `main`.
4. Check out the tag. Run `pnpm install --frozen-lockfile` and `pnpm release:pack`.
5. Run `pnpm release:publish --dry-run`, then `pnpm release:publish`. Type the version to confirm.

`release:publish` publishes the exact file that `release:pack` tested. It lists every problem and stops when:

- there are uncommitted changes
- the commit has no matching `algorithms-v` tag, or is not in `main` on GitHub
- the version is already on npm, or npm does not answer
- the package file is missing, changed, or built from another commit
- `package.json` still has `"private": true`. This lock stays until the first release.

A published version cannot be replaced. If one is faulty, mark it as deprecated on npm and publish a patch.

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
