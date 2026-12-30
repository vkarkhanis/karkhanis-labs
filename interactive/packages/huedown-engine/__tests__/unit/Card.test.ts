import { describe, it, expect } from 'vitest';
import {
  CardColor,
  CardType,
  Card,
  getCardPoints,
  getCardLabel,
  isActionCard,
  isWildCard,
  ALL_COLORS,
} from '../../src/models/Card';

describe('Card model', () => {
  describe('CardColor enum', () => {
    it('should have exactly 4 colors', () => {
      const colors = Object.values(CardColor);
      expect(colors).toHaveLength(4);
    });

    it('should have Red, Yellow, Blue, Green', () => {
      expect(CardColor.Red).toBe('RED');
      expect(CardColor.Yellow).toBe('YELLOW');
      expect(CardColor.Blue).toBe('BLUE');
      expect(CardColor.Green).toBe('GREEN');
    });
  });

  describe('CardType enum', () => {
    it('should have exactly 9 types', () => {
      const types = Object.values(CardType);
      expect(types).toHaveLength(9);
    });

    it('should contain all expected types', () => {
      expect(CardType.Number).toBe('NUMBER');
      expect(CardType.Skip).toBe('SKIP');
      expect(CardType.Reverse).toBe('REVERSE');
      expect(CardType.DrawTwo).toBe('DRAW_TWO');
      expect(CardType.Wild).toBe('WILD');
      expect(CardType.WildDrawFour).toBe('WILD_DRAW_FOUR');
      expect(CardType.DrawThree).toBe('DRAW_THREE');
      expect(CardType.WildDrawFive).toBe('WILD_DRAW_FIVE');
      expect(CardType.WildDrawTen).toBe('WILD_DRAW_TEN');
    });
  });

  describe('ALL_COLORS', () => {
    it('should contain all 4 colors', () => {
      expect(ALL_COLORS).toHaveLength(4);
      expect(ALL_COLORS).toContain(CardColor.Red);
      expect(ALL_COLORS).toContain(CardColor.Yellow);
      expect(ALL_COLORS).toContain(CardColor.Blue);
      expect(ALL_COLORS).toContain(CardColor.Green);
    });
  });

  describe('getCardPoints', () => {
    it('should return face value for number cards', () => {
      for (let v = 0; v <= 9; v++) {
        const card: Card = { id: `test-${v}`, type: CardType.Number, color: CardColor.Red, value: v };
        expect(getCardPoints(card)).toBe(v);
      }
    });

    it('should return 0 for a number card with null value', () => {
      const card: Card = { id: 'test', type: CardType.Number, color: CardColor.Red, value: null };
      expect(getCardPoints(card)).toBe(0);
    });

    it('should return 20 for Skip', () => {
      const card: Card = { id: 'test', type: CardType.Skip, color: CardColor.Blue, value: null };
      expect(getCardPoints(card)).toBe(20);
    });

    it('should return 20 for Reverse', () => {
      const card: Card = { id: 'test', type: CardType.Reverse, color: CardColor.Green, value: null };
      expect(getCardPoints(card)).toBe(20);
    });

    it('should return 20 for DrawTwo', () => {
      const card: Card = { id: 'test', type: CardType.DrawTwo, color: CardColor.Yellow, value: null };
      expect(getCardPoints(card)).toBe(20);
    });

    it('should return 50 for Wild', () => {
      const card: Card = { id: 'test', type: CardType.Wild, color: null, value: null };
      expect(getCardPoints(card)).toBe(50);
    });

    it('should return 50 for WildDrawFour', () => {
      const card: Card = { id: 'test', type: CardType.WildDrawFour, color: null, value: null };
      expect(getCardPoints(card)).toBe(50);
    });
  });

  describe('getCardLabel', () => {
    it('should return "red-7" for a red 7', () => {
      const card: Card = { id: 'test', type: CardType.Number, color: CardColor.Red, value: 7 };
      expect(getCardLabel(card)).toBe('red-7');
    });

    it('should return "blue-skip" for a blue skip', () => {
      const card: Card = { id: 'test', type: CardType.Skip, color: CardColor.Blue, value: null };
      expect(getCardLabel(card)).toBe('blue-skip');
    });

    it('should return "green-reverse" for a green reverse', () => {
      const card: Card = { id: 'test', type: CardType.Reverse, color: CardColor.Green, value: null };
      expect(getCardLabel(card)).toBe('green-reverse');
    });

    it('should return "yellow-draw2" for a yellow draw two', () => {
      const card: Card = { id: 'test', type: CardType.DrawTwo, color: CardColor.Yellow, value: null };
      expect(getCardLabel(card)).toBe('yellow-draw2');
    });

    it('should return "wild" for a Wild card', () => {
      const card: Card = { id: 'test', type: CardType.Wild, color: null, value: null };
      expect(getCardLabel(card)).toBe('wild');
    });

    it('should return "wild-draw4" for a WildDrawFour card', () => {
      const card: Card = { id: 'test', type: CardType.WildDrawFour, color: null, value: null };
      expect(getCardLabel(card)).toBe('wild-draw4');
    });
  });

  describe('isActionCard', () => {
    it('should return true for Skip', () => {
      const card: Card = { id: 't', type: CardType.Skip, color: CardColor.Red, value: null };
      expect(isActionCard(card)).toBe(true);
    });

    it('should return true for Reverse', () => {
      const card: Card = { id: 't', type: CardType.Reverse, color: CardColor.Red, value: null };
      expect(isActionCard(card)).toBe(true);
    });

    it('should return true for DrawTwo', () => {
      const card: Card = { id: 't', type: CardType.DrawTwo, color: CardColor.Red, value: null };
      expect(isActionCard(card)).toBe(true);
    });

    it('should return false for Number', () => {
      const card: Card = { id: 't', type: CardType.Number, color: CardColor.Red, value: 5 };
      expect(isActionCard(card)).toBe(false);
    });

    it('should return false for Wild', () => {
      const card: Card = { id: 't', type: CardType.Wild, color: null, value: null };
      expect(isActionCard(card)).toBe(false);
    });

    it('should return false for WildDrawFour', () => {
      const card: Card = { id: 't', type: CardType.WildDrawFour, color: null, value: null };
      expect(isActionCard(card)).toBe(false);
    });
  });

  describe('isWildCard', () => {
    it('should return true for Wild', () => {
      const card: Card = { id: 't', type: CardType.Wild, color: null, value: null };
      expect(isWildCard(card)).toBe(true);
    });

    it('should return true for WildDrawFour', () => {
      const card: Card = { id: 't', type: CardType.WildDrawFour, color: null, value: null };
      expect(isWildCard(card)).toBe(true);
    });

    it('should return false for Number', () => {
      const card: Card = { id: 't', type: CardType.Number, color: CardColor.Red, value: 3 };
      expect(isWildCard(card)).toBe(false);
    });

    it('should return false for Skip', () => {
      const card: Card = { id: 't', type: CardType.Skip, color: CardColor.Blue, value: null };
      expect(isWildCard(card)).toBe(false);
    });

    it('should return false for Reverse', () => {
      const card: Card = { id: 't', type: CardType.Reverse, color: CardColor.Green, value: null };
      expect(isWildCard(card)).toBe(false);
    });

    it('should return false for DrawTwo', () => {
      const card: Card = { id: 't', type: CardType.DrawTwo, color: CardColor.Yellow, value: null };
      expect(isWildCard(card)).toBe(false);
    });
  });

  describe('the draw cards of Ruthless', () => {
    const card = (type: CardType, color: CardColor | null): Card => ({
      id: 'x',
      type,
      color,
      value: null,
    });

    it.each([
      [CardType.DrawThree, CardColor.Red, 'red-draw3', 20, false],
      [CardType.WildDrawFive, null, 'wild-draw5', 50, true],
      [CardType.WildDrawTen, null, 'wild-draw10', 50, true],
    ])('%s has a label, points and a group', (type, color, label, points, wild) => {
      expect(getCardLabel(card(type, color))).toBe(label);
      expect(getCardPoints(card(type, color))).toBe(points);
      expect(isWildCard(card(type, color))).toBe(wild);
      expect(isActionCard(card(type, color))).toBe(!wild);
    });
  });
});
