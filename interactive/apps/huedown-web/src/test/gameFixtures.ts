import { createGame } from '@ki/huedown-engine';
import type { Card, GameConfig, GameState } from '@ki/huedown-engine';
import { useGameStore } from '../store/gameStore';

/** A card for a test. `face` is a number for number cards, or the action card type. */
export function card(id: string, color: string | null, face: number | string): Card {
  return (
    typeof face === 'number'
      ? { id, type: 'NUMBER', color, value: face }
      : { id, type: face, color, value: null }
  ) as Card;
}

interface TestGame {
  /** One hand per player. The first player to act is player 0 unless `state` says otherwise. */
  hands: Card[][];
  /** With 'ai', player 0 is human and the rest are computer players. */
  opponents?: 'ai' | 'human';
  drawPile?: Card[];
  discardPile?: Card[];
  state?: Partial<GameState>;
}

const NAMES = ['Asha', 'Ben', 'Chen', 'Dev'];

/** Puts a known game in the store: red 5 on the discard pile, player 0 to act. */
export function setGame({
  hands,
  opponents = 'human',
  drawPile = [card('d1', 'GREEN', 1), card('d2', 'GREEN', 2), card('d3', 'GREEN', 3)],
  discardPile = [card('top', 'RED', 5)],
  state = {},
}: TestGame): void {
  const mode = opponents === 'ai' ? 'SINGLE_PLAYER' : 'LOCAL_MULTIPLAYER';
  const humans = opponents === 'ai' ? 1 : hands.length;
  const game = createGame({
    mode: mode as GameConfig['mode'],
    playerNames: NAMES.slice(0, humans),
    aiPlayerCount: hands.length - humans,
    seed: 1,
  });
  useGameStore.getState().resetGame();
  useGameStore.setState({
    gameMode: mode,
    gameState: {
      ...game,
      currentPlayerIndex: 0,
      direction: 'CLOCKWISE' as GameState['direction'],
      currentColor: 'RED' as GameState['currentColor'],
      players: game.players.map((p, i) => ({ ...p, hand: hands[i]! })),
      deck: { drawPile, discardPile },
      ...state,
    },
  });
}

/** The current game. Fails the test if there is none. */
export function currentGame(): GameState {
  const { gameState } = useGameStore.getState();
  if (!gameState) throw new Error('No game in the store');
  return gameState;
}

/** Card ids in one player's hand. */
export function handIds(playerIndex: number): string[] {
  return currentGame().players[playerIndex]!.hand.map((c) => c.id);
}
