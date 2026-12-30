import { describe, it, expect } from 'vitest';
import {
  getNextPlayerIndex,
  reverseDirection,
  resolveAction,
  resolveFirstDiscardAction,
} from '../../src/core/ActionResolver';
import { Card, CardColor, CardType } from '../../src/models/Card';
import { Player, createPlayer, addCardsToHand } from '../../src/models/Player';
import { DeckState } from '../../src/models/Deck';
import { PlayDirection } from '../../src/models/GameState';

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

function makePlayers(count: number): Player[] {
  return Array.from({ length: count }, (_, i) => createPlayer(`p${i}`, `Player ${i}`));
}

function makeDeckWithCards(drawCards: Card[]): DeckState {
  return {
    drawPile: drawCards,
    discardPile: [makeNumberCard(CardColor.Red, 5, 'discard-top')],
  };
}

// ---- getNextPlayerIndex ----

describe('ActionResolver — getNextPlayerIndex', () => {
  it('advances clockwise', () => {
    expect(getNextPlayerIndex(0, PlayDirection.Clockwise, 4)).toBe(1);
    expect(getNextPlayerIndex(3, PlayDirection.Clockwise, 4)).toBe(0);
  });

  it('advances counter-clockwise', () => {
    expect(getNextPlayerIndex(0, PlayDirection.CounterClockwise, 4)).toBe(3);
    expect(getNextPlayerIndex(1, PlayDirection.CounterClockwise, 4)).toBe(0);
  });

  it('works with 2 players', () => {
    expect(getNextPlayerIndex(0, PlayDirection.Clockwise, 2)).toBe(1);
    expect(getNextPlayerIndex(1, PlayDirection.Clockwise, 2)).toBe(0);
  });
});

// ---- reverseDirection ----

describe('ActionResolver — reverseDirection', () => {
  it('Clockwise → CounterClockwise', () => {
    expect(reverseDirection(PlayDirection.Clockwise)).toBe(PlayDirection.CounterClockwise);
  });

  it('CounterClockwise → Clockwise', () => {
    expect(reverseDirection(PlayDirection.CounterClockwise)).toBe(PlayDirection.Clockwise);
  });
});

// ---- resolveAction — Number card ----

describe('ActionResolver — resolveAction (Number)', () => {
  it('advances to next player, no skip, no draw', () => {
    const card = makeNumberCard(CardColor.Red, 5);
    const players = makePlayers(4);
    const deck = makeDeckWithCards([]);
    const result = resolveAction(card, 0, players, deck, PlayDirection.Clockwise);

    expect(result.nextPlayerIndex).toBe(1);
    expect(result.skipNextPlayer).toBe(false);
    expect(result.cardsDrawn).toBe(0);
    expect(result.direction).toBe(PlayDirection.Clockwise);
  });
});

// ---- resolveAction — Skip ----

describe('ActionResolver — resolveAction (Skip)', () => {
  it('skips the next player', () => {
    const card = makeActionCard(CardType.Skip, CardColor.Red);
    const players = makePlayers(4);
    const deck = makeDeckWithCards([]);
    const result = resolveAction(card, 0, players, deck, PlayDirection.Clockwise);

    expect(result.nextPlayerIndex).toBe(2); // Player 1 is skipped
    expect(result.skipNextPlayer).toBe(true);
    expect(result.cardsDrawn).toBe(0);
  });

  it('wraps around correctly', () => {
    const card = makeActionCard(CardType.Skip, CardColor.Red);
    const players = makePlayers(3);
    const deck = makeDeckWithCards([]);
    const result = resolveAction(card, 2, players, deck, PlayDirection.Clockwise);

    expect(result.nextPlayerIndex).toBe(1); // Player 0 is skipped
  });
});

// ---- resolveAction — Reverse ----

describe('ActionResolver — resolveAction (Reverse)', () => {
  it('reverses direction with 3+ players', () => {
    const card = makeActionCard(CardType.Reverse, CardColor.Blue);
    const players = makePlayers(4);
    const deck = makeDeckWithCards([]);
    const result = resolveAction(card, 1, players, deck, PlayDirection.Clockwise);

    expect(result.direction).toBe(PlayDirection.CounterClockwise);
    expect(result.nextPlayerIndex).toBe(0); // After reversal, next player is 0
    expect(result.skipNextPlayer).toBe(false);
  });

  it('acts as Skip in 2-player game', () => {
    const card = makeActionCard(CardType.Reverse, CardColor.Blue);
    const players = makePlayers(2);
    const deck = makeDeckWithCards([]);
    const result = resolveAction(card, 0, players, deck, PlayDirection.Clockwise);

    expect(result.direction).toBe(PlayDirection.CounterClockwise);
    expect(result.skipNextPlayer).toBe(true);
    // In 2-player with reverse-as-skip, current player (0) effectively plays again
    expect(result.nextPlayerIndex).toBe(0);
  });
});

// ---- resolveAction — Draw Two ----

describe('ActionResolver — resolveAction (DrawTwo)', () => {
  it('next player draws 2 cards and is skipped', () => {
    const card = makeActionCard(CardType.DrawTwo, CardColor.Green);
    const players = makePlayers(3);
    const drawCards = [
      makeNumberCard(CardColor.Red, 1, 'draw-1'),
      makeNumberCard(CardColor.Blue, 2, 'draw-2'),
      makeNumberCard(CardColor.Green, 3, 'draw-3'),
    ];
    const deck = makeDeckWithCards(drawCards);
    const result = resolveAction(card, 0, players, deck, PlayDirection.Clockwise);

    // Player 1 draws 2, player 2 is next
    expect(result.nextPlayerIndex).toBe(2);
    expect(result.skipNextPlayer).toBe(true);
    expect(result.cardsDrawn).toBe(2);
    expect(result.players[1]!.hand).toHaveLength(2);
    expect(result.deck.drawPile).toHaveLength(1); // 3 - 2 = 1
  });

  it('handles partial draw when deck runs low', () => {
    const card = makeActionCard(CardType.DrawTwo, CardColor.Green);
    const players = makePlayers(3);
    const drawCards = [makeNumberCard(CardColor.Red, 1, 'draw-1')]; // Only 1 card available
    const deck = makeDeckWithCards(drawCards);
    const result = resolveAction(card, 0, players, deck, PlayDirection.Clockwise);

    expect(result.cardsDrawn).toBe(1); // Could only draw 1
    expect(result.players[1]!.hand).toHaveLength(1);
  });
});

// ---- resolveAction — Wild ----

describe('ActionResolver — resolveAction (Wild)', () => {
  it('advances to next player, no skip, no draw', () => {
    const card = makeWild();
    const players = makePlayers(4);
    const deck = makeDeckWithCards([]);
    const result = resolveAction(card, 2, players, deck, PlayDirection.Clockwise);

    expect(result.nextPlayerIndex).toBe(3);
    expect(result.skipNextPlayer).toBe(false);
    expect(result.cardsDrawn).toBe(0);
  });
});

// ---- resolveAction — Wild Draw Four ----

describe('ActionResolver — resolveAction (WildDrawFour)', () => {
  it('next player draws 4 cards and is skipped', () => {
    const card = makeWildDrawFour();
    const players = makePlayers(3);
    const drawCards = [
      makeNumberCard(CardColor.Red, 1, 'd1'),
      makeNumberCard(CardColor.Blue, 2, 'd2'),
      makeNumberCard(CardColor.Green, 3, 'd3'),
      makeNumberCard(CardColor.Yellow, 4, 'd4'),
      makeNumberCard(CardColor.Red, 5, 'd5'),
    ];
    const deck = makeDeckWithCards(drawCards);
    const result = resolveAction(card, 0, players, deck, PlayDirection.Clockwise);

    expect(result.nextPlayerIndex).toBe(2);
    expect(result.skipNextPlayer).toBe(true);
    expect(result.cardsDrawn).toBe(4);
    expect(result.players[1]!.hand).toHaveLength(4);
    expect(result.deck.drawPile).toHaveLength(1);
  });
});

// ---- resolveFirstDiscardAction ----

describe('ActionResolver — resolveFirstDiscardAction', () => {
  it('number card: player 0 goes first, no effects', () => {
    const card = makeNumberCard(CardColor.Red, 5);
    const players = makePlayers(4);
    const deck = makeDeckWithCards([]);
    const result = resolveFirstDiscardAction(card, players, deck, PlayDirection.Clockwise);

    expect(result.nextPlayerIndex).toBe(0);
    expect(result.skipNextPlayer).toBe(false);
    expect(result.cardsDrawn).toBe(0);
  });

  it('Skip: player 0 is skipped, player 1 goes first', () => {
    const card = makeActionCard(CardType.Skip, CardColor.Red);
    const players = makePlayers(4);
    const deck = makeDeckWithCards([]);
    const result = resolveFirstDiscardAction(card, players, deck, PlayDirection.Clockwise);

    expect(result.nextPlayerIndex).toBe(1);
    expect(result.skipNextPlayer).toBe(true);
  });

  it('Reverse (3+ players): direction reverses, last player goes first', () => {
    const card = makeActionCard(CardType.Reverse, CardColor.Blue);
    const players = makePlayers(4);
    const deck = makeDeckWithCards([]);
    const result = resolveFirstDiscardAction(card, players, deck, PlayDirection.Clockwise);

    expect(result.direction).toBe(PlayDirection.CounterClockwise);
    expect(result.nextPlayerIndex).toBe(3); // Last player
  });

  it('Reverse (2 players): acts as Skip', () => {
    const card = makeActionCard(CardType.Reverse, CardColor.Blue);
    const players = makePlayers(2);
    const deck = makeDeckWithCards([]);
    const result = resolveFirstDiscardAction(card, players, deck, PlayDirection.Clockwise);

    expect(result.direction).toBe(PlayDirection.CounterClockwise);
    expect(result.skipNextPlayer).toBe(true);
    // Player 0 is skipped, so player 1 goes
    expect(result.nextPlayerIndex).toBe(1);
  });

  it('DrawTwo: player 0 draws 2 and is skipped', () => {
    const card = makeActionCard(CardType.DrawTwo, CardColor.Green);
    const players = makePlayers(3);
    const drawCards = [
      makeNumberCard(CardColor.Red, 1, 'd1'),
      makeNumberCard(CardColor.Blue, 2, 'd2'),
    ];
    const deck = makeDeckWithCards(drawCards);
    const result = resolveFirstDiscardAction(card, players, deck, PlayDirection.Clockwise);

    expect(result.nextPlayerIndex).toBe(1);
    expect(result.skipNextPlayer).toBe(true);
    expect(result.cardsDrawn).toBe(2);
    expect(result.players[0]!.hand).toHaveLength(2);
  });

  it.each([
    { type: CardType.Skip, next: 3, direction: PlayDirection.Clockwise, starterDraws: 0 },
    { type: CardType.DrawTwo, next: 3, direction: PlayDirection.Clockwise, starterDraws: 2 },
    { type: CardType.Reverse, next: 1, direction: PlayDirection.CounterClockwise, starterDraws: 0 },
  ] as const)('$type acts on player 2 when player 2 starts', ({ type, next, direction, starterDraws }) => {
    const deck = makeDeckWithCards([
      makeNumberCard(CardColor.Red, 1, 'd1'),
      makeNumberCard(CardColor.Blue, 2, 'd2'),
    ]);
    const result = resolveFirstDiscardAction(
      makeActionCard(type, CardColor.Red),
      makePlayers(4),
      deck,
      PlayDirection.Clockwise,
      undefined,
      2,
    );

    expect(result.nextPlayerIndex).toBe(next);
    expect(result.direction).toBe(direction);
    expect(result.players.map((p) => p.hand.length)).toEqual([0, 0, starterDraws, 0]);
  });
});

describe('cards that are not in Classic', () => {
  it('refuses them', () => {
    const card = { id: 'x', type: CardType.WildDrawTen, color: null, value: null };
    const deck = makeDeckWithCards([]);
    expect(() =>
      resolveAction(card, 0, makePlayers(2), deck, PlayDirection.Clockwise),
    ).toThrow('Classic has no card of type WILD_DRAW_TEN');
  });
});
