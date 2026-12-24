import { test, expect } from '@playwright/test';

test('removing then adding a player keeps every name different', async ({ page }) => {
  await page.goto('/lobby');
  await page.getByText('Local MP').click();
  await page.getByText('Add player').click();

  const names = page.getByRole('textbox');
  await expect(names).toHaveCount(3);
  await names.first().locator('..').getByRole('button').click();
  await expect(names).toHaveCount(2);
  await page.getByText('Add player').click();
  await expect(names).toHaveCount(3);

  await page.getByText('Start Game').click();
  await expect(page.getByText('Round 1')).toBeVisible();
  for (const name of ['Player 2', 'Player 3', 'Player 4']) {
    await expect(page.getByText(name, { exact: true })).toHaveCount(1);
  }
});
