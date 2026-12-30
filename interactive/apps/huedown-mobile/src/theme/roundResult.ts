import { endRound, type GameState } from '@ki/huedown-engine';
import { playerName } from './names';
import { lastPlayerReason } from './ruthless';

/** One player's points after a round, ready to show. */
export interface Standing {
  id: string;
  name: string;
  isAI: boolean;
  /** Points from this round. */
  gained: number;
  /** Points in the whole game, with this round. */
  total: number;
  /** 1 for the most points. Players with the same points share a place. */
  place: number;
}

export interface RoundResult {
  round: number;
  /** Points that win the game. */
  target: number;
  winner: Standing;
  isGameOver: boolean;
  /** Why the round ended, if nobody ran out of cards. */
  reason: string | null;
  /** Most points first. */
  standings: Standing[];
}

/**
 * The scores to show when a round is over, or null while it is still going. The engine decides the
 * points and the winner, so this works for any game's rules. The store counts the round only when
 * the next one starts.
 */
export function getRoundResult(game: GameState): RoundResult | null {
  const scored = endRound(game);
  if (!scored) return null;

  const totals = Object.values(scored.scores);
  const standings = scored.players.map((player): Standing => {
    const total = scored.scores[player.id]!;
    return {
      id: player.id,
      name: playerName(player),
      isAI: player.isAI,
      gained: total - game.scores[player.id]!,
      total,
      place: 1 + totals.filter((other) => other > total).length,
    };
  });

  return {
    round: scored.roundNumber,
    target: scored.config.winningScore ?? 500,
    winner: standings[scored.gameWinner ?? scored.roundWinner!]!,
    isGameOver: scored.gameWinner !== null,
    reason: lastPlayerReason(scored),
    standings: [...standings].sort((a, b) => b.total - a.total),
  };
}

export function points(count: number): string {
  return `${count} ${count === 1 ? 'point' : 'points'}`;
}
