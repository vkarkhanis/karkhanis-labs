import {
  resolveAction,
  resolveFirstDiscardAction,
  type ActionResult,
} from '../core/ActionResolver';
import { chooseAction, chooseAfterDraw } from '../core/AIPlayer';
import { canPlayCard, isValidFirstDiscard } from '../core/RuleEngine';
import { getCardPoints, isWildCard } from '../models/Card';
import { buildDeck } from '../models/Deck';
import { getTopDiscard, type GameState } from '../models/GameState';
import type { GameRules } from './GameRules';

/** The state after `resolveAction`. */
export function withResult(state: GameState, result: ActionResult): GameState {
  return {
    ...state,
    players: result.players,
    deck: result.deck,
    direction: result.direction,
    currentPlayerIndex: result.nextPlayerIndex,
  };
}

/** Huedown Classic. */
export const classicRules: GameRules = {
  id: 'classic',
  buildDeck: () => buildDeck(),
  isValidFirstDiscard,
  startRound: (state, firstCard, randomFn) =>
    withResult(
      state,
      resolveFirstDiscardAction(
        firstCard,
        state.players,
        state.deck,
        state.direction,
        randomFn,
        state.currentPlayerIndex,
      ),
    ),
  canPlay: (state, card) => {
    const top = getTopDiscard(state);
    const player = state.players[state.currentPlayerIndex];
    return !!top && !!player && canPlayCard(card, top, state.currentColor, player.hand);
  },
  needsColor: isWildCard,
  applyCard: (state, card, chosenColor, randomFn) =>
    withResult(
      state,
      resolveAction(
        card,
        state.currentPlayerIndex,
        state.players,
        state.deck,
        state.direction,
        chosenColor,
        randomFn,
      ),
    ),
  cardPoints: getCardPoints,
  computer: { chooseAction, chooseAfterDraw },
};
