import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import type { Card, CardColor, GameConfig, GameState } from '@ki/huedown-engine';
import { useGameStore } from '../../store/gameStore';

const HUEDOWN_TIME = 4000;

const card = (id: string, color: string | null, face: number | string): Card =>
  (typeof face === 'number'
    ? { id, type: 'NUMBER', color, value: face }
    : { id, type: face, color, value: null }) as Card;

const red = (id: string, value: number) => card(id, 'RED', value);
const blues = (prefix: string) => [card(`${prefix}1`, 'BLUE', 1), card(`${prefix}2`, 'BLUE', 2)];

const store = () => useGameStore.getState();
const game = () => store().gameState!;
const handIds = (player: number) => game().players[player]!.hand.map((c) => c.id);

const config = (players: number): GameConfig => ({
  mode: 'LOCAL_MULTIPLAYER' as GameConfig['mode'],
  playerNames: ['Asha', 'Ben', 'Chen'].slice(0, players),
  aiPlayerCount: 0,
  seed: 1,
});

/** Starts a local game with known hands: red 5 on the discard pile, player 0 to act. */
function setGame(
  hands: Card[][],
  drawPile = [1, 2, 3, 4, 6].map((n) => card(`g${n}`, 'GREEN', n)),
) {
  store().startGame(config(hands.length));
  useGameStore.setState({
    gameState: {
      ...game(),
      currentPlayerIndex: 0,
      direction: 'CLOCKWISE' as GameState['direction'],
      currentColor: 'RED' as CardColor,
      players: game().players.map((p, i) => ({ ...p, hand: hands[i]! })),
      deck: { drawPile, discardPile: [red('top', 5)] },
    },
  });
}

beforeEach(() => {
  vi.useFakeTimers();
  store().resetGame();
});

afterEach(() => {
  store().resetGame();
  vi.clearAllTimers();
  vi.useRealTimers();
});

describe('a move by the next player during the Huedown countdown', () => {
  it('gives the penalty at once when they play a card', () => {
    setGame([
      [red('a9', 9), card('a1', 'BLUE', 1)],
      [red('b3', 3), ...blues('b')],
    ]);
    store().playCardAction(0);
    vi.advanceTimersByTime(1000);
    store().playCardAction(0);

    expect(handIds(0)).toEqual(['a1', 'g1', 'g2']);
    expect(handIds(1)).toEqual(['b1', 'b2']);
    expect(game().currentPlayerIndex).toBe(0);
    expect(store().huedownTimerActive).toBe(false);
    expect(store().message).toBe('Asha did not call Huedown and draws 2 cards!');

    // The old countdown must not add a second penalty
    vi.advanceTimersByTime(HUEDOWN_TIME);
    expect(handIds(0)).toEqual(['a1', 'g1', 'g2']);
    expect(store().message).toBeNull();
  });

  it('gives the penalty before the next player draws', () => {
    setGame([[red('a9', 9), card('a1', 'BLUE', 1)], blues('b')]);
    store().playCardAction(0);
    store().drawCard();

    expect(handIds(0)).toEqual(['a1', 'g1', 'g2']);
    expect(handIds(1)).toEqual(['b1', 'b2', 'g3']);
    expect(store().huedownTimerActive).toBe(false);
  });

  it('gives the penalty before a Draw Two adds its own cards', () => {
    setGame([
      [red('a9', 9), card('a1', 'BLUE', 1)],
      [card('b+2', 'RED', 'DRAW_TWO'), ...blues('b')],
    ]);
    store().playCardAction(0);
    store().playCardAction(0);
    expect(handIds(0)).toEqual(['a1', 'g1', 'g2', 'g3', 'g4']);
  });

  it('gives no penalty once the button was pressed', () => {
    setGame([
      [red('a9', 9), card('a1', 'BLUE', 1)],
      [red('b3', 3), ...blues('b')],
    ]);
    store().playCardAction(0);
    store().pressHuedownButton();
    store().playCardAction(0);
    vi.advanceTimersByTime(HUEDOWN_TIME);
    expect(handIds(0)).toEqual(['a1']);
  });

  it('does not count a card that cannot be played', () => {
    setGame([[red('a9', 9), card('a1', 'BLUE', 1)], blues('b')]);
    store().playCardAction(0);
    store().playCardAction(0);

    expect(store().message).toBe('Invalid move!');
    expect(handIds(0)).toEqual(['a1']);
    expect(store().huedownTimerActive).toBe(true);

    vi.advanceTimersByTime(HUEDOWN_TIME);
    expect(handIds(0)).toEqual(['a1', 'g1', 'g2']);
  });

  it('gives the next player a full countdown of their own', () => {
    setGame([
      [red('a9', 9), card('a1', 'BLUE', 1)],
      [red('b3', 3), card('b1', 'BLUE', 1)],
    ]);
    store().playCardAction(0);
    vi.advanceTimersByTime(3000);
    store().playCardAction(0);

    expect(store().huedownTimerPlayerIndex).toBe(1);
    vi.advanceTimersByTime(HUEDOWN_TIME - 1);
    expect(store().huedownTimerActive).toBe(true);
    expect(handIds(1)).toEqual(['b1']);

    vi.advanceTimersByTime(1);
    expect(store().huedownTimerActive).toBe(false);
    expect(handIds(1)).toEqual(['b1', 'g3', 'g4']);
    expect(handIds(0)).toEqual(['a1', 'g1', 'g2']);
  });

  it('gives the penalty before the next player goes out', () => {
    setGame([[red('a9', 9), card('a1', 'BLUE', 1)], [red('b3', 3)]]);
    store().playCardAction(0);
    store().playCardAction(0);
    expect(game().phase).toBe('ROUND_END');
    expect(handIds(0)).toEqual(['a1', 'g1', 'g2']);
  });
});

describe('a player who gets another turn from a Skip', () => {
  it('draws 2 cards instead of ending the round with an uncalled last card', () => {
    setGame([[card('skip', 'RED', 'SKIP'), red('a9', 9)], blues('b')]);
    store().playCardAction(0);
    expect(game().currentPlayerIndex).toBe(0);
    store().playCardAction(0);

    expect(game().phase).toBe('PLAYING');
    expect(handIds(0)).toEqual(['g1', 'g2']);
    expect(store().huedownTimerActive).toBe(false);
  });

  it('can go out after pressing the button, with no countdown in the next round', () => {
    setGame([[card('skip', 'RED', 'SKIP'), red('a9', 9)], blues('b')]);
    store().playCardAction(0);
    store().pressHuedownButton();
    store().playCardAction(0);
    expect(game().phase).toBe('ROUND_END');

    store().endRoundAction();
    store().startNewRoundAction();
    expect(game().roundNumber).toBe(2);
    expect(store().huedownTimerActive).toBe(false);
  });

  it('keeps the turn when the penalty makes a Wild Draw Four illegal', () => {
    setGame(
      [[card('skip', 'RED', 'SKIP'), card('w4', null, 'WILD_DRAW_FOUR')], blues('b')],
      [red('r1', 1), red('r2', 2), red('r3', 3)],
    );
    store().playCardAction(0);
    store().openColorPicker(0);
    store().playCardAction(0, 'BLUE' as CardColor);

    expect(handIds(0)).toEqual(['w4', 'r1', 'r2']);
    expect(handIds(1)).toEqual(['b1', 'b2']);
    expect(game().currentPlayerIndex).toBe(0);
    expect(store().colorPickerOpen).toBe(false);
    expect(store().pendingWildCardIndex).toBeNull();
    expect(store().message).toBe('Asha did not call Huedown and draws 2 cards!');
  });
});

it('a new game does not keep the countdown of the last one', () => {
  setGame([[red('a9', 9), card('a1', 'BLUE', 1)], blues('b')]);
  store().playCardAction(0);
  expect(store().huedownTimerActive).toBe(true);

  store().startGame(config(2));
  expect(store().huedownTimerActive).toBe(false);
  expect(vi.getTimerCount()).toBe(0);
});
