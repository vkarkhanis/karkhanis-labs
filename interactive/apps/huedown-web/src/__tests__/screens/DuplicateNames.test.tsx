import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { LobbyScreen } from '../../screens/LobbyScreen';

const names = () => screen.getAllByRole<HTMLInputElement>('textbox').map((input) => input.value);
const addPlayer = () => fireEvent.click(screen.getByText('Add player'));

/** The remove button has no label, so find it beside the player's name. */
function removePlayer(index: number) {
  const row = screen.getAllByRole('textbox')[index]!.parentElement!;
  fireEvent.click(row.querySelector('button')!);
}

describe('LobbyScreen default names for added players', () => {
  beforeEach(() => {
    render(
      <MemoryRouter>
        <LobbyScreen />
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByText('Local MP'));
  });

  it('numbers added players in order', () => {
    addPlayer();
    addPlayer();
    expect(names()).toEqual(['Player 1', 'Player 2', 'Player 3', 'Player 4']);
  });

  it('does not repeat a name after the first player is removed', () => {
    addPlayer();
    removePlayer(0);
    addPlayer();
    expect(names()).toEqual(['Player 2', 'Player 3', 'Player 4']);
  });

  it('does not repeat a default name that someone typed', () => {
    fireEvent.change(screen.getAllByRole('textbox')[0]!, { target: { value: ' Player 3 ' } });
    addPlayer();
    expect(names()).toEqual([' Player 3 ', 'Player 2', 'Player 4']);
  });
});
