/**
 * Huedown Action Resolver — resolves the effects of action and wild cards.
 *
 * classic color-matching rules:
 * - Skip: Next player loses their turn
 * - Reverse: Play direction reverses. In 2-player, acts as Skip.
 * - Draw Two: Next player draws 2 cards and loses their turn. No stacking.
 * - Wild: Player chooses the next color
 * - Wild Draw Four: Player chooses color; next player draws 4 and loses their turn. No stacking.
 */

import { Card, CardColor, CardType } from '../models/Card';
import { DeckState, drawCard as drawFromDeck } from '../models/Deck';
import { Player, addCardsToHand } from '../models/Player';
import { PlayDirection } from '../models/GameState';

/**
 * The result of resolving an action card.
 */
export interface ActionResult {
  /** Updated list of players (hands may have changed due to draw effects) */
  players: Player[];
  /** Updated deck state (draw/discard piles may have changed) */
  deck: DeckState;
  /** Updated play direction */
  direction: PlayDirection;
  /** Index of the next player to take a turn */
  nextPlayerIndex: number;
  /** Whether the next player's turn is skipped (they don't get to play) */
  skipNextPlayer: boolean;
  /** Number of cards drawn by the affected player (for UI feedback) */
  cardsDrawn: number;
}

/**
 * Advances to the next player index in the given direction.
 */
export function getNextPlayerIndex(
  currentIndex: number,
  direction: PlayDirection,
  playerCount: number,
): number {
  if (direction === PlayDirection.Clockwise) {
    return (currentIndex + 1) % playerCount;
  }
  return (currentIndex - 1 + playerCount) % playerCount;
}

/**
 * Reverses the play direction.
 */
export function reverseDirection(direction: PlayDirection): PlayDirection {
  return direction === PlayDirection.Clockwise
    ? PlayDirection.CounterClockwise
    : PlayDirection.Clockwise;
}

/**
 * Resolves the effect of a played card.
 * For number cards, simply advances to the next player.
 * For action/wild cards, applies the appropriate effect.
 *
 * @param card The card that was played
 * @param currentPlayerIndex Index of the player who played the card
 * @param players All players
 * @param deck Current deck state
 * @param direction Current play direction
 * @param chosenColor Color chosen for Wild/WD4 (required for those types)
 * @param randomFn Optional random function for shuffling during draw
 * @returns ActionResult with all state changes
 */
export function resolveAction(
  card: Card,
  currentPlayerIndex: number,
  players: Player[],
  deck: DeckState,
  direction: PlayDirection,
  _chosenColor?: CardColor,
  randomFn?: () => number,
): ActionResult {
  const playerCount = players.length;

  switch (card.type) {
    case CardType.Number:
      return resolveNumberCard(currentPlayerIndex, players, deck, direction, playerCount);

    case CardType.Skip:
      return resolveSkip(currentPlayerIndex, players, deck, direction, playerCount);

    case CardType.Reverse:
      return resolveReverse(currentPlayerIndex, players, deck, direction, playerCount);

    case CardType.DrawTwo:
      return resolveDrawTwo(currentPlayerIndex, players, deck, direction, playerCount, randomFn);

    case CardType.Wild:
      return resolveWild(currentPlayerIndex, players, deck, direction, playerCount);

    case CardType.WildDrawFour:
      return resolveWildDrawFour(currentPlayerIndex, players, deck, direction, playerCount, randomFn);

    default:
      throw new Error(`Classic has no card of type ${card.type}`);
  }
}

function resolveNumberCard(
  currentPlayerIndex: number,
  players: Player[],
  deck: DeckState,
  direction: PlayDirection,
  playerCount: number,
): ActionResult {
  return {
    players: [...players],
    deck,
    direction,
    nextPlayerIndex: getNextPlayerIndex(currentPlayerIndex, direction, playerCount),
    skipNextPlayer: false,
    cardsDrawn: 0,
  };
}

function resolveSkip(
  currentPlayerIndex: number,
  players: Player[],
  deck: DeckState,
  direction: PlayDirection,
  playerCount: number,
): ActionResult {
  // Skip the next player: advance twice
  const skippedIndex = getNextPlayerIndex(currentPlayerIndex, direction, playerCount);
  const nextIndex = getNextPlayerIndex(skippedIndex, direction, playerCount);

  return {
    players: [...players],
    deck,
    direction,
    nextPlayerIndex: nextIndex,
    skipNextPlayer: true,
    cardsDrawn: 0,
  };
}

function resolveReverse(
  currentPlayerIndex: number,
  players: Player[],
  deck: DeckState,
  direction: PlayDirection,
  playerCount: number,
): ActionResult {
  const newDirection = reverseDirection(direction);

  // In a 2-player game, Reverse acts as Skip
  if (playerCount === 2) {
    const skippedIndex = getNextPlayerIndex(currentPlayerIndex, newDirection, playerCount);
    const nextIndex = getNextPlayerIndex(skippedIndex, newDirection, playerCount);
    return {
      players: [...players],
      deck,
      direction: newDirection,
      nextPlayerIndex: nextIndex,
      skipNextPlayer: true,
      cardsDrawn: 0,
    };
  }

  return {
    players: [...players],
    deck,
    direction: newDirection,
    nextPlayerIndex: getNextPlayerIndex(currentPlayerIndex, newDirection, playerCount),
    skipNextPlayer: false,
    cardsDrawn: 0,
  };
}

function resolveDrawTwo(
  currentPlayerIndex: number,
  players: Player[],
  deck: DeckState,
  direction: PlayDirection,
  playerCount: number,
  randomFn?: () => number,
): ActionResult {
  const targetIndex = getNextPlayerIndex(currentPlayerIndex, direction, playerCount);
  const { updatedPlayers, updatedDeck, cardsDrawn } = drawCardsForPlayer(
    players,
    deck,
    targetIndex,
    2,
    randomFn,
  );

  // Skip the target player: next turn goes to the player after them
  const nextIndex = getNextPlayerIndex(targetIndex, direction, playerCount);

  return {
    players: updatedPlayers,
    deck: updatedDeck,
    direction,
    nextPlayerIndex: nextIndex,
    skipNextPlayer: true,
    cardsDrawn,
  };
}

function resolveWild(
  currentPlayerIndex: number,
  players: Player[],
  deck: DeckState,
  direction: PlayDirection,
  playerCount: number,
): ActionResult {
  // Wild just changes color; next player plays normally
  return {
    players: [...players],
    deck,
    direction,
    nextPlayerIndex: getNextPlayerIndex(currentPlayerIndex, direction, playerCount),
    skipNextPlayer: false,
    cardsDrawn: 0,
  };
}

function resolveWildDrawFour(
  currentPlayerIndex: number,
  players: Player[],
  deck: DeckState,
  direction: PlayDirection,
  playerCount: number,
  randomFn?: () => number,
): ActionResult {
  const targetIndex = getNextPlayerIndex(currentPlayerIndex, direction, playerCount);
  const { updatedPlayers, updatedDeck, cardsDrawn } = drawCardsForPlayer(
    players,
    deck,
    targetIndex,
    4,
    randomFn,
  );

  // Skip the target player
  const nextIndex = getNextPlayerIndex(targetIndex, direction, playerCount);

  return {
    players: updatedPlayers,
    deck: updatedDeck,
    direction,
    nextPlayerIndex: nextIndex,
    skipNextPlayer: true,
    cardsDrawn,
  };
}

/**
 * Draws N cards for a given player from the deck.
 * Handles draw pile exhaustion (reshuffling).
 */
export function drawCardsForPlayer(
  players: Player[],
  deck: DeckState,
  playerIndex: number,
  count: number,
  randomFn?: () => number,
): { updatedPlayers: Player[]; updatedDeck: DeckState; cardsDrawn: number } {
  let currentDeck = deck;
  const drawnCards: Card[] = [];

  for (let i = 0; i < count; i++) {
    const [card, newDeck] = drawFromDeck(currentDeck, randomFn);
    if (card === null) break; // No cards left anywhere
    drawnCards.push(card);
    currentDeck = newDeck;
  }

  const updatedPlayers = players.map((p, idx) => {
    if (idx === playerIndex) {
      return addCardsToHand(p, drawnCards);
    }
    return p;
  });

  return {
    updatedPlayers,
    updatedDeck: currentDeck,
    cardsDrawn: drawnCards.length,
  };
}

/**
 * Resolves the first discard card during game setup.
 * Action cards affect the first player per the classic rules:
 * - Skip: First player is skipped
 * - Reverse: Play direction reverses; in 2-player, first player is skipped
 * - Draw Two: First player draws 2 and is skipped
 *
 * Wild/WD4 should be reshuffled (handled by GameEngine before calling this).
 */
export function resolveFirstDiscardAction(
  card: Card,
  players: Player[],
  deck: DeckState,
  direction: PlayDirection,
  randomFn?: () => number,
  startingPlayerIndex: number = 0,
): ActionResult {
  // Resolve as if the dealer, who sits just before the starting player, played the card.
  // The starting player is the one affected.

  switch (card.type) {
    case CardType.Number:
      // No effect, the starting player goes first
      return {
        players: [...players],
        deck,
        direction,
        nextPlayerIndex: startingPlayerIndex,
        skipNextPlayer: false,
        cardsDrawn: 0,
      };

    case CardType.Skip:
      // The starting player is skipped
      return {
        players: [...players],
        deck,
        direction,
        nextPlayerIndex: getNextPlayerIndex(startingPlayerIndex, direction, players.length),
        skipNextPlayer: true,
        cardsDrawn: 0,
      };

    case CardType.Reverse: {
      const newDirection = reverseDirection(direction);
      if (players.length === 2) {
        // In 2-player, Reverse as first card acts like Skip: the starting player is skipped
        return {
          players: [...players],
          deck,
          direction: newDirection,
          nextPlayerIndex: getNextPlayerIndex(startingPlayerIndex, newDirection, players.length),
          skipNextPlayer: true,
          cardsDrawn: 0,
        };
      }
      // Direction reverses, so the player before the starting player (the dealer) goes first
      return {
        players: [...players],
        deck,
        direction: newDirection,
        nextPlayerIndex: getNextPlayerIndex(startingPlayerIndex, newDirection, players.length),
        skipNextPlayer: false,
        cardsDrawn: 0,
      };
    }

    case CardType.DrawTwo: {
      // The starting player draws 2 and is skipped
      const { updatedPlayers, updatedDeck, cardsDrawn } = drawCardsForPlayer(
        players,
        deck,
        startingPlayerIndex,
        2,
        randomFn,
      );
      return {
        players: updatedPlayers,
        deck: updatedDeck,
        direction,
        nextPlayerIndex: getNextPlayerIndex(startingPlayerIndex, direction, players.length),
        skipNextPlayer: true,
        cardsDrawn,
      };
    }

    // Wild and WD4 should have been reshuffled before reaching here
    default:
      return {
        players: [...players],
        deck,
        direction,
        nextPlayerIndex: startingPlayerIndex,
        skipNextPlayer: false,
        cardsDrawn: 0,
      };
  }
}
