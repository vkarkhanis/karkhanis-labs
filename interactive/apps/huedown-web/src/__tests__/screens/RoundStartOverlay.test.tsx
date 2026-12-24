import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { GameConfig, GameState } from '@ki/huedown-engine';
import { GameScreen } from '../../screens/GameScreen';
import { useGameStore } from '../../store/gameStore';

/** Opens the game screen on a game that has already reached the given round and phase. */
function openGame(mode: string, roundNumber: number, phase = 'PLAYING') {
  const local = mode === 'LOCAL_MULTIPLAYER';
  useGameStore.getState().startGame({
    mode: mode as GameConfig['mode'],
    playerNames: local ? ['Asha', 'Ben'] : ['Asha'],
    aiPlayerCount: local ? 0 : 1,
    seed: 3,
  });
  const game = useGameStore.getState().gameState!;
  useGameStore.setState({
    aiThinking: false,
    gameState: {
      ...game,
      roundNumber,
      phase: phase as GameState['phase'],
      currentPlayerIndex: local ? 1 : 0,
      gameWinner: phase === 'GAME_OVER' ? 0 : null,
    },
  });
  render(
    <MemoryRouter>
      <GameScreen />
    </MemoryRouter>,
  );
}

describe('GameScreen at the start of a round', () => {
  beforeEach(() => useGameStore.getState().resetGame());

  it('asks for the device to be passed when round 2 opens in local multiplayer', () => {
    openGame('LOCAL_MULTIPLAYER', 2);
    expect(screen.getByText('Pass the device to')).toBeDefined();
    expect(screen.getByRole('heading', { name: 'Ben' })).toBeDefined();

    fireEvent.click(screen.getByRole('button', { name: 'Ready' }));
    expect(screen.queryByText('Pass the device to')).toBeNull();
  });

  it('opens round 1 without the pass screen', () => {
    openGame('LOCAL_MULTIPLAYER', 1);
    expect(screen.queryByText('Pass the device to')).toBeNull();
  });

  it('opens round 2 against the computer without the pass screen', () => {
    openGame('SINGLE_PLAYER', 2);
    expect(screen.queryByText('Pass the device to')).toBeNull();
  });

  it('does not cover the game over dialog', () => {
    openGame('LOCAL_MULTIPLAYER', 2, 'GAME_OVER');
    expect(screen.getByText('Play Again')).toBeDefined();
    expect(screen.queryByText('Pass the device to')).toBeNull();
  });
});
