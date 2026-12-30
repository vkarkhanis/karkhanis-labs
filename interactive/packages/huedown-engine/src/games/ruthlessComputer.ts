import { AIActionType, chooseBestColor, type AIAction } from '../core/AIPlayer';
import { getNextPlayerIndex } from '../core/ActionResolver';
import { CardType, isWildCard, type Card } from '../models/Card';
import type { GameState } from '../models/GameState';
import type { ComputerPlayer } from './GameRules';
import {
  DEBT_COVERS,
  GHOST_LIMIT,
  canPlayRuthless,
  drawSize,
  isShield,
  mostNewDebt,
  penaltyLeft,
  ruthlessData,
  type RuthlessMove,
} from './ruthlessState';

/** The next player is close to winning at this many cards, so big draw cards are worth playing. */
const FEW_CARDS = 3;
/** One token is about as bad as this many cards: it costs a turn, and a 0 charges interest. */
const TOKEN_COST = 1.5;
/** Added to the cost of a choice that makes this player a ghost. */
const GHOST_COST = 20;

const specialMove = (move: RuthlessMove, shouldCallHuedown = false): AIAction => ({
  type: AIActionType.SpecialMove,
  move,
  shouldCallHuedown,
});

function playCardAction(hand: Card[], card: Card): AIAction {
  return {
    type: AIActionType.PlayCard,
    cardIndex: hand.indexOf(card),
    chosenColor: isWildCard(card) ? chooseBestColor(hand, card.id) : undefined,
    shouldCallHuedown: hand.length === 2,
  };
}

/** The item with the lowest cost, or the first one if there is a tie. */
function cheapest<T>(items: readonly T[], cost: (item: T) => number): T {
  return items.reduce((best, item) => (cost(item) < cost(best) ? item : best));
}

/** How much a card is worth keeping: draw cards and Wilds save a player, and a high number shields. */
function keepValue(card: Card): number {
  if (drawSize(card) > 0) return 100 + drawSize(card);
  if (isWildCard(card)) return 100;
  return card.type === CardType.Number ? card.value! : 20;
}

/** Tries every Shield, with as much debt as makes sense, and takes the choice that costs least. */
function takePenalty(state: GameState, playerIndex: number): AIAction {
  const { penalty, debt } = ruthlessData(state);
  const { hand } = state.players[playerIndex]!;

  const choices = [undefined, ...hand.filter((card) => isShield(state, card))].map((shield) => {
    const left = penaltyLeft(penalty!, shield);
    const kept = hand.length - (shield ? 1 : 0);
    // A token for the last single card is not worth it
    const wanted = Math.floor((left + 1) / DEBT_COVERS);
    const tokens = Math.min(mostNewDebt(state, shield), wanted);
    const cards = kept + Math.max(0, left - tokens * DEBT_COVERS);
    const interest = shield?.value === 0 ? debt[playerIndex]! : 0;
    const total = cards + interest;
    const cost = total + tokens * TOKEN_COST + (total >= GHOST_LIMIT ? GHOST_COST : 0);
    return { shield, tokens, total, cost };
  });

  const { shield, tokens, total } = cheapest(choices, (choice) => choice.cost);
  const move = { kind: 'takePenalty', shieldCardId: shield?.id, debt: tokens } as const;
  return specialMove(move, total === 1 && hand.length > 1);
}

/** How good it is to play a card now. The highest score is played. */
function playScore(state: GameState, playerIndex: number, card: Card): number {
  const { debt, ghosts } = ruthlessData(state);
  const { players, direction } = state;
  const next = getNextPlayerIndex(playerIndex, direction, players.length);
  const size = drawSize(card);

  if (size > 0) {
    // A ghost wants to push somebody over the limit. Others keep the big ones for when they help
    const attack = ghosts[playerIndex] || players[next]!.hand.length <= FEW_CARDS;
    if (attack && !ghosts[next]) return 100 + size;
    return isWildCard(card) ? 5 - size / 10 : 80 + size;
  }
  if (isWildCard(card)) return 10;
  if (card.type === CardType.Skip) return 70;
  if (card.type === CardType.Reverse) return players.length === 2 ? 70 : 60;
  if (card.value === 0) {
    if (debt[playerIndex]! > 0) return 1;
    return debt.some((tokens) => tokens > 0) ? 90 : 40;
  }
  const isMainColor = card.color === chooseBestColor(players[playerIndex]!.hand);
  return (isMainColor ? 50 : 40) + card.value! / 2;
}

/**
 * The computer players of Ruthless. They look at how many cards the others hold, but never at which.
 *
 * - They pass a penalty on if they can, with the smallest card that is big enough.
 * - Otherwise they shield and borrow, so that they end up with few cards.
 * - They repay when they can't play, or when their debt would soon stop them from winning.
 * - They keep big draw cards for a player who is close to winning. Ghosts play them at once.
 */
export const ruthlessComputer: ComputerPlayer = {
  chooseAction: (state, playerIndex) => {
    const { hand } = state.players[playerIndex]!;
    if (state.question) {
      const { id } = cheapest(hand, keepValue);
      return specialMove({ kind: 'bounty', cardId: id }, hand.length === 2);
    }

    const { penalty, debt } = ruthlessData(state);
    const playable = hand.filter((card) => canPlayRuthless(state, card));
    if (penalty) {
      if (playable.length === 0) return takePenalty(state, playerIndex);
      return playCardAction(hand, cheapest(playable, drawSize));
    }

    const tokens = debt[playerIndex]!;
    if (tokens > 0 && (playable.length === 0 || hand.length <= tokens + 1)) {
      return specialMove({ kind: 'repay' });
    }
    if (playable.length === 0) return { type: AIActionType.DrawCard };
    const best = cheapest(playable, (card) => -playScore(state, playerIndex, card));
    return playCardAction(hand, best);
  },

  chooseAfterDraw: (state, playerIndex, drawnCard) => {
    // A player who became a ghost no longer has the card
    const { hand } = state.players[playerIndex]!;
    const canPlay = hand.includes(drawnCard) && canPlayRuthless(state, drawnCard);
    return canPlay ? playCardAction(hand, drawnCard) : null;
  },
};
