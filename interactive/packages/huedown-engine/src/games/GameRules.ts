import type { AIAction } from '../core/AIPlayer';
import type { Card, CardColor } from '../models/Card';
import type { GameState, SpecialMove } from '../models/GameState';

/** A random number from 0 up to 1. */
export type RandomFn = () => number;

/** How a game's computer players decide. They only choose: the engine still checks every move. */
export interface ComputerPlayer {
  /**
   * What to do now: play a card, draw, or make a special move. Also asked for the answer when
   * `state.question` waits for this player.
   */
  chooseAction(state: GameState, playerIndex: number, randomFn: RandomFn): AIAction;
  /** What to do with a card they just drew, or null to pass. */
  chooseAfterDraw(
    state: GameState,
    playerIndex: number,
    drawnCard: Card,
    randomFn: RandomFn,
  ): AIAction | null;
}

/**
 * Everything that makes one Huedown game different from another. The engine does the rest: dealing,
 * drawing, passing, the Huedown call, winning a round and the winning score.
 *
 * Every function returns a new state and leaves the one it was given alone. `randomFn` is missing
 * in games without a seed.
 */
export interface GameRules {
  /** The name used in `GameConfig.game`. It is saved with a game, so it must never change. */
  readonly id: string;

  /** All cards, in any order. The engine shuffles them. */
  buildDeck(randomFn?: RandomFn): Card[];
  /** Whether a round can start with this card on the discard pile. */
  isValidFirstDiscard(card: Card): boolean;
  /**
   * Applies the first card's effect, and sets up `gameData`. The data of the last round is still
   * there, so a game can keep some of it.
   */
  startRound(state: GameState, firstCard: Card, randomFn?: RandomFn): GameState;

  /** Whether the current player can play this card from their hand. */
  canPlay(state: GameState, card: Card): boolean;
  /** Whether a player must choose a color when they play this card. */
  needsColor(card: Card): boolean;
  /**
   * Applies the effect of a played card and moves on to the next player, or opens a `question`.
   * The card is already on the discard pile. Not called for a last card that wins.
   */
  applyCard(state: GameState, card: Card, chosenColor?: CardColor, randomFn?: RandomFn): GameState;
  /** Points the round winner gets for this card in somebody else's hand. */
  cardPoints(card: Card): number;

  /**
   * An answer to the open question, or a special move the current player chose to make. Returns null
   * if it is not allowed. The engine has checked that it is this player's move. Clear `question`
   * when the last answer is in.
   */
  makeSpecialMove?(
    state: GameState,
    playerIndex: number,
    move: SpecialMove,
    randomFn?: RandomFn,
  ): GameState | null;

  /**
   * Gives new cards to a player who just played their last card. Returns null if they win the round
   * instead, which is what happens in a game without this rule. The card's effect comes after it.
   */
  refillHand?(state: GameState, playerIndex: number, randomFn?: RandomFn): GameState | null;
  /** Whether the current player can draw or pass now. If not, they must play or make a special move. */
  canDrawOrPass?(state: GameState): boolean;
  /** Called when the current player has drawn a card for their turn. It can end the round. */
  afterDraw?(state: GameState, randomFn?: RandomFn): GameState;
  /** Called when the current player passes, before the next player's turn. */
  beforePass?(state: GameState): GameState;
  /** Names of the notable things that happened in one move, for the simulation to count. */
  twists?(before: GameState, after: GameState): string[];

  readonly computer: ComputerPlayer;
}
