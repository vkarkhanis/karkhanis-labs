import { expect, type Locator, type Page } from '@playwright/test';

export interface TestCard {
  id: string;
  type: string;
  color: string | null;
  value: number | null;
}

/** `face` is a number for number cards, or the action card type. */
export function card(id: string, color: string | null, face: number | string): TestCard {
  return typeof face === 'number'
    ? { id, type: 'NUMBER', color, value: face }
    : { id, type: face, color, value: null };
}

/** Two cards that cannot be played on the red 5 that `setGame` puts on the discard pile. */
export const blues = (prefix: string) => [
  card(`${prefix}1`, 'BLUE', 1),
  card(`${prefix}2`, 'BLUE', 2),
];

/**
 * Makes every shuffle repeatable. Seed 1 deals a number card first in a two-player game, so no
 * computer turn is already waiting when a test sets up its own hands.
 */
export async function seedShuffles(page: Page, seed = 1): Promise<void> {
  await page.addInitScript((start) => {
    let a = start;
    Math.random = () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }, seed);
}

/** The + and - buttons beside the number of computer opponents. */
export function opponentButtons(page: Page): { fewer: Locator; more: Locator } {
  const buttons = page.getByText('AI Opponents').locator('..').getByRole('button');
  return { fewer: buttons.nth(0), more: buttons.nth(1) };
}

export async function startVsComputer(page: Page, opponents = 1): Promise<void> {
  await page.goto('/lobby');
  const { more } = opponentButtons(page);
  for (let i = 1; i < opponents; i++) await more.click();
  await page.getByText('Start Game').click();
  await expect(page.getByText('Round 1', { exact: true })).toBeVisible();
}

export async function startLocal(page: Page, players = 2): Promise<void> {
  await page.goto('/lobby');
  await page.getByText('Local MP').click();
  for (let i = 2; i < players; i++) await page.getByText('Add player').click();
  await page.getByText('Start Game').click();
  await expect(page.getByText('Round 1', { exact: true })).toBeVisible();
}

interface TestGame {
  /** One hand per player. Player 1 acts first. */
  hands: TestCard[][];
  drawPile?: TestCard[];
  discardPile?: TestCard[];
  scores?: Record<string, number>;
}

/** Replaces the cards of the running game: red 5 on the discard pile, player 1 to act. */
export async function setGame(page: Page, game: TestGame): Promise<void> {
  await page.evaluate(
    async ({ hands, drawPile, discardPile, scores }) => {
      const storePath = '/src/store/gameStore.ts';
      const { useGameStore } = await import(storePath);
      const current = useGameStore.getState().gameState;
      useGameStore.setState({
        aiThinking: false,
        hasDrawn: false,
        gameState: {
          ...current,
          currentPlayerIndex: 0,
          direction: 'CLOCKWISE',
          currentColor: 'RED',
          players: current.players.map((p: object, i: number) => ({ ...p, hand: hands[i] })),
          deck: { drawPile, discardPile },
          scores: { ...current.scores, ...scores },
        },
      });
    },
    {
      drawPile: [
        card('d1', 'GREEN', 1),
        card('d2', 'GREEN', 2),
        card('d3', 'GREEN', 3),
        card('d4', 'GREEN', 4),
        card('d5', 'GREEN', 6),
      ],
      discardPile: [card('top', 'RED', 5)],
      scores: {},
      ...game,
    },
  );
  // Changing the player to act can bring up the pass-the-device screen
  const ready = page.getByRole('button', { name: 'Ready' });
  if (await ready.isVisible()) await ready.click();
}

/** Clicks a card in the hand at a point where it shows, as cards tilt and overlap. */
export async function clickVisiblePart(cardInHand: Locator): Promise<void> {
  const handle = await cardInHand.elementHandle();
  await handle!.waitForElementState('stable');
  const position = await handle!.evaluate((el) => {
    const box = el.getBoundingClientRect();
    for (let y = box.height / 2; y > 0; y -= 10) {
      for (let x = 4; x < box.width; x += 4) {
        if (el.contains(document.elementFromPoint(box.x + x, box.y + y))) return { x: x + 3, y };
      }
    }
    return null;
  });
  if (!position) throw new Error('The card is completely covered');
  await cardInHand.click({ position });
}

export async function clickCard(page: Page, label: string): Promise<void> {
  await clickVisiblePart(page.getByRole('button', { name: label, exact: true }));
}

/** One row of the player list, which holds the score and the number of cards. */
export function playerRow(page: Page, name: string): Locator {
  return page
    .getByRole('heading', { name: 'Players' })
    .locator('xpath=following-sibling::div')
    .filter({
      has: page.getByText(name, { exact: true }),
    });
}
