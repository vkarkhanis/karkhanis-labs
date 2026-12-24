import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { GameOverDialog } from '../../components/game/GameOverDialog';

describe('GameOverDialog', () => {
  const defaults = {
    winnerName: 'Alice',
    winnerScore: 500,
    onPlayAgain: vi.fn(),
    onHome: vi.fn(),
  };

  it('renders winner name and score', () => {
    render(<GameOverDialog {...defaults} />);
    expect(screen.getByText('Alice wins!')).toBeDefined();
    expect(screen.getByText('500')).toBeDefined();
  });

  it('renders Game Over heading', () => {
    render(<GameOverDialog {...defaults} />);
    expect(screen.getByText('Game Over!')).toBeDefined();
  });

  it('calls onPlayAgain when Play Again clicked', () => {
    const onPlayAgain = vi.fn();
    render(<GameOverDialog {...defaults} onPlayAgain={onPlayAgain} />);
    fireEvent.click(screen.getByText('Play Again'));
    expect(onPlayAgain).toHaveBeenCalledOnce();
  });

  it('calls onHome when Home clicked', () => {
    const onHome = vi.fn();
    render(<GameOverDialog {...defaults} onHome={onHome} />);
    fireEvent.click(screen.getByText('Home'));
    expect(onHome).toHaveBeenCalledOnce();
  });

  it('renders confetti elements', () => {
    const { container } = render(<GameOverDialog {...defaults} />);
    const confettiElements = container.querySelectorAll('.animate-confetti-fall');
    expect(confettiElements.length).toBe(50);
  });
});
