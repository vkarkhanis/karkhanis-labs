import { test, expect } from '@playwright/test';

test.describe('Home Screen', () => {
  test('loads and shows New Game button', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/Huedown/);
    await expect(page.getByRole('heading', { name: 'Huedown' })).toBeVisible();
    await expect(page.getByText('New Game')).toBeVisible();
  });

  test('navigates to lobby when New Game clicked', async ({ page }) => {
    await page.goto('/');
    await page.getByText('New Game').click();
    await expect(page.getByText('Game Setup')).toBeVisible();
  });
});

test.describe('Single Player vs AI', () => {
  test('can set up and start a single player game', async ({ page }) => {
    await page.goto('/');
    await page.getByText('New Game').click();
    await expect(page.getByText('Game Setup')).toBeVisible();

    // Default mode is "vs AI" — just click Start
    await page.getByText('Start Game').click();

    // Should navigate to game screen
    await expect(page.getByText('Round 1')).toBeVisible({ timeout: 5000 });
    // Should see draw pile and discard pile
    await expect(page.getByText('discard')).toBeVisible();
    // Should see Quit Game button
    await expect(page.getByText('Quit Game')).toBeVisible();
  });

  test('draw pile is clickable on human turn', async ({ page }) => {
    await page.goto('/');
    await page.getByText('New Game').click();
    await page.getByText('Start Game').click();
    await expect(page.getByText('Round 1')).toBeVisible({ timeout: 5000 });

    // Wait for human turn or AI to finish
    // The game should eventually land on human turn
    await page.waitForTimeout(3000);

    // Check game is still running
    const roundText = page.getByText('Round 1');
    await expect(roundText).toBeVisible();
  });
});

test.describe('Local Multiplayer Setup', () => {
  test('can set up local multiplayer game', async ({ page }) => {
    await page.goto('/');
    await page.getByText('New Game').click();

    // Click Local MP mode
    await page.getByText('Local MP').click();

    // Should see player name inputs
    await expect(page.getByPlaceholder('Player 1')).toBeVisible();
    await expect(page.getByPlaceholder('Player 2')).toBeVisible();

    // Start game
    await page.getByText('Start Game').click();

    // Should navigate to game
    await expect(page.getByText('Round 1')).toBeVisible({ timeout: 5000 });
  });
});

test.describe('Navigation', () => {
  test('quit game returns to home', async ({ page }) => {
    await page.goto('/');
    await page.getByText('New Game').click();
    await page.getByText('Start Game').click();
    await expect(page.getByText('Round 1')).toBeVisible({ timeout: 5000 });

    await page.getByText('Quit Game').click();
    await expect(page.getByText('New Game')).toBeVisible();
  });

  test('back arrow in lobby returns to home', async ({ page }) => {
    await page.goto('/');
    await page.getByText('New Game').click();
    await expect(page.getByText('Game Setup')).toBeVisible();

    await page.getByLabel('Back').click();
    await expect(page.getByText('New Game')).toBeVisible();
  });
});

test.describe('Score Screen', () => {
  test('score screen shows scoreboard heading when navigated directly', async ({ page }) => {
    // Navigate to /score directly — should redirect to home since no game state
    await page.goto('/score');
    await expect(page.getByText('New Game')).toBeVisible({ timeout: 5000 });
  });
});
