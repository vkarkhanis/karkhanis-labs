import { SeededRandom } from '@ki/shared-utils';
import { AIActionType, type AIAction } from './core/AIPlayer';
import {
  callHuedown,
  createGame,
  drawCardAction,
  makeSpecialMove,
  movingPlayers,
  passTurn,
  playCard,
} from './core/GameEngine';
import { rulesOf } from './games';
import type { RandomFn } from './games/GameRules';
import { GameMode, GamePhase, type GameState } from './models/GameState';

export interface SimulationOptions {
  /** The game's id. Without one, the game is Classic */
  game?: string;
  players: number;
  rounds: number;
  /** The same seed gives the same report */
  seed?: number;
  /** A round with more moves than this is stuck */
  maxMoves?: number;
}

export interface SimulationReport {
  rounds: number;
  finished: number;
  /** Seeds of the rounds that never ended. One round with such a seed repeats it */
  stuckSeeds: number[];
  /** Turns in the finished rounds. Answers don't count as turns */
  turns: { shortest: number; median: number; average: number; longest: number };
  /** Rounds won by each seat. The first seat starts the round */
  winsBySeat: number[];
  /** How often each kind of special move or answer was made, in all rounds */
  specialMoves: Record<string, number>;
  /** How often each of the game's `twists` happened, in all rounds */
  twists: Record<string, number>;
}

const MAX_MOVES = 10_000;

/** Seeds next to each other give similar shuffles, so each one is mixed first. */
function mixed(seed: number): SeededRandom {
  const random = new SeededRandom(seed);
  random.next();
  random.next();
  return random;
}

/** Plays many separate rounds between computer players, who always call Huedown. */
export function simulateRounds(options: SimulationOptions): SimulationReport {
  const { game, players, rounds, seed = 1, maxMoves = MAX_MOVES } = options;
  if (!Number.isInteger(rounds) || rounds < 1) throw new Error('Play at least 1 round');
  if (!Number.isInteger(seed)) throw new Error('The seed must be a whole number');

  const turns: number[] = [];
  const stuckSeeds: number[] = [];
  const winsBySeat = Array.from({ length: players }, () => 0);
  const specialMoves: Record<string, number> = {};
  const twists: Record<string, number> = {};

  for (let roundSeed = seed; roundSeed < seed + rounds; roundSeed++) {
    const random = mixed(roundSeed);
    const start = createGame({
      game,
      mode: GameMode.LocalMultiplayer,
      playerNames: Array.from({ length: players }, (_, i) => `Player ${i + 1}`),
      aiPlayerCount: 0,
      seed: random.nextInt(1, 1_000_000_000),
    });
    const round = playRound(start, random.randomFn(), maxMoves, specialMoves, twists);
    if (round.winner === null) {
      stuckSeeds.push(roundSeed);
    } else {
      turns.push(round.turns);
      winsBySeat[round.winner]!++;
    }
  }

  turns.sort((a, b) => a - b);
  const total = turns.reduce((sum, count) => sum + count, 0);
  return {
    rounds,
    finished: turns.length,
    stuckSeeds,
    turns: {
      shortest: turns[0] ?? 0,
      median: turns[Math.floor(turns.length / 2)] ?? 0,
      average: turns.length > 0 ? total / turns.length : 0,
      longest: turns.at(-1) ?? 0,
    },
    winsBySeat,
    specialMoves,
    twists,
  };
}

/** Plays until somebody wins. `winner` is null if a move is refused or there are too many moves. */
function playRound(
  start: GameState,
  randomFn: RandomFn,
  maxMoves: number,
  specialMoves: Record<string, number>,
  twists: Record<string, number>,
): { winner: number | null; turns: number } {
  const { computer, twists: twistsIn } = rulesOf(start);
  const watch = (before: GameState, after: GameState | null) => {
    if (after) twistsIn?.(before, after).forEach((name) => count(twists, name));
    return after;
  };
  let state: GameState | null = start;
  let turns = 0;

  for (let moves = 0; state?.phase === GamePhase.Playing && moves < maxMoves; moves++) {
    const player: number = movingPlayers(state)[0]!;
    const action = computer.chooseAction(state, player, randomFn);

    if (action.type === AIActionType.SpecialMove) {
      const { kind } = action.move!;
      count(specialMoves, kind);
      const wasAsked = !!state.question;
      const next = watch(state, makeSpecialMove(state, player, action.move!));
      if (!wasAsked && next?.currentPlayerIndex !== player) turns++;
      state = next;
      continue;
    }

    turns++;
    if (action.type === AIActionType.PlayCard) {
      state = watch(state, play(state, player, action));
      continue;
    }
    const draw = drawCardAction(state);
    if (draw) state = watch(state, draw.state)!;
    if (state.phase !== GamePhase.Playing) break;
    const afterDraw: AIAction | null =
      draw && computer.chooseAfterDraw(state, player, draw.drawnCard, randomFn);
    state = afterDraw ? watch(state, play(state, player, afterDraw)) : passTurn(state);
  }

  return { winner: state?.roundWinner ?? null, turns };
}

function count(counts: Record<string, number>, name: string): void {
  counts[name] = (counts[name] ?? 0) + 1;
}

function play(state: GameState, player: number, action: AIAction): GameState | null {
  const ready = action.shouldCallHuedown ? callHuedown(state, player)! : state;
  return playCard(ready, action.cardIndex!, action.chosenColor);
}

/** The report as text for the terminal. */
export function formatReport(
  { game, players, seed = 1 }: SimulationOptions,
  report: SimulationReport,
) {
  const { rounds, finished, stuckSeeds, turns, winsBySeat, specialMoves, twists } = report;
  const percent = (count: number) => `${((100 * count) / (finished || 1)).toFixed(1)}%`;
  // Rare things need more digits
  const perRound = (times: number) => times.toFixed(times < 0.1 ? 3 : 1);
  const list = (title: string, counts: Record<string, number>) => {
    const lines = Object.entries(counts).map(
      ([name, total]) => `  ${name}: ${total} (${perRound(total / rounds)} in a round)`,
    );
    return lines.length > 0 ? [title, ...lines] : [];
  };
  const stuck = stuckSeeds.length;

  return [
    `Game: ${game ?? 'classic'} | Players: ${players} | Rounds: ${rounds} | Seed: ${seed}`,
    `Finished: ${finished} of ${rounds}`,
    `Stuck: ${stuck}${stuck > 0 ? ` (seeds ${stuckSeeds.slice(0, 10).join(', ')}${stuck > 10 ? ', …' : ''})` : ''}`,
    `Turns in a round: ${turns.average.toFixed(1)} on average, ${turns.median} in the middle, ` +
      `${turns.shortest} to ${turns.longest}`,
    'Wins:',
    ...winsBySeat.map(
      (wins, i) => `  Seat ${i + 1}${i === 0 ? ' (starts)' : ''}: ${wins} (${percent(wins)})`,
    ),
    ...list('Special moves:', specialMoves),
    ...list('Twists:', twists),
  ].join('\n');
}
