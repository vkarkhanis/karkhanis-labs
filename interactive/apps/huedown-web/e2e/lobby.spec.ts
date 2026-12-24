import { test, expect } from '@playwright/test';
import { opponentButtons, startLocal, startVsComputer } from './helpers';

test.describe('Player counts', () => {
  for (let players = 2; players <= 10; players++) {
    test(`${players} people can share one device`, async ({ page }) => {
      await startLocal(page, players);
      await expect(page.getByText(/^\d+cards$/)).toHaveCount(players);
      await expect(page.getByText(`Player ${players}`, { exact: true })).toBeVisible();
    });

    test(`one person can play ${players - 1} computer opponents`, async ({ page }) => {
      await startVsComputer(page, players - 1);
      await expect(page.getByText(/^\d+cards$/)).toHaveCount(players);
      await expect(page.getByText('AI', { exact: true })).toHaveCount(players - 1);
    });
  }
});

test('computer opponents stay between 1 and 9', async ({ page }) => {
  await page.goto('/lobby');
  const { fewer, more } = opponentButtons(page);
  await expect(fewer).toBeDisabled();
  for (let i = 0; i < 8; i++) await more.click();
  await expect(page.getByText('9', { exact: true })).toBeVisible();
  await expect(more).toBeDisabled();
  await fewer.click();
  await expect(page.getByText('8', { exact: true })).toBeVisible();
});

test('local players stay between 2 and 10, and keep their names', async ({ page }) => {
  await page.goto('/lobby');
  await page.getByText('Local MP').click();
  const names = page.getByRole('textbox');
  const remove = (i: number) => names.nth(i).locator('xpath=following-sibling::button');
  await expect(names).toHaveCount(2);
  await expect(remove(0)).toHaveCount(0);

  for (let i = 0; i < 8; i++) await page.getByText('Add player').click();
  await expect(names).toHaveCount(10);
  await expect(page.getByText('Add player')).toBeHidden();

  for (let i = 9; i > 2; i--) await remove(i).click();
  await names.nth(0).fill('Asha');
  await names.nth(1).fill('Ben');
  await names.nth(2).fill('Chen');
  await remove(1).click();
  await page.getByText('Start Game').click();
  await expect(page.getByText('Asha', { exact: true })).toBeVisible();
  await expect(page.getByText('Chen', { exact: true })).toBeVisible();
  await expect(page.getByText('Ben', { exact: true })).toBeHidden();
});

for (const path of ['/game', '/score', '/no-such-page']) {
  test(`${path} goes to Home when no game is running`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByText('New Game')).toBeVisible();
  });
}

test('refreshing the page ends the game', async ({ page }) => {
  await startLocal(page);
  await page.reload();
  await expect(page.getByText('New Game')).toBeVisible();
});
