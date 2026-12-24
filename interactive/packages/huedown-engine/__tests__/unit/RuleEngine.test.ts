import { describe, it, expect } from 'vitest';
import {
  canPlayCard,
  getPlayableCards,
  wasWildDrawFourLegal,
  isValidFirstDiscard,
} from '../../src/core/RuleEngine';
import { Card, CardColor, CardType } from '../../src/models/Card';

// ---- Helpers ----

function makeNumberCard(color: CardColor, value: number, id?: string): Card {
  return { id: id ?? `${color}-${value}`, type: CardType.Number, color, value };
}

function makeActionCard(type: CardType.Skip | CardType.Reverse | CardType.DrawTwo, color: CardColor, id?: string): Card {
  return { id: id ?? `${color}-${type}`, type, color, value: null };
}

function makeWild(id?: string): Card {
  return { id: id ?? 'wild-1', type: CardType.Wild, color: null, value: null };
}

function makeWildDrawFour(id?: string): Card {
  return { id: id ?? 'wd4-1', type: CardType.WildDrawFour, color: null, value: null };
}

// ---- canPlayCard ----

describe('RuleEngine — canPlayCard', () => {
  const topRed5 = makeNumberCard(CardColor.Red, 5);

  describe('color matching', () => {
    it('allows a card with matching color', () => {
      const card = makeNumberCard(CardColor.Red, 3);
      expect(canPlayCard(card, topRed5, CardColor.Red)).toBe(true);
    });

    it('rejects a card with different color and number', () => {
      const card = makeNumberCard(CardColor.Blue, 3);
      expect(canPlayCard(card, topRed5, CardColor.Red)).toBe(false);
    });

    it('matches against currentColor (after Wild), not card color', () => {
      const topWild = makeWild();
      const card = makeNumberCard(CardColor.Green, 2);
      // Current color is Green (chosen after Wild)
      expect(canPlayCard(card, topWild, CardColor.Green)).toBe(true);
    });

    it('rejects if color doesn\'t match currentColor after Wild', () => {
      const topWild = makeWild();
      const card = makeNumberCard(CardColor.Green, 2);
      expect(canPlayCard(card, topWild, CardColor.Blue)).toBe(false);
    });
  });

  describe('number matching', () => {
    it('allows a card with matching number, different color', () => {
      const card = makeNumberCard(CardColor.Blue, 5);
      expect(canPlayCard(card, topRed5, CardColor.Red)).toBe(true);
    });

    it('does not match number between number and action cards', () => {
      const topSkip = makeActionCard(CardType.Skip, CardColor.Red);
      const card = makeNumberCard(CardColor.Blue, 5);
      expect(canPlayCard(card, topSkip, CardColor.Red)).toBe(false);
    });
  });

  describe('symbol/type matching', () => {
    it('allows Skip on Skip (different color)', () => {
      const topSkip = makeActionCard(CardType.Skip, CardColor.Red);
      const card = makeActionCard(CardType.Skip, CardColor.Blue);
      expect(canPlayCard(card, topSkip, CardColor.Red)).toBe(true);
    });

    it('allows Reverse on Reverse (different color)', () => {
      const topReverse = makeActionCard(CardType.Reverse, CardColor.Green);
      const card = makeActionCard(CardType.Reverse, CardColor.Yellow);
      expect(canPlayCard(card, topReverse, CardColor.Green)).toBe(true);
    });

    it('allows DrawTwo on DrawTwo (different color)', () => {
      const topDraw2 = makeActionCard(CardType.DrawTwo, CardColor.Blue);
      const card = makeActionCard(CardType.DrawTwo, CardColor.Red);
      expect(canPlayCard(card, topDraw2, CardColor.Blue)).toBe(true);
    });

    it('rejects Skip on Reverse (different type)', () => {
      const topReverse = makeActionCard(CardType.Reverse, CardColor.Red);
      const card = makeActionCard(CardType.Skip, CardColor.Blue);
      expect(canPlayCard(card, topReverse, CardColor.Red)).toBe(false);
    });
  });

  describe('wild cards', () => {
    it('Wild can always be played', () => {
      const wild = makeWild();
      expect(canPlayCard(wild, topRed5, CardColor.Red)).toBe(true);
    });

    it('Wild can be played on any top card', () => {
      const wild = makeWild();
      const topSkip = makeActionCard(CardType.Skip, CardColor.Blue);
      expect(canPlayCard(wild, topSkip, CardColor.Blue)).toBe(true);
    });
  });

  describe('Wild Draw Four legality', () => {
    it('WD4 allowed when player has no cards matching current color', () => {
      const wd4 = makeWildDrawFour('wd4-test');
      const hand = [
        wd4,
        makeNumberCard(CardColor.Blue, 3),
        makeNumberCard(CardColor.Green, 7),
      ];
      // Current color is Red — no Red cards in hand
      expect(canPlayCard(wd4, topRed5, CardColor.Red, hand)).toBe(true);
    });

    it('WD4 NOT allowed when player has cards matching current color', () => {
      const wd4 = makeWildDrawFour('wd4-test');
      const hand = [
        wd4,
        makeNumberCard(CardColor.Red, 3), // Has a Red card!
        makeNumberCard(CardColor.Green, 7),
      ];
      expect(canPlayCard(wd4, topRed5, CardColor.Red, hand)).toBe(false);
    });

    it('WD4 allowed when no hand is provided (default permissive)', () => {
      const wd4 = makeWildDrawFour();
      expect(canPlayCard(wd4, topRed5, CardColor.Red)).toBe(true);
    });

    it('WD4 excludes itself from the color check', () => {
      const wd4 = makeWildDrawFour('wd4-test');
      const hand = [wd4]; // Only the WD4 itself
      expect(canPlayCard(wd4, topRed5, CardColor.Red, hand)).toBe(true);
    });
  });

  describe('action cards by color', () => {
    it('allows Skip with matching color', () => {
      const topSkip = makeActionCard(CardType.Skip, CardColor.Red);
      const card = makeNumberCard(CardColor.Red, 8);
      expect(canPlayCard(card, topSkip, CardColor.Red)).toBe(true);
    });

    it('allows action card on number card of same color', () => {
      const card = makeActionCard(CardType.Reverse, CardColor.Red);
      expect(canPlayCard(card, topRed5, CardColor.Red)).toBe(true);
    });
  });
});

// ---- getPlayableCards ----

describe('RuleEngine — getPlayableCards', () => {
  it('returns only playable cards from hand', () => {
    const top = makeNumberCard(CardColor.Red, 5);
    const hand = [
      makeNumberCard(CardColor.Red, 3, 'r3'),     // playable (color match)
      makeNumberCard(CardColor.Blue, 5, 'b5'),     // playable (number match)
      makeNumberCard(CardColor.Green, 7, 'g7'),    // NOT playable
      makeWild('w1'),                                // playable (always)
    ];
    const playable = getPlayableCards(hand, top, CardColor.Red);
    expect(playable.map((c) => c.id)).toEqual(['r3', 'b5', 'w1']);
  });

  it('returns empty array when nothing is playable', () => {
    const top = makeNumberCard(CardColor.Red, 5);
    const hand = [
      makeNumberCard(CardColor.Blue, 3, 'b3'),
      makeNumberCard(CardColor.Green, 7, 'g7'),
    ];
    const playable = getPlayableCards(hand, top, CardColor.Red);
    expect(playable).toEqual([]);
  });

  it('returns all cards when all are playable', () => {
    const top = makeNumberCard(CardColor.Red, 5);
    const hand = [
      makeNumberCard(CardColor.Red, 1, 'r1'),
      makeNumberCard(CardColor.Red, 9, 'r9'),
    ];
    const playable = getPlayableCards(hand, top, CardColor.Red);
    expect(playable).toHaveLength(2);
  });
});

// ---- wasWildDrawFourLegal ----

describe('RuleEngine — wasWildDrawFourLegal', () => {
  it('returns true when player had no matching color cards', () => {
    const hand = [
      makeWildDrawFour('wd4-1'),
      makeNumberCard(CardColor.Blue, 3),
    ];
    expect(wasWildDrawFourLegal(hand, CardColor.Red, 'wd4-1')).toBe(true);
  });

  it('returns false when player had matching color cards', () => {
    const hand = [
      makeWildDrawFour('wd4-1'),
      makeNumberCard(CardColor.Red, 3),
    ];
    expect(wasWildDrawFourLegal(hand, CardColor.Red, 'wd4-1')).toBe(false);
  });

  it('returns true when current color is null', () => {
    const hand = [
      makeWildDrawFour('wd4-1'),
      makeNumberCard(CardColor.Red, 3),
    ];
    expect(wasWildDrawFourLegal(hand, null, 'wd4-1')).toBe(true);
  });
});

// ---- isValidFirstDiscard ----

describe('RuleEngine — isValidFirstDiscard', () => {
  it('number card is valid', () => {
    expect(isValidFirstDiscard(makeNumberCard(CardColor.Red, 5))).toBe(true);
  });

  it('Skip is valid', () => {
    expect(isValidFirstDiscard(makeActionCard(CardType.Skip, CardColor.Blue))).toBe(true);
  });

  it('Reverse is valid', () => {
    expect(isValidFirstDiscard(makeActionCard(CardType.Reverse, CardColor.Green))).toBe(true);
  });

  it('DrawTwo is valid', () => {
    expect(isValidFirstDiscard(makeActionCard(CardType.DrawTwo, CardColor.Yellow))).toBe(true);
  });

  it('Wild is NOT valid', () => {
    expect(isValidFirstDiscard(makeWild())).toBe(false);
  });

  it('Wild Draw Four is NOT valid', () => {
    expect(isValidFirstDiscard(makeWildDrawFour())).toBe(false);
  });
});
