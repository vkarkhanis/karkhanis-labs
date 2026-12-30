import { describe, expect, it } from 'vitest';
import type { Card } from '@ki/huedown-engine';
import { CARD_COLORS, INK, PAPER, getCardDesign } from '../src';

const card = (type: string, color: string | null = 'RED', value: number | null = null) =>
  ({ id: 'test', type, color, value }) as Card;

describe('getCardDesign', () => {
  it.each([0, 1, 2, 3, 4, 5, 6, 7, 8, 9])('shows %i in the middle and the corners', (value) => {
    expect(getCardDesign(card('NUMBER', 'RED', value))).toMatchObject({
      label: String(value),
      symbol: String(value),
      isWild: false,
    });
  });

  it.each([
    ['DRAW_TWO', 'RED', '+2', '+2', false],
    ['WILD', null, 'Wild', 'W', true],
    ['WILD_DRAW_FOUR', null, '+4', '+4', true],
    ['DRAW_THREE', 'RED', '+3', '+3', false],
    ['WILD_DRAW_FIVE', null, '+5', '+5', true],
    ['WILD_DRAW_TEN', null, '+10', '+10', true],
  ])('labels %s', (type, color, label, symbol, isWild) => {
    expect(getCardDesign(card(type, color))).toMatchObject({ label, symbol, isWild });
  });

  it('gives a bigger draw card a bigger burst that stays on the card', () => {
    const reach = ['DRAW_THREE', 'WILD_DRAW_FIVE', 'WILD_DRAW_TEN'].map((type) => {
      const points = getCardDesign(card(type)).burst!.match(/-?[\d.]+,-?[\d.]+/g)!;
      return Math.max(...points.map((point) => Math.hypot(...point.split(',').map(Number))));
    });
    expect(reach).toEqual([...reach].sort((a, b) => a - b));
    expect(new Set(reach).size).toBe(3);
    // A card is 100 wide
    expect(reach.at(-1)).toBeLessThan(49);
  });

  it.each(['NUMBER', 'SKIP', 'DRAW_TWO', 'WILD', 'WILD_DRAW_FOUR'])(
    'keeps the diamond on %s',
    (type) => {
      expect(getCardDesign(card(type)).burst).toBeUndefined();
    },
  );

  it.each([
    ['SKIP', 'Skip'],
    ['REVERSE', 'Rev'],
  ])('draws a sign on %s that stays inside the diamond', (type, label) => {
    const design = getCardDesign(card(type));
    expect(design.label).toBe(label);
    if (typeof design.symbol === 'string') throw new Error('expected a drawn sign');
    const { lines, solid = '' } = design.symbol;
    const points = `${lines} ${solid}`.match(/-?[\d.]+,-?[\d.]+/g)!;
    // The diamond's corners are 52 / √2 from the middle of the card.
    for (const point of points) {
      const [x, y] = point.split(',').map(Number);
      expect(Math.abs(x!) + Math.abs(y!)).toBeLessThan(52 / Math.SQRT2);
    }
  });

  it.each(Object.entries(CARD_COLORS))('uses the %s background', (color, background) => {
    const labelColor = color === 'YELLOW' ? INK : PAPER;
    expect(getCardDesign(card('SKIP', color))).toMatchObject({ background, labelColor });
  });

  it('keeps wild cards dark', () => {
    expect(getCardDesign(card('WILD', null))).toMatchObject({ background: INK, labelColor: PAPER });
  });
});
