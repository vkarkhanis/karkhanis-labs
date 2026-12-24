/**
 * Huedown Card model — colors, types, and point values.
 */

export enum CardColor {
  Red = 'RED',
  Yellow = 'YELLOW',
  Blue = 'BLUE',
  Green = 'GREEN',
}

export enum CardType {
  Number = 'NUMBER',
  Skip = 'SKIP',
  Reverse = 'REVERSE',
  DrawTwo = 'DRAW_TWO',
  Wild = 'WILD',
  WildDrawFour = 'WILD_DRAW_FOUR',
}

export interface Card {
  /** Unique ID for this card instance (e.g., "red-7-1") */
  readonly id: string;
  /** Card type */
  readonly type: CardType;
  /** Card color. `null` for Wild and WildDrawFour (color is chosen on play). */
  readonly color: CardColor | null;
  /** Number value (0–9). `null` for action and wild cards. */
  readonly value: number | null;
}

/**
 * Returns the point value of a card per classic scoring rules.
 * - Number cards: face value (0–9)
 * - Skip, Reverse, DrawTwo: 20 points
 * - Wild, WildDrawFour: 50 points
 */
export function getCardPoints(card: Card): number {
  switch (card.type) {
    case CardType.Number:
      return card.value ?? 0;
    case CardType.Skip:
    case CardType.Reverse:
    case CardType.DrawTwo:
      return 20;
    case CardType.Wild:
    case CardType.WildDrawFour:
      return 50;
  }
}

/**
 * Returns a human-readable label for the card.
 */
export function getCardLabel(card: Card): string {
  const colorStr = card.color ? card.color.toLowerCase() : 'wild';

  switch (card.type) {
    case CardType.Number:
      return `${colorStr}-${card.value}`;
    case CardType.Skip:
      return `${colorStr}-skip`;
    case CardType.Reverse:
      return `${colorStr}-reverse`;
    case CardType.DrawTwo:
      return `${colorStr}-draw2`;
    case CardType.Wild:
      return 'wild';
    case CardType.WildDrawFour:
      return 'wild-draw4';
  }
}

/**
 * Checks if a card is an action card (Skip, Reverse, or DrawTwo).
 */
export function isActionCard(card: Card): boolean {
  return (
    card.type === CardType.Skip ||
    card.type === CardType.Reverse ||
    card.type === CardType.DrawTwo
  );
}

/**
 * Checks if a card is a wild card (Wild or WildDrawFour).
 */
export function isWildCard(card: Card): boolean {
  return card.type === CardType.Wild || card.type === CardType.WildDrawFour;
}

/**
 * All four Huedown colors as an array.
 */
export const ALL_COLORS: ReadonlyArray<CardColor> = [
  CardColor.Red,
  CardColor.Yellow,
  CardColor.Blue,
  CardColor.Green,
];
