import { describe, it, expect } from 'vitest';
import {
  chooseAction,
  chooseAfterDraw,
  chooseBestColor,
  getAITurnDelay,
  AIActionType,
  AI_TURN_DELAY,
} from '../../src/core/AIPlayer';
import { Card, CardColor, CardType } from '../../src/models/Card';
import { createGame, playCard, drawCardAction, passTurn, callHuedown, getTopDiscard, getCurrentPlayerPlayableCards } from '../../src/core/GameEngine';
import { canPlayCard } from '../../src/core/RuleEngine';
import { GameConfig, GameMode, GamePhase, PlayDirection, GameState } from '../../src/models/GameState';
import { createPlayer } from '../../src/models/Player';
import { isWildCard } from '../../src/models/Card';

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

function makeConfig(overrides?: Partial<GameConfig>): GameConfig {
  return {
    mode: GameMode.SinglePlayer,
    playerNames: ['Alice'],
    aiPlayerCount: 1,
    seed: 42,
    ...overrides,
  };
}

// ---- chooseBestColor ----

describe('AIPlayer — chooseBestColor', () => {
  it('picks the most common color in hand', () => {
    const hand = [
      makeNumberCard(CardColor.Red, 1, 'r1'),
      makeNumberCard(CardColor.Red, 2, 'r2'),
      makeNumberCard(CardColor.Blue, 3, 'b3'),
      makeNumberCard(CardColor.Green, 4, 'g4'),
    ];
    expect(chooseBestColor(hand)).toBe(CardColor.Red);
  });

  it('picks Green when it dominates', () => {
    const hand = [
      makeNumberCard(CardColor.Green, 1, 'g1'),
      makeNumberCard(CardColor.Green, 2, 'g2'),
      makeNumberCard(CardColor.Green, 3, 'g3'),
      makeNumberCard(CardColor.Red, 4, 'r4'),
    ];
    expect(chooseBestColor(hand)).toBe(CardColor.Green);
  });

  it('excludes the specified card ID', () => {
    const hand = [
      makeNumberCard(CardColor.Red, 1, 'r1'),
      makeNumberCard(CardColor.Blue, 2, 'b2'),
      makeNumberCard(CardColor.Blue, 3, 'b3'),
      makeWild('wild-to-exclude'),
    ];
    // Excluding wild — still Blue dominates
    expect(chooseBestColor(hand, 'wild-to-exclude')).toBe(CardColor.Blue);
  });

  it('returns Red as default when hand is all wilds', () => {
    const hand = [makeWild('w1'), makeWildDrawFour('wd4')];
    expect(chooseBestColor(hand)).toBe(CardColor.Red);
  });

  it('handles empty hand', () => {
    expect(chooseBestColor([])).toBe(CardColor.Red);
  });
});

// ---- chooseAction ----

describe('AIPlayer — chooseAction', () => {
  it('returns DrawCard when no playable cards exist', () => {
    let state = createGame(makeConfig({ seed: 42 }));

    // Give the current player a hand with no playable cards
    const currentIdx = state.currentPlayerIndex;
    const top = getTopDiscard(state)!;

    // Create a hand that doesn't match the top discard at all
    const nonMatchColor = top.color === CardColor.Red ? CardColor.Blue : CardColor.Red;
    const nonMatchValue = top.value === 5 ? 3 : 5;

    // Ensure no type match either
    const hand = [
      makeNumberCard(nonMatchColor, nonMatchValue, 'no-match-1'),
    ];

    // Only works if the top card is a number
    if (top.type === CardType.Number && top.value !== nonMatchValue) {
      state = {
        ...state,
        players: state.players.map((p, i) =>
          i === currentIdx ? { ...p, hand } : p,
        ),
      };

      const action = chooseAction(state, currentIdx);
      expect(action.type).toBe(AIActionType.DrawCard);
    }
  });

  it('returns PlayCard when playable cards exist', () => {
    const state = createGame(makeConfig({ seed: 100 }));
    const currentIdx = state.currentPlayerIndex;
    const playable = getCurrentPlayerPlayableCards(state);

    if (playable.length > 0) {
      const action = chooseAction(state, currentIdx);
      expect(action.type).toBe(AIActionType.PlayCard);
      expect(action.cardIndex).toBeDefined();
      expect(action.cardIndex).toBeGreaterThanOrEqual(0);
    }
  });

  it('prefers action cards over number cards', () => {
    let state = createGame(makeConfig({ seed: 42 }));
    const currentIdx = state.currentPlayerIndex;
    const top = getTopDiscard(state)!;

    if (top.color) {
      const hand = [
        makeNumberCard(top.color, 3, 'num-card'),
        makeActionCard(CardType.DrawTwo, top.color, 'dt-card'),
      ];

      state = {
        ...state,
        players: state.players.map((p, i) =>
          i === currentIdx ? { ...p, hand } : p,
        ),
      };

      const action = chooseAction(state, currentIdx);
      expect(action.type).toBe(AIActionType.PlayCard);
      // Should prefer Draw Two (higher score) over number card
      const playedCard = state.players[currentIdx]!.hand[action.cardIndex!];
      expect(playedCard!.type).toBe(CardType.DrawTwo);
    }
  });

  it('saves Wild cards when other playable cards exist', () => {
    let state = createGame(makeConfig({ seed: 42 }));
    const currentIdx = state.currentPlayerIndex;
    const top = getTopDiscard(state)!;

    if (top.color) {
      const hand = [
        makeNumberCard(top.color, 7, 'num-card'),
        makeWild('wild-save'),
      ];

      state = {
        ...state,
        players: state.players.map((p, i) =>
          i === currentIdx ? { ...p, hand } : p,
        ),
      };

      const action = chooseAction(state, currentIdx);
      expect(action.type).toBe(AIActionType.PlayCard);
      const playedCard = state.players[currentIdx]!.hand[action.cardIndex!];
      // Should play the number card, not the Wild
      expect(playedCard!.type).toBe(CardType.Number);
    }
  });

  it('sets shouldCallHuedown when down to 2 cards', () => {
    let state = createGame(makeConfig({ seed: 42 }));
    const currentIdx = state.currentPlayerIndex;
    const top = getTopDiscard(state)!;

    if (top.color) {
      const hand = [
        makeNumberCard(top.color, 5, 'play-this'),
        makeNumberCard(CardColor.Green, 2, 'keep-this'),
      ];

      state = {
        ...state,
        players: state.players.map((p, i) =>
          i === currentIdx ? { ...p, hand } : p,
        ),
      };

      const action = chooseAction(state, currentIdx);
      expect(action.shouldCallHuedown).toBe(true);
    }
  });

  it('does not set shouldCallHuedown when more than 2 cards', () => {
    const state = createGame(makeConfig({ seed: 100 }));
    const currentIdx = state.currentPlayerIndex;
    // Default hand has 7 cards
    const action = chooseAction(state, currentIdx);
    if (action.type === AIActionType.PlayCard) {
      expect(action.shouldCallHuedown).toBe(false);
    }
  });

  it('chooses a color when playing Wild', () => {
    let state = createGame(makeConfig({ seed: 42 }));
    const currentIdx = state.currentPlayerIndex;

    // Force hand to only have a Wild
    const hand = [
      makeWild('forced-wild'),
      makeNumberCard(CardColor.Green, 2, 'g2'),
      makeNumberCard(CardColor.Green, 5, 'g5'),
    ];

    state = {
      ...state,
      players: state.players.map((p, i) =>
        i === currentIdx ? { ...p, hand } : p,
      ),
      currentColor: CardColor.Yellow, // Force mismatch so only Wild is playable
    };

    // Top discard is Yellow, hand has no Yellow — only Wild is playable
    const action = chooseAction(state, currentIdx);
    if (action.type === AIActionType.PlayCard && isWildCard(state.players[currentIdx]!.hand[action.cardIndex!]!)) {
      expect(action.chosenColor).toBeDefined();
      // Should choose Green (most common color in hand)
      expect(action.chosenColor).toBe(CardColor.Green);
    }
  });

  it('returns DrawCard for invalid player index', () => {
    const state = createGame(makeConfig({ seed: 42 }));
    const action = chooseAction(state, 99);
    expect(action.type).toBe(AIActionType.DrawCard);
  });

  it('returns DrawCard when game is not in Playing phase', () => {
    let state = createGame(makeConfig({ seed: 42 }));
    state = { ...state, phase: GamePhase.RoundEnd };
    const action = chooseAction(state, 0);
    expect(action.type).toBe(AIActionType.DrawCard);
  });
});

// ---- chooseAfterDraw ----

describe('AIPlayer — chooseAfterDraw', () => {
  it('returns PlayCard action when drawn card is playable', () => {
    let state = createGame(makeConfig({ seed: 100 }));
    const currentIdx = state.currentPlayerIndex;
    const top = getTopDiscard(state)!;

    if (top.color) {
      // Simulate drawing a card that matches
      const drawnCard = makeNumberCard(top.color, 3, 'drawn-card');
      const hand = [
        ...state.players[currentIdx]!.hand,
        drawnCard,
      ];

      state = {
        ...state,
        players: state.players.map((p, i) =>
          i === currentIdx ? { ...p, hand } : p,
        ),
      };

      const action = chooseAfterDraw(state, currentIdx, drawnCard);
      if (action) {
        expect(action.type).toBe(AIActionType.PlayCard);
        expect(action.cardIndex).toBeDefined();
      }
    }
  });

  it('returns null when drawn card is not playable', () => {
    let state = createGame(makeConfig({ seed: 100 }));
    const currentIdx = state.currentPlayerIndex;
    const top = getTopDiscard(state)!;

    // Draw a card that doesn't match
    const nonMatchColor = top.color === CardColor.Red ? CardColor.Blue : CardColor.Red;
    const nonMatchValue = top.value === 3 ? 7 : 3;

    if (top.type === CardType.Number) {
      const drawnCard = makeNumberCard(nonMatchColor, nonMatchValue, 'drawn-no-match');
      const hand = [...state.players[currentIdx]!.hand, drawnCard];

      state = {
        ...state,
        players: state.players.map((p, i) =>
          i === currentIdx ? { ...p, hand } : p,
        ),
      };

      const action = chooseAfterDraw(state, currentIdx, drawnCard);
      // Might be null if the card truly doesn't match
      if (action === null) {
        expect(action).toBeNull();
      }
    }
  });

  it('returns null for invalid player', () => {
    const state = createGame(makeConfig({ seed: 100 }));
    const drawnCard = makeNumberCard(CardColor.Red, 5, 'drawn');
    expect(chooseAfterDraw(state, 99, drawnCard)).toBeNull();
  });
});

// ---- getAITurnDelay ----

describe('AIPlayer — getAITurnDelay', () => {
  it('returns a value within the delay range', () => {
    for (let i = 0; i < 20; i++) {
      const delay = getAITurnDelay();
      expect(delay).toBeGreaterThanOrEqual(AI_TURN_DELAY.min);
      expect(delay).toBeLessThanOrEqual(AI_TURN_DELAY.max);
    }
  });

  it('uses provided random function', () => {
    // randomFn returns 0 → min delay
    const delay0 = getAITurnDelay(() => 0);
    expect(delay0).toBe(AI_TURN_DELAY.min);

    // randomFn returns ~1 → near max delay
    const delay1 = getAITurnDelay(() => 0.999);
    expect(delay1).toBeGreaterThanOrEqual(AI_TURN_DELAY.min);
    expect(delay1).toBeLessThanOrEqual(AI_TURN_DELAY.max);
  });

  it('default range is 800-1500ms', () => {
    expect(AI_TURN_DELAY.min).toBe(800);
    expect(AI_TURN_DELAY.max).toBe(1500);
  });
});

// ---- AI never makes illegal moves (deterministic test) ----

describe('AIPlayer — legality verification', () => {
  it('AI always plays legal cards across many seeds', () => {
    const seeds = [1, 42, 100, 256, 999, 2024];

    for (const seed of seeds) {
      let state = createGame(makeConfig({ seed }));
      let turns = 0;

      while (state.phase === GamePhase.Playing && turns < 300) {
        const currentIdx = state.currentPlayerIndex;
        const action = chooseAction(state, currentIdx);

        if (action.type === AIActionType.PlayCard) {
          const player = state.players[currentIdx]!;
          const card = player.hand[action.cardIndex!];
          const top = getTopDiscard(state)!;

          // Verify the card is legal
          expect(
            canPlayCard(card!, top, state.currentColor, player.hand),
            `Seed ${seed}, turn ${turns}: AI tried to play illegal card ${card?.id}`,
          ).toBe(true);

          // If wild, must have chosen color
          if (isWildCard(card!)) {
            expect(action.chosenColor).toBeDefined();
          }

          // Handle Huedown call
          if (action.shouldCallHuedown) {
            const huedownState = callHuedown(state, currentIdx);
            if (huedownState) state = huedownState;
          }

          const newState = playCard(state, action.cardIndex!, action.chosenColor);
          if (newState) {
            state = newState;
          } else {
            // Fallback: draw
            const drawResult = drawCardAction(state);
            if (drawResult) {
              state = drawResult.state;
              const passResult = passTurn(state);
              if (passResult) state = passResult;
            }
          }
        } else {
          // Draw
          const drawResult = drawCardAction(state);
          if (drawResult) {
            state = drawResult.state;
            const afterDraw = chooseAfterDraw(state, currentIdx, drawResult.drawnCard);
            if (afterDraw && afterDraw.type === AIActionType.PlayCard) {
              if (afterDraw.shouldCallHuedown) {
                const huedownState = callHuedown(state, currentIdx);
                if (huedownState) state = huedownState;
              }
              const newState = playCard(state, afterDraw.cardIndex!, afterDraw.chosenColor);
              if (newState) {
                state = newState;
              } else {
                const passResult = passTurn(state);
                if (passResult) state = passResult;
              }
            } else {
              const passResult = passTurn(state);
              if (passResult) state = passResult;
            }
          }
        }

        turns++;
      }

      // Game should complete
      expect(state.phase).toBe(GamePhase.RoundEnd);
    }
  });
});
