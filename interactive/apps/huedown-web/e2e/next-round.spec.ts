import { test, expect } from '@playwright/test';

test('double-clicking Next Round scores the round once', async ({ page }) => {
  await page.goto('/');
  await page.getByText('New Game').click();
  await page.getByText('Local MP').click();
  await page.getByText('Start Game').click();
  await expect(page.getByText('Round 1')).toBeVisible();

  // Finish round 1 with player 1 winning 9 points
  await page.evaluate(async () => {
    const storePath = '/src/store/gameStore.ts';
    const { useGameStore } = await import(storePath);
    const game = useGameStore.getState().gameState;
    const nine = { id: 'nine', type: 'NUMBER', color: 'RED', value: 9 };
    useGameStore.setState({
      gameState: {
        ...game,
        phase: 'ROUND_END',
        roundWinner: 0,
        players: game.players.map((p: object, i: number) => ({ ...p, hand: i === 0 ? [] : [nine] })),
      },
    });
  });

  await page.getByText('Next Round').dblclick();
  await expect(page.getByText('Round 2', { exact: true })).toBeVisible();
  await expect(page.getByText('9 pts', { exact: true })).toBeVisible();
});
