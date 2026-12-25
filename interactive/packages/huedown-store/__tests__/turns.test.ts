import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import type { CardColor } from '@ki/huedown-engine';
import { currentGame, gameStore, handIds, setGame } from './store';
import { card } from '../src/testing';

const store = () => gameStore.getState();
const AI_TURN = 1000;
const HUEDOWN_TIME = 4000;

/** Cards that cannot be played on the red 5 the fixture starts with. */
const blues = (prefix: string) => [card(`${prefix}1`, 'BLUE', 1), card(`${prefix}2`, 'BLUE', 2)];

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  store().resetGame();
  vi.clearAllTimers();
  vi.useRealTimers();
});

describe('computer turns', () => {
  /** The human plays a red 9, which hands the turn to the first computer player. */
  function humanPlaysRedNine(
    aiHand: ReturnType<typeof blues>,
    extra: Partial<Parameters<typeof setGame>[0]> = {},
  ) {
    setGame({ opponents: 'ai', hands: [[card('r9', 'RED', 9), ...blues('h')], aiHand], ...extra });
    store().playCardAction(0);
  }

  it('plays a matching card after a pause and gives the turn back', () => {
    humanPlaysRedNine([card('r3', 'RED', 3), ...blues('a')]);
    expect(store().aiThinking).toBe(true);
    vi.advanceTimersByTime(AI_TURN - 1);
    expect(currentGame().currentPlayerIndex).toBe(1);

    vi.advanceTimersByTime(1);
    expect(handIds(1)).toEqual(['a1', 'a2']);
    expect(currentGame().currentPlayerIndex).toBe(0);
    expect(store().aiThinking).toBe(false);
    expect(store().lastAiAction).toBe('AI Player 1 played a card');
  });

  it('draws and passes when nothing can be played', () => {
    humanPlaysRedNine(blues('a'));
    vi.advanceTimersByTime(AI_TURN);
    expect(handIds(1)).toEqual(['a1', 'a2', 'd1']);
    expect(currentGame().currentPlayerIndex).toBe(0);
    expect(store().aiThinking).toBe(false);
    expect(store().lastAiAction).toBe('AI Player 1 passed');
  });

  it('plays the card it drew when it can', () => {
    humanPlaysRedNine(blues('a'), { drawPile: [card('r7', 'RED', 7), card('d2', 'GREEN', 2)] });
    vi.advanceTimersByTime(AI_TURN);
    expect(handIds(1)).toEqual(['a1', 'a2']);
    expect(currentGame().deck.discardPile.at(-1)!.id).toBe('r7');
    expect(currentGame().currentPlayerIndex).toBe(0);
  });

  it('passes when there is no card left to draw', () => {
    humanPlaysRedNine(blues('a'), { drawPile: [], discardPile: [card('top', 'RED', 5)] });
    // Only the red 9 is left on the discard pile, so nothing can be reshuffled
    gameStore.setState({
      gameState: { ...currentGame(), deck: { drawPile: [], discardPile: [card('r9', 'RED', 9)] } },
    });
    vi.advanceTimersByTime(AI_TURN);
    expect(handIds(1)).toEqual(['a1', 'a2']);
    expect(currentGame().currentPlayerIndex).toBe(0);
    expect(store().lastAiAction).toBe('AI Player 1 passed');
  });

  it('leaves no turn behind when the game is quit and a new one starts', () => {
    humanPlaysRedNine(blues('a'));
    vi.advanceTimersByTime(AI_TURN / 2);
    store().resetGame();

    // The new game reaches a computer turn while the old timer would still be waiting
    humanPlaysRedNine(blues('b'));
    vi.advanceTimersByTime(AI_TURN / 2);
    expect(currentGame().currentPlayerIndex).toBe(1);

    vi.advanceTimersByTime(AI_TURN / 2);
    expect(currentGame().currentPlayerIndex).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('leaves no turn behind when a new game replaces a running one', () => {
    humanPlaysRedNine(blues('a'));
    store().startGame({ ...currentGame().config, seed: 42 });
    expect(vi.getTimerCount()).toBe(currentGame().currentPlayerIndex === 0 ? 0 : 1);
  });

  it('calls Huedown when it plays its second-to-last card', () => {
    humanPlaysRedNine([card('r3', 'RED', 3), card('a1', 'BLUE', 1)]);
    vi.advanceTimersByTime(AI_TURN);
    expect(handIds(1)).toEqual(['a1']);
    expect(currentGame().players[1]!.hasCalledHuedown).toBe(true);
    expect(store().huedownTimerActive).toBe(false);
    expect(store().message).toBe('AI Player 1 calls Huedown!');
    vi.advanceTimersByTime(1500);
    expect(store().message).toBeNull();
  });

  it('calls Huedown when the card it drew leaves it with one card', () => {
    humanPlaysRedNine([card('a1', 'BLUE', 1)], {
      drawPile: [card('r7', 'RED', 7), card('d2', 'GREEN', 2)],
    });
    vi.advanceTimersByTime(AI_TURN);
    expect(handIds(1)).toEqual(['a1']);
    expect(store().message).toBe('AI Player 1 calls Huedown!');
    vi.advanceTimersByTime(1500);
    expect(store().message).toBeNull();
  });

  it('takes several computer turns in a row, one pause each', () => {
    setGame({
      opponents: 'ai',
      hands: [
        [card('r9', 'RED', 9), ...blues('h')],
        [card('r3', 'RED', 3), ...blues('a')],
        [card('r4', 'RED', 4), ...blues('b')],
      ],
    });
    store().playCardAction(0);
    vi.advanceTimersByTime(AI_TURN);
    expect(currentGame().currentPlayerIndex).toBe(2);
    expect(store().aiThinking).toBe(true);
    vi.advanceTimersByTime(AI_TURN);
    expect(currentGame().currentPlayerIndex).toBe(0);
    expect(store().aiThinking).toBe(false);
  });

  it('stops when a computer player wins the round', () => {
    humanPlaysRedNine([card('r3', 'RED', 3)]);
    vi.advanceTimersByTime(AI_TURN);
    expect(currentGame().phase).toBe('ROUND_END');
    expect(currentGame().roundWinner).toBe(1);
    expect(store().aiThinking).toBe(false);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('does nothing if the game was quit during the pause', () => {
    humanPlaysRedNine([card('r3', 'RED', 3), ...blues('a')]);
    store().resetGame();
    vi.advanceTimersByTime(AI_TURN);
    expect(store().gameState).toBeNull();
    expect(store().aiThinking).toBe(false);
  });

  it("does nothing if it is a person's turn when the pause ends", () => {
    humanPlaysRedNine([card('r3', 'RED', 3), ...blues('a')]);
    gameStore.setState({ gameState: { ...currentGame(), currentPlayerIndex: 0 } });
    vi.advanceTimersByTime(AI_TURN);
    expect(handIds(1)).toEqual(['r3', 'a1', 'a2']);
    expect(store().aiThinking).toBe(false);
  });

  it("starts the next round when it is the computer's turn to begin", () => {
    setGame({
      opponents: 'ai',
      hands: [[], [card('r3', 'RED', 3)]],
      state: { phase: 'ROUND_END' as never, roundWinner: 0 },
    });
    store().endRoundAction();
    expect(currentGame().scores['human-0']).toBe(3);
    store().startNewRoundAction();
    expect(currentGame().roundNumber).toBe(2);
    expect(currentGame().currentPlayerIndex).toBe(1);
    expect(store().aiThinking).toBe(true);
  });
});

describe("a person's turn", () => {
  it('ends when there is no card left to draw', () => {
    setGame({ hands: [blues('a'), blues('b')], drawPile: [] });
    store().drawCard();
    expect(handIds(0)).toEqual(['a1', 'a2']);
    expect(currentGame().currentPlayerIndex).toBe(1);
  });

  it('does not end once the round is over', () => {
    setGame({ hands: [[], blues('b')], state: { phase: 'ROUND_END' as never, roundWinner: 0 } });
    store().drawCard();
    expect(currentGame().currentPlayerIndex).toBe(0);
    expect(currentGame().phase).toBe('ROUND_END');
  });

  it('shows a message for an invalid move, then clears it', () => {
    setGame({ hands: [blues('a'), blues('b')] });
    store().playCardAction(0);
    expect(store().message).toBe('Invalid move!');
    expect(handIds(0)).toEqual(['a1', 'a2']);
    vi.advanceTimersByTime(2000);
    expect(store().message).toBeNull();
  });

  it('plays a wild card with the chosen colour and closes the picker', () => {
    setGame({ hands: [[card('w', null, 'WILD'), ...blues('a')], blues('b')] });
    store().openColorPicker(0);
    store().playCardAction(0, 'GREEN' as CardColor);
    expect(currentGame().currentColor).toBe('GREEN');
    expect(store().colorPickerOpen).toBe(false);
    expect(store().pendingWildCardIndex).toBeNull();
  });

  it('can call Huedown early, with a short message', () => {
    setGame({ hands: [blues('a'), blues('b')] });
    store().callHuedownAction();
    expect(currentGame().players[0]!.hasCalledHuedown).toBe(true);
    expect(store().message).toBe('Huedown!');
    vi.advanceTimersByTime(1500);
    expect(store().message).toBeNull();
  });

  it('can challenge a player who did not call Huedown', () => {
    setGame({ hands: [blues('a'), [card('b1', 'BLUE', 1)]], state: { huedownPenaltyTarget: 1 } });
    store().challengeHuedownAction(1);
    expect(handIds(1)).toEqual(['b1', 'd1', 'd2']);
  });

  it('cannot challenge a player who owes no penalty', () => {
    setGame({ hands: [blues('a'), [card('b1', 'BLUE', 1)]] });
    store().challengeHuedownAction(1);
    expect(handIds(1)).toEqual(['b1']);
  });

  it('cannot call Huedown once the round is over', () => {
    setGame({ hands: [[], blues('b')], state: { phase: 'ROUND_END' as never, roundWinner: 0 } });
    store().callHuedownAction();
    expect(currentGame().players[0]!.hasCalledHuedown).toBe(false);
    expect(store().message).toBeNull();
  });
});

describe('a round in progress', () => {
  it('cannot be scored', () => {
    setGame({ hands: [blues('a'), blues('b')] });
    const before = currentGame();
    store().endRoundAction();
    expect(currentGame()).toBe(before);
  });

  it('cannot be replaced by a new round', () => {
    setGame({ hands: [blues('a'), blues('b')] });
    const before = currentGame();
    store().startNewRoundAction();
    expect(currentGame()).toBe(before);
  });
});

describe('Huedown countdown', () => {
  /** The human plays down to one card against a computer player. */
  function dropToOneCard() {
    setGame({
      opponents: 'ai',
      hands: [
        [card('r9', 'RED', 9), card('h1', 'BLUE', 1)],
        [card('r3', 'RED', 3), ...blues('a')],
      ],
    });
    store().playCardAction(0);
  }

  it('starts at one card and holds the computer turn', () => {
    dropToOneCard();
    expect(store().huedownTimerActive).toBe(true);
    expect(store().huedownTimerPlayerIndex).toBe(0);
    expect(store().huedownTimerDeadline).toBe(Date.now() + HUEDOWN_TIME);
    vi.advanceTimersByTime(HUEDOWN_TIME - 1);
    expect(handIds(1)).toHaveLength(3);
    expect(store().aiThinking).toBe(false);
  });

  it('is stopped by pressing the button, with no penalty', () => {
    dropToOneCard();
    store().pressHuedownButton();
    expect(store().huedownTimerActive).toBe(false);
    expect(store().message).toBe('Huedown!');
    expect(store().aiThinking).toBe(true);

    vi.advanceTimersByTime(HUEDOWN_TIME);
    expect(handIds(0)).toEqual(['h1']);
    expect(handIds(1)).toEqual(['a1', 'a2']);
    expect(store().message).toBeNull();
  });

  it('costs 2 cards when it runs out, then play continues', () => {
    dropToOneCard();
    vi.advanceTimersByTime(HUEDOWN_TIME);
    expect(handIds(0)).toEqual(['h1', 'd1', 'd2']);
    expect(store().huedownTimerActive).toBe(false);
    expect(store().message).toBe('Forgot to call Huedown! Draw 2 cards!');
    expect(store().aiThinking).toBe(true);

    vi.advanceTimersByTime(2500);
    expect(store().message).toBeNull();
    expect(handIds(1)).toEqual(['a1', 'a2']);
  });

  it('gives no penalty when the round ended first', () => {
    dropToOneCard();
    gameStore.setState({ gameState: { ...currentGame(), phase: 'ROUND_END' as never } });
    vi.advanceTimersByTime(HUEDOWN_TIME);
    expect(handIds(0)).toEqual(['h1']);
    expect(store().huedownTimerActive).toBe(false);
  });

  it('ignores the button once the round is over', () => {
    dropToOneCard();
    gameStore.setState({ gameState: { ...currentGame(), phase: 'ROUND_END' as never } });
    store().pressHuedownButton();
    expect(currentGame().players[0]!.hasCalledHuedown).toBe(false);
    expect(store().message).toBeNull();
  });

  it('costs nothing when the player calls Huedown before their next move', () => {
    // With two players, a Skip gives the turn straight back
    setGame({ hands: [[card('s', 'RED', 'SKIP'), card('a1', 'BLUE', 1)], blues('b')] });
    store().playCardAction(0);
    expect(store().huedownTimerPlayerIndex).toBe(0);
    expect(currentGame().currentPlayerIndex).toBe(0);

    store().callHuedownAction();
    store().drawCard();
    expect(handIds(0)).toEqual(['a1', 'd1']);
    expect(store().huedownTimerActive).toBe(false);
  });

  it('is cancelled by quitting', () => {
    dropToOneCard();
    store().resetGame();
    vi.advanceTimersByTime(HUEDOWN_TIME);
    expect(store().gameState).toBeNull();
    expect(store().message).toBeNull();
  });
});
