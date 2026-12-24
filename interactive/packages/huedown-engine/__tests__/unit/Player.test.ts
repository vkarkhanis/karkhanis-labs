import { describe, it, expect } from 'vitest';
import { CardColor, CardType, Card } from '../../src/models/Card';
import {
  Player,
  createPlayer,
  addCardsToHand,
  removeCardFromHand,
  getHandSize,
  resetHuedownCall,
} from '../../src/models/Player';

const makeCard = (id: string, value: number = 1): Card => ({
  id,
  type: CardType.Number,
  color: CardColor.Red,
  value,
});

describe('Player model', () => {
  describe('createPlayer', () => {
    it('should create a human player with empty hand', () => {
      const player = createPlayer('p1', 'Alice');
      expect(player.id).toBe('p1');
      expect(player.name).toBe('Alice');
      expect(player.isAI).toBe(false);
      expect(player.hand).toEqual([]);
      expect(player.hasCalledHuedown).toBe(false);
    });

    it('should create an AI player when isAI is true', () => {
      const player = createPlayer('ai1', 'Bot 1', true);
      expect(player.isAI).toBe(true);
      expect(player.name).toBe('Bot 1');
    });

    it('should default isAI to false', () => {
      const player = createPlayer('p1', 'Alice');
      expect(player.isAI).toBe(false);
    });
  });

  describe('addCardsToHand', () => {
    it('should add cards to an empty hand', () => {
      const player = createPlayer('p1', 'Alice');
      const cards = [makeCard('c1'), makeCard('c2')];
      const updated = addCardsToHand(player, cards);
      expect(updated.hand).toHaveLength(2);
      expect(updated.hand[0]?.id).toBe('c1');
      expect(updated.hand[1]?.id).toBe('c2');
    });

    it('should append cards to an existing hand', () => {
      let player = createPlayer('p1', 'Alice');
      player = addCardsToHand(player, [makeCard('c1')]);
      const updated = addCardsToHand(player, [makeCard('c2'), makeCard('c3')]);
      expect(updated.hand).toHaveLength(3);
    });

    it('should not mutate the original player', () => {
      const player = createPlayer('p1', 'Alice');
      const updated = addCardsToHand(player, [makeCard('c1')]);
      expect(player.hand).toHaveLength(0);
      expect(updated.hand).toHaveLength(1);
    });

    it('should handle adding zero cards', () => {
      const player = createPlayer('p1', 'Alice');
      const updated = addCardsToHand(player, []);
      expect(updated.hand).toHaveLength(0);
    });

    it('should preserve other player properties', () => {
      const player: Player = {
        id: 'p1',
        name: 'Alice',
        isAI: true,
        hand: [],
        hasCalledHuedown: true,
      };
      const updated = addCardsToHand(player, [makeCard('c1')]);
      expect(updated.id).toBe('p1');
      expect(updated.name).toBe('Alice');
      expect(updated.isAI).toBe(true);
      expect(updated.hasCalledHuedown).toBe(true);
    });
  });

  describe('removeCardFromHand', () => {
    it('should remove a card by ID and return it', () => {
      const player = addCardsToHand(createPlayer('p1', 'Alice'), [
        makeCard('c1', 1),
        makeCard('c2', 2),
        makeCard('c3', 3),
      ]);
      const [removed, updated] = removeCardFromHand(player, 'c2');
      expect(removed).not.toBeNull();
      expect(removed?.id).toBe('c2');
      expect(updated.hand).toHaveLength(2);
      expect(updated.hand.map((c) => c.id)).toEqual(['c1', 'c3']);
    });

    it('should return null if card not found', () => {
      const player = addCardsToHand(createPlayer('p1', 'Alice'), [makeCard('c1')]);
      const [removed, updated] = removeCardFromHand(player, 'nonexistent');
      expect(removed).toBeNull();
      expect(updated.hand).toHaveLength(1);
    });

    it('should not mutate the original player', () => {
      const player = addCardsToHand(createPlayer('p1', 'Alice'), [makeCard('c1'), makeCard('c2')]);
      const [_removed, _updated] = removeCardFromHand(player, 'c1');
      expect(player.hand).toHaveLength(2);
    });

    it('should handle removing the only card', () => {
      const player = addCardsToHand(createPlayer('p1', 'Alice'), [makeCard('c1')]);
      const [removed, updated] = removeCardFromHand(player, 'c1');
      expect(removed?.id).toBe('c1');
      expect(updated.hand).toHaveLength(0);
    });

    it('should return the same player object if card not found', () => {
      const player = createPlayer('p1', 'Alice');
      const [_removed, updated] = removeCardFromHand(player, 'nope');
      expect(updated).toBe(player);
    });
  });

  describe('getHandSize', () => {
    it('should return 0 for empty hand', () => {
      const player = createPlayer('p1', 'Alice');
      expect(getHandSize(player)).toBe(0);
    });

    it('should return correct count', () => {
      const player = addCardsToHand(createPlayer('p1', 'Alice'), [
        makeCard('c1'),
        makeCard('c2'),
        makeCard('c3'),
      ]);
      expect(getHandSize(player)).toBe(3);
    });
  });

  describe('resetHuedownCall', () => {
    it('should set hasCalledHuedown to false', () => {
      const player: Player = {
        id: 'p1',
        name: 'Alice',
        isAI: false,
        hand: [],
        hasCalledHuedown: true,
      };
      const updated = resetHuedownCall(player);
      expect(updated.hasCalledHuedown).toBe(false);
    });

    it('should not mutate the original player', () => {
      const player: Player = {
        id: 'p1',
        name: 'Alice',
        isAI: false,
        hand: [],
        hasCalledHuedown: true,
      };
      resetHuedownCall(player);
      expect(player.hasCalledHuedown).toBe(true);
    });

    it('should preserve other player properties', () => {
      const player = addCardsToHand(createPlayer('p1', 'Alice', true), [makeCard('c1')]);
      const updated = resetHuedownCall({ ...player, hasCalledHuedown: true });
      expect(updated.id).toBe('p1');
      expect(updated.name).toBe('Alice');
      expect(updated.isAI).toBe(true);
      expect(updated.hand).toHaveLength(1);
    });
  });
});
