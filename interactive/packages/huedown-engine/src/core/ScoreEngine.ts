/**
 * Huedown Score Engine — point calculation per the classic rules.
 *
 * Scoring:
 * - Number cards: face value (0–9)
 * - Skip, Reverse, Draw Two: 20 points each
 * - Wild, Wild Draw Four: 50 points each
 *
 * The round winner scores the total point value of all cards
 * remaining in opponents' hands.
 */

import { rulesOf } from '../games';
import { Card, getCardPoints } from '../models/Card';
import { GameState, GamePhase } from '../models/GameState';

/**
 * Breakdown of a single player's remaining hand value.
 */
export interface PlayerScoreBreakdown {
  /** Player ID */
  playerId: string;
  /** Player name */
  playerName: string;
  /** Total points from remaining cards */
  points: number;
  /** Number of cards remaining */
  cardCount: number;
}

/**
 * Full round scoring result.
 */
export interface RoundScoreResult {
  /** Index of the round winner */
  winnerIndex: number;
  /** Points scored by the winner this round */
  roundPoints: number;
  /** Breakdown per player */
  breakdown: PlayerScoreBreakdown[];
}

/**
 * Calculates the total point value of a hand.
 */
export function calculateHandPoints(
  hand: Card[],
  cardPoints: (card: Card) => number = getCardPoints,
): number {
  return hand.reduce((sum, card) => sum + cardPoints(card), 0);
}

/**
 * Calculates the round score for the winner.
 * The winner scores the sum of all points from all other players' hands.
 *
 * @param state The game state at round end (phase must be RoundEnd)
 * @returns RoundScoreResult or null if the game is not in RoundEnd phase
 */
export function calculateRoundScore(state: GameState): RoundScoreResult | null {
  if (state.phase !== GamePhase.RoundEnd || state.roundWinner === null) {
    return null;
  }

  const { cardPoints } = rulesOf(state);
  const breakdown: PlayerScoreBreakdown[] = state.players.map((player) => ({
    playerId: player.id,
    playerName: player.name,
    points: calculateHandPoints(player.hand, cardPoints),
    cardCount: player.hand.length,
  }));

  // Winner scores points from ALL other players' hands
  const roundPoints = breakdown.reduce((sum, entry, index) => {
    if (index === state.roundWinner) return sum;
    return sum + entry.points;
  }, 0);

  return {
    winnerIndex: state.roundWinner,
    roundPoints,
    breakdown,
  };
}

/**
 * Applies the round score to the game state's cumulative scores.
 * Also checks if the winner has reached the winning score threshold (game over).
 *
 * @param state Game state at RoundEnd
 * @returns Updated game state with scores applied and phase potentially set to GameOver
 */
export function applyRoundScore(state: GameState): GameState | null {
  const result = calculateRoundScore(state);
  if (!result) return null;

  const winnerId = state.players[result.winnerIndex]!.id;
  const winningScore = state.config.winningScore ?? 500;

  // Apply score
  const newScores = { ...state.scores };
  newScores[winnerId] = (newScores[winnerId] ?? 0) + result.roundPoints;

  // Check for game winner
  if (newScores[winnerId]! >= winningScore) {
    return {
      ...state,
      scores: newScores,
      phase: GamePhase.GameOver,
      gameWinner: result.winnerIndex,
    };
  }

  return {
    ...state,
    scores: newScores,
  };
}

/**
 * Returns the current leader (player with highest cumulative score).
 */
export function getLeader(state: GameState): { playerIndex: number; score: number } | null {
  let bestIndex = -1;
  let bestScore = -1;

  for (let i = 0; i < state.players.length; i++) {
    const score = state.scores[state.players[i]!.id] ?? 0;
    if (score > bestScore) {
      bestScore = score;
      bestIndex = i;
    }
  }

  if (bestIndex === -1) return null;
  return { playerIndex: bestIndex, score: bestScore };
}
