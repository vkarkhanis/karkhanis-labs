import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { GameBoard } from '../../components/game/GameBoard';
import { useGameStore } from '../../store/gameStore';
import { CARD_COLORS } from '../../theme/palette';
import { card, currentGame, handIds, setGame } from '../../test/gameFixtures';

const blues = (prefix: string) => [card(`${prefix}1`, 'BLUE', 1), card(`${prefix}2`, 'BLUE', 2)];
const drawPile = () => screen.queryByRole('button', { name: 'Draw pile' });

describe('GameBoard', () => {
  beforeEach(() => {
    useGameStore.getState().resetGame();
  });

  it('renders nothing without a game', () => {
    const { container } = render(<GameBoard />);
    expect(container.firstChild).toBeNull();
  });

  it('shows the top card, the draw count, the colour and the direction', () => {
    setGame({ hands: [blues('a'), blues('b')] });
    render(<GameBoard />);
    expect(screen.getByLabelText('RED 5')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.getByText('Current color:').nextElementSibling).toHaveStyle({
      backgroundColor: CARD_COLORS.RED,
    });
    expect(screen.getByText('Clockwise')).toBeInTheDocument();
  });

  it('shows counter-clockwise play', () => {
    setGame({
      hands: [blues('a'), blues('b')],
      state: { direction: 'COUNTER_CLOCKWISE' as never },
    });
    render(<GameBoard />);
    expect(screen.getByText('Counter-clockwise')).toBeInTheDocument();
  });

  it('handles no colour and an empty discard pile', () => {
    setGame({ hands: [blues('a'), blues('b')], discardPile: [], state: { currentColor: null } });
    render(<GameBoard />);
    expect(screen.queryByText('Current color:')).toBeNull();
    expect(screen.queryByLabelText('RED 5')).toBeNull();
  });

  it('draws a playable card, then offers Pass instead of another draw', () => {
    setGame({
      hands: [blues('a'), blues('b')],
      drawPile: [card('r7', 'RED', 7), card('r8', 'RED', 8)],
    });
    render(<GameBoard />);
    expect(screen.queryByText('Pass')).toBeNull();

    fireEvent.click(drawPile()!);
    expect(handIds(0)).toEqual(['a1', 'a2', 'r7']);
    expect(drawPile()).toBeNull();

    fireEvent.click(screen.getByText('Pass'));
    expect(currentGame().currentPlayerIndex).toBe(1);
    expect(screen.queryByText('Pass')).toBeNull();
  });

  it('does not let a person draw during a computer turn', () => {
    setGame({ opponents: 'ai', hands: [blues('a'), blues('b')], state: { currentPlayerIndex: 1 } });
    useGameStore.setState({ aiThinking: true });
    render(<GameBoard />);
    expect(drawPile()).toBeNull();
    expect(screen.getByText('AI Player 1 is thinking...')).toBeInTheDocument();
  });

  it('shows a message', () => {
    setGame({ hands: [blues('a'), blues('b')] });
    useGameStore.setState({ message: 'Huedown!' });
    render(<GameBoard />);
    expect(screen.getByText('Huedown!')).toBeInTheDocument();
  });
});
