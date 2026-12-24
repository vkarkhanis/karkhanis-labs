/**
 * Huedown Player model — player state and hand management.
 */

import { Card } from './Card';

export interface Player {
  /** Unique player identifier */
  readonly id: string;
  /** Display name */
  readonly name: string;
  /** Whether this player is AI-controlled */
  readonly isAI: boolean;
  /** Cards currently in the player's hand */
  hand: Card[];
  /** Whether the player has called Huedown (resets each turn) */
  hasCalledHuedown: boolean;
}

/**
 * Creates a new player instance.
 */
export function createPlayer(id: string, name: string, isAI: boolean = false): Player {
  return {
    id,
    name,
    isAI,
    hand: [],
    hasCalledHuedown: false,
  };
}

/**
 * Adds cards to a player's hand.
 * Returns a new Player with the updated hand.
 */
export function addCardsToHand(player: Player, cards: Card[]): Player {
  return {
    ...player,
    hand: [...player.hand, ...cards],
  };
}

/**
 * Removes a card from the player's hand by card ID.
 * Returns a tuple of [removedCard | null, updatedPlayer].
 */
export function removeCardFromHand(player: Player, cardId: string): [Card | null, Player] {
  const cardIndex = player.hand.findIndex((c) => c.id === cardId);
  if (cardIndex === -1) {
    return [null, player];
  }

  const removedCard = player.hand[cardIndex]!;
  const newHand = [...player.hand.slice(0, cardIndex), ...player.hand.slice(cardIndex + 1)];

  return [
    removedCard,
    {
      ...player,
      hand: newHand,
    },
  ];
}

/**
 * Returns the number of cards in the player's hand.
 */
export function getHandSize(player: Player): number {
  return player.hand.length;
}

/**
 * Resets the player's Huedown call state.
 */
export function resetHuedownCall(player: Player): Player {
  return {
    ...player,
    hasCalledHuedown: false,
  };
}
