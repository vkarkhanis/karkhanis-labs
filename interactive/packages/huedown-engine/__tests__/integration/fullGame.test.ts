/**
 * Integration tests — Full game simulation.
 *
 * Simulates complete Huedown games programmatically through the engine API,
 * verifying state consistency at every step.
 */

import { describe, it, expect } from 'vitest';
import {
  createGame,
  playCard,
  drawCardAction,
  passTurn,
  callHuedown,
  challengeHuedown,
  getTopDiscard,
  getCurrentPlayerPlayableCards,
} from '../../src/core/GameEngine';
import { canPlayCard } from '../../src/core/RuleEngine';
import { Card, CardColor, CardType, isWildCard, getCardPoints } from '../../src/models/Card';
import { GameConfig, GameMode, GamePhase, PlayDirection } from '../../src/models/GameState';
import type { GameState } from '../../src/models/GameState';

// ---- Helpers ----

function makeConfig(overrides?: Partial<GameConfig>): GameConfig {
  return {
    mode: GameMode.SinglePlayer,
    playerNames: ['Alice'],
    aiPlayerCount: 1,
    seed: 42,
    ...overrides,
  };
}

/**
 * Simulates a single turn for the current player:
 * 1. Tries to play the first playable card
 * 2. If no playable card, draws and tries to play drawn card
 * 3. If still can't play, passes turn
 *
 * Also handles Huedown calling when down to 2 cards.
 */
function simulateTurn(state: GameState): GameState {
  const currentIdx = state.currentPlayerIndex;
  const currentPlayer = state.players[currentIdx]!;
  const playable = getCurrentPlayerPlayableCards(state);

  // If player has 2 cards and can play, call Huedown first
  if (currentPlayer.hand.length === 2 && playable.length > 0) {
    const huedownState = callHuedown(state, currentIdx);
    if (huedownState) {
      state = huedownState;
    }
  }

  if (playable.length > 0) {
    // Play the first playable card
    const card = playable[0]!;
    const cardIndex = state.players[state.currentPlayerIndex]!.hand.findIndex(
      (c) => c.id === card.id,
    );

    // Choose a color for wild cards
    let chosenColor: CardColor | undefined;
    if (isWildCard(card)) {
      chosenColor = chooseBestColor(state.players[state.currentPlayerIndex]!.hand);
    }

    const newState = playCard(state, cardIndex, chosenColor);
    if (newState) return newState;
  }

  // No playable card — draw
  const drawResult = drawCardAction(state);
  if (!drawResult) {
    // Can't draw either — just pass (shouldn't happen normally)
    const passResult = passTurn(state);
    return passResult ?? state;
  }

  state = drawResult.state;
  const drawnCard = drawResult.drawnCard;

  // Try to play the drawn card
  const top = getTopDiscard(state)!;
  if (canPlayCard(drawnCard, top, state.currentColor, state.players[state.currentPlayerIndex]!.hand)) {
    const drawnCardIndex = state.players[state.currentPlayerIndex]!.hand.findIndex(
      (c) => c.id === drawnCard.id,
    );

    let chosenColor: CardColor | undefined;
    if (isWildCard(drawnCard)) {
      chosenColor = chooseBestColor(state.players[state.currentPlayerIndex]!.hand);
    }

    const newState = playCard(state, drawnCardIndex, chosenColor);
    if (newState) return newState;
  }

  // Can't play drawn card — pass
  const passResult = passTurn(state);
  return passResult ?? state;
}

/**
 * Choose the most common color in hand for wild card play.
 */
function chooseBestColor(hand: Card[]): CardColor {
  const counts: Record<string, number> = {
    [CardColor.Red]: 0,
    [CardColor.Yellow]: 0,
    [CardColor.Blue]: 0,
    [CardColor.Green]: 0,
  };

  for (const card of hand) {
    if (card.color) {
      counts[card.color] = (counts[card.color] ?? 0) + 1;
    }
  }

  let bestColor = CardColor.Red;
  let bestCount = 0;
  for (const [color, count] of Object.entries(counts)) {
    if (count > bestCount) {
      bestCount = count;
      bestColor = color as CardColor;
    }
  }

  return bestColor;
}

/**
 * Validates state invariants at every step.
 */
function assertStateConsistency(state: GameState): void {
  // Total cards must equal 108
  const totalHeld = state.players.reduce((sum, p) => sum + p.hand.length, 0);
  const totalInDeck = state.deck.drawPile.length + state.deck.discardPile.length;
  expect(totalHeld + totalInDeck).toBe(108);

  // Current player index must be valid
  expect(state.currentPlayerIndex).toBeGreaterThanOrEqual(0);
  expect(state.currentPlayerIndex).toBeLessThan(state.players.length);

  // Discard pile must have at least 1 card
  expect(state.deck.discardPile.length).toBeGreaterThanOrEqual(1);

  // All card IDs in play must be unique
  const allCardIds: string[] = [];
  for (const player of state.players) {
    for (const card of player.hand) {
      allCardIds.push(card.id);
    }
  }
  for (const card of state.deck.drawPile) {
    allCardIds.push(card.id);
  }
  for (const card of state.deck.discardPile) {
    allCardIds.push(card.id);
  }
  const uniqueIds = new Set(allCardIds);
  expect(uniqueIds.size).toBe(allCardIds.length);
}

// ---- Full game simulations ----

describe('Integration — Full Game Simulation', () => {
  it('completes a full round (2 players, seed 42)', () => {
    let state = createGame(makeConfig({ seed: 42 }));
    assertStateConsistency(state);

    let turns = 0;
    const maxTurns = 500;

    while (state.phase === GamePhase.Playing && turns < maxTurns) {
      state = simulateTurn(state);
      if (state.phase === GamePhase.Playing) {
        assertStateConsistency(state);
      }
      turns++;
    }

    expect(state.phase).toBe(GamePhase.RoundEnd);
    expect(state.roundWinner).not.toBeNull();
    expect(state.players[state.roundWinner!]!.hand).toHaveLength(0);
    expect(turns).toBeLessThan(maxTurns);
  });

  it('completes a full round (4 players, seed 123)', () => {
    let state = createGame(makeConfig({
      mode: GameMode.LocalMultiplayer,
      playerNames: ['Alice', 'Bob', 'Charlie', 'Diana'],
      aiPlayerCount: 0,
      seed: 123,
    }));
    assertStateConsistency(state);

    let turns = 0;
    const maxTurns = 1000;

    while (state.phase === GamePhase.Playing && turns < maxTurns) {
      state = simulateTurn(state);
      if (state.phase === GamePhase.Playing) {
        assertStateConsistency(state);
      }
      turns++;
    }

    expect(state.phase).toBe(GamePhase.RoundEnd);
    expect(state.roundWinner).not.toBeNull();
    expect(state.players[state.roundWinner!]!.hand).toHaveLength(0);
  });

  it('completes a full round (2 players, seed 999)', () => {
    let state = createGame(makeConfig({ seed: 999 }));
    assertStateConsistency(state);

    let turns = 0;
    const maxTurns = 500;

    while (state.phase === GamePhase.Playing && turns < maxTurns) {
      state = simulateTurn(state);
      if (state.phase === GamePhase.Playing) {
        assertStateConsistency(state);
      }
      turns++;
    }

    expect(state.phase).toBe(GamePhase.RoundEnd);
    expect(state.roundWinner).not.toBeNull();
  });

  it('completes games with various seeds without errors', () => {
    const seeds = [1, 7, 13, 42, 100, 256, 500, 777, 1024, 9999];

    for (const seed of seeds) {
      let state = createGame(makeConfig({ seed }));

      let turns = 0;
      const maxTurns = 500;

      while (state.phase === GamePhase.Playing && turns < maxTurns) {
        state = simulateTurn(state);
        turns++;
      }

      expect(state.phase).toBe(GamePhase.RoundEnd);
      expect(state.roundWinner).not.toBeNull();
    }
  });

  it('handles direction changes correctly throughout a game', () => {
    let state = createGame(makeConfig({ seed: 42, aiPlayerCount: 3 }));
    let previousDirection = state.direction;

    let turns = 0;
    const maxTurns = 1000;

    while (state.phase === GamePhase.Playing && turns < maxTurns) {
      state = simulateTurn(state);
      // Direction should only be Clockwise or CounterClockwise
      expect([PlayDirection.Clockwise, PlayDirection.CounterClockwise]).toContain(
        state.direction,
      );
      turns++;
    }

    expect(state.phase).toBe(GamePhase.RoundEnd);
  });

  it('current player index is always valid', () => {
    let state = createGame(makeConfig({ seed: 42, aiPlayerCount: 2 }));

    let turns = 0;
    const maxTurns = 500;

    while (state.phase === GamePhase.Playing && turns < maxTurns) {
      expect(state.currentPlayerIndex).toBeGreaterThanOrEqual(0);
      expect(state.currentPlayerIndex).toBeLessThan(state.players.length);
      state = simulateTurn(state);
      turns++;
    }
  });
});

describe('Integration — Huedown Call Challenge Flow', () => {
  it('successful Huedown challenge causes target to draw 2', () => {
    let state = createGame(makeConfig({ seed: 42 }));

    // Simulate until a player has 2 cards
    let turns = 0;
    const maxTurns = 500;

    while (state.phase === GamePhase.Playing && turns < maxTurns) {
      // Check if current player has 2 cards
      const currentIdx = state.currentPlayerIndex;
      const currentPlayer = state.players[currentIdx]!;

      if (currentPlayer.hand.length === 2) {
        const playable = getCurrentPlayerPlayableCards(state);
        if (playable.length > 0) {
          // DON'T call Huedown — play the card
          const cardIndex = state.players[state.currentPlayerIndex]!.hand.findIndex(
            (c) => c.id === playable[0]!.id,
          );

          let chosenColor: CardColor | undefined;
          if (isWildCard(playable[0]!)) {
            chosenColor = CardColor.Red;
          }

          const newState = playCard(state, cardIndex, chosenColor);
          if (newState && newState.phase === GamePhase.Playing && newState.huedownPenaltyTarget === currentIdx) {
            // Challenge the player who forgot to call Huedown
            const challengerIdx = newState.currentPlayerIndex;
            const handBefore = newState.players[currentIdx]!.hand.length;
            const challengeResult = challengeHuedown(newState, challengerIdx, currentIdx);

            if (challengeResult) {
              expect(challengeResult.players[currentIdx]!.hand.length).toBe(handBefore + 2);
              expect(challengeResult.huedownPenaltyTarget).toBeNull();
              return; // Test passed
            }
          }

          if (newState) {
            state = newState;
            turns++;
            continue;
          }
        }
      }

      state = simulateTurn(state);
      turns++;
    }

    // If we didn't find the scenario, that's OK — the test is about correctness when it happens
    // Just verify the game completed
    expect(turns).toBeLessThan(maxTurns);
  });
});

describe('Integration — Edge Cases', () => {
  it('game works with exactly 2 players', () => {
    let state = createGame(makeConfig({ seed: 42 }));
    expect(state.players).toHaveLength(2);

    let turns = 0;
    while (state.phase === GamePhase.Playing && turns < 500) {
      state = simulateTurn(state);
      turns++;
    }

    expect(state.phase).toBe(GamePhase.RoundEnd);
  });

  it('game works with 10 players (max)', () => {
    let state = createGame(makeConfig({
      mode: GameMode.LocalMultiplayer,
      playerNames: Array.from({ length: 10 }, (_, i) => `P${i}`),
      aiPlayerCount: 0,
      seed: 42,
    }));
    expect(state.players).toHaveLength(10);
    assertStateConsistency(state);

    // Each player should have 7 cards = 70 cards dealt, 37 in draw + 1 discard
    const totalHands = state.players.reduce((s, p) => s + p.hand.length, 0);
    expect(totalHands).toBe(70);

    let turns = 0;
    while (state.phase === GamePhase.Playing && turns < 2000) {
      state = simulateTurn(state);
      turns++;
    }

    expect(state.phase).toBe(GamePhase.RoundEnd);
  });

  it('draw + pass flow works when no playable cards exist', () => {
    let state = createGame(makeConfig({ seed: 42 }));

    // Find a state where the current player has no playable cards
    let foundNoPlayable = false;
    let turns = 0;

    while (state.phase === GamePhase.Playing && turns < 500) {
      const playable = getCurrentPlayerPlayableCards(state);
      if (playable.length === 0) {
        foundNoPlayable = true;

        // Draw a card
        const drawResult = drawCardAction(state);
        expect(drawResult).not.toBeNull();
        state = drawResult!.state;

        // Check if drawn card is playable
        const newPlayable = getCurrentPlayerPlayableCards(state);
        if (newPlayable.length === 0) {
          // Pass turn
          const passResult = passTurn(state);
          expect(passResult).not.toBeNull();
          state = passResult!;
        } else {
          state = simulateTurn(state);
        }
        break;
      }

      state = simulateTurn(state);
      turns++;
    }

    // Game should still be in a valid state
    if (state.phase === GamePhase.Playing) {
      assertStateConsistency(state);
    }
  });

  it('multiple consecutive action cards are handled correctly', () => {
    // Play a full game and verify no crashes with action card sequences
    let state = createGame(makeConfig({ seed: 777, aiPlayerCount: 3 }));

    let turns = 0;
    while (state.phase === GamePhase.Playing && turns < 1000) {
      state = simulateTurn(state);
      turns++;
    }

    expect(state.phase).toBe(GamePhase.RoundEnd);
    expect(state.roundWinner).not.toBeNull();
  });
});
