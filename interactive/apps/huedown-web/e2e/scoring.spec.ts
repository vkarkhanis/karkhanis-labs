import { test, expect, type Page } from '@playwright/test';
import {
  blues,
  card,
  clickCard,
  playerRow,
  seedShuffles,
  setGame,
  startLocal,
  startVsComputer,
} from './helpers';

test.beforeEach(async ({ page }) => {
  await seedShuffles(page);
});

/** Player 1 plays their last card. The other player is left with 73 points. */
async function winRound(page: Page, scores = {}) {
  await startLocal(page);
  await setGame(page, {
    hands: [
      [card('r9', 'RED', 9)],
      [card('b3', 'BLUE', 3), card('s', 'BLUE', 'SKIP'), card('w', null, 'WILD')],
    ],
    scores,
  });
  await clickCard(page, 'RED 9');
  await expect(page.getByText('Round 1 Complete')).toBeVisible();
}

test('the round winner scores the cards left in the other hands', async ({ page }) => {
  await winRound(page);
  await expect(page.getByText('Player 1 wins the round!')).toBeVisible();
  await expect(page.getByText('+73')).toBeVisible();
  await expect(page.getByText('73 pts (3 cards)')).toBeVisible();

  await page.getByText('Next Round').click();
  await expect(page.getByText('Round 2', { exact: true })).toBeVisible();
  await expect(playerRow(page, 'Player 1')).toContainText('73 pts');
  await expect(playerRow(page, 'Player 2')).toContainText('0 pts');
});

test('the computer can win a round', async ({ page }) => {
  await startVsComputer(page);
  await setGame(page, { hands: [[card('r9', 'RED', 9), ...blues('h')], [card('r3', 'RED', 3)]] });
  await clickCard(page, 'RED 9');
  await expect(page.getByText('AI Player 1 wins the round!')).toBeVisible();
  await expect(page.getByText('+3', { exact: true })).toBeVisible();
});

test('quitting from the score screen goes Home', async ({ page }) => {
  await winRound(page);
  await page.getByRole('button', { name: 'Quit' }).click();
  await expect(page.getByText('New Game')).toBeVisible();
});

test.describe('Game over at 500 points', () => {
  test.beforeEach(async ({ page }) => {
    await winRound(page, { 'human-0': 427 });
    await page.getByText('Next Round').click();
    await expect(page.getByRole('heading', { name: 'Game Over!' })).toBeVisible();
    await expect(page.getByText('Player 1 wins!')).toBeVisible();
    await expect(page.getByText('Final score: 500 points')).toBeVisible();
  });

  test('Play Again opens the lobby for a new game', async ({ page }) => {
    await page.getByRole('button', { name: 'Play Again' }).click();
    await expect(page.getByText('Game Setup')).toBeVisible();
    await page.getByText('Start Game').click();
    await expect(page.getByText('Round 1', { exact: true })).toBeVisible();
    await expect(playerRow(page, 'Player 1')).toContainText('0 pts');
  });

  test('Home ends the game', async ({ page }) => {
    await page.getByRole('button', { name: 'Home' }).click();
    await expect(page.getByText('New Game')).toBeVisible();
  });

  test('going back shows the final scoreboard', async ({ page }) => {
    await page.goBack();
    await expect(page.getByText('Player 1 wins with 500 points!')).toBeVisible();
    await page.getByRole('button', { name: 'Play Again' }).click();
    await expect(page.getByText('Game Setup')).toBeVisible();
  });
});

test('a win at 499 points goes on to another round', async ({ page }) => {
  await winRound(page, { 'human-0': 426 });
  await page.getByText('Next Round').click();
  await expect(page.getByText('Round 2', { exact: true })).toBeVisible();
  await expect(page.getByText('Game Over!')).toBeHidden();
});
