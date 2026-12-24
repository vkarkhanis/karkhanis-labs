import { test, expect } from '@playwright/test';

test('a player can keep a playable drawn card and pass', async ({ page }) => {
  await page.goto('/lobby');
  await page.getByText('Local MP').click();
  await page.getByText('Start Game').click();
  await expect(page.getByText('Round 1')).toBeVisible();

  // Player 1 has nothing to play, and a playable card is next on the draw pile
  await page.evaluate(async () => {
    const storePath = '/src/store/gameStore.ts';
    const { useGameStore } = await import(storePath);
    const game = useGameStore.getState().gameState;
    const card = (id: string, color: string, value: number) => ({ id, type: 'NUMBER', color, value });
    useGameStore.setState({
      gameState: {
        ...game,
        currentPlayerIndex: 0,
        currentColor: 'RED',
        players: game.players.map((p: object, i: number) =>
          i === 0 ? { ...p, hand: [card('b1', 'BLUE', 1), card('b2', 'BLUE', 2)] } : p,
        ),
        deck: { drawPile: [card('r7', 'RED', 7), card('r8', 'RED', 8)], discardPile: [card('top', 'RED', 5)] },
      },
    });
  });
  const ready = page.getByRole('button', { name: 'Ready' });
  if (await ready.isVisible()) await ready.click();

  const pass = page.getByRole('button', { name: 'Pass', exact: true });
  await expect(pass).toBeHidden();
  await page.getByRole('button', { name: 'Draw pile' }).click();
  await expect(page.getByText('Player 1 — 3 cards')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Draw pile' })).toBeHidden();

  await pass.click();
  await expect(page.getByText('Pass the device to')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Player 2' })).toBeVisible();
});
