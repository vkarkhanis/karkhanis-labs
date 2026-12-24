import { test as base, expect, type Page } from '@playwright/test';

/** Outside addresses a page may load. They are answered here, so tests never use the internet. */
const STUBS: Record<string, string> = {
  'https://fonts.googleapis.com': 'text/css',
  'https://www.youtube-nocookie.com': 'text/html',
};

interface Fixtures {
  /** Problems seen while the page was open. Every test fails if any are left at the end. */
  problems: string[];
}

export const test = base.extend<Fixtures>({
  problems: [
    async ({ page, baseURL }, use) => {
      const problems: string[] = [];

      await page.route(
        (url) => url.origin !== baseURL,
        (route) => {
          const contentType = STUBS[new URL(route.request().url()).origin];
          if (contentType) return route.fulfill({ contentType, body: '' });
          problems.push(`unexpected outside request: ${route.request().url()}`);
          return route.abort();
        },
      );
      page.on('pageerror', (error) => problems.push(`page error: ${error.message}`));
      page.on('console', (message) => {
        // Failed loads are reported with their address by the response listener below.
        if (message.type() === 'error' && !message.text().startsWith('Failed to load resource')) {
          problems.push(`console error: ${message.text()}`);
        }
      });
      page.on('response', (response) => {
        if (response.status() >= 400) problems.push(`${response.status()}: ${response.url()}`);
      });
      page.on('requestfailed', (request) => {
        // Leaving a page cancels what it was still loading, which is not a fault.
        const reason = request.failure()?.errorText;
        if (reason !== 'net::ERR_ABORTED') problems.push(`${reason}: ${request.url()}`);
      });

      await use(problems);
      expect(problems, 'problems while the page was open').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

export const heading = (page: Page) => page.getByRole('heading', { level: 1 });
export const sharedFooter = (page: Page) => page.locator('#footer footer');
