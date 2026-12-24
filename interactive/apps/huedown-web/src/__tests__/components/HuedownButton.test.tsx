import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { HuedownButton } from '../../components/game/HuedownButton';
import { useGameStore } from '../../store/gameStore';
import { CARD_COLORS } from '../../theme/palette';

describe('HuedownButton', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    useGameStore.getState().resetGame();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders nothing when timer is not active', () => {
    const { container } = render(<HuedownButton />);
    expect(container.querySelector('button')).toBeNull();
  });

  it('renders the Huedown button when timer is active', () => {
    useGameStore.setState({
      huedownTimerActive: true,
      huedownTimerDeadline: Date.now() + 4000,
      huedownTimerPlayerIndex: 0,
    });
    render(<HuedownButton />);
    expect(screen.getByLabelText('Call Huedown')).toBeDefined();
    expect(screen.getByText('Huedown!')).toBeDefined();
  });

  it('shows countdown seconds', () => {
    useGameStore.setState({
      huedownTimerActive: true,
      huedownTimerDeadline: Date.now() + 4000,
      huedownTimerPlayerIndex: 0,
    });
    render(<HuedownButton />);
    expect(screen.getByText('4s')).toBeDefined();
  });

  it('calls pressHuedownButton when clicked', () => {
    const pressHuedownButton = vi.fn();
    useGameStore.setState({
      huedownTimerActive: true,
      huedownTimerDeadline: Date.now() + 4000,
      huedownTimerPlayerIndex: 0,
      pressHuedownButton,
    });
    render(<HuedownButton />);
    fireEvent.click(screen.getByLabelText('Call Huedown'));
    expect(pressHuedownButton).toHaveBeenCalledOnce();
  });

  it('updates countdown as time passes', () => {
    useGameStore.setState({
      huedownTimerActive: true,
      huedownTimerDeadline: Date.now() + 4000,
      huedownTimerPlayerIndex: 0,
    });
    render(<HuedownButton />);
    expect(screen.getByText('4s')).toBeDefined();

    act(() => {
      vi.advanceTimersByTime(1100);
    });
    expect(screen.getByText('3s')).toBeDefined();
  });

  it('turns from green to yellow to red as time runs out', () => {
    useGameStore.setState({
      huedownTimerActive: true,
      huedownTimerDeadline: Date.now() + 4000,
      huedownTimerPlayerIndex: 0,
    });
    const { container } = render(<HuedownButton />);
    const ringColor = () => container.querySelectorAll('circle')[1]!.getAttribute('stroke');
    expect(ringColor()).toBe(CARD_COLORS.GREEN);
    act(() => vi.advanceTimersByTime(2000));
    expect(ringColor()).toBe(CARD_COLORS.YELLOW);
    act(() => vi.advanceTimersByTime(1000));
    expect(ringColor()).toBe(CARD_COLORS.RED);
  });
});
