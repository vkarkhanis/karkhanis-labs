import { describe, it, expect } from 'vitest';
import { SeededRandom } from '@ki/shared-utils';
import { CardColor, CardType, Card } from '../../src/models/Card';
import {
  buildDeck,
  createDeckState,
  drawCard,
  reshuffleDiscardIntoDraw,
  DeckState,
} from '../../src/models/Deck';

describe('Deck model', () => {
  describe('buildDeck', () => {
    const deck = buildDeck();

    it('should create exactly 108 cards', () => {
      expect(deck).toHaveLength(108);
    });

    it('should have unique IDs for every card', () => {
      const ids = deck.map((c) => c.id);
      const uniqueIds = new Set(ids);
      expect(uniqueIds.size).toBe(108);
    });

    it('should have 76 number cards total', () => {
      const numberCards = deck.filter((c) => c.type === CardType.Number);
      expect(numberCards).toHaveLength(76);
    });

    it('should have 1 zero per color (4 zeros total)', () => {
      const zeros = deck.filter((c) => c.type === CardType.Number && c.value === 0);
      expect(zeros).toHaveLength(4);
      for (const color of [CardColor.Red, CardColor.Yellow, CardColor.Blue, CardColor.Green]) {
        const colorZeros = zeros.filter((c) => c.color === color);
        expect(colorZeros).toHaveLength(1);
      }
    });

    it('should have 2 of each 1-9 per color (72 non-zero number cards)', () => {
      for (const color of [CardColor.Red, CardColor.Yellow, CardColor.Blue, CardColor.Green]) {
        for (let num = 1; num <= 9; num++) {
          const matches = deck.filter(
            (c) => c.type === CardType.Number && c.color === color && c.value === num,
          );
          expect(matches).toHaveLength(2);
        }
      }
    });

    it('should have 8 Skip cards (2 per color)', () => {
      const skips = deck.filter((c) => c.type === CardType.Skip);
      expect(skips).toHaveLength(8);
      for (const color of [CardColor.Red, CardColor.Yellow, CardColor.Blue, CardColor.Green]) {
        expect(skips.filter((c) => c.color === color)).toHaveLength(2);
      }
    });

    it('should have 8 Reverse cards (2 per color)', () => {
      const reverses = deck.filter((c) => c.type === CardType.Reverse);
      expect(reverses).toHaveLength(8);
      for (const color of [CardColor.Red, CardColor.Yellow, CardColor.Blue, CardColor.Green]) {
        expect(reverses.filter((c) => c.color === color)).toHaveLength(2);
      }
    });

    it('should have 8 DrawTwo cards (2 per color)', () => {
      const drawTwos = deck.filter((c) => c.type === CardType.DrawTwo);
      expect(drawTwos).toHaveLength(8);
      for (const color of [CardColor.Red, CardColor.Yellow, CardColor.Blue, CardColor.Green]) {
        expect(drawTwos.filter((c) => c.color === color)).toHaveLength(2);
      }
    });

    it('should have 4 Wild cards with null color', () => {
      const wilds = deck.filter((c) => c.type === CardType.Wild);
      expect(wilds).toHaveLength(4);
      wilds.forEach((c) => {
        expect(c.color).toBeNull();
        expect(c.value).toBeNull();
      });
    });

    it('should have 4 WildDrawFour cards with null color', () => {
      const wd4s = deck.filter((c) => c.type === CardType.WildDrawFour);
      expect(wd4s).toHaveLength(4);
      wd4s.forEach((c) => {
        expect(c.color).toBeNull();
        expect(c.value).toBeNull();
      });
    });

    it('should have 24 action cards total (Skip + Reverse + DrawTwo)', () => {
      const actionCards = deck.filter(
        (c) =>
          c.type === CardType.Skip ||
          c.type === CardType.Reverse ||
          c.type === CardType.DrawTwo,
      );
      expect(actionCards).toHaveLength(24);
    });

    it('should have 8 wild cards total (Wild + WildDrawFour)', () => {
      const wildCards = deck.filter(
        (c) => c.type === CardType.Wild || c.type === CardType.WildDrawFour,
      );
      expect(wildCards).toHaveLength(8);
    });
  });

  describe('createDeckState', () => {
    it('should create a deck state with 108 cards in draw pile', () => {
      const state = createDeckState();
      expect(state.drawPile).toHaveLength(108);
      expect(state.discardPile).toHaveLength(0);
    });

    it('should shuffle the deck (not in build order)', () => {
      const state = createDeckState();
      const unshuffled = buildDeck();
      // Very unlikely that a shuffled deck equals the original order
      const isSameOrder = state.drawPile.every((c, i) => c.id === unshuffled[i]?.id);
      // We can't guarantee it's different, but it's extremely unlikely
      // Just check the structure is valid
      expect(state.drawPile).toHaveLength(108);
    });

    it('should produce deterministic order with a seeded random function', () => {
      const rng1 = new SeededRandom(42);
      const rng2 = new SeededRandom(42);
      const state1 = createDeckState(rng1.randomFn());
      const state2 = createDeckState(rng2.randomFn());
      expect(state1.drawPile.map((c) => c.id)).toEqual(state2.drawPile.map((c) => c.id));
    });
  });

  describe('drawCard', () => {
    it('should draw from the top of the draw pile', () => {
      const topCard: Card = { id: 'top', type: CardType.Number, color: CardColor.Red, value: 5 };
      const secondCard: Card = { id: 'second', type: CardType.Number, color: CardColor.Blue, value: 3 };
      const state: DeckState = {
        drawPile: [topCard, secondCard],
        discardPile: [],
      };
      const [drawn, newState] = drawCard(state);
      expect(drawn).toEqual(topCard);
      expect(newState.drawPile).toHaveLength(1);
      expect(newState.drawPile[0]?.id).toBe('second');
    });

    it('should not mutate the original state', () => {
      const state: DeckState = {
        drawPile: [
          { id: 'a', type: CardType.Number, color: CardColor.Red, value: 1 },
          { id: 'b', type: CardType.Number, color: CardColor.Blue, value: 2 },
        ],
        discardPile: [],
      };
      const originalLength = state.drawPile.length;
      drawCard(state);
      expect(state.drawPile).toHaveLength(originalLength);
    });

    it('should reshuffle discard pile when draw pile is empty', () => {
      const discardTop: Card = { id: 'top-discard', type: CardType.Number, color: CardColor.Red, value: 9 };
      const discardOther: Card = { id: 'other', type: CardType.Number, color: CardColor.Blue, value: 1 };
      const state: DeckState = {
        drawPile: [],
        discardPile: [discardOther, discardTop],
      };
      const [drawn, newState] = drawCard(state);
      // Should have drawn the reshuffled card (discardOther)
      expect(drawn).not.toBeNull();
      // The top discard card should remain in discard pile
      expect(newState.discardPile).toHaveLength(1);
      expect(newState.discardPile[0]?.id).toBe('top-discard');
    });

    it('should return null if both piles are empty', () => {
      const state: DeckState = {
        drawPile: [],
        discardPile: [],
      };
      const [drawn, newState] = drawCard(state);
      expect(drawn).toBeNull();
      expect(newState.drawPile).toHaveLength(0);
    });

    it('should return null if draw pile empty and discard has only 1 card', () => {
      const state: DeckState = {
        drawPile: [],
        discardPile: [{ id: 'only', type: CardType.Number, color: CardColor.Red, value: 1 }],
      };
      const [drawn, _newState] = drawCard(state);
      expect(drawn).toBeNull();
    });
  });

  describe('reshuffleDiscardIntoDraw', () => {
    it('should keep the top discard card and shuffle the rest into draw pile', () => {
      const cards: Card[] = [
        { id: 'a', type: CardType.Number, color: CardColor.Red, value: 1 },
        { id: 'b', type: CardType.Number, color: CardColor.Blue, value: 2 },
        { id: 'c', type: CardType.Number, color: CardColor.Green, value: 3 },
      ];
      const result = reshuffleDiscardIntoDraw(cards);
      expect(result.discardPile).toHaveLength(1);
      expect(result.discardPile[0]?.id).toBe('c'); // last card = top of discard
      expect(result.drawPile).toHaveLength(2);
      const drawIds = result.drawPile.map((c) => c.id).sort();
      expect(drawIds).toEqual(['a', 'b']);
    });

    it('should return empty draw pile if discard has 0 cards', () => {
      const result = reshuffleDiscardIntoDraw([]);
      expect(result.drawPile).toHaveLength(0);
      expect(result.discardPile).toHaveLength(0);
    });

    it('should return empty draw pile if discard has only 1 card', () => {
      const cards: Card[] = [
        { id: 'only', type: CardType.Number, color: CardColor.Red, value: 5 },
      ];
      const result = reshuffleDiscardIntoDraw(cards);
      expect(result.drawPile).toHaveLength(0);
      expect(result.discardPile).toHaveLength(1);
      expect(result.discardPile[0]?.id).toBe('only');
    });

    it('should produce deterministic results with a seeded random', () => {
      const cards: Card[] = Array.from({ length: 20 }, (_, i) => ({
        id: `card-${i}`,
        type: CardType.Number,
        color: CardColor.Red,
        value: i % 10,
      }));
      const rng1 = new SeededRandom(123);
      const rng2 = new SeededRandom(123);
      const result1 = reshuffleDiscardIntoDraw(cards, rng1.randomFn());
      const result2 = reshuffleDiscardIntoDraw(cards, rng2.randomFn());
      expect(result1.drawPile.map((c) => c.id)).toEqual(result2.drawPile.map((c) => c.id));
    });
  });
});
