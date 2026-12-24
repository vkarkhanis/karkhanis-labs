import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act, render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { App } from '../App';
import { useGameStore } from '../store/gameStore';
import { card, currentGame, handIds, setGame } from '../test/gameFixtures';

const blues = (prefix: string) => [card(`${prefix}1`, 'BLUE', 1), card(`${prefix}2`, 'BLUE', 2)];

function open(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
}

const onHome = () => screen.queryByText('New Game') !== null;

beforeEach(() => {
  vi.useFakeTimers();
  useGameStore.getState().resetGame();
});

afterEach(() => {
  act(() => useGameStore.getState().resetGame());
  vi.clearAllTimers();
  vi.useRealTimers();
});

describe('App routes', () => {
  it.each(['/', '/no-such-page', '/game', '/score'])(
    '%s shows Home when no game is running',
    (path) => {
      open(path);
      expect(onHome()).toBe(true);
    },
  );

  it('goes from Home through the lobby into a game', () => {
    open('/');
    fireEvent.click(screen.getByText('New Game'));
    fireEvent.click(screen.getByText('Start Game'));
    expect(screen.getByText('Round 1')).toBeInTheDocument();
    expect(currentGame().players).toHaveLength(2);
  });
});

describe('Game screen', () => {
  it('shows whose turn it is and the size of the hand', () => {
    setGame({ opponents: 'ai', hands: [[card('r9', 'RED', 9)], blues('b')] });
    open('/game');
    expect(screen.getByText('Your turn!')).toBeInTheDocument();
    expect(screen.getByText('Asha — 1 card')).toBeInTheDocument();
  });

  it("shows the computer thinking and keeps showing the person's hand", () => {
    setGame({ opponents: 'ai', hands: [[card('r9', 'RED', 9), ...blues('a')], blues('b')] });
    open('/game');
    fireEvent.click(screen.getByLabelText('RED 9'));
    expect(screen.getByText('AI is thinking...')).toBeInTheDocument();
    expect(screen.queryByText('Your turn!')).toBeNull();
    expect(screen.getByText('Asha — 2 cards')).toBeInTheDocument();

    act(() => vi.advanceTimersByTime(1000));
    expect(screen.getByText('Your turn!')).toBeInTheDocument();
  });

  it('plays a wild card in the chosen colour', () => {
    setGame({ opponents: 'ai', hands: [[card('w', null, 'WILD'), ...blues('a')], blues('b')] });
    open('/game');
    fireEvent.click(screen.getByLabelText('Wild Wild'));
    fireEvent.click(screen.getByRole('button', { name: 'Green' }));
    expect(currentGame().currentColor).toBe('GREEN');
    expect(screen.queryByText('Choose a Color')).toBeNull();
  });

  it('keeps the wild card when the colour choice is cancelled', () => {
    setGame({ opponents: 'ai', hands: [[card('w', null, 'WILD'), ...blues('a')], blues('b')] });
    open('/game');
    fireEvent.click(screen.getByLabelText('Wild Wild'));
    fireEvent.click(screen.getByText('Cancel'));
    expect(screen.queryByText('Choose a Color')).toBeNull();
    expect(handIds(0)).toHaveLength(3);
    expect(currentGame().currentPlayerIndex).toBe(0);
  });

  it('ignores a colour when no wild card is waiting', () => {
    setGame({ opponents: 'ai', hands: [blues('a'), blues('b')] });
    useGameStore.setState({ colorPickerOpen: true, pendingWildCardIndex: null });
    open('/game');
    fireEvent.click(screen.getByRole('button', { name: 'Green' }));
    expect(currentGame().currentColor).toBe('RED');
  });

  it('asks to pass the device in local multiplayer, until the next player is ready', () => {
    setGame({ hands: [[card('r9', 'RED', 9), ...blues('a')], blues('b')] });
    open('/game');
    expect(screen.queryByText('Pass the device to')).toBeNull();

    fireEvent.click(screen.getByLabelText('RED 9'));
    expect(screen.getByRole('heading', { name: 'Ben' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Ready' }));
    expect(screen.queryByText('Pass the device to')).toBeNull();
    expect(screen.getByText('Ben — 2 cards')).toBeInTheDocument();
  });

  it('shows messages as a toast', () => {
    setGame({ hands: [blues('a'), blues('b')] });
    open('/game');
    act(() => useGameStore.getState().setMessage('Invalid move!'));
    expect(screen.getAllByText('Invalid move!').length).toBeGreaterThan(0);
  });

  it('goes to the score screen shortly after the round ends', () => {
    setGame({ opponents: 'ai', hands: [[card('r9', 'RED', 9)], blues('b')] });
    open('/game');
    fireEvent.click(screen.getByLabelText('RED 9'));
    act(() => vi.advanceTimersByTime(1499));
    expect(screen.queryByText('Round 1 Complete')).toBeNull();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.getByText('Round 1 Complete')).toBeInTheDocument();
    expect(screen.getByText('Asha wins the round!')).toBeInTheDocument();
    expect(screen.getByText('+3')).toBeInTheDocument();
  });

  it('quits to Home', () => {
    setGame({ hands: [blues('a'), blues('b')] });
    open('/game');
    fireEvent.click(screen.getByText('Quit Game'));
    expect(onHome()).toBe(true);
    expect(useGameStore.getState().gameState).toBeNull();
  });
});

describe('Finished game', () => {
  const finished = {
    hands: [[], blues('b')],
    state: {
      phase: 'GAME_OVER' as never,
      gameWinner: 0,
      roundWinner: 0,
      scores: { 'human-0': 512 },
    },
  };

  it.each(['/game', '/score'])('%s names the winner', (path) => {
    setGame(finished);
    open(path);
    expect(screen.getByText('Game Over!')).toBeInTheDocument();
    expect(document.body.textContent).toMatch(/Asha wins/);
    expect(document.body.textContent).toContain('512');
  });

  it.each(['/game', '/score'])('%s can play again from the lobby', (path) => {
    setGame(finished);
    open(path);
    fireEvent.click(screen.getByText('Play Again'));
    expect(screen.getByText('Game Setup')).toBeInTheDocument();
    expect(useGameStore.getState().gameState).toBeNull();
  });

  it.each(['/game', '/score'])('%s can go Home', (path) => {
    setGame(finished);
    open(path);
    fireEvent.click(screen.getByText('Home'));
    expect(onHome()).toBe(true);
    expect(useGameStore.getState().gameState).toBeNull();
  });
});
