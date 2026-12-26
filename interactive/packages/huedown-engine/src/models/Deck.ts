/**
 * Huedown Deck model — builds the standard 108-card deck, shuffle, draw, and reshuffle.
 */

import { shuffle } from '@ki/shared-utils';
import { Card, CardType, ALL_COLORS } from './Card';

/**
 * Builds the standard 108-card Huedown deck:
 *   - 76 Number cards: 1× "0" per color + 2× each of "1"–"9" per color
 *   - 8 Skip cards: 2 per color
 *   - 8 Reverse cards: 2 per color
 *   - 8 Draw Two cards: 2 per color
 *   - 4 Wild cards
 *   - 4 Wild Draw Four cards
 */
export function buildDeck(): Card[] {
  const cards: Card[] = [];
  let idCounter = 0;

  const nextId = (prefix: string): string => {
    idCounter++;
    return `${prefix}-${idCounter}`;
  };

  for (const color of ALL_COLORS) {
    const colorKey = color.toLowerCase();

    // One "0" per color
    cards.push({
      id: nextId(`${colorKey}-0`),
      type: CardType.Number,
      color,
      value: 0,
    });

    // Two of each "1"–"9" per color
    for (let num = 1; num <= 9; num++) {
      cards.push({
        id: nextId(`${colorKey}-${num}`),
        type: CardType.Number,
        color,
        value: num,
      });
      cards.push({
        id: nextId(`${colorKey}-${num}`),
        type: CardType.Number,
        color,
        value: num,
      });
    }

    // Two Skip per color
    cards.push({ id: nextId(`${colorKey}-skip`), type: CardType.Skip, color, value: null });
    cards.push({ id: nextId(`${colorKey}-skip`), type: CardType.Skip, color, value: null });

    // Two Reverse per color
    cards.push({ id: nextId(`${colorKey}-reverse`), type: CardType.Reverse, color, value: null });
    cards.push({ id: nextId(`${colorKey}-reverse`), type: CardType.Reverse, color, value: null });

    // Two Draw Two per color
    cards.push({ id: nextId(`${colorKey}-draw2`), type: CardType.DrawTwo, color, value: null });
    cards.push({ id: nextId(`${colorKey}-draw2`), type: CardType.DrawTwo, color, value: null });
  }

  // 4 Wild cards
  for (let i = 0; i < 4; i++) {
    cards.push({ id: nextId('wild'), type: CardType.Wild, color: null, value: null });
  }

  // 4 Wild Draw Four cards
  for (let i = 0; i < 4; i++) {
    cards.push({ id: nextId('wild-draw4'), type: CardType.WildDrawFour, color: null, value: null });
  }

  return cards;
}

/**
 * Represents the draw and discard piles in a game.
 */
export interface DeckState {
  /** Cards remaining in the draw pile (top of pile = index 0) */
  drawPile: Card[];
  /** Cards in the discard pile (top of pile = last element) */
  discardPile: Card[];
}

/**
 * Creates a new shuffled deck state ready for a game.
 * @param randomFn Optional random function for deterministic shuffling
 * @param allCards The cards to shuffle: the standard deck, unless a game has its own
 */
export function createDeckState(
  randomFn?: () => number,
  allCards: Card[] = buildDeck(),
): DeckState {
  const shuffled = shuffle(allCards, randomFn);
  return {
    drawPile: shuffled,
    discardPile: [],
  };
}

/**
 * Draws one card from the top of the draw pile.
 * If the draw pile is empty, reshuffles the discard pile (except top card) into draw pile first.
 *
 * @returns A tuple of [drawnCard, updatedDeckState], or [null, deckState] if no cards available at all
 */
export function drawCard(
  deckState: DeckState,
  randomFn?: () => number,
): [Card | null, DeckState] {
  let { drawPile, discardPile } = deckState;

  // If draw pile is empty, reshuffle discard pile (keep top card)
  if (drawPile.length === 0) {
    const reshuffled = reshuffleDiscardIntoDraw(discardPile, randomFn);
    drawPile = reshuffled.drawPile;
    discardPile = reshuffled.discardPile;
  }

  // Still no cards? (extremely rare edge case)
  if (drawPile.length === 0) {
    return [null, { drawPile, discardPile }];
  }

  const [topCard, ...remaining] = drawPile;
  return [topCard!, { drawPile: remaining, discardPile }];
}

/**
 * Reshuffles all discard pile cards (except the top/last card) back into the draw pile.
 */
export function reshuffleDiscardIntoDraw(
  discardPile: Card[],
  randomFn?: () => number,
): DeckState {
  if (discardPile.length <= 1) {
    return { drawPile: [], discardPile };
  }

  const topCard = discardPile[discardPile.length - 1]!;
  const cardsToReshuffle = discardPile.slice(0, -1);
  const shuffled = shuffle(cardsToReshuffle, randomFn);

  return {
    drawPile: shuffled,
    discardPile: [topCard],
  };
}
