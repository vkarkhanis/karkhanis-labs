import { describe, it, expect, vi, beforeEach } from 'vitest';
import { act, render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { Card, GameConfig, GameState } from '@ki/huedown-engine';
import { ScoreScreen } from '../../screens/ScoreScreen';
import { useGameStore } from '../../store/gameStore';

const mockNavigate = vi.fn();

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return { ...actual, useNavigate: () => mockNavigate };
});

const NINE = { id: 'nine', type: 'NUMBER', color: 'RED', value: 9 } as Card;

/** Ends round 1 with Asha winning 9 points from Ben. */
function finishRound(winningScore: number) {
  useGameStore.getState().startGame({
    mode: 'LOCAL_MULTIPLAYER' as GameConfig['mode'],
    playerNames: ['Asha', 'Ben'],
    aiPlayerCount: 0,
    seed: 3,
    winningScore,
  });
  const game = useGameStore.getState().gameState!;
  useGameStore.setState({
    gameState: {
      ...game,
      phase: 'ROUND_END' as GameState['phase'],
      roundWinner: 0,
      players: game.players.map((p, i) => ({ ...p, hand: i === 0 ? [] : [NINE] })),
    },
  });
  render(
    <MemoryRouter>
      <ScoreScreen />
    </MemoryRouter>,
  );
  return screen.getByText('Next Round');
}

describe('ScoreScreen', () => {
  beforeEach(() => {
    mockNavigate.mockClear();
    useGameStore.getState().resetGame();
  });

  it('scores the round once and starts one new round on a double click', () => {
    const button = finishRound(500);
    fireEvent.click(button);
    fireEvent.click(button);

    const game = useGameStore.getState().gameState!;
    expect(game.scores[game.players[0]!.id]).toBe(9);
    expect(game.roundNumber).toBe(2);
    expect(game.phase).toBe('PLAYING');
    expect(mockNavigate).toHaveBeenCalledWith('/game');
  });

  it('ends the game when the winning score is reached', () => {
    fireEvent.click(finishRound(9));

    const game = useGameStore.getState().gameState!;
    expect(game.phase).toBe('GAME_OVER');
    expect(game.gameWinner).toBe(0);
    expect(game.roundNumber).toBe(1);
  });

  it('adds the points just won to the scoreboard without scoring the round yet', () => {
    finishRound(500);
    const game = useGameStore.getState().gameState!;
    const [asha, ben] = game.players;
    act(() =>
      useGameStore.setState({ gameState: { ...game, scores: { [asha!.id]: 3, [ben!.id]: 5 } } }),
    );

    const scoreboard = screen.getByText('Scoreboard').parentElement!;
    expect(scoreboard.textContent).toBe('Scoreboard#1Asha12#2Ben5');
    expect(useGameStore.getState().gameState!.scores[asha!.id]).toBe(3);
  });

  it('does not add the points again once the game is over', () => {
    fireEvent.click(finishRound(9));

    const scoreboard = screen.getByText('Scoreboard').parentElement!;
    expect(scoreboard.textContent).toBe('Scoreboard#1Asha9#2Ben0');
  });
});
