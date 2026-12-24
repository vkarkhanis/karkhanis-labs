import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { UnoButton } from '../../components/game/UnoButton';
import { useGameStore } from '../../store/gameStore';

describe('UnoButton', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    useGameStore.getState().resetGame();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders nothing when timer is not active', () => {
    const { container } = render(<UnoButton />);
    expect(container.querySelector('button')).toBeNull();
  });

  it('renders the UNO button when timer is active', () => {
    useGameStore.setState({
      unoTimerActive: true,
      unoTimerDeadline: Date.now() + 4000,
      unoTimerPlayerIndex: 0,
    });
    render(<UnoButton />);
    expect(screen.getByLabelText('Call UNO')).toBeDefined();
    expect(screen.getByText('UNO!')).toBeDefined();
  });

  it('shows countdown seconds', () => {
    useGameStore.setState({
      unoTimerActive: true,
      unoTimerDeadline: Date.now() + 4000,
      unoTimerPlayerIndex: 0,
    });
    render(<UnoButton />);
    expect(screen.getByText('4s')).toBeDefined();
  });

  it('calls pressUnoButton when clicked', () => {
    const pressUnoButton = vi.fn();
    useGameStore.setState({
      unoTimerActive: true,
      unoTimerDeadline: Date.now() + 4000,
      unoTimerPlayerIndex: 0,
      pressUnoButton,
    });
    render(<UnoButton />);
    fireEvent.click(screen.getByLabelText('Call UNO'));
    expect(pressUnoButton).toHaveBeenCalledOnce();
  });

  it('updates countdown as time passes', () => {
    useGameStore.setState({
      unoTimerActive: true,
      unoTimerDeadline: Date.now() + 4000,
      unoTimerPlayerIndex: 0,
    });
    render(<UnoButton />);
    expect(screen.getByText('4s')).toBeDefined();

    act(() => {
      vi.advanceTimersByTime(1100);
    });
    expect(screen.getByText('3s')).toBeDefined();
  });
});
