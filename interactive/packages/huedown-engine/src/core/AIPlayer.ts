/**
 * The computer player of Huedown Classic — rule-based AI with weighted card selection strategy.
 *
 * Strategy hierarchy:
 * 1. Play action cards (Skip, Reverse, DrawTwo) — high disruption value
 * 2. Play number cards matching color — shed cards efficiently
 * 3. Play number cards matching number — cross-color match
 * 4. Save Wild cards — use as last resort
 * 5. Play Wild Draw Four only when forced (no matching color)
 *
 * Color choice: pick the color most represented in the AI's hand.
 * Huedown call: always call Huedown when playing second-to-last card.
 */

import { Card, CardColor, CardType, ALL_COLORS, isWildCard } from '../models/Card';
import { GameState, GamePhase, SpecialMove, getTopDiscard } from '../models/GameState';
import { getPlayableCards } from './RuleEngine';

/**
 * AI decision types.
 */
export enum AIActionType {
  PlayCard = 'PLAY_CARD',
  DrawCard = 'DRAW_CARD',
  CallHuedown = 'CALL_HUEDOWN',
  SpecialMove = 'SPECIAL_MOVE',
}

/**
 * An AI decision.
 */
export interface AIAction {
  type: AIActionType;
  /** Index of the card in hand to play (only for PlayCard) */
  cardIndex?: number;
  /** Chosen color for Wild/WD4 (only for PlayCard with wilds) */
  chosenColor?: CardColor;
  /** Whether the AI should call Huedown before this play */
  shouldCallHuedown?: boolean;
  /** The answer or other special move to make (only for SpecialMove) */
  move?: SpecialMove;
}

/**
 * Internal card scoring for prioritization.
 * Higher score = play first.
 */
interface ScoredCard {
  card: Card;
  handIndex: number;
  score: number;
}

/** The cards the current player can play in Classic. */
function currentPlayableCards(state: GameState): Card[] {
  const top = getTopDiscard(state);
  if (!top) return [];
  return getPlayableCards(state.players[state.currentPlayerIndex]!.hand, top, state.currentColor);
}

/**
 * Chooses the best action for the AI player.
 *
 * @param state Current game state
 * @param playerIndex Index of the AI player
 * @returns The AI's chosen action
 */
export function chooseAction(state: GameState, playerIndex: number): AIAction {
  if (state.phase !== GamePhase.Playing) {
    return { type: AIActionType.DrawCard };
  }

  const player = state.players[playerIndex];
  if (!player) {
    return { type: AIActionType.DrawCard };
  }

  const playableCards = currentPlayableCards(state);

  // No playable cards — must draw
  if (playableCards.length === 0) {
    return { type: AIActionType.DrawCard };
  }

  // Score each playable card and pick the best
  const scoredCards = scorePlayableCards(playableCards, player.hand, state);

  // Sort by score descending (highest priority first)
  scoredCards.sort((a, b) => b.score - a.score);

  const bestCard = scoredCards[0]!;
  const handIndex = player.hand.findIndex((c) => c.id === bestCard.card.id);

  // Determine chosen color for wild cards
  let chosenColor: CardColor | undefined;
  if (isWildCard(bestCard.card)) {
    chosenColor = chooseBestColor(player.hand, bestCard.card.id);
  }

  // Should we call Huedown? (playing second-to-last card)
  const shouldCallHuedown = player.hand.length === 2;

  return {
    type: AIActionType.PlayCard,
    cardIndex: handIndex,
    chosenColor,
    shouldCallHuedown,
  };
}

/**
 * After drawing a card, decide whether to play it.
 *
 * @param state Current game state (after drawing)
 * @param playerIndex AI player index
 * @param drawnCard The card that was just drawn
 * @returns PlayCard action if the drawn card should be played, or null to pass
 */
export function chooseAfterDraw(
  state: GameState,
  playerIndex: number,
  drawnCard: Card,
): AIAction | null {
  const player = state.players[playerIndex];
  if (!player) return null;

  // Check if drawn card is in the playable set
  const playableCards = currentPlayableCards(state);
  const drawnIsPlayable = playableCards.some((c) => c.id === drawnCard.id);

  if (!drawnIsPlayable) {
    return null; // Pass
  }

  const handIndex = player.hand.findIndex((c) => c.id === drawnCard.id);
  if (handIndex === -1) return null;

  let chosenColor: CardColor | undefined;
  if (isWildCard(drawnCard)) {
    chosenColor = chooseBestColor(player.hand, drawnCard.id);
  }

  const shouldCallHuedown = player.hand.length === 2;

  return {
    type: AIActionType.PlayCard,
    cardIndex: handIndex,
    chosenColor,
    shouldCallHuedown,
  };
}

/**
 * Scores playable cards based on strategic priority.
 *
 * Scoring weights:
 * - Draw Two: 80 (strong disruption)
 * - Skip: 70 (disrupts opponent)
 * - Reverse: 60 (disrupts turn order; 70 in 2-player as it acts as skip)
 * - Number card matching dominant color: 50 (keeps color advantage)
 * - Number card (other): 40
 * - Wild: 10 (save for later)
 * - Wild Draw Four: 5 (save as absolute last resort)
 *
 * Bonus: +5 for high-point cards (shed them early)
 */
function scorePlayableCards(
  playableCards: Card[],
  fullHand: Card[],
  state: GameState,
): ScoredCard[] {
  const dominantColor = getDominantColor(fullHand);
  const playerCount = state.players.length;

  return playableCards.map((card) => {
    let score = 0;
    const handIndex = fullHand.findIndex((c) => c.id === card.id);

    switch (card.type) {
      case CardType.DrawTwo:
        score = 80;
        break;
      case CardType.Skip:
        score = 70;
        break;
      case CardType.Reverse:
        // More valuable in 2-player (acts as Skip)
        score = playerCount === 2 ? 70 : 60;
        break;
      case CardType.Number:
        // Prefer playing cards matching dominant color
        if (card.color === dominantColor) {
          score = 50;
        } else {
          score = 40;
        }
        // Bonus for high-value numbers (shed them early to reduce risk)
        score += (card.value ?? 0) * 0.5;
        break;
      case CardType.Wild:
        score = 10;
        break;
      case CardType.WildDrawFour:
        score = 5;
        break;
    }

    return { card, handIndex, score };
  });
}

/**
 * Chooses the best color for a Wild/WD4 play.
 * Picks the color most represented in the AI's hand (excluding the wild being played).
 */
export function chooseBestColor(hand: Card[], excludeCardId?: string): CardColor {
  const counts: Record<string, number> = {
    [CardColor.Red]: 0,
    [CardColor.Yellow]: 0,
    [CardColor.Blue]: 0,
    [CardColor.Green]: 0,
  };

  for (const card of hand) {
    if (excludeCardId && card.id === excludeCardId) continue;
    if (card.color && card.color in counts) {
      counts[card.color]!++;
    }
  }

  let bestColor = CardColor.Red;
  let bestCount = -1;

  for (const color of ALL_COLORS) {
    const count = counts[color] ?? 0;
    if (count > bestCount) {
      bestCount = count;
      bestColor = color;
    }
  }

  return bestColor;
}

/**
 * Returns the dominant (most common) color in a hand.
 */
function getDominantColor(hand: Card[]): CardColor | null {
  const counts: Record<string, number> = {};

  for (const card of hand) {
    if (card.color) {
      counts[card.color] = (counts[card.color] ?? 0) + 1;
    }
  }

  let bestColor: CardColor | null = null;
  let bestCount = 0;

  for (const [color, count] of Object.entries(counts)) {
    if (count > bestCount) {
      bestCount = count;
      bestColor = color as CardColor;
    }
  }

  return bestColor;
}

/**
 * Default AI turn delay range in milliseconds.
 */
export const AI_TURN_DELAY = {
  min: 800,
  max: 1500,
} as const;

/**
 * Returns a random delay within the AI turn delay range.
 * Useful for realistic pacing in UI.
 */
export function getAITurnDelay(randomFn?: () => number): number {
  const random = randomFn ? randomFn() : Math.random();
  return Math.floor(AI_TURN_DELAY.min + random * (AI_TURN_DELAY.max - AI_TURN_DELAY.min));
}
