# How changes ship

`main` is what is live or ready to go live. `stage` is where changes are tested by hand (UAT) before they reach `main`.

Both branches are protected on GitHub, for everyone including admins: changes go in through pull requests only, and neither branch can be deleted or force-pushed.

## Normal changes

This covers every bug, task, feature, chore and review.

1. **Create a Jira issue** in project `KI`.
2. **Branch from `stage`**, one branch per issue: `<type>/<JIRA-KEY>-<short-slug>`, for example `fix/KI-7-score-total`. The type is `fix`, `feat`, `chore` or `test`.
3. **Build it with tests**, following the test rules below. Review your own diff and fix what you find.
4. **Open a pull request against `stage`** and squash-merge it.
5. **Do UAT on `stage`.** Fix problems with a new branch from `stage`.
6. **Run the release checks** below on `stage`.
7. **Tag the tested `stage` commit**, then open a pull request from `stage` to `main`.
8. **Merge it with a merge commit.** This keeps the tagged commit in `main`'s history. GitHub allows only this method on `main`.

```bash
git fetch origin
git switch -c fix/KI-7-score-total origin/stage
gh pr create --base stage
```

GitHub suggests `main` as the base for new pull requests, so always choose `stage`, or the feature's base branch.

## Large features

Use this when a feature needs several Jira issues and should be tested on its own before it reaches `stage`.

1. **Create a base branch from `stage`**, named `feature/<short-slug>`, for example `feature/huedown-mobile-apps`.
2. **Do each Jira issue on its own branch**, cut from the base branch. Open its pull request against the base branch, squash-merge it when the checks pass, then delete its branch.
3. **Bring in `stage` regularly:** merge `stage` into the base branch through a pull request, with a merge commit.
4. **Make the last issue the release checklist**, if the feature needs a deployment.
5. **Test the base branch as a whole**, including UAT.
6. **Open one pull request from the base branch to `stage`** and use a merge commit, so each issue keeps its own commit. Then carry on from step 5 of the normal flow.

## Hotfixes

Use this only for a problem in `main` that cannot wait for the normal flow.

1. **Create a Jira issue**, then branch from `main` or the latest tag: `fix/<JIRA-KEY>-<short-slug>`.
2. **Fix it.** Add unit and regression tests that fail without the fix.
3. **Run the release checks.** Review your own diff and fix what you find.
4. **Open a pull request against `main`.**
5. **Tag the final commit on the branch** with the next patch version, then merge with a merge commit.
6. **Merge back straight away:** open a pull request from `main` to `stage` and use a merge commit, not a squash.

## Tags

Use `v<major>.<minor>.<patch>`, one version for the website and games. A normal release raises the minor or major number. A hotfix raises the patch number.

```bash
git tag -a v1.1.0 -m "v1.1.0" origin/stage
git push origin v1.1.0
```

Libraries in `utilities/` have their own versions, because people install them separately. Put the library name first: `algorithms-v1.0.0`. To release one, follow [Release a version](../utilities/README.md#release-a-version).

If `stage` changes after tagging, test it again and create a new tag. Do not move an existing one.

## Test rules

- **Unit tests are mandatory.** Aim for 100% coverage. The minimum is 85% for statements, branches, functions and lines, in every package.
- **Regression tests are mandatory.** Cover every user flow: Playwright for web, Maestro for mobile.
- **Exceptions** are only for things outside our control. List each one in the pull request with the reason.
- **Never lower a threshold or skip a test** to get a change through.

## Release checks

Run these locally before every release, and put the results in the pull request. Everything must pass.

Start with the libraries and lessons, from the repository root. The website tests need the built lessons.

```bash
cd utilities
pnpm install --frozen-lockfile
pnpm build
pnpm algorithm:check
pnpm typecheck
pnpm lint
pnpm test:coverage
pnpm release:pack
pnpm test:e2e
```

Then the games and website, from the repository root:

```bash
cd interactive
pnpm install --frozen-lockfile
pnpm build
pnpm test:coverage
pnpm --filter @ki/huedown-web test:e2e
pnpm --filter @ki/site-tests test:e2e
```

When a mobile app exists, its full Maestro suite is part of these checks.

### What a deploy builds

Firebase builds the algorithm lessons into `/algorithms/` before every deploy or preview. The computer that deploys needs pnpm 9 and Node.js 22.13 or later. Git ignores that folder, so edit the lessons in `utilities/apps/algorithms-web`.

### What runs automatically

GitHub runs these same commands on every pull request to `stage`, `main` or a `feature/` branch, and on every push to them. The workflow is `.github/workflows/checks.yml`. It only tests and never deploys.

| Check | What it runs |
|---|---|
| `unit` | Build, then unit tests with the 85% coverage gate |
| `huedown-e2e` | Build, then the Huedown Playwright suite |
| `site-e2e` | Build the lessons the way a deploy does, then the static page Playwright suite |
| `utilities-unit (22)`, `utilities-unit (24)` | Build, `algorithm:check`, type check, lint, unit tests with the 85% coverage gate, then `release:pack`, which uses the packed library in an empty project, in `utilities/` on Node 22 and 24 |
| `algorithms-e2e` | Build, then the algorithm lessons Playwright suite |

- **When a browser check fails**, its run page has a download named after it, such as `site-e2e-report`, with the Playwright report and screenshots. It is kept for 7 days.
- **Flaky tests** pass on the retry, so the check stays green. The run's summary page lists them. Fix them, do not ignore them.
- **Do not rename a check.** Branch rules refer to these names.

## Current gaps

- There is no mobile app yet, so there are no Maestro tests.
- `pnpm lint` has no working configuration in `interactive/`. It works in `utilities/`.
