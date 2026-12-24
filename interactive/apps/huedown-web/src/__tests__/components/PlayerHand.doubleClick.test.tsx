import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { Card, GameConfig } from '@ki/huedown-engine';
import { GameScreen } from '../../screens/GameScreen';
import { useGameStore } from '../../store/gameStore';

const card = (id: string, color: string | null, face: number | string): Card =>
  (typeof face === 'number'
    ? { id, type: 'NUMBER', color, value: face }
    : { id, type: face, color, value: null }) as Card;

const blues = (prefix: string) => [card(`${prefix}1`, 'BLUE', 1), card(`${prefix}2`, 'BLUE', 2)];

/** Shows a two-player game with known hands: red 5 on the discard pile, player 1 to act. */
function showGame(mode: 'SINGLE_PLAYER' | 'LOCAL_MULTIPLAYER', hands: Card[][]) {
  const ai = mode === 'SINGLE_PLAYER';
  useGameStore.getState().startGame({
    mode: mode as GameConfig['mode'],
    playerNames: ai ? ['Asha'] : ['Asha', 'Ben'],
    aiPlayerCount: ai ? 1 : 0,
    seed: 42,
  });
  const game = useGameStore.getState().gameState!;
  useGameStore.setState({
    aiThinking: false,
    gameState: {
      ...game,
      currentPlayerIndex: 0,
      currentColor: 'RED' as typeof game.currentColor,
      players: game.players.map((p, i) => ({ ...p, hand: hands[i]! })),
      deck: { ...game.deck, discardPile: [card('top', 'RED', 5)] },
    },
  });
  render(
    <MemoryRouter>
      <GameScreen />
    </MemoryRouter>,
  );
}

const handIds = () =>
  useGameStore.getState().gameState!.players.map((p) => p.hand.map((c) => c.id));

describe('double-clicks on the game screen', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    useGameStore.getState().resetGame();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  // No click count here, as some touch browsers report every tap as a first click
  it.each(['SINGLE_PLAYER', 'LOCAL_MULTIPLAYER'] as const)(
    'ignores a second click on a card that is leaving the hand (%s)',
    (mode) => {
      showGame(mode, [
        [card('r9', 'RED', 9), ...blues('a')],
        [card('r3', 'RED', 3), card('r4', 'RED', 4), ...blues('b')],
      ]);
      const played = screen.getByRole('button', { name: 'RED 9' });

      fireEvent.click(played);
      fireEvent.click(played);

      expect(handIds()).toEqual([
        ['a1', 'a2'],
        ['r3', 'r4', 'b1', 'b2'],
      ]);
    },
  );

  it('ignores a repeat click that lands on another card', () => {
    showGame('LOCAL_MULTIPLAYER', [
      [card('skip', 'RED', 'SKIP'), card('r8', 'RED', 8), ...blues('a')],
      blues('b'),
    ]);

    fireEvent.click(screen.getByRole('button', { name: 'RED Skip' }), { detail: 1 });
    fireEvent.click(screen.getByRole('button', { name: 'RED 8' }), { detail: 2 });
    expect(handIds()[0]).toEqual(['r8', 'a1', 'a2']);

    // A separate click still plays it
    fireEvent.click(screen.getByRole('button', { name: 'RED 8' }), { detail: 1 });
    expect(handIds()[0]).toEqual(['a1', 'a2']);
  });

  it('ignores a repeat click on the draw pile', () => {
    showGame('LOCAL_MULTIPLAYER', [blues('a'), blues('b')]);
    const before = useGameStore.getState().gameState!.deck.drawPile.length;

    fireEvent.click(screen.getByRole('button', { name: 'Draw pile' }), { detail: 2 });

    expect(useGameStore.getState().gameState!.deck.drawPile).toHaveLength(before);
  });
});
