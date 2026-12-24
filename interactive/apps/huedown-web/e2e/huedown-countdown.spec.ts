import { test, expect, type Page } from '@playwright/test';

const card = (id: string, color: string, face: number | string) =>
  typeof face === 'number'
    ? { id, type: 'NUMBER', color, value: face }
    : { id, type: face, color, value: null };

type TestCard = ReturnType<typeof card>;

/** Starts a two-player local game with known hands: red 5 on the discard pile, player 1 to act. */
async function startGame(page: Page, hands: TestCard[][]) {
  await page.goto('/lobby');
  await page.getByText('Local MP').click();
  await page.getByText('Start Game').click();
  await expect(page.getByText('Round 1')).toBeVisible();

  await page.evaluate(
    async ({ hands, drawPile, top }) => {
      const storePath = '/src/store/gameStore.ts';
      const { useGameStore } = await import(storePath);
      const game = useGameStore.getState().gameState;
      useGameStore.setState({
        gameState: {
          ...game,
          currentPlayerIndex: 0,
          direction: 'CLOCKWISE',
          currentColor: 'RED',
          players: game.players.map((p: object, i: number) => ({ ...p, hand: hands[i] })),
          deck: { drawPile, discardPile: [top] },
        },
      });
    },
    {
      hands,
      drawPile: [1, 2, 3, 4, 6].map((n) => card(`g${n}`, 'GREEN', n)),
      top: card('top', 'RED', 5),
    },
  );
  // The dealt cards animate out first, and one could match a card under test
  await expect(page.getByRole('button', { name: /^(RED|YELLOW|GREEN|BLUE|Wild) / })).toHaveCount(
    hands[0]!.length,
  );
  const ready = page.getByRole('button', { name: 'Ready' });
  if (await ready.isVisible()) await ready.click();
}

const play = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true }).click({ position: { x: 10, y: 60 } });

const huedown = (page: Page) => page.getByRole('button', { name: 'Call Huedown' });

test('the next player moving first costs the player who forgot Huedown 2 cards', async ({
  page,
}) => {
  await startGame(page, [
    [card('a9', 'RED', 9), card('a1', 'BLUE', 1)],
    [card('b3', 'RED', 3), card('b1', 'BLUE', 1), card('b2', 'BLUE', 2)],
  ]);
  await play(page, 'RED 9');
  await expect(huedown(page)).toBeVisible();

  // Taking the device is not a move
  await page.getByRole('button', { name: 'Ready' }).click();
  await expect(huedown(page)).toBeVisible();

  await play(page, 'RED 3');
  await expect(
    page.getByText('Player 1 did not call Huedown and draws 2 cards!').first(),
  ).toBeVisible();
  await expect(huedown(page)).toBeHidden();
  await expect(page.getByText('Player 1 — 3 cards')).toBeVisible();
});

test('a second countdown runs for its full time', async ({ page }) => {
  await startGame(page, [
    [card('a9', 'RED', 9), card('a1', 'BLUE', 1)],
    [card('b3', 'RED', 3), card('b1', 'BLUE', 1)],
  ]);
  await play(page, 'RED 9');
  await page.getByRole('button', { name: 'Ready' }).click();
  await page.waitForTimeout(1000);
  await play(page, 'RED 3');

  // The first countdown would have ended by now
  await page.waitForTimeout(3300);
  await expect(huedown(page)).toBeVisible();
  await expect(page.getByText('Forgot to call Huedown! Draw 2 cards!').first()).toBeVisible();
  await expect(huedown(page)).toBeHidden();
});

test('a Skip does not let a player go out without calling Huedown', async ({ page }) => {
  await startGame(page, [
    [card('skip', 'RED', 'SKIP'), card('a9', 'RED', 9)],
    [card('b1', 'BLUE', 1), card('b2', 'BLUE', 2)],
  ]);
  await play(page, 'RED Skip');
  await expect(page.getByText('Player 1 — 1 card', { exact: true })).toBeVisible();
  await play(page, 'RED 9');

  await expect(huedown(page)).toBeHidden();
  await expect(page.getByRole('heading', { name: 'Player 2' })).toBeVisible();
  // The score screen would open after 1.5 seconds
  await page.waitForTimeout(2000);
  await expect(page.getByText('Round 1 Complete')).toBeHidden();
  await expect(page.getByText('Pass the device to')).toBeVisible();
});
