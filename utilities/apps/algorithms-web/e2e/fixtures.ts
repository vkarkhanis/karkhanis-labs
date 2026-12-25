import AxeBuilder from '@axe-core/playwright';
import { expect, test as base, type Page } from '@playwright/test';

/** Fails any test whose page logs an error or cannot load something. */
export const test = base.extend<{ problems: string[] }>({
  problems: [
    async ({ page }, use) => {
      const problems: string[] = [];
      page.on('pageerror', (error) => problems.push(error.message));
      page.on('console', (message) => {
        if (message.type() === 'error') problems.push(message.text());
      });
      await use(problems);
      expect(problems).toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

export const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
export const slider = (page: Page) => page.getByRole('slider', { name: 'Step' });

/** Checks the whole page, except the website's shared footer. */
export async function expectNoAccessibilityFaults(page: Page, when = 'when opened') {
  await expect(page.locator('#footer footer')).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).exclude('#footer').analyze();
  expect(violations, when).toEqual([]);
}
