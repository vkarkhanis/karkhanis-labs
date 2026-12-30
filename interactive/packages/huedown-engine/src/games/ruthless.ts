import { drawCardsForPlayer, getNextPlayerIndex, resolveAction } from '../core/ActionResolver';
import { ALL_COLORS, CardType, getCardPoints, isWildCard, type Card } from '../models/Card';
import { GamePhase, getTopDiscard, type GameState } from '../models/GameState';
import { removeCardFromHand, type Player } from '../models/Player';
import { withResult } from './classic';
import type { GameRules, RandomFn } from './GameRules';
import { ruthlessComputer } from './ruthlessComputer';
import {
  BOUNTY_DRAW,
  COMEBACK_CARDS,
  DEBT_COVERS,
  GHOST_CARDS,
  GHOST_LIMIT,
  canPlayRuthless,
  crownHolder,
  drawSize,
  isShield,
  mostNewDebt,
  penaltyLeft,
  ruthlessData,
  type RuthlessData,
  type RuthlessMove,
} from './ruthlessState';

function buildDeck(): Card[] {
  const cards: Card[] = [];
  const add = (
    copies: number,
    name: string,
    type: CardType,
    color: Card['color'] = null,
    value: number | null = null,
  ) => {
    for (let copy = 1; copy <= copies; copy++) {
      cards.push({ id: `${name}-${copy}`, type, color, value });
    }
  };

  for (const color of ALL_COLORS) {
    const name = color.toLowerCase();
    for (let value = 0; value <= 9; value++) {
      add(2, `${name}-${value}`, CardType.Number, color, value);
    }
    add(3, `${name}-skip`, CardType.Skip, color);
    add(3, `${name}-reverse`, CardType.Reverse, color);
    add(3, `${name}-draw2`, CardType.DrawTwo, color);
    add(2, `${name}-draw3`, CardType.DrawThree, color);
  }
  add(8, 'wild', CardType.Wild);
  add(4, 'wild-draw5', CardType.WildDrawFive);
  add(4, 'wild-draw10', CardType.WildDrawTen);
  return cards;
}

// ---- Changing the state ----

function withData(state: GameState, changes: Partial<RuthlessData>): GameState {
  return { ...state, gameData: { ...ruthlessData(state), ...changes } };
}

/** A copy of the list with one player's value changed. */
function replaced<T>(list: readonly T[], index: number, value: T): T[] {
  return list.map((old, i) => (i === index ? value : old));
}

function withPlayer(state: GameState, playerIndex: number, player: Player): GameState {
  return { ...state, players: replaced(state.players, playerIndex, player) };
}

function nextTurn(state: GameState): GameState {
  const { currentPlayerIndex, direction, players } = state;
  return {
    ...state,
    currentPlayerIndex: getNextPlayerIndex(currentPlayerIndex, direction, players.length),
  };
}

function winRound(state: GameState, winner: number): GameState {
  return {
    ...state,
    phase: GamePhase.RoundEnd,
    roundWinner: winner,
    huedownPenaltyTarget: null,
  };
}

function drawFor(
  state: GameState,
  playerIndex: number,
  count: number,
  randomFn?: RandomFn,
): GameState {
  const { updatedPlayers, updatedDeck } = drawCardsForPlayer(
    state.players,
    state.deck,
    playerIndex,
    count,
    randomFn,
  );
  return { ...state, players: updatedPlayers, deck: updatedDeck };
}

/** Puts cards under the discard pile. */
function discardUnder(state: GameState, cards: Card[]): GameState {
  const { drawPile, discardPile } = state.deck;
  return { ...state, deck: { drawPile, discardPile: [...cards, ...discardPile] } };
}

/** Swaps a player's whole hand for new cards. */
function newHand(
  state: GameState,
  playerIndex: number,
  count: number,
  randomFn?: RandomFn,
): GameState {
  const player = state.players[playerIndex]!;
  const emptied = withPlayer(state, playerIndex, { ...player, hand: [] });
  return drawFor(discardUnder(emptied, player.hand), playerIndex, count, randomFn);
}

/**
 * Turns a player with too many cards into a ghost, and ends the round if only one player is left.
 *
 * @param pushedBy The ghost whose play gave them the cards and who can come back, if there is one
 */
function checkGhost(
  state: GameState,
  playerIndex: number,
  pushedBy: number | null,
  randomFn?: RandomFn,
): GameState {
  if (state.players[playerIndex]!.hand.length < GHOST_LIMIT) return state;

  const { ghosts, debt } = ruthlessData(state);
  const restarted = newHand(state, playerIndex, GHOST_CARDS, randomFn);
  if (ghosts[playerIndex]) return restarted;

  let nowGhosts = replaced(ghosts, playerIndex, true);
  let next = withData(restarted, { debt: replaced(debt, playerIndex, 0) });
  if (pushedBy !== null && ghosts[pushedBy]) {
    nowGhosts = replaced(nowGhosts, pushedBy, false);
    next = newHand(next, pushedBy, COMEBACK_CARDS, randomFn);
  }
  next = withData(next, { ghosts: nowGhosts });

  const isLastPlayer = nowGhosts.filter((ghost) => !ghost).length === 1;
  return isLastPlayer ? winRound(next, nowGhosts.indexOf(false)) : next;
}

/** After a 0: everyone draws a card for each of their tokens, starting after the one who played it. */
function payInterest(state: GameState, playedBy: number, randomFn?: RandomFn): GameState {
  let next = state;
  let playerIndex = playedBy;
  for (let i = 0; i < state.players.length && next.phase === GamePhase.Playing; i++) {
    playerIndex = getNextPlayerIndex(playerIndex, state.direction, state.players.length);
    const tokens = ruthlessData(next).debt[playerIndex]!;
    if (tokens === 0) continue;
    next = drawFor(next, playerIndex, tokens, randomFn);
    next = checkGhost(next, playerIndex, playedBy, randomFn);
  }
  return next;
}

/** Closes the Huedown penalty window if its player no longer has one card. */
function checkHuedownTarget(state: GameState): GameState {
  const target = state.huedownPenaltyTarget;
  if (target === null || state.players[target]!.hand.length === 1) return state;
  return { ...state, huedownPenaltyTarget: null };
}

/** The player who must call Huedown now: this one, if they went down to one card without calling. */
function huedownTargetAfter(state: GameState, playerIndex: number, cardsBefore: number) {
  const { hand, hasCalledHuedown } = state.players[playerIndex]!;
  return hand.length === 1 && cardsBefore > 1 && !hasCalledHuedown ? playerIndex : null;
}

// ---- Special moves ----

type TakePenalty = Extract<RuthlessMove, { kind: 'takePenalty' }>;

function takePenalty(
  state: GameState,
  playerIndex: number,
  { shieldCardId, debt: newDebt = 0 }: TakePenalty,
  randomFn?: RandomFn,
): GameState | null {
  const { penalty } = ruthlessData(state);
  if (!penalty) return null;

  const { hand } = state.players[playerIndex]!;
  const shield = hand.find((card) => card.id === shieldCardId);
  if (shieldCardId !== undefined && !(shield && isShield(state, shield))) return null;

  const left = penaltyLeft(penalty, shield);
  if (!Number.isInteger(newDebt) || newDebt < 0 || newDebt > mostNewDebt(state, shield))
    return null;

  const hadCrown = crownHolder(state) === playerIndex;
  let next = withData(state, { penalty: null });
  if (shield) next = playShield(next, playerIndex, shield, randomFn);
  if (next.phase !== GamePhase.Playing) return next;

  // Interest on a 0 can make this player a ghost, and ghosts can't take debt
  const tokens = ruthlessData(next).ghosts[playerIndex] ? 0 : newDebt;
  const nowInDebt = ruthlessData(next).debt;
  next = withData(next, {
    debt: replaced(nowInDebt, playerIndex, nowInDebt[playerIndex]! + tokens),
  });

  const cardsBefore = next.players[playerIndex]!.hand.length;
  next = drawFor(next, playerIndex, Math.max(0, left - tokens * DEBT_COVERS), randomFn);
  const cardsNow = next.players[playerIndex]!.hand.length;
  if (cardsNow === 0) {
    // The Shield was their last card
    const refilled = refillHand(next, playerIndex, randomFn);
    if (!refilled) return winRound(next, playerIndex);
    next = refilled;
  }

  const { playedBy, byGhost } = penalty;
  next = checkGhost(next, playerIndex, byGhost ? playedBy : null, randomFn);
  if (next.phase !== GamePhase.Playing) return next;

  const huedownPenaltyTarget = huedownTargetAfter(next, playerIndex, hand.length);
  const earnsBounty =
    hadCrown && cardsNow - cardsBefore >= BOUNTY_DRAW && next.players[playedBy]!.hand.length > 1;
  return nextTurn({
    ...next,
    huedownPenaltyTarget,
    question: earnsBounty ? { kind: 'bounty', waitingFor: [playedBy] } : undefined,
  });
}

function playShield(
  state: GameState,
  playerIndex: number,
  shield: Card,
  randomFn?: RandomFn,
): GameState {
  const [, player] = removeCardFromHand(state.players[playerIndex]!, shield.id);
  const { drawPile, discardPile } = state.deck;
  const played = {
    ...withPlayer(state, playerIndex, player),
    deck: { drawPile, discardPile: [...discardPile, shield] },
  };
  return shield.value === 0 ? payInterest(played, playerIndex, randomFn) : played;
}

function repay(state: GameState, playerIndex: number): GameState | null {
  const { penalty, debt, hasDrawn } = ruthlessData(state);
  const tokens = debt[playerIndex]!;
  if (penalty || hasDrawn || tokens === 0) return null;
  const paid = withData(state, { debt: replaced(debt, playerIndex, tokens - 1) });
  return nextTurn({ ...paid, huedownPenaltyTarget: null });
}

function discardForBounty(state: GameState, playerIndex: number, cardId: string): GameState | null {
  const before = state.players[playerIndex]!;
  const [card, player] = removeCardFromHand(before, cardId);
  if (!card) return null;
  const next = discardUnder(withPlayer(state, playerIndex, player), [card]);
  return {
    ...next,
    question: undefined,
    huedownPenaltyTarget: huedownTargetAfter(next, playerIndex, before.hand.length),
  };
}

/** Gives a ghost new cards. Anybody else wins with an empty hand. */
function refillHand(state: GameState, playerIndex: number, randomFn?: RandomFn): GameState | null {
  if (!ruthlessData(state).ghosts[playerIndex]) return null;
  return drawFor(state, playerIndex, GHOST_CARDS, randomFn);
}

/** Huedown Ruthless. */
export const ruthlessRules: GameRules = {
  id: 'ruthless',
  buildDeck: () => buildDeck(),
  isValidFirstDiscard: (card) => card.type === CardType.Number,
  startRound: (state) => {
    const gameData: RuthlessData = {
      debt: state.players.map(() => 0),
      ghosts: state.players.map(() => false),
      penalty: null,
      hasDrawn: false,
    };
    return { ...state, gameData };
  },

  canPlay: canPlayRuthless,
  needsColor: isWildCard,
  applyCard: (state, card, chosenColor, randomFn) => {
    const playedBy = state.currentPlayerIndex;
    const { penalty, ghosts } = ruthlessData(state);
    const played = withData(state, { hasDrawn: false });
    const size = drawSize(card);
    if (size > 0) {
      const total = (penalty?.total ?? 0) + size;
      const byGhost = ghosts[playedBy]!;
      return nextTurn(withData(played, { penalty: { total, size, playedBy, byGhost } }));
    }

    const { players, deck, direction } = played;
    const next = withResult(
      played,
      resolveAction(card, playedBy, players, deck, direction, chosenColor, randomFn),
    );
    return card.value === 0 ? checkHuedownTarget(payInterest(next, playedBy, randomFn)) : next;
  },
  cardPoints: getCardPoints,

  makeSpecialMove: (state, playerIndex, specialMove, randomFn) => {
    const move = specialMove as RuthlessMove;
    if (state.question) {
      return move.kind === 'bounty' ? discardForBounty(state, playerIndex, move.cardId) : null;
    }
    if (move.kind === 'takePenalty') return takePenalty(state, playerIndex, move, randomFn);
    return move.kind === 'repay' ? repay(state, playerIndex) : null;
  },

  refillHand,
  canDrawOrPass: (state) => !ruthlessData(state).penalty,
  afterDraw: (state, randomFn) =>
    checkGhost(withData(state, { hasDrawn: true }), state.currentPlayerIndex, null, randomFn),
  beforePass: (state) => withData(state, { hasDrawn: false }),

  twists: (before, after) => {
    const [old, now] = [ruthlessData(before), ruthlessData(after)];
    const playersWho = (test: (playerIndex: number) => boolean) =>
      before.players.filter((_, i) => test(i)).length;
    const top = getTopDiscard(after)!;
    const isNewTop = top.id !== getTopDiscard(before)!.id;
    const isTaken = old.penalty && !now.penalty;
    const winner = after.roundWinner;
    const hasLastPlayerWon = winner !== null && after.players[winner]!.hand.length > 0;

    const counts = {
      'penalty passed on': old.penalty && now.penalty ? 1 : 0,
      Shield: isTaken && isNewTop && drawSize(top) === 0 ? 1 : 0,
      'player borrows': playersWho((i) => now.debt[i]! > old.debt[i]!),
      'interest paid': isNewTop && top.value === 0 ? playersWho((i) => old.debt[i]! > 0) : 0,
      'new ghost': playersWho((i) => !old.ghosts[i] && now.ghosts[i]!),
      'ghost comes back': playersWho((i) => old.ghosts[i]! && !now.ghosts[i]),
      'win as the last player': hasLastPlayerWon ? 1 : 0,
    };
    return Object.entries(counts).flatMap(([name, times]) => Array<string>(times).fill(name));
  },

  computer: ruthlessComputer,
};
