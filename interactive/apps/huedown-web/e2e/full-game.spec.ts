import { test, expect, type Page } from '@playwright/test';
import { clickVisiblePart, opponentButtons, seedShuffles } from './helpers';

/**
 * Plays with real clicks only: nothing reads or changes the store. The computer's 1-second pause and
 * the 1.5-second wait before the score screen are cut short. The Huedown countdown and the
 * animations keep their normal speed.
 */
async function start(page: Page, opponents: number, seed: number): Promise<void> {
  await seedShuffles(page, seed);
  await page.addInitScript(() => {
    const realSetTimeout = window.setTimeout.bind(window);
    const shorten = (ms?: number) => (ms === 1000 || ms === 1500 ? 20 : ms);
    window.setTimeout = ((fn: () => void, ms?: number) =>
      realSetTimeout(fn, shorten(ms))) as typeof setTimeout;
  });
  await page.goto('/');
  await page.getByText('New Game').click();
  for (let i = 1; i < opponents; i++) await opponentButtons(page).more.click();
  await page.getByText('Start Game').click();
}

/** Makes one move for the person, or lets time pass. Playable cards have a ring around them. */
async function step(page: Page): Promise<void> {
  const huedown = page.getByRole('button', { name: 'Call Huedown' });
  const pass = page.getByRole('button', { name: 'Pass', exact: true });
  const hand = page.locator('svg[role="button"]:not([aria-label="Draw pile"])');
  const playable = page.locator('svg.ring-2:not([aria-label="Draw pile"])').first();

  if (await huedown.isVisible()) {
    await huedown.click();
  } else if (await page.getByText('Your turn!').isVisible()) {
    // A card that was just played stays on the page until its animation ends
    const count = Number(
      (await page.getByText(/ — \d+ cards?$/).innerText()).match(/(\d+) cards?$/)![1],
    );
    await expect(hand).toHaveCount(count);
    if (await playable.isVisible()) {
      const isWild = (await playable.getAttribute('aria-label'))!.startsWith('Wild');
      await clickVisiblePart(playable);
      if (isWild) await page.getByRole('button', { name: 'Blue', exact: true }).click();
    } else if (await pass.isVisible()) {
      await pass.click();
    } else {
      await page.getByRole('button', { name: 'Draw pile' }).click();
    }
  }
  await page.waitForTimeout(50);
}

async function playRound(page: Page): Promise<void> {
  const nextRound = page.getByRole('button', { name: 'Next Round' });
  for (let i = 0; i < 600 && !(await nextRound.isVisible()); i++) await step(page);
  await expect(nextRound).toBeVisible();
}

test('a full round against the computer', async ({ page }) => {
  test.setTimeout(60_000);
  await start(page, 1, 1);
  await playRound(page);
  await expect(page.getByText('Round 1 Complete')).toBeVisible();
  await expect(page.getByText(/wins the round!/)).toBeVisible();
  await expect(page.getByText(/^\+\d+$/)).toBeVisible();
});

test('a full game against 5 computer players, up to 500 points', async ({ page }) => {
  test.setTimeout(240_000);
  await start(page, 5, 1);
  const gameOver = page.getByRole('heading', { name: 'Game Over!' });

  const board = page.getByRole('button', { name: 'Quit Game' });
  let rounds = 0;
  while (rounds < 40 && !(await gameOver.isVisible())) {
    await playRound(page);
    rounds++;
    await expect(page.getByText(`Round ${rounds} Complete`)).toBeVisible();
    await page.getByRole('button', { name: 'Next Round' }).click();
    await expect(board).toBeVisible();
  }

  await expect(gameOver).toBeVisible();
  expect(rounds).toBeGreaterThan(1);
  const score = Number((await page.getByText(/^Final score:/).innerText()).match(/\d+/)![0]);
  expect(score).toBeGreaterThanOrEqual(500);
});
