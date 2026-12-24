import { test, expect } from '@playwright/test';

test('round 2 starts with the pass-the-device screen', async ({ page }) => {
  await page.goto('/lobby');
  await page.getByText('Local MP').click();
  await page.getByText('Start Game').click();
  await expect(page.getByText('Round 1')).toBeVisible();
  await expect(page.getByText('Pass the device to')).toBeHidden();

  // Finish round 1 with player 1 winning
  await page.evaluate(async () => {
    const storePath = '/src/store/gameStore.ts';
    const { useGameStore } = await import(storePath);
    const game = useGameStore.getState().gameState;
    useGameStore.setState({
      gameState: {
        ...game,
        phase: 'ROUND_END',
        roundWinner: 0,
        players: game.players.map((p: { hand: object[] }, i: number) => ({
          ...p,
          hand: i === 0 ? [] : p.hand,
        })),
      },
    });
  });
  await page.getByText('Next Round').click();

  await expect(page.getByText('Round 2', { exact: true })).toBeVisible();
  await expect(page.getByText('Pass the device to')).toBeVisible();
  await page.getByRole('button', { name: 'Ready' }).click();
  await expect(page.getByText('Pass the device to')).toBeHidden();
  await expect(page.getByText('Your turn!')).toBeVisible();
});
