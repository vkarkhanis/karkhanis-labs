/**
 * Huedown GameState — the complete state of a Huedown game at any point in time.
 */

import { CardColor } from './Card';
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
 * The complete game state.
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
}
