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

/** The pass-the-device screen names the next player. */
const expectPassTo = (page: Page, name: string) =>
  expect(page.getByRole('heading', { name, exact: true })).toBeVisible();

test.beforeEach(async ({ page }) => {
  await seedShuffles(page);
});

test.describe('Playing and drawing', () => {
  test('a matching card is played and the computer answers', async ({ page }) => {
    await startVsComputer(page);
    await setGame(page, {
      hands: [
        [card('r9', 'RED', 9), ...blues('h')],
        [card('r3', 'RED', 3), ...blues('a')],
      ],
    });
    await expect(page.getByText('Your turn!')).toBeVisible();

    await clickCard(page, 'RED 9');
    await expect(page.getByText('AI is thinking...')).toBeVisible();
    await expect(page.getByText('Player 1 — 2 cards')).toBeVisible();

    await expect(page.getByText('Your turn!')).toBeVisible();
    await expect(page.getByLabel('RED 3', { exact: true })).toBeVisible();
    await expect(playerRow(page, 'AI Player 1')).toContainText('2cards');
  });

  test('a card that does not match shakes and stays in the hand', async ({ page }) => {
    await startVsComputer(page);
    await setGame(page, { hands: [[card('r9', 'RED', 9), ...blues('h')], blues('a')] });
    // The shake lasts 0.4 seconds, so record it as it happens
    await page.evaluate(() => {
      new MutationObserver(() => {
        if (document.querySelector('.animate-card-shake')) document.body.dataset.shook = 'yes';
      }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'] });
    });

    await clickCard(page, 'BLUE 1');
    await expect(page.locator('body')).toHaveAttribute('data-shook', 'yes');
    await expect(page.locator('.animate-card-shake')).toHaveCount(0);
    await expect(page.getByText('Player 1 — 3 cards')).toBeVisible();
    await expect(page.getByText('Your turn!')).toBeVisible();
  });

  test('drawing a card that cannot be played ends the turn', async ({ page }) => {
    await startLocal(page);
    await setGame(page, { hands: [blues('a'), blues('b')] });
    await page.getByRole('button', { name: 'Draw pile' }).click();
    await expectPassTo(page, 'Player 2');
    await expect(playerRow(page, 'Player 1')).toContainText('3cards');
  });

  test('a drawn card that matches can be played at once', async ({ page }) => {
    await startLocal(page);
    await setGame(page, {
      hands: [blues('a'), blues('b')],
      drawPile: [card('r7', 'RED', 7), card('d', 'GREEN', 1)],
    });
    await page.getByRole('button', { name: 'Draw pile' }).click();
    await clickCard(page, 'RED 7');
    await expectPassTo(page, 'Player 2');
    await expect(playerRow(page, 'Player 1')).toContainText('2cards');
  });

  test('an empty draw pile is refilled from the discard pile', async ({ page }) => {
    await startLocal(page);
    await setGame(page, {
      hands: [blues('a'), blues('b')],
      drawPile: [],
      discardPile: [card('g1', 'GREEN', 1), card('g2', 'GREEN', 2), card('top', 'RED', 5)],
    });
    await page.getByRole('button', { name: 'Draw pile' }).click();
    await expect(playerRow(page, 'Player 1')).toContainText('3cards');
    await expect(page.getByLabel('RED 5', { exact: true })).toBeVisible();
  });
});

test.describe('Action cards with 3 players', () => {
  test.beforeEach(async ({ page }) => {
    await startLocal(page, 3);
  });

  test('Skip misses out the next player', async ({ page }) => {
    await setGame(page, {
      hands: [[card('s', 'RED', 'SKIP'), ...blues('a')], blues('b'), blues('c')],
    });
    await clickCard(page, 'RED Skip');
    await expectPassTo(page, 'Player 3');
  });

  test('Reverse changes the direction', async ({ page }) => {
    await setGame(page, {
      hands: [[card('r', 'RED', 'REVERSE'), ...blues('a')], blues('b'), blues('c')],
    });
    await expect(page.getByText('Clockwise', { exact: true })).toBeVisible();
    await clickCard(page, 'RED Rev');
    await expect(page.getByText('Counter-clockwise')).toBeVisible();
    await expectPassTo(page, 'Player 3');
  });

  test('Draw Two gives the next player 2 cards and misses their turn', async ({ page }) => {
    await setGame(page, {
      hands: [[card('d', 'RED', 'DRAW_TWO'), ...blues('a')], blues('b'), blues('c')],
    });
    await clickCard(page, 'RED +2');
    await expect(playerRow(page, 'Player 2')).toContainText('4cards');
    await expectPassTo(page, 'Player 3');
  });
});

test.describe('Wild cards', () => {
  const colors = { Red: 'RED', Yellow: 'YELLOW', Green: 'GREEN', Blue: 'BLUE' };

  for (const [label, color] of Object.entries(colors)) {
    test(`a Wild can make the colour ${label}`, async ({ page }) => {
      await startLocal(page);
      await setGame(page, {
        hands: [
          [card('w', null, 'WILD'), ...blues('a')],
          [card('n9', color, 9), card('n8', color, 8), card('n7', color, 7)],
        ],
      });
      await clickCard(page, 'Wild Wild');
      await page.getByRole('button', { name: label, exact: true }).click();
      await expect(page.getByText('Choose a Color')).toBeHidden();
      await page.getByRole('button', { name: 'Ready' }).click();

      // Player 2 can now play that colour
      await clickCard(page, `${color} 9`);
      await expectPassTo(page, 'Player 1');
      await expect(playerRow(page, 'Player 2')).toContainText('2cards');
    });
  }

  test('cancelling the colour choice keeps the card and the turn', async ({ page }) => {
    await startLocal(page);
    await setGame(page, { hands: [[card('w', null, 'WILD'), ...blues('a')], blues('b')] });
    await clickCard(page, 'Wild Wild');
    await page.getByRole('button', { name: 'Cancel' }).click();
    await expect(page.getByText('Choose a Color')).toBeHidden();
    await expect(page.getByText('Player 1 — 3 cards')).toBeVisible();
  });

  test('a Wild Draw Four gives 4 cards and misses a turn', async ({ page }) => {
    await startLocal(page, 3);
    await setGame(page, {
      hands: [[card('w4', null, 'WILD_DRAW_FOUR'), ...blues('a')], blues('b'), blues('c')],
    });
    await clickCard(page, 'Wild +4');
    await page.getByRole('button', { name: 'Green', exact: true }).click();
    await expect(playerRow(page, 'Player 2')).toContainText('6cards');
    await expectPassTo(page, 'Player 3');
  });

  test('a Wild Draw Four is refused while a card of the current colour is held', async ({
    page,
  }) => {
    await startLocal(page);
    await setGame(page, {
      hands: [[card('w4', null, 'WILD_DRAW_FOUR'), card('r9', 'RED', 9)], blues('b')],
    });
    await clickCard(page, 'Wild +4');
    await expect(page.getByText('Choose a Color')).toBeHidden();
    await expect(page.getByText('Player 1 — 2 cards')).toBeVisible();
  });
});

test.describe('Calling Huedown', () => {
  const button = { name: 'Call Huedown' } as const;

  test('pressing the button in time avoids the penalty', async ({ page }) => {
    await startVsComputer(page);
    await setGame(page, {
      hands: [
        [card('r9', 'RED', 9), card('h1', 'BLUE', 1)],
        [card('r3', 'RED', 3), ...blues('a')],
      ],
    });
    await clickCard(page, 'RED 9');
    await expect(page.getByRole('button', button)).toContainText('4s');
    await page.getByRole('button', button).click();
    await expect(page.getByRole('button', button)).toBeHidden();
    await expect(page.getByText('Huedown!').first()).toBeVisible();

    await expect(page.getByText('Your turn!')).toBeVisible();
    await expect(page.getByText('Player 1 — 1 card', { exact: true })).toBeVisible();
    await expect(playerRow(page, 'Player 1')).toContainText('Last card!');
  });

  test('missing the countdown costs 2 cards', async ({ page }) => {
    await startVsComputer(page);
    await setGame(page, {
      hands: [
        [card('r9', 'RED', 9), card('h1', 'BLUE', 1)],
        [card('r3', 'RED', 3), ...blues('a')],
      ],
    });
    await clickCard(page, 'RED 9');
    await expect(page.getByRole('button', button)).toBeVisible();
    await expect(page.getByText('Forgot to call Huedown! Draw 2 cards!').first()).toBeVisible({
      timeout: 6000,
    });
    await expect(page.getByRole('button', button)).toBeHidden();
    await expect(page.getByText('Player 1 — 3 cards')).toBeVisible();
    await expect(page.getByText('Your turn!')).toBeVisible();
  });

  test('the computer calls it by itself', async ({ page }) => {
    await startVsComputer(page);
    await setGame(page, {
      hands: [
        [card('r9', 'RED', 9), ...blues('h')],
        [card('r3', 'RED', 3), card('a1', 'BLUE', 1)],
      ],
    });
    await clickCard(page, 'RED 9');
    await expect(page.getByText('AI Player 1 calls Huedown!').first()).toBeVisible();
    await expect(page.getByRole('button', button)).toBeHidden();
    await expect(playerRow(page, 'AI Player 1')).toContainText('Last card!');
  });
});

test('the pass-the-device screen covers the hand until the next player is ready', async ({
  page,
}) => {
  await startLocal(page);
  await setGame(page, {
    hands: [
      [card('r9', 'RED', 9), ...blues('a')],
      [card('r2', 'RED', 2), ...blues('b')],
    ],
  });
  await clickCard(page, 'RED 9');
  await expect(page.getByText('Pass the device to')).toBeVisible();
  await expect(page.getByText('Make sure only Player 2 can see the screen')).toBeVisible();
  // The cover takes every click, so the hand below cannot be used yet
  const covered = await page.getByRole('button', { name: 'RED 2', exact: true }).evaluate((el) => {
    const box = el.getBoundingClientRect();
    return !el.contains(document.elementFromPoint(box.x + 12, box.y + 60));
  });
  expect(covered).toBe(true);

  await page.getByRole('button', { name: 'Ready' }).click();
  await expect(page.getByText('Pass the device to')).toBeHidden();
  await clickCard(page, 'RED 2');
  await expectPassTo(page, 'Player 1');
});
