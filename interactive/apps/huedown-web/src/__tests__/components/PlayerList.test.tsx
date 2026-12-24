import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { createGame } from '@ki/huedown-engine';
import type { GameMode } from '@ki/huedown-engine';
import { PlayerList } from '../../components/game/PlayerList';

describe('PlayerList', () => {
  const { players, scores } = createGame({
    mode: 'SINGLE_PLAYER' as GameMode,
    playerNames: ['Asha'],
    aiPlayerCount: 1,
    seed: 1,
  });

  it('flags only a player who is down to one card', () => {
    const { rerender } = render(
      <PlayerList players={players} currentPlayerIndex={0} scores={scores} />,
    );
    expect(screen.queryByText('Last card!')).toBeNull();

    const oneLeft = players.map((p, i) => (i === 1 ? { ...p, hand: p.hand.slice(0, 1) } : p));
    rerender(<PlayerList players={oneLeft} currentPlayerIndex={0} scores={scores} />);
    expect(screen.getAllByText('Last card!')).toHaveLength(1);
    expect(screen.getByText('AI Player 1')).toBeDefined();
  });
});
