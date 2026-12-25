import { expect, expectNoAccessibilityFaults, test } from './fixtures';

test('opens a lesson from the list, and goes back', async ({ page }) => {
  await page.goto('/algorithms/');
  await expect(page).toHaveTitle('Algorithms, step by step | Karkhanis Labs');
  await page.getByRole('main').getByRole('link', { name: 'Merge sort' }).click();
  await expect(page).toHaveURL('/algorithms/merge-sort');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Merge sort');
  await page.goBack();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Algorithms');
});

test('the list has no accessibility faults', async ({ page }) => {
  await page.goto('/algorithms/');
  await expectNoAccessibilityFaults(page);
});
