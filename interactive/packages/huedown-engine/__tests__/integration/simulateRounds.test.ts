import { beforeAll, describe, expect, it } from 'vitest';
import { AIActionType, registerGame, type GameRules } from '../../src';
import { formatReport, simulateRounds } from '../../src/simulateRounds';
import { biddingGame } from '../../src/testing';

/** Its computer players only ever pass, so no round ends. */
const endless: GameRules = {
  ...biddingGame,
  id: 'test-endless',
  computer: {
    chooseAction: () => ({ type: AIActionType.DrawCard }),
    chooseAfterDraw: () => null,
  },
};
/** Its computer players make a move the rules refuse. */
const refused: GameRules = {
  ...biddingGame,
  id: 'test-refused',
  computer: {
    ...endless.computer,
    chooseAction: () => ({ type: AIActionType.SpecialMove, move: { kind: 'unknown' } }),
  },
};

const sum = (counts: number[]) => counts.reduce((a, b) => a + b, 0);

beforeAll(() => [biddingGame, endless, refused].forEach(registerGame));

describe('simulateRounds', () => {
  it.each([2, 4, 7, 10])('finishes every Classic round with %i players', (players) => {
    const report = simulateRounds({ players, rounds: 100 });
    expect(report).toMatchObject({
      rounds: 100,
      finished: 100,
      stuckSeeds: [],
      specialMoves: {},
      twists: {},
    });
    expect(report.winsBySeat).toHaveLength(players);
    expect(sum(report.winsBySeat)).toBe(100);
    const { shortest, median, average, longest } = report.turns;
    expect(shortest).toBeGreaterThanOrEqual(7);
    expect(median).toBeGreaterThan(shortest);
    expect(average).toBeGreaterThan(shortest);
    expect(longest).toBeGreaterThan(median);
  });

  it.each([2, 4, 7, 10])('plays another game with %i players', (players) => {
    const report = simulateRounds({ game: biddingGame.id, players, rounds: 100 });
    expect(report.finished).toBe(100);
    expect(report.specialMoves.trade).toBeGreaterThan(0);
    // Everybody answers every question
    expect(report.specialMoves.bid! % players).toBe(0);
  });

  it('gives the same report for the same seed, and another one for another seed', () => {
    const options = { game: biddingGame.id, players: 3, rounds: 20, seed: 5 };
    expect(simulateRounds(options)).toEqual(simulateRounds(options));
    expect(simulateRounds({ ...options, seed: 500 })).not.toEqual(simulateRounds(options));
  });

  it('reports rounds that never end', () => {
    const options = { game: endless.id, players: 2, rounds: 2, seed: 8, maxMoves: 50 };
    const report = simulateRounds(options);
    expect(report).toMatchObject({ finished: 0, stuckSeeds: [8, 9], winsBySeat: [0, 0] });
    expect(report.turns).toEqual({ shortest: 0, median: 0, average: 0, longest: 0 });
    expect(formatReport(options, report)).toContain('Stuck: 2 (seeds 8, 9)');
  });

  it('reports a round that stops because a move is refused', () => {
    const options = { game: refused.id, players: 2, rounds: 12 };
    const report = simulateRounds(options);
    expect(report.stuckSeeds).toHaveLength(12);
    expect(formatReport(options, report)).toContain(
      'Stuck: 12 (seeds 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, …)',
    );
  });

  it('refuses options that make no sense', () => {
    expect(() => simulateRounds({ players: 2, rounds: 0 })).toThrow('at least 1 round');
    expect(() => simulateRounds({ players: 2, rounds: 1, seed: NaN })).toThrow('whole number');
    expect(() => simulateRounds({ players: 11, rounds: 1 })).toThrow('Maximum 10 players');
    expect(() => simulateRounds({ game: 'nope', players: 2, rounds: 1 })).toThrow('Unknown game');
  });
});

describe('formatReport', () => {
  it('shows round length, wins and special moves', () => {
    const report = {
      rounds: 4,
      finished: 4,
      stuckSeeds: [],
      turns: { shortest: 10, median: 20, average: 21.25, longest: 40 },
      winsBySeat: [3, 1],
      specialMoves: { bid: 6 },
      twists: { flip: 7, 'rare thing': 0.1 },
    };
    expect(formatReport({ players: 2, rounds: 4 }, report).split('\n')).toEqual([
      'Game: classic | Players: 2 | Rounds: 4 | Seed: 1',
      'Finished: 4 of 4',
      'Stuck: 0',
      'Turns in a round: 21.3 on average, 20 in the middle, 10 to 40',
      'Wins:',
      '  Seat 1 (starts): 3 (75.0%)',
      '  Seat 2: 1 (25.0%)',
      'Special moves:',
      '  bid: 6 (1.5 in a round)',
      'Twists:',
      '  flip: 7 (1.8 in a round)',
      '  rare thing: 0.1 (0.025 in a round)',
    ]);
  });
});
