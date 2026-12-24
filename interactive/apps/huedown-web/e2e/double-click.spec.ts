import { test, expect, type Page } from '@playwright/test';

interface TestCard {
  id: string;
  type: string;
  color: string | null;
  value: number | null;
}

const card = (id: string, color: string | null, face: number | string): TestCard =>
  typeof face === 'number'
    ? { id, type: 'NUMBER', color, value: face }
    : { id, type: face, color, value: null };

const blues = (prefix: string) => [card(`${prefix}1`, 'BLUE', 1), card(`${prefix}2`, 'BLUE', 2)];

/** Starts a two-player game with known hands: red 5 on the discard pile, player 1 to act. */
async function startGame(page: Page, mode: 'vs AI' | 'Local MP', hands: TestCard[][]) {
  await page.goto('/lobby');
  await page.getByText(mode).click();
  await page.getByText('Start Game').click();
  await expect(page.getByText('Round 1')).toBeVisible();
  // The first discard can hand the opening turn to the computer; let it finish
  await expect(page.getByText('Your turn!')).toBeVisible();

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
      drawPile: [1, 2, 3, 4, 5, 6, 7, 8].map((n) => card(`g${n}`, 'GREEN', n)),
      top: card('top', 'RED', 5),
    },
  );
  // The dealt cards animate out first, and one could match a card under test
  const cards = page.getByRole('button', { name: /^(RED|YELLOW|GREEN|BLUE|Wild) / });
  await expect(cards).toHaveCount(hands[0]!.length);
  const ready = page.getByRole('button', { name: 'Ready' });
  if (await ready.isVisible()) await ready.click();
}

/** Card ids in each player's hand. */
const hands = (page: Page): Promise<string[][]> =>
  page.evaluate(async () => {
    const storePath = '/src/store/gameStore.ts';
    const { useGameStore } = await import(storePath);
    return useGameStore
      .getState()
      .gameState.players.map((p: { hand: { id: string }[] }) => p.hand.map((c) => c.id));
  });

test("double-clicking a card does not play the computer player's card", async ({ page }) => {
  await startGame(page, 'vs AI', [
    [card('r9', 'RED', 9), ...blues('a')],
    [card('r3', 'RED', 3), card('r4', 'RED', 4), ...blues('b')],
  ]);

  await page.getByRole('button', { name: 'RED 9' }).dblclick({ position: { x: 10, y: 60 } });

  expect(await hands(page)).toEqual([
    ['a1', 'a2'],
    ['r3', 'r4', 'b1', 'b2'],
  ]);
});

test('double-clicking a Skip does not play the card that slides under the pointer', async ({
  page,
}) => {
  await startGame(page, 'Local MP', [
    [...blues('a'), card('a3', 'BLUE', 3), card('r8', 'RED', 8), card('skip', 'RED', 'SKIP')],
    blues('b'),
  ]);

  // A human-speed double-click: by the second click the red 8 is under the pointer
  await page.getByRole('button', { name: 'RED Skip' }).hover({ position: { x: 10, y: 60 } });
  await page.mouse.down({ clickCount: 1 });
  await page.mouse.up({ clickCount: 1 });
  await page.waitForTimeout(120);
  await page.mouse.down({ clickCount: 2 });
  await page.mouse.up({ clickCount: 2 });

  expect(await hands(page)).toEqual([
    ['a1', 'a2', 'a3', 'r8'],
    ['b1', 'b2'],
  ]);
});

test('double-clicking the draw pile draws one card', async ({ page }) => {
  await startGame(page, 'Local MP', [blues('a'), blues('b')]);

  await page.getByRole('button', { name: 'Draw pile' }).dblclick();

  expect(await hands(page)).toEqual([
    ['a1', 'a2', 'g1'],
    ['b1', 'b2'],
  ]);
});

test('double-clicking a wild card and then a colour plays only the wild card', async ({ page }) => {
  await startGame(page, 'Local MP', [[card('wild', null, 'WILD'), ...blues('a')], blues('b')]);

  await page.getByRole('button', { name: 'Wild Wild' }).dblclick({ position: { x: 10, y: 60 } });
  await expect(page.getByText('Choose a Color')).toBeVisible();

  // The draw pile is right behind the Yellow button
  await page.getByRole('button', { name: 'Yellow' }).dblclick();

  await expect(page.getByText('Choose a Color')).toBeHidden();
  expect(await hands(page)).toEqual([
    ['a1', 'a2'],
    ['b1', 'b2'],
  ]);
});
