import type { Card, CardType } from '@ki/huedown-engine';
import { CARD_COLORS, INK, PAPER } from './palette';

/** A drawn sign: lines are SIGN_STROKE wide, solid is filled in. 0,0 is the middle of the card. */
export interface CardSign {
  lines: string;
  solid?: string;
}

/** Width of a sign's lines. Signs are drawn for a card 100 wide, so scale them with the card. */
export const SIGN_STROKE = 5;

const SKIP_SIGN: CardSign = {
  lines: 'M-13.5,0 A13.5,13.5 0 1 1 13.5,0 A13.5,13.5 0 1 1 -13.5,0 M-9.55,-9.55 L9.55,9.55',
};

/** Two arrows chasing each other clockwise. */
const REVERSE_SIGN: CardSign = {
  lines: 'M-12.69,-4.62 A13.5,13.5 0 0 1 11.06,-7.74 M12.69,4.62 A13.5,13.5 0 0 1 -11.06,7.74',
  solid: 'M16.22,-0.37 L17.2,-12.05 L4.92,-3.44 Z M-16.22,0.37 L-17.2,12.05 L-4.92,3.44 Z',
};

export interface CardDesign {
  background: string;
  /** Color of the two corner labels. */
  labelColor: string;
  /** Short text in the corners. */
  label: string;
  /** What the center diamond shows: big text, or a drawn sign. */
  symbol: string | CardSign;
  /** Wild cards show all four hues in the diamond. */
  isWild: boolean;
}

/** Number cards show their number, so they have no entry of their own. */
const SPECIAL_CARDS: Record<`${CardType}`, Pick<CardDesign, 'label' | 'symbol'> | null> = {
  NUMBER: null,
  SKIP: { label: 'Skip', symbol: SKIP_SIGN },
  REVERSE: { label: 'Rev', symbol: REVERSE_SIGN },
  DRAW_TWO: { label: '+2', symbol: '+2' },
  WILD: { label: 'Wild', symbol: 'W' },
  WILD_DRAW_FOUR: { label: '+4', symbol: '+4' },
  DRAW_THREE: { label: '+3', symbol: '+3' },
  WILD_DRAW_FIVE: { label: '+5', symbol: '+5' },
  WILD_DRAW_TEN: { label: '+10', symbol: '+10' },
};

/** Everything that makes one card look different from another, shared by web and mobile. */
export function getCardDesign(card: Card): CardDesign {
  const isWild = card.type.startsWith('WILD');
  const number = String(card.value);
  return {
    ...(SPECIAL_CARDS[card.type] ?? { label: number, symbol: number }),
    background: isWild || !card.color ? INK : CARD_COLORS[card.color],
    labelColor: card.color === 'YELLOW' ? INK : PAPER,
    isWild,
  };
}
