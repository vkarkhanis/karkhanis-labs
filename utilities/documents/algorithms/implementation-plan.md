# Algorithms Library: v1 Plan

Status: approved on 25 December 2026. Work is tracked in KI-34 to KI-46.

## 1. Goal

A TypeScript library that helps someone pick the right algorithm, understand it, and import that same code.

v1 is done when a developer can:

1. Answer a few questions about their problem and get a recommended algorithm, with the reason.
2. Step through an interactive lesson for it.
3. Compare it with others that solve the same kind of problem.
4. Install the package, pass in their own objects and get a `Result<T>` back.

A maintainer must also be able to add an algorithm and release a new version by following scripted steps. Section 8 covers this.

**Not in v1:** Java, AI features, an MCP server, user accounts, and more than the 12 algorithms below. Section 11 covers what comes later.

## 2. Algorithms in v1

| Family | Algorithms | Lesson example |
|---|---|---|
| Sorting | Insertion, merge, quick, heap | Putting exam papers in order |
| Searching | Linear, binary | Finding a name in a register |
| Scheduling and packing | 0/1 knapsack, interval scheduling, weighted interval scheduling, bin packing (first-fit decreasing) | Fitting lectures into a day |
| Graphs | Breadth-first shortest path, Dijkstra | Finding a route across a campus |

Every family has at least two algorithms, so each one has a real comparison. The four scheduling and packing algorithms share the lecture example, to show how a small change in the problem changes the answer.

## 3. How people use it

```ts
import { knapsack } from '<package>/scheduling';

const result = knapsack({
  items: lectures,
  capacity: 180,
  weight: (lecture) => lecture.minutes,
  value: (lecture) => lecture.priority,
});

if (result.ok) {
  result.value.selected; // the caller's own lecture objects
} else {
  result.error.code; // for example 'INVALID_INPUT'
}
```

### The result

```ts
type Result<T> =
  | { ok: true; value: T }
  | { ok: false; error: { code: ErrorCode; message: string } };

type ErrorCode = 'INVALID_INPUT' | 'NO_SOLUTION' | 'LIMIT_EXCEEDED';
```

Counts such as comparisons and moves come from the lesson build. See section 5.

### Rules for every algorithm

- **Never change the caller's input.** Sorting returns a new array.
- **Accept any iterable where order allows it.** Arrays, sets and map entries work without converting them first. Binary search needs an array.
- **Same input, same output.** Ties are broken in a documented way. Without this, Java and TypeScript could return different correct answers.
- **Expected problems return an error result.** An exception thrown by the caller's own function is passed through unchanged.
- **No runtime dependencies.**
- **TypeScript 6.0 for now.** The lint tool does not support version 7 yet.

### Behaviour to settle in code review

| Case | Planned behaviour |
|---|---|
| Knapsack with fractional or negative weights | `INVALID_INPUT`. The method needs whole numbers, so callers scale first (1.5 hours becomes 90 minutes). |
| Knapsack with a very large capacity | `LIMIT_EXCEEDED`, with a limit the caller can raise. Memory grows with items × capacity. |
| Binary search on unsorted input | Not checked by default, because checking is slower than the search. `verifySorted: true` turns the check on. |
| Item not found in a search | A successful result with `found: false`. |
| No route between two graph nodes | `NO_SOLUTION`. |
| Negative distances in Dijkstra | `INVALID_INPUT`. |
| Bin packing | Always marked as approximate. It can use more bins than the best possible answer. |

## 4. Where things live

```
utilities/                      new pnpm workspace, separate from interactive/
  packages/algorithms/          the published library
    src/core/                   Result, errors, ordering
    src/steps/                  the lesson build: the same algorithms, reporting each step
    src/sorting/
    src/searching/
    src/scheduling/
    src/graphs/
    src/catalogue/              facts about each algorithm, and the chooser questions
  apps/algorithms-web/          lessons, comparisons and chooser
  test-cases/algorithms/        JSON inputs and expected outputs, shared with Java later
  documents/algorithms/         this plan and its test cases
  scripts/                      add and check algorithms, with templates, and release the library
guide/utilities/algorithms/     knowledgebase page
```

**Why a separate workspace:** the library is released to the public on its own schedule, and the games are not. The cost is a second lockfile and extra CI jobs.

**One package with an entry point per family**, not a package per algorithm. There is one version to manage, and callers still load only what they import.

## 5. Key design choices

### Lessons run the real library code

Each algorithm can report what it does to an `onStep` function: compare, swap, choose, visit. The lesson page records those steps and plays them forwards and backwards.

- Lessons cannot drift from the code people install.
- One source makes two builds. The normal build has no step code. The lesson build is imported from `<package>/steps/<family>`.
- **Why two builds:** in a trial on 25 December 2026, unused step hooks slowed merge sort by about 5% to 20%, over the 5% limit. The normal build had no measurable slowdown.
- In the source, step code goes behind `if (RECORD_STEPS)`. The package test fails if any of it reaches the normal build.

### One catalogue feeds everything

Each algorithm has one entry: time and extra space, whether it is stable, whether it is exact, when to use it, when to avoid it, and its lesson example. The comparison tables, chooser and lessons all read it. The Java docs and MCP server can read it later.

`pnpm algorithm:check` fails if an exported algorithm has no catalogue entry, lesson or shared test cases.

### Comparisons separate theory from measurement

| Shown | Source |
|---|---|
| Time: best, average, worst | Catalogue |
| Extra space | Catalogue. Browsers do not measure memory reliably. |
| Comparisons and moves | Counted during the run |
| Running time | Measured in the visitor's browser, in a background worker, with size limits. Labelled "on this device". |

### The chooser is a question tree

For example: "Do your items have fixed start and end times?" It is stored as data, needs no AI, and always shows why it picked an answer. It must also be able to say "none of these fit".

## 6. Changes to this repository

These come from how the repository works today.

| Today | Change needed |
|---|---|
| Firebase publishes the repository root and excludes only `interactive/**` | Exclude `utilities/**` **before** any source is added there |
| No built app is hosted yet | Done in KI-36: build the web app into `/algorithms/` at the root, ignored by Git. A `predeploy` hook in `firebase.json` builds it, so a deploy cannot leave it out. |
| Site tests fail when a published page is not listed | Done in KI-36: list the lesson pages in `site-tests`, and build them in the `site-e2e` job |
| CI runs only in `interactive/` | Add a `utilities-unit` job now, and an `algorithms-e2e` job with the web app in KI-36 |
| Shared TypeScript settings use `bundler` module resolution | Use `NodeNext` for the library. Otherwise the published files can fail when Node loads them directly. |
| `CONTRIBUTING.md` allows one version for the whole repository | Give the library its own tags, such as `algorithms-v1.0.0` |
| `pnpm lint` does not work | Set up working lint for `utilities/` from the start |

Each lesson gets its own HTML page with a title and description, so search engines can find it and links work without redirect rules.

## 7. Testing

[test-cases.md](test-cases.md) lists the inputs and expected results for each of the 12 algorithms.

- **Unit tests:** at least 85% coverage, aiming for 100%.
- **Shared test cases:** the cases in that file, stored as JSON so Java can run them later.
- **Random tests:** compare each result with a simple brute-force answer on small inputs. This is the best protection against subtle errors in knapsack and scheduling.
- **Package test:** pack the library, install it in empty projects, then load it with `import`, `require` and Vite.
- **Playwright:** play, pause, step and reset a lesson; edit its input; use the chooser; run a comparison; and use a phone-width screen.
- **Accessibility:** full keyboard use, text for every step, no meaning carried by colour alone, and reduced-motion support.

The library supports Node 22.12 and later. CI tests it on Node 22 and 24.

## 8. Adding algorithms and releasing versions

All commands run from `utilities/`.

### Scripts

| Command | What it does |
|---|---|
| `pnpm algorithm:new <family> <name>` | Creates the source file, export, catalogue entry, shared test cases, unit test and lesson from templates. `--new-family` also creates a family and its entry point. |
| `pnpm algorithm:check` | Fails if any algorithm is missing one of those parts or still has a `TODO(<name>)`. KI-43 adds the check that the chooser can reach it. CI runs it on every pull request. |
| `pnpm changeset` | Records what changed and whether it is a patch, minor or major change |
| `pnpm release:version` | Sets the next version and writes the changelog from those records |
| `pnpm release:pack` | Builds the package file, lists its contents, and tests that exact file in empty projects |
| `pnpm release:publish` | Publishes that tested file to npm. `--dry-run` shows what would happen. |

`changeset` comes from [Changesets](https://github.com/changesets/changesets), an existing versioning tool. The others are small scripts in `utilities/scripts/`, with their own unit tests.

### Adding an algorithm later

1. Create a Jira issue and branch from `stage`, or from the base branch while v1 is being built.
2. Run `pnpm algorithm:new graphs topological-sort`.
3. Fill in the code, test cases, catalogue entry and lesson. New files start with failing tests, so an unfinished algorithm cannot pass CI.
4. Add it to the chooser questions.
5. Run `pnpm changeset` and choose **minor**.
6. Open a pull request to `stage`.

The comparison page and lesson list read the catalogue, so they pick up the new algorithm without edits.

### Version numbers

| Change | Version |
|---|---|
| Bug fix, or faster with the same results | Patch: 1.0.0 to 1.0.1 |
| New algorithm, family or optional setting | Minor: 1.0.0 to 1.1.0 |
| Removed or renamed export, changed input or result, or a different answer when there is a tie | Major: 1.0.0 to 2.0.0 |

Before anything is removed, it is marked as deprecated for at least one minor version.

### Releasing a version

1. Run `pnpm release:version` on a branch and merge it to `stage` through a pull request.
2. Do UAT and the release checks on `stage`.
3. Tag that commit, for example `algorithms-v1.1.0`, then merge `stage` to `main` as usual.
4. Check out the tag, then run `pnpm release:pack` and `pnpm release:publish`.

`release:publish` stops if there are uncommitted changes, the commit is not tagged, the tag and package versions differ, the tagged commit is not in `main`, that version is already on npm, the package file is not the tested one, or the package is still marked private. It asks for confirmation before publishing.

A published version is never replaced. If a release is faulty, mark it as deprecated on npm and publish a patch.

## 9. Work breakdown

Each row is one Jira issue, one branch and one pull request to the base branch `feature/algorithms-library`. That branch reaches `stage` in one pull request, only after UAT and the user's approval.

| # | Jira | Issue | Needs | Done when |
|---|---|---|---|---|
| 1 | KI-34 | Set up the `utilities/` workspace, Firebase exclusion, lint, CI and `Result` | – | CI passes and a test proves no `utilities/` file is published |
| 2 | KI-35 | Build the core and merge sort end to end: steps, catalogue entry, shared test cases | 1 | The package test passes and the normal build has no step code |
| 3 | KI-36 | Build the lesson player with the merge sort lesson, host it, and add the `algorithms-e2e` job | 2 | Playwright covers every control, and the user has tried the lesson and passed it |
| 4 | KI-37 | Add `algorithm:new` and `algorithm:check` | 3 | A new algorithm is created with every part, and the check rejects it until it is finished |
| 5 | KI-38 | Finish sorting: insertion, quick and heap, with lessons | 4 | All four pass the listed and random tests |
| 6 | KI-39 | Add searching, with lessons | 4 | Same as 5 |
| 7 | KI-40 | Add scheduling and packing, with lessons | 4 | Same as 5, checked against brute force |
| 8 | KI-41 | Add graphs, with lessons | 4 | Same as 5 |
| 9 | KI-42 | Add the comparison page | 5 | Works for every family that is ready |
| 10 | KI-43 | Add the chooser | 5–8 | Every path ends in an algorithm or "none of these fit" |
| 11 | KI-44 | Add the versioning, packing and publishing scripts | 2 | A dry run works, and tests cover every reason to stop |
| 12 | KI-45 | Add the guide page, README, contributor steps, homepage link and licence | 9–11 | Site tests pass |
| 13 | KI-46 | Release 1.0.0 | 12 | UAT is done, the package is on npm and the lessons are live |

**Review point after issue 3.** One algorithm will work from code to hosted lesson. Try it before the other 11 are built, because changing the design is cheapest then.

Issue 4 comes after that review so its templates copy a design you have approved. Issues 5 to 8 then use the script, which tests it 11 times before v1. They are mostly independent and can run in parallel.

## 10. Risks

| Risk | Response |
|---|---|
| Lessons take far more work than algorithms | One player and one drawing style per family. Issue 3 shows the real effort. |
| Few people install it | Lead with the chooser and lessons, which are useful without installing anything. |
| A wrong answer damages trust | Random tests against brute force, and clear labels on approximate results. |
| The public API needs a breaking change | Publish `0.x` versions until the review after issue 3 and one outside trial are done. |

## 11. After v1

- **v2, Java:** the same 12 algorithms on Maven Central, passing the same shared test cases.
- **v3, AI:** an MCP server so Claude Code and Codex can search the catalogue and explain a choice. Free-text help on the website would use the visitor's own API key. The core library stays free of AI.
- **More algorithms:** topological sort, minimum spanning tree, text matching, edit distance and assignment, ordered by demand.

## 12. Decisions

| Decision | Answer | Status |
|---|---|---|
| Approve `utilities/` as a separate workspace | Yes | Approved |
| Allow separate version tags for the library | Yes, and update `CONTRIBUTING.md` | Approved |
| Versioning tool | Changesets | Approved |
| Licence | MIT, for the library folder only | Approved |
| Package name | Your organisation's npm scope plus `algorithms`. Availability has not been checked. | Open: needed for KI-46. The scripts read the name from `package.json`. |
| Who publishes | You publish 1.0.0 from your npm account. Automate it later. | Open: needed for KI-46 |
