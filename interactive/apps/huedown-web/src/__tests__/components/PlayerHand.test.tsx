import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act, render, screen, fireEvent } from '@testing-library/react';
import type { Card } from '@ki/huedown-engine';
import { PlayerHand } from '../../components/game/PlayerHand';
import { useGameStore } from '../../store/gameStore';
import { card, currentGame, handIds, setGame } from '../../test/gameFixtures';

const HAND = [
  card('r9', 'RED', 9),
  card('b1', 'BLUE', 1),
  card('w', null, 'WILD'),
  card('g2', 'GREEN', 2),
];
const OTHER = [card('o1', 'BLUE', 3), card('o2', 'BLUE', 4)];

function renderHand(cards: Card[] = HAND, isCurrentPlayer = true) {
  render(<PlayerHand cards={cards} isCurrentPlayer={isCurrentPlayer} playerIndex={0} />);
}

describe('PlayerHand', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    useGameStore.getState().resetGame();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders nothing without a game', () => {
    const { container } = render(<PlayerHand cards={HAND} isCurrentPlayer playerIndex={0} />);
    expect(container.firstChild).toBeNull();
  });

  it('plays a matching card when clicked', () => {
    setGame({ hands: [HAND, OTHER] });
    renderHand();
    fireEvent.click(screen.getByLabelText('RED 9'));
    expect(handIds(0)).toEqual(['b1', 'w', 'g2']);
    expect(currentGame().currentPlayerIndex).toBe(1);
  });

  it('shakes a card that cannot be played and keeps it', () => {
    setGame({ hands: [HAND, OTHER] });
    renderHand();
    const wrapper = screen.getByLabelText('BLUE 1').parentElement!;
    fireEvent.click(screen.getByLabelText('BLUE 1'));
    expect(wrapper).toHaveClass('animate-card-shake');
    expect(handIds(0)).toHaveLength(4);
    expect(currentGame().currentPlayerIndex).toBe(0);

    act(() => vi.advanceTimersByTime(400));
    expect(wrapper).not.toHaveClass('animate-card-shake');
  });

  it('asks for a colour before playing a wild card', () => {
    setGame({ hands: [HAND, OTHER] });
    renderHand();
    fireEvent.click(screen.getByLabelText('Wild Wild'));
    expect(useGameStore.getState().colorPickerOpen).toBe(true);
    expect(useGameStore.getState().pendingWildCardIndex).toBe(2);
    expect(handIds(0)).toHaveLength(4);
  });

  it('asks for a colour before playing a Wild Draw Four', () => {
    const hand = [card('b1', 'BLUE', 1), card('w4', null, 'WILD_DRAW_FOUR')];
    setGame({ hands: [hand, OTHER] });
    renderHand(hand);
    fireEvent.click(screen.getByLabelText('Wild +4'));
    expect(useGameStore.getState().pendingWildCardIndex).toBe(1);
  });

  it.each([
    ["another player's turn", false, false],
    ['a computer turn', true, true],
  ])('ignores clicks during %s', (_name, isCurrentPlayer, aiThinking) => {
    setGame({ hands: [HAND, OTHER] });
    useGameStore.setState({ aiThinking });
    renderHand(HAND, isCurrentPlayer);
    fireEvent.click(screen.getByLabelText('RED 9'));
    fireEvent.click(screen.getByLabelText('BLUE 1'));
    expect(handIds(0)).toHaveLength(4);
    expect(screen.getByLabelText('RED 9')).toHaveClass('cursor-not-allowed');
  });

  it('shows a single card', () => {
    const last = [card('r9', 'RED', 9)];
    setGame({ hands: [last, OTHER] });
    renderHand(last);
    expect(screen.getAllByRole('button')).toHaveLength(1);
  });
});
