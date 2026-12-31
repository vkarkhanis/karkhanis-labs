import {
  GHOST_LIMIT,
  GamePhase,
  crownHolder,
  isShield,
  mostNewDebt,
  penaltyLeft,
  ruthlessData,
  DEBT_COVERS,
  type Card,
  type GameState,
  type Penalty,
  type RuthlessData,
} from '@ki/huedown-engine';
import { cardCount, playerName } from './names';

/** The engine's name for Huedown Ruthless. */
export const RUTHLESS = 'ruthless';

/** What Ruthless remembers about a game, or null in the other games. */
export function ruthlessIn(game: GameState): RuthlessData | null {
  return game.config.game === RUTHLESS ? ruthlessData(game) : null;
}

export function tokenCount(count: number): string {
  return `${count} ${count === 1 ? 'token' : 'tokens'}`;
}

/** The little pictures that belong to a player. */
export interface Marks {
  crown: boolean;
  ghost: boolean;
  /** Debt tokens. */
  debt: number;
}

/** A player's marks. There are none in the other games. */
export function marksOf(game: GameState, playerIndex: number): Marks {
  const data = ruthlessIn(game);
  return {
    crown: !!data && crownHolder(game) === playerIndex,
    ghost: !!data?.ghosts[playerIndex],
    debt: data?.debt[playerIndex] ?? 0,
  };
}

/** Whether one more card turns this player into a ghost. */
export function isNearlyGhost(game: GameState, playerIndex: number): boolean {
  const data = ruthlessIn(game);
  const cards = game.players[playerIndex]!.hand.length;
  return !!data && !data.ghosts[playerIndex] && cards === GHOST_LIMIT - 1;
}

/** The marks for screen readers, such as "ghost" and "owes 2 tokens". */
export function marksInWords({ crown, ghost, debt }: Marks): string[] {
  return [
    crown && 'has the crown',
    ghost && 'ghost',
    debt > 0 && `owes ${tokenCount(debt)}`,
  ].filter((words) => words !== false);
}

/** What happens if the current player takes the penalty with this Shield and these tokens. */
export interface PenaltyPlan {
  penalty: Penalty;
  shield: Card | undefined;
  /** Cards the Shield blocks. */
  blocks: number;
  /** The most tokens they can take now. */
  mostTokens: number;
  tokens: number;
  /** Cards they draw. */
  draws: number;
  /** Whether that turns them into a ghost. */
  makesGhost: boolean;
  /** Whether the round is then over, because only one other player is left. */
  endsRound: boolean;
}

/** The plan for the current player, or null if they face no penalty. Asks for fewer tokens if needed. */
export function planPenalty(
  game: GameState,
  shieldId: string | null,
  wantedTokens: number,
): PenaltyPlan | null {
  const data = ruthlessIn(game);
  if (!data?.penalty) return null;

  const { penalty, ghosts, debt } = data;
  const playerIndex = game.currentPlayerIndex;
  const { hand } = game.players[playerIndex]!;
  const shield = hand.find((card) => card.id === shieldId && isShield(game, card));
  const left = penaltyLeft(penalty, shield);
  const mostTokens = mostNewDebt(game, shield);
  const tokens = Math.min(wantedTokens, mostTokens);
  const draws = Math.max(0, left - tokens * DEBT_COVERS);

  // Using a 0 as a Shield charges this player interest too
  const interest = shield?.value === 0 ? debt[playerIndex]! : 0;
  const cardsAfter = hand.length - (shield ? 1 : 0) + interest + draws;
  const makesGhost = !ghosts[playerIndex] && cardsAfter >= GHOST_LIMIT;
  const playersLeft = ghosts.filter((ghost) => !ghost).length;
  return {
    penalty,
    shield,
    blocks: penalty.total - left,
    mostTokens,
    tokens,
    draws,
    makesGhost,
    // A ghost who sent the penalty comes back, so then there are still two
    endsRound: makesGhost && playersLeft === 2 && !penalty.byGhost,
  };
}

/** Why the last player left won the round, or null if the winner ran out of cards. */
export function lastPlayerReason(game: GameState): string | null {
  const winner = game.players[game.roundWinner!]!;
  if (!ruthlessIn(game) || winner.hand.length === 0) return null;
  if (game.players.length > 2) return 'Everybody else is a ghost!';
  const ghost = game.players.find((player) => player !== winner)!;
  return `${ghost.isAI ? playerName(ghost) : 'You'} turned into a ghost!`;
}

/** Something that just happened. Big news gets its own bubble on the table. */
export interface News {
  text: string;
  detail?: string;
  big: boolean;
}

const small = (text: string): News => ({ text, big: false });

/** "a, b and c" */
function inOneSentence(parts: string[]): string {
  const last = parts.at(-1)!;
  return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${last}` : last;
}

/**
 * What a move did, for the person to read. The engine doesn't say, so this compares the game before
 * and after it. Null if nothing special happened, or if the round is over.
 */
export function newsFrom(before: GameState, after: GameState): News | null {
  const old = ruthlessIn(before);
  const now = ruthlessIn(after);
  const isSameRound = before.config === after.config && before.roundNumber === after.roundNumber;
  if (!old || !now || !isSameRound || after.phase !== GamePhase.Playing) return null;

  const name = (playerIndex: number) => {
    const player = after.players[playerIndex]!;
    return player.isAI ? playerName(player) : 'You';
  };
  const playersWho = (test: (playerIndex: number) => boolean) =>
    after.players.map((_, i) => i).filter(test);
  const isMe = (playerIndex: number) => !after.players[playerIndex]!.isAI;

  const newGhosts = playersWho((i) => !old.ghosts[i] && now.ghosts[i]!);
  const back = playersWho((i) => old.ghosts[i]! && !now.ghosts[i]);
  if (newGhosts.some(isMe)) {
    const detail = `You have 3 new cards. Push somebody to ${GHOST_LIMIT} cards to come back!`;
    return { text: 'You turned into a ghost!', detail, big: true };
  }
  if (back.some(isMe)) {
    return { text: 'You came back!', detail: 'You have 7 new cards and can win again.', big: true };
  }
  if (newGhosts.length > 0) {
    const text = `${inOneSentence(newGhosts.map(name))} turned into a ghost!`;
    const detail = back.length > 0 ? `${inOneSentence(back.map(name))} came back!` : undefined;
    return { text, detail, big: true };
  }

  const mover = before.currentPlayerIndex;
  if (old.penalty && !now.penalty) {
    const top = after.deck.discardPile.at(-1)!;
    const shield = top.id === before.deck.discardPile.at(-1)!.id ? undefined : top;
    const left = penaltyLeft(old.penalty, shield);
    const blocked = old.penalty.total - left;
    const borrowed = now.debt[mover]! - old.debt[mover]!;
    const drew = Math.max(0, left - borrowed * DEBT_COVERS);
    const parts = [
      blocked > 0 && `blocked ${blocked}`,
      borrowed > 0 && `borrowed ${tokenCount(borrowed)}`,
      drew > 0 && `drew ${cardCount(drew)}`,
    ].filter((part) => part !== false);
    return small(`${name(mover)} ${inOneSentence(parts)}`);
  }

  if (before.question && !after.question) {
    return small(`${name(before.question.waitingFor[0]!)} got a bounty and threw away a card`);
  }
  if (now.debt[mover]! < old.debt[mover]!) return small(`${name(mover)} gave back a token`);

  // The only other way that somebody in debt gets cards on another player's move
  const top = after.deck.discardPile.at(-1)!;
  const isNewZero = top.value === 0 && top.id !== before.deck.discardPile.at(-1)!.id;
  if (isNewZero && old.debt.some((tokens) => tokens > 0)) {
    const mine = old.debt[after.players.findIndex((player) => !player.isAI)]!;
    const payers = mine > 0 ? `You drew ${cardCount(mine)}` : 'Everybody in debt drew cards';
    return small(`A 0 charges interest! ${payers}`);
  }
  return null;
}
