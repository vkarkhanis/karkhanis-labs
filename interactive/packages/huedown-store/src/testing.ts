import { createGame } from '@ki/huedown-engine';
import type { Card, GameConfig, GameState } from '@ki/huedown-engine';
import type { GameStore } from './gameStore';

/** The parts of a zustand store the fixtures use. */
interface TestStore {
  getState: () => GameStore;
  setState: (partial: Partial<GameStore>) => void;
}

/** A card for a test. `face` is a number for number cards, or the action card type. */
export function card(id: string, color: string | null, face: number | string): Card {
  return (
    typeof face === 'number'
      ? { id, type: 'NUMBER', color, value: face }
      : { id, type: face, color, value: null }
  ) as Card;
}

export interface TestGame {
  /** The game's id. Without one, the game is Classic. */
  game?: string;
  /** One hand per player. The first player to act is player 0 unless `state` says otherwise. */
  hands: Card[][];
  /** With 'ai', player 0 is human and the rest are computer players. */
  opponents?: 'ai' | 'human';
  drawPile?: Card[];
  discardPile?: Card[];
  state?: Partial<GameState>;
}

const NAMES = ['Asha', 'Ben', 'Chen', 'Dev'];

/** Test helpers for one app's store. */
export function gameFixtures(store: TestStore) {
  /** Puts a known game in the store: red 5 on the discard pile, player 0 to act. */
  function setGame({
    game: id,
    hands,
    opponents = 'human',
    drawPile = [card('d1', 'GREEN', 1), card('d2', 'GREEN', 2), card('d3', 'GREEN', 3)],
    discardPile = [card('top', 'RED', 5)],
    state = {},
  }: TestGame): void {
    const mode = opponents === 'ai' ? 'SINGLE_PLAYER' : 'LOCAL_MULTIPLAYER';
    const humans = opponents === 'ai' ? 1 : hands.length;
    const game = createGame({
      game: id,
      mode: mode as GameConfig['mode'],
      playerNames: NAMES.slice(0, humans),
      aiPlayerCount: hands.length - humans,
      seed: 1,
    });
    store.getState().resetGame();
    store.setState({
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
  function currentGame(): GameState {
    const { gameState } = store.getState();
    if (!gameState) throw new Error('No game in the store');
    return gameState;
  }

  /** Card ids in one player's hand. */
  function handIds(playerIndex: number): string[] {
    return currentGame().players[playerIndex]!.hand.map((c) => c.id);
  }

  return { setGame, currentGame, handIds };
}
