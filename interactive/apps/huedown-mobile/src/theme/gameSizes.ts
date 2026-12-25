import type { CardSize } from './cardSize';

const HEIGHT_TO_WIDTH = 1.5;

const cardOf = (width: number): CardSize => ({
  width: Math.round(width),
  height: Math.round(width * HEIGHT_TO_WIDTH),
});

/** Card sizes on the game screen. Short screens get smaller cards, so ten players still fit. */
export function gameSizesFor(screenWidth: number, screenHeight: number) {
  return {
    pile: cardOf(Math.min(screenWidth * 0.19, screenHeight * 0.105, 130)),
    hand: cardOf(Math.min(screenWidth * 0.21, screenHeight * 0.115, 130)),
  };
}

/** Smallest part of an overlapped card that can still be tapped comfortably. */
const MIN_STEP = 44;
/** The middle of a card stays uncovered, also for the larger cards on tablets. */
const MIN_PART = 0.6;
const CARD_GAP = 6;

/** Distance from one card in a hand to the next: spread out if they fit, overlapped if not. */
export function handStep(cardCount: number, cardWidth: number, room: number): number {
  if (cardCount < 2) return cardWidth;
  const toFit = (room - cardWidth) / (cardCount - 1);
  return Math.min(cardWidth + CARD_GAP, Math.max(MIN_STEP, cardWidth * MIN_PART, toFit));
}
