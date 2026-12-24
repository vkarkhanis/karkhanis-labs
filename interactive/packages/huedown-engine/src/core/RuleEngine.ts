/**
 * Huedown Rule Engine — card matching logic and play validation.
 *
 * Implements classic color-matching rules:
 * - Match by color, number, or symbol
 * - Wild cards can be played on anything
 * - Wild Draw Four can only be played if player has no cards matching the current color
 * - No stacking of Draw Two or Wild Draw Four
 */

import { Card, CardColor, CardType, isWildCard } from '../models/Card';

/**
 * Checks whether a card can be legally played on the current discard pile top card.
 *
 * @param card The card the player wants to play
 * @param topDiscard The current top card of the discard pile
 * @param currentColor The currently enforced color (may differ from topDiscard.color after a Wild)
 * @param playerHand The player's full hand (needed for WD4 legality check)
 * @returns true if the card can be legally played
 */
export function canPlayCard(
  card: Card,
  topDiscard: Card,
  currentColor: CardColor | null,
  playerHand?: Card[],
): boolean {
  // Wild cards can always be played (but WD4 has additional legality constraint)
  if (card.type === CardType.Wild) {
    return true;
  }

  if (card.type === CardType.WildDrawFour) {
    // WD4 can only be played if the player has NO cards matching the current color
    if (playerHand) {
      return !hasMatchingColorCard(playerHand, currentColor, card.id);
    }
    // If no hand provided, allow it (engine should always provide hand)
    return true;
  }

  const effectiveColor = currentColor;

  // Match by color
  if (card.color !== null && card.color === effectiveColor) {
    return true;
  }

  // Match by number (number cards only)
  if (
    card.type === CardType.Number &&
    topDiscard.type === CardType.Number &&
    card.value === topDiscard.value
  ) {
    return true;
  }

  // Match by symbol/type (action cards: Skip on Skip, Reverse on Reverse, DrawTwo on DrawTwo)
  if (
    card.type !== CardType.Number &&
    card.type === topDiscard.type
  ) {
    return true;
  }

  return false;
}

/**
 * Checks if the player has any card matching the given color in their hand,
 * excluding a specific card (the WD4 being considered).
 */
function hasMatchingColorCard(hand: Card[], color: CardColor | null, excludeCardId: string): boolean {
  if (color === null) return false;
  return hand.some((c) => c.id !== excludeCardId && c.color === color);
}

/**
 * Returns all playable cards from a player's hand given the current game state.
 */
export function getPlayableCards(
  hand: Card[],
  topDiscard: Card,
  currentColor: CardColor | null,
): Card[] {
  return hand.filter((card) => canPlayCard(card, topDiscard, currentColor, hand));
}

/**
 * Checks if a Wild Draw Four play was legal (for the challenge mechanic).
 * A WD4 is illegal if the player had other cards matching the current color at the time of play.
 *
 * @param playerHandBeforePlay The player's hand BEFORE they played the WD4
 * @param currentColorBeforePlay The enforced color BEFORE the WD4 was played
 * @param playedCardId The ID of the WD4 card that was played
 * @returns true if the WD4 play was legal (player had no matching color cards)
 */
export function wasWildDrawFourLegal(
  playerHandBeforePlay: Card[],
  currentColorBeforePlay: CardColor | null,
  playedCardId: string,
): boolean {
  return !hasMatchingColorCard(playerHandBeforePlay, currentColorBeforePlay, playedCardId);
}

/**
 * Checks if a card is a valid first discard card.
 * Wild and Wild Draw Four cannot be the first discard — must reshuffle.
 */
export function isValidFirstDiscard(card: Card): boolean {
  return !isWildCard(card);
}
