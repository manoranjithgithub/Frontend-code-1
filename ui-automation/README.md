# UI automation

End-to-end tests: Playwright driving the real application against a real
backend. There is no request mocking in this suite and no committed token.

The suite is self-contained. Config, credentials, saved session and run output
all live in this directory, so nothing it needs or produces sits at the repo
root:

```
ui-automation/
  playwright.config.ts    the only config; paths inside it are relative to here
  .env.ui-automation      credentials, git-ignored
                          (copy .env.ui-automation.example)
  .auth/user.json         session written by auth.setup.ts, git-ignored
  .artifacts/             report, traces, screenshots, videos, git-ignored
  auth.setup.ts  env.ts  fixtures.ts  helpers/  test-data/
  run-list.js             runs one named list (see "Running part of it")
  suites/                 the named lists, one spec path per line
  specs/
    project/             create, edit, delete
    environment/         create, edit, delete
    deployment/
      create/            application, basic-details, zip-upload, compressed-file,
                         vcs, config-code, environment-variables, secrets, review-page
      edit/              basic-details, config-code, environment-variables, secrets
      lifecycle/         pause-resume, redeploy, delete
```

`deployment/create` and `deployment/edit` deliberately mirror each other: the
same four concerns (basic details, config-as-code, environment variables,
secrets) exist in both phases, and keeping the filenames identical makes it
obvious when one side has coverage the other lacks.

The split is deliberate: the top level is the suite's plumbing — how it signs
in, what it knows about the environment, the fixtures and API helpers the
scenarios build on. `specs/` is the scenarios themselves. Adding a test means
working in `specs/`; changing how the suite runs means working above it.

## Running them

Browsers are downloaded per Playwright version and are not vendored, so after a
fresh clone or a Playwright upgrade:

```
npx playwright install chromium
```

Then copy `ui-automation/.env.ui-automation.example` to
`ui-automation/.env.ui-automation`, fill in `UI_AUTOMATION_USERNAME` and
`UI_AUTOMATION_PASSWORD`, and run from the repo root:

```
npm run test:ui             # whole suite
npm run test:ui:headed      # watch it drive the browser
npm run test:ui:runner      # Playwright's interactive UI mode
npm run test:ui:report      # open the last HTML report
```

`TEST_ENV=prod npm run test:ui` points the suite at the prod profile instead of
dev.

Those scripts pass `-c ui-automation/playwright.config.ts`. Running
`npx playwright test` from inside `ui-automation/` works too — Playwright finds
the config next to it.

## Running part of it

The full suite is 290 tests and runs serially against a live backend, which is
a long wait when you only changed one screen. `suites/` holds named lists of
specs, and `test:ui:list` runs one of them:

```
npm run test:ui:list -- smoke
npm run test:ui:list -- smoke --headed
npm run test:ui:list                    # no list -> whole suite
```

A list is a plain text file — `suites/smoke.txt` — with one spec file or folder
per line, relative to `ui-automation/`, and `#` for comments. The filename is
the name. Add a file to define a new subset and it becomes selectable
everywhere, including from CI.

Lists are the only way to select tests; there is no ad-hoc path argument. That
is on purpose: a run is then always reproducible by name, the same name works
locally and in GitLab, and the CI variable stays one short word. If you need
something the lists do not cover, add a list.

Extra flags go through to Playwright, so `--headed`, `--list` and the rest
behave as you would expect.

An unknown name is a hard error, and so is a list naming a path that no longer
exists. Both would otherwise reach Playwright as a filter matching nothing,
which exits 0 — a typo must not look like a pass.

One thing the runner does for you: `auth.setup.ts` is appended to every
list. Playwright applies a positional filter to *all* projects, including
the `setup` project, so filtering to `specs/project` by hand with plain
`npx playwright test` also filters out the login — and every spec then fails on
a signed-out page. The `chromium` project ignores `auth.setup.ts`, so including
it restores the login without adding a test.

The same names work in CI through the `UI_AUTOMATION_TESTS` variable, which the
runner reads when no name is given on the command line. See the
`cicd-templates` README, "Scheduled UI automation".

## How authentication works

`playwright.config.ts` defines two projects. The `setup` project runs
`auth.setup.ts`, which logs in through the real login form using the
credentials from the environment and saves the resulting browser session to
`ui-automation/.auth/user.json`. The `chromium` project declares
`dependencies: ['setup']` and loads that file as its `storageState`, so every
spec starts already signed in.

That one real login is deliberate. The app derives `userId` and `accountId`
from the returned token and loads the permission policies straight after, so a
genuine session gives tests exactly the `localStorage` the product builds at
runtime. Previously the specs pasted a hardcoded JWT into `localStorage`; that
token expired and took the suite with it.

If the login fails, `auth.setup.ts` fails loudly rather than writing an empty
session, so you get one clear error instead of every spec failing downstream.

## How test data works

Tests create their own data and clean it up. `fixtures.ts` provides:

- `api` — an authenticated API client built from the logged-in token
- `project` — a real project created before the test and deleted after it
- `trackProject(name)` — register a project the test creates *through the UI*
  so teardown removes it

Helpers for projects and environments live in `helpers/api.ts`. Setup and
teardown go through the API rather than the UI, so a broken screen fails one
suite instead of cascading, and cleanup still runs when a test fails midway.

Two rules matter because the test account is shared:

- Name everything with `uniqueName(prefix)`. Duplicate names are rejected, so
  debris from a failed run would otherwise break later runs.
- The suite runs serially (`fullyParallel: false`, `workers: 1`). Tests mutate
  the same real account, so parallelism would have them fight over state.

## `test.fixme`

A number of tests are parked with `test.fixme` and a comment naming the
precondition they need. These are scenarios that only a fabricated response
could ever have produced — a connected GitHub or GitLab account, an application
with a completed successful build, a forced server error. They were previously
"passing" against mocks that asserted nothing about the real system.

The single biggest unlock is a long-lived seeded application in the test
account with a successful build, plus one connected GitHub and one connected
GitLab account; between them those revive most of the parked tests.
