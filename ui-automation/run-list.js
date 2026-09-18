/**
 * Run one of the named test lists in suites/.
 *
 *   node ui-automation/run-list.js smoke
 *   node ui-automation/run-list.js            # no list -> whole suite
 *
 * The list name comes from the command line, or from UI_AUTOMATION_TESTS when
 * no argument is given. CI uses the second form, so a GitLab variable and a
 * local `npm run test:ui:list` resolve by the same rules — there is one
 * implementation of "which tests", not one per place it is asked for.
 *
 * Only names defined in suites/ are accepted. Ad-hoc paths are deliberately
 * not: a run you can reproduce by name is worth more than one assembled on the
 * command line, and it keeps the GitLab variable to a single short word.
 * To run something not covered by a list, add a list.
 *
 * Extra flags are forwarded to Playwright, so `-- smoke --headed` works.
 */

const { spawn } = require('node:child_process');
const { existsSync, readFileSync, readdirSync } = require('node:fs');
const { join, resolve } = require('node:path');

const SUITES_DIR = join(__dirname, 'suites');

/**
 * auth.setup.ts is appended to every list. Playwright applies positional
 * filters across all projects, including `setup`, so a bare `specs/project`
 * would filter the login out too — the chromium project would then start with
 * no storageState and every spec would fail on an unauthenticated page. The
 * chromium project has `testIgnore: /auth\.setup\.ts$/`, so naming it here
 * revives the login without adding a test to the run.
 *
 * project-env.setup.ts is appended for the same reason: it provisions the
 * shared project/environment specs read from SHARED_PROJECT_STATE, and would
 * otherwise be filtered out along with the login.
 */
const AUTH_SETUP = 'auth.setup.ts';
const PROJECT_SETUP = 'project-env.setup.ts';

function listNames() {
  if (!existsSync(SUITES_DIR)) {
    return [];
  }

  return readdirSync(SUITES_DIR)
    .filter((name) => name.endsWith('.txt'))
    .map((name) => name.replace(/\.txt$/, ''))
    .sort();
}

function fail(message) {
  console.error(`\nui-automation: ${message}\n`);
  process.exit(1);
}

const args = process.argv.slice(2);
const passthrough = args.filter((arg) => arg.startsWith('-'));
const named = args.filter((arg) => !arg.startsWith('-'));
const name = named.length ? named[0] : (process.env.UI_AUTOMATION_TESTS || '').trim();

let paths = [];

if (name) {
  const file = join(SUITES_DIR, `${name}.txt`);

  if (!existsSync(file)) {
    const available = listNames();
    fail(
      `there is no list called "${name}".\n` +
        `  available: ${available.length ? available.join(', ') : '(none defined)'}\n` +
        `  add one by creating ui-automation/suites/${name}.txt`
    );
  }

  paths = readFileSync(file, 'utf8')
    .split(/\r?\n/)
    .map((line) => line.replace(/#.*$/, '').trim())
    .filter(Boolean);

  if (!paths.length) {
    fail(`the list "${name}" (suites/${name}.txt) names no specs.`);
  }

  // Checked here rather than left to Playwright, which treats an unmatched
  // filter as "no tests" and exits 0 — a typo in a list file would otherwise
  // show up as a green run of nothing.
  const missing = paths.filter((p) => !existsSync(resolve(__dirname, p)));

  if (missing.length) {
    fail(
      `the list "${name}" names paths that do not exist:\n` +
        missing.map((p) => `  ${p}`).join('\n')
    );
  }

  console.log(`Running list "${name}": ${paths.join(' ')}`);
} else {
  console.log('No list given — running the whole suite.');
}

/**
 * Spawned from ui-automation/ rather than the repo root so the positional
 * filters can stay in the short form the list files use. Playwright matches
 * them against the test file path, and testDir is this directory.
 */
const child = spawn(
  'npx',
  [
    'playwright',
    'test',
    '-c',
    'playwright.config.ts',
    ...passthrough,
    ...(paths.length ? [...paths, AUTH_SETUP, PROJECT_SETUP] : []),
  ],
  { cwd: __dirname, stdio: 'inherit', shell: process.platform === 'win32' }
);

child.on('exit', (code, signal) => {
  process.exit(signal ? 1 : (code === null ? 1 : code));
});
