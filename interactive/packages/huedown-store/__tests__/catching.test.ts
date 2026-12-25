import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { AIActionType, chooseAction } from '@ki/huedown-engine';
import type { GameConfig } from '@ki/huedown-engine';
import { currentGame, gameStore, handIds, setGame } from './store';
import { card } from '../src/testing';

const store = () => gameStore.getState();
const AI_TURN = 1000;
const HUEDOWN_TIME = 4000;

const red = (id: string, value: number) => card(id, 'RED', value);
const blues = (prefix: string) => [card(`${prefix}1`, 'BLUE', 1), card(`${prefix}2`, 'BLUE', 2)];

beforeEach(() => {
  vi.useFakeTimers();
  gameStore.setState({ aiForgetChance: 1 });
});

afterEach(() => {
  store().resetGame();
  gameStore.setState({ aiForgetChance: 0 });
  vi.restoreAllMocks();
  vi.clearAllTimers();
  vi.useRealTimers();
});

/** The person plays, then computer player 1 goes down to one card without calling Huedown. */
function computerForgets(others = [blues('c')]) {
  setGame({
    opponents: 'ai',
    hands: [
      [red('r9', 9), red('r8', 8), ...blues('h')],
      [red('r3', 3), card('a', 'BLUE', 7)],
      ...others,
    ],
  });
  store().playCardAction(0);
  vi.advanceTimersByTime(AI_TURN);
  expect(handIds(1)).toEqual(['a']);
}

describe('a computer player who forgets to call Huedown', () => {
  it('can be caught, and draws 2 cards', () => {
    computerForgets();
    expect(store().catchTargetIndex).toBe(1);
    expect(store().catchDeadline).toBe(Date.now() + HUEDOWN_TIME);
    expect(store().message).toBeNull();

    store().catchAction();
    expect(handIds(1)).toEqual(['a', 'd1', 'd2']);
    expect(store().catchTargetIndex).toBeNull();
    expect(store().message).toBe('AI Player 1 was caught and draws 2 cards!');

    store().catchAction();
    expect(handIds(1)).toHaveLength(3);
    vi.advanceTimersByTime(2500);
    expect(store().message).toBeNull();
  });

  it('makes the next computer player wait until the time to catch them is over', () => {
    computerForgets();
    vi.advanceTimersByTime(HUEDOWN_TIME - 1);
    expect(store().catchTargetIndex).toBe(1);
    expect(store().aiThinking).toBe(false);
    expect(handIds(2)).toHaveLength(2);

    vi.advanceTimersByTime(1);
    expect(store().catchTargetIndex).toBeNull();
    expect(store().aiThinking).toBe(true);
    vi.advanceTimersByTime(AI_TURN);
    expect(handIds(2)).toHaveLength(3);
    store().catchAction();
    expect(handIds(1)).toEqual(['a']);
  });

  it('lets the next computer player move after a catch', () => {
    computerForgets();
    store().catchAction();
    expect(currentGame().currentPlayerIndex).toBe(2);
    vi.advanceTimersByTime(AI_TURN);
    expect(currentGame().currentPlayerIndex).toBe(0);
  });

  it.each([
    ['plays a card', () => store().playCardAction(0)],
    ['draws', () => store().drawCard()],
  ])('gets away with it when the person %s', (_move, move) => {
    computerForgets([]);
    expect(currentGame().currentPlayerIndex).toBe(0);
    move();
    expect(store().catchTargetIndex).toBeNull();
    store().catchAction();
    expect(handIds(1)).toEqual(['a']);
  });

  it('can still be caught after the person tries a card that cannot be played', () => {
    computerForgets([]);
    store().playCardAction(1);
    expect(store().catchTargetIndex).toBe(1);
  });

  it('can be caught when their own Skip gives them another turn', () => {
    setGame({
      opponents: 'ai',
      hands: [
        [red('r9', 9), ...blues('h')],
        [card('rs', 'RED', 'SKIP'), red('r3', 3)],
      ],
    });
    store().playCardAction(0);
    vi.advanceTimersByTime(AI_TURN);
    expect(currentGame().currentPlayerIndex).toBe(1);
    store().catchAction();
    expect(handIds(1)).toEqual(['r3', 'd1', 'd2']);
    vi.advanceTimersByTime(AI_TURN);
    expect(handIds(1)).toEqual(['d1', 'd2']);
  });
});

describe('how often computer players forget', () => {
  it.each([
    [0.2, 0.19, 1],
    [0.2, 0.2, null],
    [0, 0, null],
  ])('with a chance of %d and a roll of %d', (aiForgetChance, roll, target) => {
    gameStore.setState({ aiForgetChance });
    vi.spyOn(Math, 'random').mockReturnValue(roll);
    computerForgets();
    expect(store().catchTargetIndex).toBe(target);
    expect(store().message).toBe(target === null ? 'AI Player 1 calls Huedown!' : null);
  });
});

describe('pausing', () => {
  const AN_HOUR = 60 * 60 * 1000;

  it('keeps the time left on the Huedown countdown', () => {
    setGame({ opponents: 'ai', hands: [[red('r9', 9), card('h', 'BLUE', 1)], blues('a')] });
    store().playCardAction(0);
    vi.advanceTimersByTime(3000);
    store().pauseGame();
    store().pauseGame();
    vi.advanceTimersByTime(AN_HOUR);
    expect(handIds(0)).toEqual(['h']);
    expect(store().huedownTimerDeadline! - store().pausedAt!).toBe(1000);

    store().resumeGame();
    store().resumeGame();
    expect(store().pausedAt).toBeNull();
    expect(store().huedownTimerDeadline).toBe(Date.now() + 1000);
    vi.advanceTimersByTime(999);
    expect(handIds(0)).toEqual(['h']);
    vi.advanceTimersByTime(1);
    expect(handIds(0)).toEqual(['h', 'd1', 'd2']);
  });

  it('keeps the time left to catch a computer player', () => {
    computerForgets();
    vi.advanceTimersByTime(3000);
    store().pauseGame();
    vi.advanceTimersByTime(AN_HOUR);
    expect(store().catchTargetIndex).toBe(1);

    store().resumeGame();
    vi.advanceTimersByTime(999);
    expect(store().catchTargetIndex).toBe(1);
    vi.advanceTimersByTime(1);
    expect(store().catchTargetIndex).toBeNull();
  });

  it('stops the computer players too', () => {
    setGame({ opponents: 'ai', hands: [[red('r9', 9), ...blues('h')], blues('a')] });
    store().playCardAction(0);
    store().pauseGame();
    vi.advanceTimersByTime(AN_HOUR);
    expect(handIds(1)).toHaveLength(2);
    store().resumeGame();
    vi.advanceTimersByTime(AI_TURN);
    expect(handIds(1)).toHaveLength(3);
  });

  it('starts no computer turn when Huedown is called while paused', () => {
    setGame({ opponents: 'ai', hands: [[red('r9', 9), card('h', 'BLUE', 1)], blues('a')] });
    store().playCardAction(0);
    store().pauseGame();
    store().pressHuedownButton();
    vi.advanceTimersByTime(AN_HOUR);
    expect(handIds(1)).toHaveLength(2);
    store().resumeGame();
    vi.advanceTimersByTime(AI_TURN);
    expect(handIds(1)).toHaveLength(3);
  });

  it('does nothing without a game, and does not reach into the next game', () => {
    store().resetGame();
    store().pauseGame();
    store().resumeGame();
    expect(store().pausedAt).toBeNull();

    computerForgets();
    store().pauseGame();
    store().startGame({ ...currentGame().config });
    expect(store()).toMatchObject({ pausedAt: null, catchTargetIndex: null, catchDeadline: null });
  });
});

describe('a whole game to 500 points', () => {
  /** Plays the person's side: calls Huedown and catches every time, and picks cards as a computer would. */
  function takeTurn() {
    const { gameState, hasDrawn } = store();
    store().pressHuedownButton();
    store().catchAction();
    if (gameState!.phase !== 'PLAYING' || gameState!.currentPlayerIndex !== 0) return;

    const action = chooseAction(gameState!, 0);
    if (action.type === AIActionType.PlayCard) {
      store().playCardAction(action.cardIndex!, action.chosenColor);
    } else if (hasDrawn) store().passAction();
    else store().drawCard();
  }

  it.each([1, 2, 3, 4, 5, 6, 7, 8, 9])(
    'ends with a winner against %i computer players',
    (count) => {
      gameStore.setState({ aiForgetChance: 0.2 });
      store().startGame({
        mode: 'SINGLE_PLAYER' as GameConfig['mode'],
        playerNames: ['Asha'],
        aiPlayerCount: count,
        seed: count,
      });

      let turns = 0;
      while (currentGame().phase !== 'GAME_OVER') {
        expect(turns++).toBeLessThan(20_000);
        takeTurn();
        vi.advanceTimersByTime(AI_TURN);
        if (currentGame().phase === 'ROUND_END') {
          store().endRoundAction();
          store().startNewRoundAction();
        }
      }

      const { scores, players, gameWinner } = currentGame();
      const winners = players.filter((p) => scores[p.id]! >= 500);
      expect(winners.map((p) => p.id)).toEqual([players[gameWinner!]!.id]);
    },
  );
});
