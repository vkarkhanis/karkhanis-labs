import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { TurnOverlay } from '../../components/game/TurnOverlay';
import { useGameStore } from '../../store/gameStore';
import { GameMode } from '@ki/huedown-engine';
import type { GameConfig } from '@ki/huedown-engine';

describe('TurnOverlay', () => {
  it('renders nothing when no game state', () => {
    useGameStore.getState().resetGame();
    const onReady = vi.fn();
    const { container } = render(<TurnOverlay onReady={onReady} />);
    expect(container.firstChild).toBeNull();
  });

  it('displays current player name', () => {
    const config: GameConfig = {
      mode: GameMode.LocalMultiplayer,
      playerNames: ['Alice', 'Bob'],
      aiPlayerCount: 0,
    };
    useGameStore.getState().startGame(config);
    const gs = useGameStore.getState().gameState!;
    const currentName = gs.players[gs.currentPlayerIndex]!.name;

    const onReady = vi.fn();
    render(<TurnOverlay onReady={onReady} />);
    expect(screen.getByText(currentName)).toBeDefined();
  });

  it('shows Pass the device to text', () => {
    const config: GameConfig = {
      mode: GameMode.LocalMultiplayer,
      playerNames: ['Alice', 'Bob'],
      aiPlayerCount: 0,
    };
    useGameStore.getState().startGame(config);

    const onReady = vi.fn();
    render(<TurnOverlay onReady={onReady} />);
    expect(screen.getByText('Pass the device to')).toBeDefined();
  });

  it('calls onReady when button clicked', () => {
    const config: GameConfig = {
      mode: GameMode.LocalMultiplayer,
      playerNames: ['Alice', 'Bob'],
      aiPlayerCount: 0,
    };
    useGameStore.getState().startGame(config);

    const onReady = vi.fn();
    render(<TurnOverlay onReady={onReady} />);
    fireEvent.click(screen.getByLabelText('Ready'));
    expect(onReady).toHaveBeenCalledOnce();
  });
});
