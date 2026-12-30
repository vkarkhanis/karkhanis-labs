// Models
export { CardColor, CardType, ALL_COLORS } from './models/Card';
export type { Card } from './models/Card';
export { getCardPoints, getCardLabel, isActionCard, isWildCard } from './models/Card';

export { buildDeck, createDeckState, drawCard, reshuffleDiscardIntoDraw } from './models/Deck';
export type { DeckState } from './models/Deck';

export { createPlayer, addCardsToHand, removeCardFromHand, getHandSize, resetHuedownCall } from './models/Player';
export type { Player } from './models/Player';

export { PlayDirection, GameMode, GamePhase } from './models/GameState';
export type { GameConfig, GameState, Question, SpecialMove } from './models/GameState';

// Games
export { registerGame, getGameRules, rulesOf } from './games';
export type { GameRules, ComputerPlayer, RandomFn } from './games/GameRules';
export {
  BOUNTY_DRAW,
  COMEBACK_CARDS,
  DEBT_COVERS,
  GHOST_CARDS,
  GHOST_LIMIT,
  MAX_DEBT,
  crownHolder,
  drawSize,
  isShield,
  mostNewDebt,
  penaltyLeft,
  ruthlessData,
} from './games/ruthlessState';
export type { Penalty, RuthlessData, RuthlessMove } from './games/ruthlessState';

// Core
export { canPlayCard, getPlayableCards, wasWildDrawFourLegal, isValidFirstDiscard } from './core/RuleEngine';

export {
  resolveAction,
  resolveFirstDiscardAction,
  getNextPlayerIndex,
  reverseDirection,
} from './core/ActionResolver';
export type { ActionResult } from './core/ActionResolver';

export {
  createGame,
  playCard,
  drawCardAction,
  passTurn,
  canDrawOrPass,
  makeSpecialMove,
  movingPlayers,
  callHuedown,
  challengeHuedown,
  getTopDiscard,
  getCurrentPlayerPlayableCards,
  endRound,
  startNewRound,
} from './core/GameEngine';
export type { GameEvents } from './core/GameEngine';

export {
  calculateHandPoints,
  calculateRoundScore,
  applyRoundScore,
  getLeader,
} from './core/ScoreEngine';
export type { PlayerScoreBreakdown, RoundScoreResult } from './core/ScoreEngine';

export { AIActionType, chooseAction, chooseAfterDraw, chooseBestColor, getAITurnDelay, AI_TURN_DELAY } from './core/AIPlayer';
export type { AIAction } from './core/AIPlayer';

// Utils
export { validateGameConfig, getTotalPlayerCount } from './utils/validators';
export type { ValidationResult } from './utils/validators';
