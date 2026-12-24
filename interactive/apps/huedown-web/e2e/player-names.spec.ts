import { test, expect } from '@playwright/test';

test('a blank name against the computer still starts the game', async ({ page }) => {
  await page.goto('/lobby');
  await page.getByPlaceholder('Enter your name').fill('   ');
  await page.getByText('Start Game').click();
  await expect(page.getByText('Round 1')).toBeVisible();
  await expect(page.getByText('Player 1', { exact: true })).toBeVisible();
});

test('local multiplayer says when more names are needed', async ({ page }) => {
  await page.goto('/lobby');
  await page.getByText('Local MP').click();
  await page.getByPlaceholder('Player 2').fill('');
  await expect(page.getByRole('alert')).toContainText('at least 2 player names');
  await expect(page.getByText('Start Game')).toBeDisabled();

  await page.getByPlaceholder('Player 2').fill('Ben');
  await page.getByText('Start Game').click();
  await expect(page.getByText('Round 1')).toBeVisible();
});
