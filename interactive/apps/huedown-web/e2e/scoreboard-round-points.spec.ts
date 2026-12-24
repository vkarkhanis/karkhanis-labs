import { test, expect } from '@playwright/test';

test('the scoreboard includes the points just won, and Next Round keeps them', async ({ page }) => {
  await page.goto('/lobby');
  await page.getByText('Local MP').click();
  await page.getByText('Start Game').click();
  await expect(page.getByText('Round 1')).toBeVisible();

  // Finish round 1 with player 2 winning 9 points
  await page.evaluate(async () => {
    const storePath = '/src/store/gameStore.ts';
    const { useGameStore } = await import(storePath);
    const game = useGameStore.getState().gameState;
    const nine = { id: 'nine', type: 'NUMBER', color: 'RED', value: 9 };
    useGameStore.setState({
      gameState: {
        ...game,
        phase: 'ROUND_END',
        roundWinner: 1,
        players: game.players.map((p: object, i: number) => ({ ...p, hand: i === 1 ? [] : [nine] })),
      },
    });
  });

  await expect(page.getByText('+9', { exact: true })).toBeVisible();
  const scoreboard = page.getByText('Scoreboard').locator('..');
  await expect(scoreboard).toHaveText('Scoreboard#1Player 29#2Player 10');

  await page.getByText('Next Round').click();
  await expect(page.getByText('Round 2', { exact: true })).toBeVisible();
  await expect(page.getByText('9 pts', { exact: true })).toBeVisible();
});
