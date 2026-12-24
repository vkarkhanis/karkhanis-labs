import { describe, it, expect } from 'vitest';
import {
  PlayDirection,
  GameMode,
  GamePhase,
  GameConfig,
  GameState,
} from '../../src/models/GameState';
import { CardColor } from '../../src/models/Card';

describe('GameState model', () => {
  describe('PlayDirection enum', () => {
    it('should have Clockwise and CounterClockwise', () => {
      expect(PlayDirection.Clockwise).toBe('CLOCKWISE');
      expect(PlayDirection.CounterClockwise).toBe('COUNTER_CLOCKWISE');
    });
  });

  describe('GameMode enum', () => {
    it('should have SinglePlayer and LocalMultiplayer', () => {
      expect(GameMode.SinglePlayer).toBe('SINGLE_PLAYER');
      expect(GameMode.LocalMultiplayer).toBe('LOCAL_MULTIPLAYER');
    });
  });

  describe('GamePhase enum', () => {
    it('should have Setup, Playing, RoundEnd, and GameOver', () => {
      expect(GamePhase.Setup).toBe('SETUP');
      expect(GamePhase.Playing).toBe('PLAYING');
      expect(GamePhase.RoundEnd).toBe('ROUND_END');
      expect(GamePhase.GameOver).toBe('GAME_OVER');
    });
  });

  describe('GameConfig interface', () => {
    it('should be creatable with required fields', () => {
      const config: GameConfig = {
        mode: GameMode.SinglePlayer,
        playerNames: ['Alice'],
        aiPlayerCount: 2,
      };
      expect(config.mode).toBe(GameMode.SinglePlayer);
      expect(config.playerNames).toEqual(['Alice']);
      expect(config.aiPlayerCount).toBe(2);
      expect(config.seed).toBeUndefined();
      expect(config.winningScore).toBeUndefined();
    });

    it('should support optional fields', () => {
      const config: GameConfig = {
        mode: GameMode.LocalMultiplayer,
        playerNames: ['Alice', 'Bob'],
        aiPlayerCount: 0,
        seed: 42,
        winningScore: 300,
      };
      expect(config.seed).toBe(42);
      expect(config.winningScore).toBe(300);
    });
  });

  describe('GameState interface', () => {
    it('should be creatable with all required fields', () => {
      const state: GameState = {
        config: {
          mode: GameMode.SinglePlayer,
          playerNames: ['Alice'],
          aiPlayerCount: 1,
        },
        phase: GamePhase.Setup,
        players: [],
        deck: { drawPile: [], discardPile: [] },
        currentPlayerIndex: 0,
        direction: PlayDirection.Clockwise,
        currentColor: null,
        scores: {},
        roundWinner: null,
        gameWinner: null,
        roundNumber: 1,
        huedownPenaltyTarget: null,
      };
      expect(state.phase).toBe(GamePhase.Setup);
      expect(state.direction).toBe(PlayDirection.Clockwise);
      expect(state.currentColor).toBeNull();
      expect(state.roundNumber).toBe(1);
      expect(state.huedownPenaltyTarget).toBeNull();
    });

    it('should support currentColor being set', () => {
      const state: GameState = {
        config: {
          mode: GameMode.SinglePlayer,
          playerNames: ['Alice'],
          aiPlayerCount: 1,
        },
        phase: GamePhase.Playing,
        players: [],
        deck: { drawPile: [], discardPile: [] },
        currentPlayerIndex: 0,
        direction: PlayDirection.Clockwise,
        currentColor: CardColor.Red,
        scores: { 'p1': 100 },
        roundWinner: null,
        gameWinner: null,
        roundNumber: 2,
        huedownPenaltyTarget: 1,
      };
      expect(state.currentColor).toBe(CardColor.Red);
      expect(state.scores['p1']).toBe(100);
      expect(state.roundNumber).toBe(2);
      expect(state.huedownPenaltyTarget).toBe(1);
    });
  });
});
