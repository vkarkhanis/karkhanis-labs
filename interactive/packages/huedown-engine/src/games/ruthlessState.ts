import { canPlayCard } from '../core/RuleEngine';
import { CardType, isWildCard, type Card } from '../models/Card';
import { getTopDiscard, type GameState } from '../models/GameState';

/** The most debt tokens a player can hold. */
export const MAX_DEBT = 3;
/** Cards of a penalty that one debt token covers. */
export const DEBT_COVERS = 3;
/** A player with this many cards becomes a ghost. */
export const GHOST_LIMIT = 25;
/** New cards for a player who becomes a ghost, and for a ghost whose hand runs out. */
export const GHOST_CARDS = 3;
/** New cards for a ghost who comes back. */
export const COMEBACK_CARDS = 7;
/** Cards the crown's wearer must draw for a penalty to earn a bounty. */
export const BOUNTY_DRAW = 4;

/** What the draw cards played so far add up to. The current player is facing it. */
export interface Penalty {
  readonly total: number;
  /** Size of the last draw card. Only one of this size or bigger can pass the penalty on */
  readonly size: number;
  /** Who played the last draw card */
  readonly playedBy: number;
  /** Whether they were a ghost when they played it */
  readonly byGhost: boolean;
}

/** What Ruthless keeps in `gameData`. Lists are in the order of the players. */
export interface RuthlessData {
  /** Debt tokens of each player */
  readonly debt: readonly number[];
  readonly ghosts: readonly boolean[];
  readonly penalty: Penalty | null;
  /** Whether the current player has drawn a card this turn, so they can't repay any more */
  readonly hasDrawn: boolean;
}

/**
 * The special moves of Ruthless:
 * - `takePenalty` takes the penalty: first the Shield, then new debt tokens, then drawing the rest
 * - `repay` gives back one debt token and ends the turn
 * - `bounty` answers the question of the same name with the card to discard
 */
export type RuthlessMove =
  | { readonly kind: 'takePenalty'; readonly shieldCardId?: string; readonly debt?: number }
  | { readonly kind: 'repay' }
  | { readonly kind: 'bounty'; readonly cardId: string };

const DRAW_SIZES: Partial<Record<CardType, number>> = {
  [CardType.DrawTwo]: 2,
  [CardType.DrawThree]: 3,
  [CardType.WildDrawFive]: 5,
  [CardType.WildDrawTen]: 10,
};

/** How much a card adds to a penalty, or 0 if it is not a draw card. */
export function drawSize(card: Card): number {
  return DRAW_SIZES[card.type] ?? 0;
}

export function ruthlessData(state: GameState): RuthlessData {
  return state.gameData as RuthlessData;
}

/** Whether the current player could use this card as a Shield. */
export function isShield(state: GameState, card: Card): boolean {
  const { penalty, debt } = ruthlessData(state);
  const player = state.currentPlayerIndex;
  const isLastCardInDebt = state.players[player]!.hand.length === 1 && debt[player]! > 0;
  return (
    !!penalty &&
    card.type === CardType.Number &&
    card.color === state.currentColor &&
    !isLastCardInDebt
  );
}

/** What is left of a penalty after a Shield, if there is one. */
export function penaltyLeft(penalty: Penalty, shield?: Card): number {
  return Math.max(0, penalty.total - (shield?.value ?? 0));
}

/** The most new debt tokens the current player can take, with this Shield or without one. */
export function mostNewDebt(state: GameState, shield?: Card): number {
  const { penalty, debt, ghosts } = ruthlessData(state);
  const player = state.currentPlayerIndex;
  const isLastCard = !!shield && state.players[player]!.hand.length === 1;
  if (!penalty || ghosts[player] || isLastCard) return 0;
  const needed = Math.ceil(penaltyLeft(penalty, shield) / DEBT_COVERS);
  return Math.min(MAX_DEBT - debt[player]!, needed);
}

/** Whether the current player can play this card. */
export function canPlayRuthless(state: GameState, card: Card): boolean {
  const { penalty, debt } = ruthlessData(state);
  const player = state.currentPlayerIndex;
  if (state.players[player]!.hand.length === 1 && debt[player]! > 0) return false;
  if (penalty) return drawSize(card) >= penalty.size;
  return isWildCard(card) || canPlayCard(card, getTopDiscard(state)!, state.currentColor);
}

/** The player who wears the crown, or null if two or more share the fewest cards. */
export function crownHolder(state: GameState): number | null {
  const { ghosts } = ruthlessData(state);
  const sizes = state.players.map((p, i) => (ghosts[i] ? Infinity : p.hand.length));
  const fewest = Math.min(...sizes);
  const first = sizes.indexOf(fewest);
  return sizes.lastIndexOf(fewest) === first ? first : null;
}
