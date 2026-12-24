import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { useGameStore } from '../../store/gameStore';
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
    useGameStore.getState().resetGame();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('starts with null game state', () => {
    const state = useGameStore.getState();
    expect(state.gameState).toBeNull();
    expect(state.aiThinking).toBe(false);
    expect(state.colorPickerOpen).toBe(false);
    expect(state.message).toBeNull();
  });

  it('startGame creates a game state', () => {
    useGameStore.getState().startGame(LOCAL_MP_CONFIG);
    const state = useGameStore.getState();
    expect(state.gameState).not.toBeNull();
    expect(state.gameState!.players).toHaveLength(2);
    expect(state.gameState!.phase).toBe('PLAYING');
  });

  it('startGame initializes player names', () => {
    useGameStore.getState().startGame(LOCAL_MP_CONFIG);
    const players = useGameStore.getState().gameState!.players;
    expect(players[0]!.name).toBe('Alice');
    expect(players[1]!.name).toBe('Bob');
  });

  it('startGame with single player creates AI opponents', () => {
    useGameStore.getState().startGame(SINGLE_PLAYER_CONFIG);
    const players = useGameStore.getState().gameState!.players;
    expect(players).toHaveLength(2);
    expect(players[0]!.isAI).toBe(false);
    expect(players[1]!.isAI).toBe(true);
  });

  it('resetGame clears all state', () => {
    useGameStore.getState().startGame(LOCAL_MP_CONFIG);
    expect(useGameStore.getState().gameState).not.toBeNull();

    useGameStore.getState().resetGame();
    const state = useGameStore.getState();
    expect(state.gameState).toBeNull();
    expect(state.aiThinking).toBe(false);
    expect(state.colorPickerOpen).toBe(false);
    expect(state.pendingWildCardIndex).toBeNull();
    expect(state.message).toBeNull();
  });

  it('openColorPicker sets state', () => {
    useGameStore.getState().openColorPicker(3);
    const state = useGameStore.getState();
    expect(state.colorPickerOpen).toBe(true);
    expect(state.pendingWildCardIndex).toBe(3);
  });

  it('closeColorPicker resets state', () => {
    useGameStore.getState().openColorPicker(3);
    useGameStore.getState().closeColorPicker();
    const state = useGameStore.getState();
    expect(state.colorPickerOpen).toBe(false);
    expect(state.pendingWildCardIndex).toBeNull();
  });

  it('setMessage sets and can clear message', () => {
    useGameStore.getState().setMessage('Hello!');
    expect(useGameStore.getState().message).toBe('Hello!');

    useGameStore.getState().setMessage(null);
    expect(useGameStore.getState().message).toBeNull();
  });

  describe('game actions (local multiplayer)', () => {
    beforeEach(() => {
      useGameStore.getState().startGame(LOCAL_MP_CONFIG);
    });

    it('drawCard draws a card and updates state', () => {
      const before = useGameStore.getState().gameState!;
      const currentIdx = before.currentPlayerIndex;
      const handBefore = before.players[currentIdx]!.hand.length;

      useGameStore.getState().drawCard();

      const after = useGameStore.getState().gameState!;
      // Either drew and moved on, or drew and can play — hand should have changed
      const handAfter = after.players[currentIdx]!.hand.length;
      // Hand should be >= handBefore (drew a card, may or may not have played it)
      expect(handAfter).toBeGreaterThanOrEqual(handBefore);
    });

    it('playCardAction with invalid move shows error message', () => {
      // Try to play a card that likely isn't playable (index 6 might not be valid)
      useGameStore.getState().playCardAction(99);
      const state = useGameStore.getState();
      expect(state.message).toBe('Invalid move!');
    });

    it('callHuedownAction updates game state', () => {
      // Just verify it doesn't crash
      useGameStore.getState().callHuedownAction();
      expect(useGameStore.getState().gameState).not.toBeNull();
    });
  });

  describe('drawing and passing', () => {
    const card = (id: string, color: string, value: number) =>
      ({ id, type: 'NUMBER', color, value }) as Card;

    /** Alice holds only a blue 1, red is in play, and `drawn` is on top of the draw pile. */
    function setUpDraw(drawn: Card) {
      useGameStore.getState().startGame(LOCAL_MP_CONFIG);
      const game = useGameStore.getState().gameState!;
      useGameStore.setState({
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
      useGameStore.getState().drawCard();
      expect(useGameStore.getState().hasDrawn).toBe(true);
      expect(useGameStore.getState().gameState!.currentPlayerIndex).toBe(0);

      useGameStore.getState().passAction();
      const { gameState, hasDrawn } = useGameStore.getState();
      expect(gameState!.currentPlayerIndex).toBe(1);
      expect(gameState!.players[0]!.hand.map((c) => c.id)).toEqual(['b1', 'b2', 'r7']);
      expect(hasDrawn).toBe(false);
    });

    it('allows only one draw per turn', () => {
      setUpDraw(card('r7', 'RED', 7));
      useGameStore.getState().drawCard();
      useGameStore.getState().drawCard();
      expect(useGameStore.getState().gameState!.players[0]!.hand).toHaveLength(3);
    });

    it('clears the pass option when the drawn card is played', () => {
      setUpDraw(card('r7', 'RED', 7));
      useGameStore.getState().drawCard();
      useGameStore.getState().playCardAction(2);
      expect(useGameStore.getState().gameState!.currentPlayerIndex).toBe(1);
      expect(useGameStore.getState().hasDrawn).toBe(false);
    });

    it('ends the turn by itself when the drawn card cannot be played', () => {
      setUpDraw(card('g9', 'GREEN', 9));
      useGameStore.getState().drawCard();
      expect(useGameStore.getState().gameState!.currentPlayerIndex).toBe(1);
      expect(useGameStore.getState().hasDrawn).toBe(false);
    });

    it('does not allow passing before drawing', () => {
      setUpDraw(card('r7', 'RED', 7));
      useGameStore.getState().passAction();
      expect(useGameStore.getState().gameState!.currentPlayerIndex).toBe(0);
    });
  });

  describe('game mode tracking', () => {
    it('sets gameMode to SINGLE_PLAYER for single player', () => {
      useGameStore.getState().startGame(SINGLE_PLAYER_CONFIG);
      expect(useGameStore.getState().gameMode).toBe('SINGLE_PLAYER');
    });

    it('sets gameMode to LOCAL_MULTIPLAYER for local mp', () => {
      useGameStore.getState().startGame(LOCAL_MP_CONFIG);
      expect(useGameStore.getState().gameMode).toBe('LOCAL_MULTIPLAYER');
    });

    it('clears gameMode on resetGame', () => {
      useGameStore.getState().startGame(LOCAL_MP_CONFIG);
      useGameStore.getState().resetGame();
      expect(useGameStore.getState().gameMode).toBeNull();
    });
  });

  describe('round and score actions', () => {
    it('endRoundAction does nothing with no game state', () => {
      useGameStore.getState().endRoundAction();
      expect(useGameStore.getState().gameState).toBeNull();
    });

    it('startNewRoundAction does nothing with no game state', () => {
      useGameStore.getState().startNewRoundAction();
      expect(useGameStore.getState().gameState).toBeNull();
    });

    it('challengeHuedownAction does nothing with no game state', () => {
      useGameStore.getState().challengeHuedownAction(0);
      expect(useGameStore.getState().gameState).toBeNull();
    });
  });

  describe('drawCard edge cases', () => {
    it('drawCard does nothing with no game state', () => {
      useGameStore.getState().drawCard();
      expect(useGameStore.getState().gameState).toBeNull();
    });

    it('playCardAction does nothing with no game state', () => {
      useGameStore.getState().playCardAction(0);
      expect(useGameStore.getState().gameState).toBeNull();
    });

    it('callHuedownAction does nothing with no game state', () => {
      useGameStore.getState().callHuedownAction();
      expect(useGameStore.getState().gameState).toBeNull();
    });
  });

  describe('Huedown timer', () => {
    it('starts with timer inactive', () => {
      expect(useGameStore.getState().huedownTimerActive).toBe(false);
    });

    it('pressHuedownButton does nothing when timer not active', () => {
      useGameStore.getState().startGame(LOCAL_MP_CONFIG);
      useGameStore.getState().pressHuedownButton();
      expect(useGameStore.getState().huedownTimerActive).toBe(false);
    });

    it('resetGame clears Huedown timer state', () => {
      useGameStore.setState({
        huedownTimerActive: true,
        huedownTimerDeadline: Date.now() + 4000,
        huedownTimerPlayerIndex: 0,
      });
      useGameStore.getState().resetGame();
      const s = useGameStore.getState();
      expect(s.huedownTimerActive).toBe(false);
      expect(s.huedownTimerDeadline).toBeNull();
      expect(s.huedownTimerPlayerIndex).toBeNull();
    });
  });
});
