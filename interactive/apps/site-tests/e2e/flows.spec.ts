import type { Locator, Page } from '@playwright/test';
import { expect, heading, sharedFooter, test } from './fixtures';
import { PAGES } from './pages';

const headingOf = (url: string) => PAGES.find((sitePage) => sitePage.url === url)!.heading;

/** Clicks a link and checks that it opens the page at `url`. */
async function follow(page: Page, link: Locator, url: string) {
  await link.click();
  await expect(page).toHaveURL(url);
  await expect(heading(page)).toHaveText(headingOf(url));
}

async function goBack(page: Page, url: string) {
  await page.goBack();
  await expect(page).toHaveURL(url);
  await expect(heading(page)).toHaveText(headingOf(url));
}

test.describe('from Home', () => {
  for (const name of ['Traxettle', 'Explore Traxettle', 'View Product']) {
    test(`"${name}" opens the Traxettle page, which links back to Home`, async ({ page }) => {
      await page.goto('/');
      const link = page.locator('body > :not(#footer)').getByRole('link', { name, exact: true });
      await follow(page, link, '/traxettle');
      await follow(page, page.getByRole('link', { name: 'Karkhanis Labs', exact: true }), '/');
    });
  }

  for (const [name, url] of [
    ['Traxettle', '/traxettle'],
    ['Traxettle Guide', '/guide/traxettle'],
    ['Interactive', '/guide/interactive'],
    ['Frequently Asked Questions', '/guide/faq'],
    ['Privacy Policy', '/guide/privacy'],
    ['Terms of Service', '/guide/terms'],
  ] as const) {
    test(`to the Guide, then its "${name}" card, and back`, async ({ page }) => {
      await page.goto('/');
      await follow(page, sharedFooter(page).getByRole('link', { name: 'Guide' }), '/guide');
      const card = page.locator('a.card').filter({ has: page.getByText(name, { exact: true }) });
      await follow(page, card, url);
      await goBack(page, '/guide');
      await goBack(page, '/');
    });
  }
});

test.describe('shared footer', () => {
  for (const start of PAGES.filter((sitePage) => sitePage.footer === 'shared')) {
    test(`every footer link works from ${start.url}`, async ({ page }) => {
      for (const [name, url] of [
        ['Home', '/'],
        ['Traxettle', '/traxettle'],
        ['Guide', '/guide'],
        ['FAQ', '/guide/faq'],
        ['Privacy Policy', '/guide/privacy'],
        ['Terms', '/guide/terms'],
      ] as const) {
        await page.goto(start.url);
        await follow(page, sharedFooter(page).getByRole('link', { name, exact: true }), url);
      }
    });
  }
});

test.describe('Interactive guides', () => {
  test('open Huedown and return through the breadcrumbs', async ({ page }) => {
    const crumbs = page.getByRole('navigation', { name: 'Breadcrumb' });
    await page.goto('/guide/interactive');
    const huedown = page.getByRole('link', { name: 'Huedown', exact: true });
    await follow(page, huedown, '/guide/interactive/huedown');
    await follow(page, crumbs.getByRole('link', { name: 'Interactive' }), '/guide/interactive');
    await follow(page, huedown, '/guide/interactive/huedown');
    await follow(page, crumbs.getByRole('link', { name: 'Guides' }), '/guide');
  });
});

test.describe('contents menus', () => {
  for (const url of ['/guide/traxettle', '/guide/interactive', '/guide/interactive/huedown']) {
    test(`every entry on ${url} jumps to its section`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(url);
      const entries = await page.locator('.toc a').all();
      expect(entries.length).toBeGreaterThan(0);
      for (const entry of entries) {
        const hash = await entry.getAttribute('href');
        await entry.click();
        await expect(page).toHaveURL(url + hash);
        await expect(page.locator(hash!)).toBeInViewport();
      }
    });
  }
});

test.describe('Traxettle page', () => {
  for (const name of ['Interactive Product Guide', 'Watch Demo', 'Explore Full Feature Guide']) {
    test(`the guide panel opens the guide from "${name}"`, async ({ page }) => {
      await page.goto('/traxettle');
      await page.locator('.experience-preview').getByText(name).click();
      await expect(page).toHaveURL('/guide/traxettle/');
      await expect(heading(page)).toHaveText(headingOf('/guide/traxettle'));
    });
  }

  test('"View FAQs" opens the FAQ section of the guide', async ({ page }) => {
    await page.goto('/traxettle');
    await page.getByRole('link', { name: 'View FAQs' }).click();
    await expect(page).toHaveURL('/guide/traxettle/#faq');
    await expect(page.locator('#faq')).toBeInViewport();
  });

  test('"Visit Karkhanis Labs" opens Home', async ({ page }) => {
    await page.goto('/traxettle');
    await follow(page, page.getByRole('link', { name: 'Visit Karkhanis Labs' }), '/');
  });
});

for (const url of ['/', '/traxettle']) {
  test(`${url} links to the Android, web and iPhone apps in a new tab`, async ({ page }) => {
    await page.goto(url);
    for (const [name, address] of [
      ['Google Play Store', 'https://play.google.com/store/apps/details?id=com.traxettle.app'],
      ['Web App', 'https://traxettle-prod.web.app/'],
      ['Apple App Store', 'https://apps.apple.com/app/id6823113088'],
    ] as const) {
      const link = page.getByRole('link', { name });
      await expect(link).toBeVisible();
      await expect(link).toHaveAttribute('href', address);
      await expect(link).toHaveAttribute('target', '_blank');
      await expect(link).toHaveAttribute('rel', /noopener/);
    }
  });
}

test('the Traxettle guide embeds the video playlist', async ({ page }) => {
  await page.goto('/guide/traxettle');
  const video = page.getByTitle('Traxettle video playlist');
  await expect(video).toBeVisible();
  const source = new URL((await video.getAttribute('src'))!);
  expect(source.origin).toBe('https://www.youtube-nocookie.com');
  expect(source.searchParams.get('list')).toBeTruthy();
});

test('each FAQ answer opens and closes on its own', async ({ page }) => {
  await page.goto('/guide/faq');
  const answers = page.locator('.answer');
  const questions = await page.locator('.question').all();
  expect(questions.length).toBeGreaterThan(1);
  await expect(answers.filter({ visible: true })).toHaveCount(0);

  for (const [index, question] of questions.entries()) {
    await question.click();
    await expect(answers.nth(index)).toBeVisible();
    await expect(answers.filter({ visible: true })).toHaveCount(1);
    await question.click();
    await expect(answers.nth(index)).toBeHidden();
  }

  await questions[0]!.click();
  await questions[1]!.click();
  await expect(answers.filter({ visible: true })).toHaveCount(2);
});

test.describe('unknown addresses', () => {
  for (const url of [
    '/no-such-page',
    '/guide/no-such-page',
    '/guide/faq/',
    '/firebase.json',
    '/utilities/package.json',
  ]) {
    test(`${url} shows the 404 page`, async ({ page, problems, baseURL }) => {
      const response = await page.goto(url);
      expect(response?.status()).toBe(404);
      await expect(page).toHaveTitle('Page Not Found');
      await expect(heading(page)).toHaveText('Page Not Found');
      // The 404 itself is the point of this test, so it is not a problem.
      expect(problems.splice(0)).toEqual([`404: ${baseURL}${url}`]);
    });
  }
});

test('old .html addresses redirect to the clean one', async ({ page }) => {
  await page.goto('/guide/faq.html');
  await expect(page).toHaveURL('/guide/faq');
});
