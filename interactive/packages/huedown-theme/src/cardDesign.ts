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

/** A star around 0,0, as an SVG path. `inner` is how far the dips between the spikes are out. */
function star(spikes: number, outer: number, inner: number): string {
  const corners = Array.from({ length: spikes * 2 }, (_, i) => {
    const angle = (Math.PI * i) / spikes - Math.PI / 2;
    const radius = i % 2 === 0 ? outer : inner;
    return `${(radius * Math.cos(angle)).toFixed(1)},${(radius * Math.sin(angle)).toFixed(1)}`;
  });
  return `M${corners.join(' L')} Z`;
}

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
  /** A spiky shape that takes the place of the diamond, as an SVG path. 0,0 is the middle of the card. */
  burst?: string;
}

/** Number cards show their number, so they have no entry of their own. */
const SPECIAL_CARDS: Record<`${CardType}`, Pick<CardDesign, 'label' | 'symbol' | 'burst'> | null> =
  {
    NUMBER: null,
    SKIP: { label: 'Skip', symbol: SKIP_SIGN },
    REVERSE: { label: 'Rev', symbol: REVERSE_SIGN },
    DRAW_TWO: { label: '+2', symbol: '+2' },
    WILD: { label: 'Wild', symbol: 'W' },
    WILD_DRAW_FOUR: { label: '+4', symbol: '+4' },
    // Only in Ruthless. The bigger the card, the bigger the burst
    DRAW_THREE: { label: '+3', symbol: '+3', burst: star(8, 42, 31) },
    WILD_DRAW_FIVE: { label: '+5', symbol: '+5', burst: star(10, 46, 33) },
    WILD_DRAW_TEN: { label: '+10', symbol: '+10', burst: star(14, 48, 37) },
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
