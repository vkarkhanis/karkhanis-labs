import { describe, it, expect } from 'vitest';
import {
  calculateHandPoints,
  calculateRoundScore,
  applyRoundScore,
  getLeader,
} from '../../src/core/ScoreEngine';
import { Card, CardColor, CardType } from '../../src/models/Card';
import { GameState, GamePhase, GameMode, PlayDirection } from '../../src/models/GameState';
import { createPlayer } from '../../src/models/Player';

// ---- Helpers ----

function makeNumberCard(color: CardColor, value: number, id?: string): Card {
  return { id: id ?? `${color}-${value}`, type: CardType.Number, color, value };
}

function makeActionCard(type: CardType.Skip | CardType.Reverse | CardType.DrawTwo, color: CardColor, id?: string): Card {
  return { id: id ?? `${color}-${type}`, type, color, value: null };
}

function makeWild(id?: string): Card {
  return { id: id ?? 'wild-1', type: CardType.Wild, color: null, value: null };
}

function makeWildDrawFour(id?: string): Card {
  return { id: id ?? 'wd4-1', type: CardType.WildDrawFour, color: null, value: null };
}

function makeRoundEndState(overrides?: Partial<GameState>): GameState {
  const players = [
    { ...createPlayer('p0', 'Alice'), hand: [] },
    {
      ...createPlayer('p1', 'Bob'),
      hand: [
        makeNumberCard(CardColor.Red, 5, 'r5'),
        makeNumberCard(CardColor.Blue, 9, 'b9'),
      ],
    },
    {
      ...createPlayer('p2', 'Charlie'),
      hand: [
        makeActionCard(CardType.Skip, CardColor.Green, 'skip'),
        makeWild('w1'),
      ],
    },
  ];

  return {
    config: {
      mode: GameMode.LocalMultiplayer,
      playerNames: ['Alice', 'Bob', 'Charlie'],
      aiPlayerCount: 0,
      seed: 42,
      winningScore: 500,
    },
    phase: GamePhase.RoundEnd,
    players,
    deck: { drawPile: [], discardPile: [] },
    currentPlayerIndex: 0,
    direction: PlayDirection.Clockwise,
    currentColor: CardColor.Red,
    scores: { p0: 0, p1: 0, p2: 0 },
    roundWinner: 0,
    gameWinner: null,
    roundNumber: 1,
    huedownPenaltyTarget: null,
    ...overrides,
  };
}

// ---- calculateHandPoints ----

describe('ScoreEngine — calculateHandPoints', () => {
  it('returns 0 for empty hand', () => {
    expect(calculateHandPoints([])).toBe(0);
  });

  it('calculates number card points (face value)', () => {
    const hand = [
      makeNumberCard(CardColor.Red, 0),
      makeNumberCard(CardColor.Blue, 5),
      makeNumberCard(CardColor.Green, 9),
    ];
    expect(calculateHandPoints(hand)).toBe(14); // 0 + 5 + 9
  });

  it('calculates action card points (20 each)', () => {
    const hand = [
      makeActionCard(CardType.Skip, CardColor.Red),
      makeActionCard(CardType.Reverse, CardColor.Blue),
      makeActionCard(CardType.DrawTwo, CardColor.Green),
    ];
    expect(calculateHandPoints(hand)).toBe(60); // 3 * 20
  });

  it('calculates wild card points (50 each)', () => {
    const hand = [makeWild(), makeWildDrawFour()];
    expect(calculateHandPoints(hand)).toBe(100); // 2 * 50
  });

  it('calculates mixed hand correctly', () => {
    const hand = [
      makeNumberCard(CardColor.Red, 7),      // 7
      makeActionCard(CardType.Skip, CardColor.Blue), // 20
      makeWild(),                              // 50
    ];
    expect(calculateHandPoints(hand)).toBe(77);
  });
});

// ---- calculateRoundScore ----

describe('ScoreEngine — calculateRoundScore', () => {
  it('calculates round score for the winner', () => {
    const state = makeRoundEndState();
    const result = calculateRoundScore(state);

    expect(result).not.toBeNull();
    expect(result!.winnerIndex).toBe(0);
    // Bob: 5 + 9 = 14, Charlie: 20 + 50 = 70 → total = 84
    expect(result!.roundPoints).toBe(84);
  });

  it('returns breakdown for each player', () => {
    const state = makeRoundEndState();
    const result = calculateRoundScore(state)!;

    expect(result.breakdown).toHaveLength(3);
    expect(result.breakdown[0]!.points).toBe(0);  // Alice (winner, empty hand)
    expect(result.breakdown[1]!.points).toBe(14);  // Bob
    expect(result.breakdown[2]!.points).toBe(70);  // Charlie
  });

  it('returns null if phase is not RoundEnd', () => {
    const state = makeRoundEndState({ phase: GamePhase.Playing });
    expect(calculateRoundScore(state)).toBeNull();
  });

  it('returns null if roundWinner is null', () => {
    const state = makeRoundEndState({ roundWinner: null });
    expect(calculateRoundScore(state)).toBeNull();
  });

  it('handles round where all opponents have empty hands (0 points)', () => {
    const state = makeRoundEndState();
    state.players[1]!.hand = [];
    state.players[2]!.hand = [];
    const result = calculateRoundScore(state)!;

    expect(result.roundPoints).toBe(0);
  });
});

// ---- applyRoundScore ----

describe('ScoreEngine — applyRoundScore', () => {
  it('adds round points to winner\'s cumulative score', () => {
    const state = makeRoundEndState();
    const result = applyRoundScore(state)!;

    expect(result.scores['p0']).toBe(84); // 14 + 70
  });

  it('does not change other players\' scores', () => {
    const state = makeRoundEndState();
    const result = applyRoundScore(state)!;

    expect(result.scores['p1']).toBe(0);
    expect(result.scores['p2']).toBe(0);
  });

  it('accumulates across rounds', () => {
    const state = makeRoundEndState();
    state.scores = { p0: 200, p1: 100, p2: 50 };
    const result = applyRoundScore(state)!;

    expect(result.scores['p0']).toBe(284); // 200 + 84
  });

  it('triggers GameOver when winner reaches winning score', () => {
    const state = makeRoundEndState();
    state.scores = { p0: 450, p1: 100, p2: 50 };
    const result = applyRoundScore(state)!;

    // 450 + 84 = 534 >= 500 → game over
    expect(result.phase).toBe(GamePhase.GameOver);
    expect(result.gameWinner).toBe(0);
    expect(result.scores['p0']).toBe(534);
  });

  it('does not trigger GameOver if score is below winning threshold', () => {
    const state = makeRoundEndState();
    state.scores = { p0: 0, p1: 0, p2: 0 };
    const result = applyRoundScore(state)!;

    expect(result.phase).toBe(GamePhase.RoundEnd);
    expect(result.gameWinner).toBeNull();
  });

  it('uses custom winning score from config', () => {
    const state = makeRoundEndState();
    state.config.winningScore = 50;
    state.scores = { p0: 0, p1: 0, p2: 0 };
    const result = applyRoundScore(state)!;

    // 84 >= 50 → game over
    expect(result.phase).toBe(GamePhase.GameOver);
    expect(result.gameWinner).toBe(0);
  });

  it('returns null if phase is not RoundEnd', () => {
    const state = makeRoundEndState({ phase: GamePhase.Playing });
    expect(applyRoundScore(state)).toBeNull();
  });
});

// ---- getLeader ----

describe('ScoreEngine — getLeader', () => {
  it('returns the player with the highest score', () => {
    const state = makeRoundEndState();
    state.scores = { p0: 100, p1: 250, p2: 50 };
    const leader = getLeader(state)!;

    expect(leader.playerIndex).toBe(1);
    expect(leader.score).toBe(250);
  });

  it('returns first player when all scores are 0', () => {
    const state = makeRoundEndState();
    state.scores = { p0: 0, p1: 0, p2: 0 };
    const leader = getLeader(state)!;

    expect(leader.playerIndex).toBe(0);
    expect(leader.score).toBe(0);
  });

  it('returns first highest when there is a tie', () => {
    const state = makeRoundEndState();
    state.scores = { p0: 100, p1: 100, p2: 50 };
    const leader = getLeader(state)!;

    expect(leader.playerIndex).toBe(0); // First among ties
  });
});
