import type { Page } from '@playwright/test';
import { cleanUrl, listPublishedFiles } from '../src/hosting';
import { expect, heading, sharedFooter, test } from './fixtures';
import { PAGES, SITE_ROOT, type SitePage } from './pages';

const PHONE = { width: 375, height: 812 };
const FRAGMENTS = ['assets/footer/footer.html'];

async function open(page: Page, { url, footer }: SitePage) {
  await page.goto(url, { waitUntil: 'load' });
  if (footer === 'shared') await expect(sharedFooter(page)).toBeVisible();
}

test('every published page is covered by this suite', () => {
  const published = listPublishedFiles(SITE_ROOT).filter((file) => file.endsWith('.html'));
  expect([...PAGES.map((sitePage) => sitePage.file), ...FRAGMENTS].sort()).toEqual(published);
  for (const { file, url } of PAGES) expect(cleanUrl(file)).toBe(url);
});

for (const sitePage of PAGES) {
  const { url, title, heading: text, footer } = sitePage;

  test.describe(`${url} (${sitePage.file})`, () => {
    test('loads with its title, main heading and no errors', async ({ page }) => {
      const response = await page.goto(url, { waitUntil: 'load' });
      expect(response?.status()).toBe(200);
      await expect(page).toHaveTitle(title);
      await expect(heading(page)).toHaveCount(1);
      await expect(heading(page)).toBeVisible();
      await expect(heading(page)).toHaveText(text);
    });

    test(`footer: ${footer}`, async ({ page }) => {
      await page.goto(url);
      await expect(page.locator('footer')).toHaveCount(footer === 'none' ? 0 : 1);
      if (footer === 'none') return;
      await expect(page.locator('footer')).toBeVisible();
      await expect(page.locator('footer')).toContainText(/Karkhanis ?Labs/);
      await expect(sharedFooter(page)).toHaveCount(footer === 'shared' ? 1 : 0);
    });

    test('every link works and every image shows', async ({ page, request, baseURL }) => {
      await open(page, sitePage);

      const links = await page
        .locator('a')
        .evaluateAll((anchors) => (anchors as HTMLAnchorElement[]).map((anchor) => anchor.href));
      for (const link of new Set(links)) {
        const target = new URL(link); // Throws for an empty or malformed link.
        if (target.protocol === 'mailto:') {
          expect(target.pathname).toMatch(/^[^@\s]+@[^@\s]+\.[a-z]+$/);
        } else if (target.origin !== baseURL) {
          expect(target.protocol, link).toBe('https:');
        } else {
          const response = await request.get(link);
          expect(response.status(), link).toBe(200);
          if (target.hash) {
            expect(await response.text(), link).toContain(`id="${target.hash.slice(1)}"`);
          }
        }
      }

      for (const image of await page.locator('img').all()) {
        await image.scrollIntoViewIfNeeded();
        await expect(image).toHaveJSProperty('complete', true);
        await expect(image).not.toHaveJSProperty('naturalWidth', 0);
      }
    });

    test('does not scroll sideways on a phone', async ({ page }) => {
      await page.setViewportSize(PHONE);
      await open(page, sitePage);
      const width = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(width).toBeLessThanOrEqual(PHONE.width);
    });
  });
}
