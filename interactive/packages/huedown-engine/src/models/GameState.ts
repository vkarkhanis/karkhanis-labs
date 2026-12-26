/**
 * Huedown GameState — the complete state of a Huedown game at any point in time.
 */

import { Card, CardColor } from './Card';
import { DeckState } from './Deck';
import { Player } from './Player';

/**
 * Direction of play.
 */
export enum PlayDirection {
  Clockwise = 'CLOCKWISE',
  CounterClockwise = 'COUNTER_CLOCKWISE',
}

/**
 * Game mode.
 */
export enum GameMode {
  SinglePlayer = 'SINGLE_PLAYER',
  LocalMultiplayer = 'LOCAL_MULTIPLAYER',
}

/**
 * Phase of the game lifecycle.
 */
export enum GamePhase {
  /** Game has not started yet */
  Setup = 'SETUP',
  /** Game is in progress */
  Playing = 'PLAYING',
  /** A round has ended (someone emptied their hand) */
  RoundEnd = 'ROUND_END',
  /** Game is over (someone reached 500 points) */
  GameOver = 'GAME_OVER',
}

/**
 * Configuration for creating a new game.
 */
export interface GameConfig {
  /** Which game to play, for example "classic", which is the default. See `GameRules` */
  game?: string;
  /** Game mode */
  mode: GameMode;
  /** Player names (for human players) */
  playerNames: string[];
  /** Number of AI opponents (only for SinglePlayer mode) */
  aiPlayerCount: number;
  /** Optional seed for deterministic shuffling (useful for tests) */
  seed?: number;
  /** Points needed to win the overall game (default: 500) */
  winningScore?: number;
}

/**
 * Something players must answer before the game goes on, such as a bid. Nobody can play, draw or
 * pass until then. A game can add its own details.
 */
export interface Question {
  /** What is asked */
  readonly kind: string;
  /** Indexes of the players who still have to answer, in any order */
  readonly waitingFor: readonly number[];
  readonly [detail: string]: unknown;
}

/**
 * A move that is not playing, drawing or passing: an answer to a `Question`, or something the
 * current player may choose to do. A game can add its own details.
 */
export interface SpecialMove {
  readonly kind: string;
  readonly [detail: string]: unknown;
}

/**
 * The complete game state. It is plain data, so it can be saved as JSON.
 * Every field needed to reconstruct the game at any point.
 */
export interface GameState {
  /** Game configuration */
  config: GameConfig;
  /** Current game phase */
  phase: GamePhase;
  /** All players (human + AI) */
  players: Player[];
  /** Deck state (draw pile + discard pile) */
  deck: DeckState;
  /** Index of the player whose turn it is */
  currentPlayerIndex: number;
  /** Current direction of play */
  direction: PlayDirection;
  /** The currently enforced color (important after Wild cards) */
  currentColor: CardColor | null;
  /** Cumulative scores across rounds (indexed by player ID) */
  scores: Record<string, number>;
  /** Index of the round winner (null if round not ended) */
  roundWinner: number | null;
  /** Index of the overall game winner (null if game not over) */
  gameWinner: number | null;
  /** Current round number (1-indexed) */
  roundNumber: number;
  /** Whether Huedown penalty window is open for a given player index */
  huedownPenaltyTarget: number | null;
  /** What players must answer now, if anything. Classic has no questions */
  question?: Question;
  /** What only this game needs to remember, as plain data. Classic has none */
  gameData?: unknown;
}

/**
 * Gets the top card of the discard pile.
 */
export function getTopDiscard(state: GameState): Card | null {
  const { discardPile } = state.deck;
  if (discardPile.length === 0) return null;
  return discardPile[discardPile.length - 1]!;
}
