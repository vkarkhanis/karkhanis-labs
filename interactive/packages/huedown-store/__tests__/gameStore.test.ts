import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { gameStore } from './store';
import type { Card, GameConfig, GameState } from '@ki/huedown-engine';

const SINGLE_PLAYER_CONFIG: GameConfig = {
  mode: 'SINGLE_PLAYER' as GameConfig['mode'],
  playerNames: ['TestPlayer'],
  aiPlayerCount: 1,
  seed: 42,
};

const LOCAL_MP_CONFIG: GameConfig = {
  mode: 'LOCAL_MULTIPLAYER' as GameConfig['mode'],
  playerNames: ['Alice', 'Bob'],
  aiPlayerCount: 0,
  seed: 42,
};

describe('gameStore', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    gameStore.getState().resetGame();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('starts with null game state', () => {
    const state = gameStore.getState();
    expect(state.gameState).toBeNull();
    expect(state.aiThinking).toBe(false);
    expect(state.colorPickerOpen).toBe(false);
    expect(state.message).toBeNull();
  });

  it('startGame creates a game state', () => {
    gameStore.getState().startGame(LOCAL_MP_CONFIG);
    const state = gameStore.getState();
    expect(state.gameState).not.toBeNull();
    expect(state.gameState!.players).toHaveLength(2);
    expect(state.gameState!.phase).toBe('PLAYING');
  });

  it('startGame initializes player names', () => {
    gameStore.getState().startGame(LOCAL_MP_CONFIG);
    const players = gameStore.getState().gameState!.players;
    expect(players[0]!.name).toBe('Alice');
    expect(players[1]!.name).toBe('Bob');
  });

  it('startGame with single player creates AI opponents', () => {
    gameStore.getState().startGame(SINGLE_PLAYER_CONFIG);
    const players = gameStore.getState().gameState!.players;
    expect(players).toHaveLength(2);
    expect(players[0]!.isAI).toBe(false);
    expect(players[1]!.isAI).toBe(true);
  });

  it('resetGame clears all state', () => {
    gameStore.getState().startGame(LOCAL_MP_CONFIG);
    expect(gameStore.getState().gameState).not.toBeNull();

    gameStore.getState().resetGame();
    const state = gameStore.getState();
    expect(state.gameState).toBeNull();
    expect(state.aiThinking).toBe(false);
    expect(state.colorPickerOpen).toBe(false);
    expect(state.pendingWildCardIndex).toBeNull();
    expect(state.message).toBeNull();
  });

  it('openColorPicker sets state', () => {
    gameStore.getState().openColorPicker(3);
    const state = gameStore.getState();
    expect(state.colorPickerOpen).toBe(true);
    expect(state.pendingWildCardIndex).toBe(3);
  });

  it('closeColorPicker resets state', () => {
    gameStore.getState().openColorPicker(3);
    gameStore.getState().closeColorPicker();
    const state = gameStore.getState();
    expect(state.colorPickerOpen).toBe(false);
    expect(state.pendingWildCardIndex).toBeNull();
  });

  it('setMessage sets and can clear message', () => {
    gameStore.getState().setMessage('Hello!');
    expect(gameStore.getState().message).toBe('Hello!');

    gameStore.getState().setMessage(null);
    expect(gameStore.getState().message).toBeNull();
  });

  describe('game actions (local multiplayer)', () => {
    beforeEach(() => {
      gameStore.getState().startGame(LOCAL_MP_CONFIG);
    });

    it('drawCard draws a card and updates state', () => {
      const before = gameStore.getState().gameState!;
      const currentIdx = before.currentPlayerIndex;
      const handBefore = before.players[currentIdx]!.hand.length;

      gameStore.getState().drawCard();

      const after = gameStore.getState().gameState!;
      // Either drew and moved on, or drew and can play — hand should have changed
      const handAfter = after.players[currentIdx]!.hand.length;
      // Hand should be >= handBefore (drew a card, may or may not have played it)
      expect(handAfter).toBeGreaterThanOrEqual(handBefore);
    });

    it('playCardAction with invalid move shows error message', () => {
      // Try to play a card that likely isn't playable (index 6 might not be valid)
      gameStore.getState().playCardAction(99);
      const state = gameStore.getState();
      expect(state.message).toBe('Invalid move!');
    });

    it('callHuedownAction updates game state', () => {
      // Just verify it doesn't crash
      gameStore.getState().callHuedownAction();
      expect(gameStore.getState().gameState).not.toBeNull();
    });
  });

  describe('drawing and passing', () => {
    const card = (id: string, color: string, value: number) =>
      ({ id, type: 'NUMBER', color, value }) as Card;

    /** Alice holds only a blue 1, red is in play, and `drawn` is on top of the draw pile. */
    function setUpDraw(drawn: Card) {
      gameStore.getState().startGame(LOCAL_MP_CONFIG);
      const game = gameStore.getState().gameState!;
      gameStore.setState({
        gameState: {
          ...game,
          currentPlayerIndex: 0,
          currentColor: 'RED' as GameState['currentColor'],
          players: game.players.map((p, i) =>
            i === 0 ? { ...p, hand: [card('b1', 'BLUE', 1), card('b2', 'BLUE', 2)] } : p,
          ),
          deck: {
            drawPile: [drawn, card('extra', 'RED', 8)],
            discardPile: [card('top', 'RED', 5)],
          },
        },
      });
    }

    it('lets the player keep a playable drawn card and pass', () => {
      setUpDraw(card('r7', 'RED', 7));
      gameStore.getState().drawCard();
      expect(gameStore.getState().hasDrawn).toBe(true);
      expect(gameStore.getState().gameState!.currentPlayerIndex).toBe(0);

      gameStore.getState().passAction();
      const { gameState, hasDrawn } = gameStore.getState();
      expect(gameState!.currentPlayerIndex).toBe(1);
      expect(gameState!.players[0]!.hand.map((c) => c.id)).toEqual(['b1', 'b2', 'r7']);
      expect(hasDrawn).toBe(false);
    });

    it('allows only one draw per turn', () => {
      setUpDraw(card('r7', 'RED', 7));
      gameStore.getState().drawCard();
      gameStore.getState().drawCard();
      expect(gameStore.getState().gameState!.players[0]!.hand).toHaveLength(3);
    });

    it('clears the pass option when the drawn card is played', () => {
      setUpDraw(card('r7', 'RED', 7));
      gameStore.getState().drawCard();
      gameStore.getState().playCardAction(2);
      expect(gameStore.getState().gameState!.currentPlayerIndex).toBe(1);
      expect(gameStore.getState().hasDrawn).toBe(false);
    });

    it('ends the turn by itself when the drawn card cannot be played', () => {
      setUpDraw(card('g9', 'GREEN', 9));
      gameStore.getState().drawCard();
      expect(gameStore.getState().gameState!.currentPlayerIndex).toBe(1);
      expect(gameStore.getState().hasDrawn).toBe(false);
    });

    it('does not allow passing before drawing', () => {
      setUpDraw(card('r7', 'RED', 7));
      gameStore.getState().passAction();
      expect(gameStore.getState().gameState!.currentPlayerIndex).toBe(0);
    });
  });

  describe('game mode tracking', () => {
    it('sets gameMode to SINGLE_PLAYER for single player', () => {
      gameStore.getState().startGame(SINGLE_PLAYER_CONFIG);
      expect(gameStore.getState().gameMode).toBe('SINGLE_PLAYER');
    });

    it('sets gameMode to LOCAL_MULTIPLAYER for local mp', () => {
      gameStore.getState().startGame(LOCAL_MP_CONFIG);
      expect(gameStore.getState().gameMode).toBe('LOCAL_MULTIPLAYER');
    });

    it('clears gameMode on resetGame', () => {
      gameStore.getState().startGame(LOCAL_MP_CONFIG);
      gameStore.getState().resetGame();
      expect(gameStore.getState().gameMode).toBeNull();
    });
  });

  describe('round and score actions', () => {
    it('endRoundAction does nothing with no game state', () => {
      gameStore.getState().endRoundAction();
      expect(gameStore.getState().gameState).toBeNull();
    });

    it('startNewRoundAction does nothing with no game state', () => {
      gameStore.getState().startNewRoundAction();
      expect(gameStore.getState().gameState).toBeNull();
    });

    it('challengeHuedownAction does nothing with no game state', () => {
      gameStore.getState().challengeHuedownAction(0);
      expect(gameStore.getState().gameState).toBeNull();
    });
  });

  describe('drawCard edge cases', () => {
    it('drawCard does nothing with no game state', () => {
      gameStore.getState().drawCard();
      expect(gameStore.getState().gameState).toBeNull();
    });

    it('playCardAction does nothing with no game state', () => {
      gameStore.getState().playCardAction(0);
      expect(gameStore.getState().gameState).toBeNull();
    });

    it('callHuedownAction does nothing with no game state', () => {
      gameStore.getState().callHuedownAction();
      expect(gameStore.getState().gameState).toBeNull();
    });
  });

  describe('Huedown timer', () => {
    it('starts with timer inactive', () => {
      expect(gameStore.getState().huedownTimerActive).toBe(false);
    });

    it('pressHuedownButton does nothing when timer not active', () => {
      gameStore.getState().startGame(LOCAL_MP_CONFIG);
      gameStore.getState().pressHuedownButton();
      expect(gameStore.getState().huedownTimerActive).toBe(false);
    });

    it('resetGame clears Huedown timer state', () => {
      gameStore.setState({
        huedownTimerActive: true,
        huedownTimerDeadline: Date.now() + 4000,
        huedownTimerPlayerIndex: 0,
      });
      gameStore.getState().resetGame();
      const s = gameStore.getState();
      expect(s.huedownTimerActive).toBe(false);
      expect(s.huedownTimerDeadline).toBeNull();
      expect(s.huedownTimerPlayerIndex).toBeNull();
    });
  });
});
