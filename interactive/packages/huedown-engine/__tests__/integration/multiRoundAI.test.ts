/**
 * Integration tests — Multi-round AI game simulation.
 *
 * Simulates complete multi-round Huedown games with AI players,
 * verifying scoring, round transitions, game-over detection,
 * and AI legality.
 */

import { describe, it, expect } from 'vitest';
import {
  createGame,
  playCard,
  drawCardAction,
  passTurn,
  callHuedown,
  getTopDiscard,
  getCurrentPlayerPlayableCards,
  endRound,
  startNewRound,
} from '../../src/core/GameEngine';
import {
  chooseAction,
  chooseAfterDraw,
  AIActionType,
} from '../../src/core/AIPlayer';
import { calculateRoundScore } from '../../src/core/ScoreEngine';
import { canPlayCard } from '../../src/core/RuleEngine';
import { Card, CardColor, isWildCard } from '../../src/models/Card';
import { GameConfig, GameMode, GamePhase, GameState } from '../../src/models/GameState';

// ---- Helpers ----

function makeConfig(overrides?: Partial<GameConfig>): GameConfig {
  return {
    mode: GameMode.SinglePlayer,
    playerNames: ['Alice'],
    aiPlayerCount: 1,
    seed: 42,
    winningScore: 500,
    ...overrides,
  };
}

/**
 * Simulates a single turn using the AI for the current player.
 * Returns the updated state.
 */
function simulateAITurn(state: GameState): GameState {
  const currentIdx = state.currentPlayerIndex;
  const action = chooseAction(state, currentIdx);

  if (action.type === AIActionType.PlayCard) {
    // Handle Huedown call
    if (action.shouldCallHuedown) {
      const huedownState = callHuedown(state, currentIdx);
      if (huedownState) state = huedownState;
    }

    const newState = playCard(state, action.cardIndex!, action.chosenColor);
    if (newState) return newState;
  }

  // Draw
  const drawResult = drawCardAction(state);
  if (!drawResult) {
    const passResult = passTurn(state);
    return passResult ?? state;
  }

  state = drawResult.state;

  // Try to play drawn card
  const afterDraw = chooseAfterDraw(state, currentIdx, drawResult.drawnCard);
  if (afterDraw && afterDraw.type === AIActionType.PlayCard) {
    if (afterDraw.shouldCallHuedown) {
      const huedownState = callHuedown(state, currentIdx);
      if (huedownState) state = huedownState;
    }

    const newState = playCard(state, afterDraw.cardIndex!, afterDraw.chosenColor);
    if (newState) return newState;
  }

  const passResult = passTurn(state);
  return passResult ?? state;
}

/**
 * Plays a full round using AI for all players.
 * Returns the final state (RoundEnd).
 */
function playFullRound(state: GameState, maxTurns: number = 500): GameState {
  let turns = 0;
  while (state.phase === GamePhase.Playing && turns < maxTurns) {
    state = simulateAITurn(state);
    turns++;
  }
  return state;
}

// ---- Multi-round simulation ----

describe('Integration — Multi-Round AI Simulation', () => {
  it('completes a full multi-round game until someone reaches 500 points', () => {
    let state = createGame(makeConfig({ seed: 42, winningScore: 500 }));
    let rounds = 0;
    const maxRounds = 50;

    while (state.phase !== GamePhase.GameOver && rounds < maxRounds) {
      // Play a round
      state = playFullRound(state);
      expect(state.phase).toBe(GamePhase.RoundEnd);
      expect(state.roundWinner).not.toBeNull();

      // Verify round scoring
      const scoreResult = calculateRoundScore(state);
      expect(scoreResult).not.toBeNull();
      expect(scoreResult!.roundPoints).toBeGreaterThanOrEqual(0);

      // Apply scores and check for game over
      const scored = endRound(state);
      expect(scored).not.toBeNull();
      state = scored!;

      if (state.phase === GamePhase.GameOver) {
        break;
      }

      // Start new round
      const newRound = startNewRound(state);
      expect(newRound).not.toBeNull();
      state = newRound!;

      // Verify new round state
      expect(state.phase).toBe(GamePhase.Playing);
      // Players should have at least 7 cards (may be more if first discard is DrawTwo)
      for (const player of state.players) {
        expect(player.hand.length).toBeGreaterThanOrEqual(7);
      }

      rounds++;
    }

    expect(state.phase).toBe(GamePhase.GameOver);
    expect(state.gameWinner).not.toBeNull();

    // Winner should have >= 500 points
    const winnerId = state.players[state.gameWinner!]!.id;
    expect(state.scores[winnerId]).toBeGreaterThanOrEqual(500);
  });

  it('completes a game with lower winning score (100 points)', () => {
    let state = createGame(makeConfig({ seed: 123, winningScore: 100 }));
    let rounds = 0;
    const maxRounds = 30;

    while (state.phase !== GamePhase.GameOver && rounds < maxRounds) {
      state = playFullRound(state);
      const scored = endRound(state);
      expect(scored).not.toBeNull();
      state = scored!;

      if (state.phase === GamePhase.GameOver) break;

      const newRound = startNewRound(state);
      expect(newRound).not.toBeNull();
      state = newRound!;
      rounds++;
    }

    expect(state.phase).toBe(GamePhase.GameOver);
    expect(state.gameWinner).not.toBeNull();
  });

  it('scores accumulate correctly across rounds', () => {
    let state = createGame(makeConfig({ seed: 42, winningScore: 1000 }));
    const scoreHistory: number[] = [];
    let rounds = 0;

    while (state.phase !== GamePhase.GameOver && rounds < 10) {
      state = playFullRound(state);
      const scored = endRound(state)!;
      state = scored;

      // Track total scores after each round
      const totalScore = Object.values(state.scores).reduce((a, b) => a + b, 0);
      scoreHistory.push(totalScore);

      if (state.phase === GamePhase.GameOver) break;

      const newRound = startNewRound(state);
      if (!newRound) break;
      state = newRound;
      rounds++;
    }

    // Scores should be monotonically increasing
    for (let i = 1; i < scoreHistory.length; i++) {
      expect(scoreHistory[i]).toBeGreaterThanOrEqual(scoreHistory[i - 1]!);
    }
  });

  it('round number increments correctly', () => {
    let state = createGame(makeConfig({ seed: 999, winningScore: 1000 }));
    const roundNumbers: number[] = [state.roundNumber];

    for (let i = 0; i < 3; i++) {
      state = playFullRound(state);
      const scored = endRound(state)!;
      state = scored;

      if (state.phase === GamePhase.GameOver) break;

      const newRound = startNewRound(state);
      if (!newRound) break;
      state = newRound;
      roundNumbers.push(state.roundNumber);
    }

    // Round numbers should be consecutive
    for (let i = 1; i < roundNumbers.length; i++) {
      expect(roundNumbers[i]).toBe(roundNumbers[i - 1]! + 1);
    }
  });
});

describe('Integration — AI Multi-Player Games', () => {
  it('completes a 4-player AI game', () => {
    let state = createGame(makeConfig({
      mode: GameMode.LocalMultiplayer,
      playerNames: ['Alice', 'Bob', 'Charlie', 'Diana'],
      aiPlayerCount: 0,
      seed: 42,
      winningScore: 200,
    }));

    let rounds = 0;
    while (state.phase !== GamePhase.GameOver && rounds < 30) {
      state = playFullRound(state, 1000);
      expect(state.phase).toBe(GamePhase.RoundEnd);

      const scored = endRound(state)!;
      state = scored;

      if (state.phase === GamePhase.GameOver) break;

      const newRound = startNewRound(state);
      if (!newRound) break;
      state = newRound;
      rounds++;
    }

    expect(state.phase).toBe(GamePhase.GameOver);
    expect(state.gameWinner).not.toBeNull();
  });

  it('AI never makes illegal moves across multiple rounds', () => {
    let state = createGame(makeConfig({ seed: 777, winningScore: 300 }));
    let totalTurns = 0;
    let rounds = 0;

    while (state.phase !== GamePhase.GameOver && rounds < 20) {
      let turns = 0;
      while (state.phase === GamePhase.Playing && turns < 500) {
        const currentIdx = state.currentPlayerIndex;
        const action = chooseAction(state, currentIdx);

        if (action.type === AIActionType.PlayCard) {
          const player = state.players[currentIdx]!;
          const card = player.hand[action.cardIndex!]!;
          const top = getTopDiscard(state)!;

          // Verify legality
          expect(
            canPlayCard(card, top, state.currentColor, player.hand),
          ).toBe(true);

          if (isWildCard(card)) {
            expect(action.chosenColor).toBeDefined();
          }
        }

        state = simulateAITurn(state);
        turns++;
        totalTurns++;
      }

      expect(state.phase).toBe(GamePhase.RoundEnd);

      const scored = endRound(state)!;
      state = scored;

      if (state.phase === GamePhase.GameOver) break;

      const newRound = startNewRound(state);
      if (!newRound) break;
      state = newRound;
      rounds++;
    }

    expect(state.phase).toBe(GamePhase.GameOver);
    expect(totalTurns).toBeGreaterThan(0);
  });
});

describe('Integration — Card Integrity Across Rounds', () => {
  it('108 cards maintained throughout multi-round game', () => {
    let state = createGame(makeConfig({ seed: 42, winningScore: 200 }));

    function assertCardIntegrity(s: GameState): void {
      const totalCards =
        s.players.reduce((sum, p) => sum + p.hand.length, 0) +
        s.deck.drawPile.length +
        s.deck.discardPile.length;
      expect(totalCards).toBe(108);
    }

    let rounds = 0;
    while (state.phase !== GamePhase.GameOver && rounds < 15) {
      assertCardIntegrity(state);

      state = playFullRound(state);
      // Don't assert integrity at RoundEnd — cards are still 108

      const scored = endRound(state)!;
      state = scored;

      if (state.phase === GamePhase.GameOver) break;

      const newRound = startNewRound(state);
      if (!newRound) break;
      state = newRound;
      assertCardIntegrity(state);
      rounds++;
    }
  });
});
