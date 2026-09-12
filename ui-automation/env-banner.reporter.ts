import type { Reporter } from '@playwright/test/reporter';
import { apiBaseURL, baseURL, TEST_ENV } from './env';

/**
 * Prints the environment the run is pointed at, once, before the first test.
 *
 * This lives in a reporter rather than at the top level of playwright.config.ts
 * because the config is re-imported by every worker process, so a bare
 * console.log there fires once per worker as well as in the main process.
 * Reporters are constructed only in the main process and `onBegin` runs exactly
 * once, which is the guarantee this needs.
 *
 * Listed first in the reporter array so the banner lands above the `list`
 * reporter's "Running N tests" line.
 */
export default class EnvBannerReporter implements Reporter {
  onBegin(): void {
    console.log(
      [
        '',
        `UI automation environment : ${TEST_ENV}`,
        `App base URL              : ${baseURL}`,
        `API base URL              : ${apiBaseURL}`,
        '',
      ].join('\n')
    );
  }
}
