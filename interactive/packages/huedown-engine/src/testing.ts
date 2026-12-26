import { chooseBestColor, AIActionType } from './core/AIPlayer';
import { getNextPlayerIndex } from './core/ActionResolver';
import type { GameRules } from './games/GameRules';
import { ALL_COLORS, CardColor, CardType, isWildCard, type Card } from './models/Card';
import { drawCard } from './models/Deck';
import { getTopDiscard, type GameState } from './models/GameState';
import { addCardsToHand, removeCardFromHand } from './models/Player';

export const MAX_BID = 3;

interface Bid {
  playerIndex: number;
  count: number;
  color: CardColor;
}

const bidsIn = (state: GameState) => (state.gameData as { bids: Bid[] }).bids;

/** Moves on from the player whose turn it is. */
const nextTurn = (state: GameState): GameState => ({
  ...state,
  currentPlayerIndex: getNextPlayerIndex(
    state.currentPlayerIndex,
    state.direction,
    state.players.length,
  ),
});

function drawFor(state: GameState, playerIndex: number, count: number, randomFn?: () => number) {
  let { deck } = state;
  const drawn: Card[] = [];
  for (let i = 0; i < count; i++) {
    const [card, rest] = drawCard(deck, randomFn);
    deck = rest;
    if (card) drawn.push(card);
  }
  const players = state.players.map((p, i) => (i === playerIndex ? addCardsToHand(p, drawn) : p));
  return { ...state, deck, players };
}

function bid(state: GameState, bids: Bid[], randomFn?: () => number): GameState {
  const waitingFor = state.question!.waitingFor.filter((i) => i !== bids.at(-1)!.playerIndex);
  const waiting = {
    ...state,
    gameData: { bids },
    question: { ...state.question!, waitingFor },
  };
  if (waitingFor.length > 0) return waiting;

  const winner = bids.reduce((best, other) => (other.count > best.count ? other : best));
  const paid = drawFor(waiting, winner.playerIndex, winner.count, randomFn);
  return nextTurn({
    ...paid,
    currentColor: winner.color,
    question: undefined,
    gameData: { bids: [] },
  });
}

function trade(state: GameState, cardId: unknown, randomFn?: () => number): GameState | null {
  const playerIndex = state.currentPlayerIndex;
  const [card, player] = removeCardFromHand(state.players[playerIndex]!, String(cardId));
  if (!card) return null;

  const players = state.players.map((p, i) => (i === playerIndex ? player : p));
  const { drawPile, discardPile } = state.deck;
  const deck = { drawPile, discardPile: [card, ...discardPile] };
  return nextTurn(drawFor({ ...state, players, deck }, playerIndex, 1, randomFn));
}

/**
 * A small game that only tests use. It proves that the engine, the store and the simulation can run
 * rules other than Classic, and it is not in any app.
 *
 * - The deck has two of each number from 1 to 9 per color, and 8 Wild cards.
 * - You can play the same color or a higher number.
 * - A Wild asks everyone for a bid. The highest bidder draws that many cards and chooses the color.
 * - Instead of playing or drawing, you can trade a card for a new one, which ends your turn.
 * - Every card is worth 1 point.
 */
export const biddingGame: GameRules = {
  id: 'test-bidding',

  buildDeck: () => [
    ...ALL_COLORS.flatMap((color) =>
      Array.from({ length: 18 }, (_, i) => ({
        id: `${color}-${i}`,
        type: CardType.Number,
        color,
        value: 1 + (i % 9),
      })),
    ),
    ...Array.from({ length: 8 }, (_, i) => ({
      id: `wild-${i}`,
      type: CardType.Wild,
      color: null,
      value: null,
    })),
  ],
  isValidFirstDiscard: (card) => !isWildCard(card),
  startRound: (state) => ({ ...state, gameData: { bids: [] } }),

  canPlay: (state, card) =>
    isWildCard(card) ||
    card.color === state.currentColor ||
    card.value! > (getTopDiscard(state)?.value ?? 9),
  needsColor: () => false,
  applyCard: (state, card) =>
    isWildCard(card)
      ? { ...state, question: { kind: 'bid', waitingFor: state.players.map((_, i) => i) } }
      : nextTurn(state),
  cardPoints: () => 1,

  makeSpecialMove: (state, playerIndex, move, randomFn) => {
    if (state.question) {
      const count = Number(move.count);
      if (move.kind !== 'bid' || !(count >= 0 && count <= MAX_BID)) return null;
      const color = move.color as CardColor;
      return bid(state, [...bidsIn(state), { playerIndex, count, color }], randomFn);
    }
    return move.kind === 'trade' ? trade(state, move.cardId, randomFn) : null;
  },

  computer: {
    chooseAction: (state, playerIndex, randomFn) => {
      const { hand } = state.players[playerIndex]!;
      if (state.question) {
        const count = Math.floor(randomFn() * (MAX_BID + 1));
        const move = { kind: 'bid', count, color: chooseBestColor(hand) };
        return { type: AIActionType.SpecialMove, move };
      }
      const cardIndex = hand.findIndex((card) => biddingGame.canPlay(state, card));
      if (cardIndex >= 0) {
        const shouldCallHuedown = hand.length === 2;
        return { type: AIActionType.PlayCard, cardIndex, shouldCallHuedown };
      }
      return randomFn() < 0.2
        ? { type: AIActionType.SpecialMove, move: { kind: 'trade', cardId: hand[0]!.id } }
        : { type: AIActionType.DrawCard };
    },
    chooseAfterDraw: (state, playerIndex, drawnCard) =>
      biddingGame.canPlay(state, drawnCard)
        ? {
            type: AIActionType.PlayCard,
            cardIndex: state.players[playerIndex]!.hand.indexOf(drawnCard),
          }
        : null,
  },
};
