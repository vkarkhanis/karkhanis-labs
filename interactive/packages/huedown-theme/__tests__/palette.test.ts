import { describe, expect, it } from 'vitest';
import { BOARD_COLORS, CARD_COLORS, HUE_ORDER, INK, PAPER } from '../src';

describe('Huedown palette', () => {
  it('uses each card colour once in the hue order', () => {
    expect([...HUE_ORDER].sort()).toEqual(Object.values(CARD_COLORS).sort());
  });

  it('holds only full hex colours, which both web and mobile accept', () => {
    const all = [...Object.values(CARD_COLORS), ...Object.values(BOARD_COLORS), INK, PAPER];
    for (const color of all) expect(color).toMatch(/^#[0-9A-F]{6}$/);
  });
});
