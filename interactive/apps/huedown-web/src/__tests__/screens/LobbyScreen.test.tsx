import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { LobbyScreen } from '../../screens/LobbyScreen';
import { useGameStore } from '../../store/gameStore';

const mockNavigate = vi.fn();

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

describe('LobbyScreen', () => {
  beforeEach(() => {
    mockNavigate.mockClear();
    useGameStore.getState().resetGame();
  });

  it('renders Game Setup heading', () => {
    render(
      <MemoryRouter>
        <LobbyScreen />
      </MemoryRouter>,
    );
    expect(screen.getByText('Game Setup')).toBeDefined();
  });

  it('renders mode selection buttons', () => {
    render(
      <MemoryRouter>
        <LobbyScreen />
      </MemoryRouter>,
    );
    expect(screen.getByText('vs AI')).toBeDefined();
    expect(screen.getByText('Local MP')).toBeDefined();
  });

  it('shows single player config by default', () => {
    render(
      <MemoryRouter>
        <LobbyScreen />
      </MemoryRouter>,
    );
    expect(screen.getByText('Your Name')).toBeDefined();
    expect(screen.getByText('AI Opponents')).toBeDefined();
  });

  it('shows local multiplayer config when Local MP selected', () => {
    render(
      <MemoryRouter>
        <LobbyScreen />
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByText('Local MP'));
    expect(screen.getByText('Player Names')).toBeDefined();
  });

  it('renders Start Game button', () => {
    render(
      <MemoryRouter>
        <LobbyScreen />
      </MemoryRouter>,
    );
    expect(screen.getByText('Start Game')).toBeDefined();
  });

  it('navigates to /game on Start Game click', () => {
    render(
      <MemoryRouter>
        <LobbyScreen />
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByText('Start Game'));
    expect(mockNavigate).toHaveBeenCalledWith('/game');
  });

  it('navigates back to / on back button', () => {
    render(
      <MemoryRouter>
        <LobbyScreen />
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByLabelText('Back'));
    expect(mockNavigate).toHaveBeenCalledWith('/');
  });

  it('uses the default name when the single-player name is blank', () => {
    render(
      <MemoryRouter>
        <LobbyScreen />
      </MemoryRouter>,
    );
    fireEvent.change(screen.getByPlaceholderText('Enter your name'), { target: { value: '   ' } });
    fireEvent.click(screen.getByText('Start Game'));

    expect(useGameStore.getState().gameState!.players[0]!.name).toBe('Player 1');
    expect(mockNavigate).toHaveBeenCalledWith('/game');
  });

  it('asks for two names in local multiplayer, then starts with trimmed names', () => {
    render(
      <MemoryRouter>
        <LobbyScreen />
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByText('Local MP'));
    expect(screen.queryByRole('alert')).toBeNull();

    fireEvent.change(screen.getByPlaceholderText('Player 2'), { target: { value: '  ' } });
    expect(screen.getByRole('alert').textContent).toContain('at least 2 player names');
    fireEvent.click(screen.getByText('Start Game'));
    expect(mockNavigate).not.toHaveBeenCalled();

    fireEvent.change(screen.getByPlaceholderText('Player 2'), { target: { value: ' Ben ' } });
    expect(screen.queryByRole('alert')).toBeNull();
    fireEvent.click(screen.getByText('Start Game'));
    expect(useGameStore.getState().gameState!.players.map((p) => p.name)).toEqual([
      'Player 1',
      'Ben',
    ]);
  });

  it('offers 1 to 9 computer opponents', () => {
    render(
      <MemoryRouter>
        <LobbyScreen />
      </MemoryRouter>,
    );
    const [fewer, more] = screen.getByText('1').parentElement!.querySelectorAll('button');
    expect(fewer).toBeDisabled();
    for (let i = 0; i < 8; i++) fireEvent.click(more!);
    expect(screen.getByText('9')).toBeInTheDocument();
    expect(more).toBeDisabled();
    fireEvent.click(fewer!);

    fireEvent.change(screen.getByPlaceholderText('Enter your name'), { target: { value: 'Asha' } });
    fireEvent.click(screen.getByText('Start Game'));
    const { players } = useGameStore.getState().gameState!;
    expect(players[0]!.name).toBe('Asha');
    expect(players.filter((p) => p.isAI)).toHaveLength(8);
  });

  it('adds up to 10 local players and removes down to 2', () => {
    render(
      <MemoryRouter>
        <LobbyScreen />
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByText('Local MP'));
    const removeButtons = () => screen.getAllByRole('textbox').map((box) => box.nextElementSibling);
    expect(removeButtons()).toEqual([null, null]);

    for (let i = 0; i < 8; i++) fireEvent.click(screen.getByText('Add player'));
    expect(screen.getAllByRole('textbox')).toHaveLength(10);
    expect(screen.queryByText('Add player')).toBeNull();

    fireEvent.click(removeButtons()[1]!);
    expect(
      screen.getAllByRole('textbox').map((box) => (box as HTMLInputElement).value),
    ).not.toContain('Player 2');

    fireEvent.click(screen.getByText('vs AI'));
    expect(screen.getByText('AI Opponents')).toBeInTheDocument();
  });
});
