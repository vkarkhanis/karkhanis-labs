import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ruthlessData, type Card, type RuthlessData } from '@ki/huedown-engine';
import { currentGame, gameStore, handIds, setGame } from './store';
import { card } from '../src/testing';

const store = () => gameStore.getState();
const AI_TURN = 1000;
const HUEDOWN_TIME = 4000;

/** Yellow 1s, which can't be played on the red 5. */
const cards = (prefix: string, count: number) =>
  Array.from({ length: count }, (_, i) => card(`${prefix}${i + 1}`, 'YELLOW', 1));
const data = () => ruthlessData(currentGame());
const handSizes = () => currentGame().players.map((p) => p.hand.length);

/** The person is player 0, and the others are computer players. */
function start(hands: Card[][], changes: Partial<RuthlessData> = {}, state = {}): void {
  setGame({
    game: 'ruthless',
    hands,
    opponents: 'ai',
    drawPile: cards('d', 40),
    state: {
      gameData: {
        debt: hands.map(() => 0),
        ghosts: hands.map(() => false),
        penalty: null,
        hasDrawn: false,
        ...changes,
      },
      ...state,
    },
  });
}

/** Starts the computer player's thinking time, and ends it. */
function letComputerMove(): void {
  store().pauseGame();
  store().resumeGame();
  vi.advanceTimersByTime(AI_TURN);
}

const penalty = (total: number, playedBy: number, byGhost = false) => ({
  penalty: { total, size: 2, playedBy, byGhost },
});

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  store().resetGame();
  gameStore.setState({ aiForgetChance: 0 });
  vi.clearAllTimers();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('a penalty for the person', () => {
  it('waits until they pass it on or take it', () => {
    start([cards('h', 5), cards('a', 5)], penalty(4, 1));
    store().drawCard();
    store().passAction();
    vi.advanceTimersByTime(10 * AI_TURN);
    expect(handSizes()).toEqual([5, 5]);
    expect(currentGame().currentPlayerIndex).toBe(0);

    store().specialMoveAction(0, { kind: 'takePenalty', debt: 1 });
    expect(handSizes()).toEqual([6, 5]);
    expect(data().debt).toEqual([1, 0]);
    expect(currentGame().currentPlayerIndex).toBe(1);
    expect(store().aiThinking).toBe(true);
  });

  it('tapping the draw pile does not use up their chance to catch', () => {
    gameStore.setState({ aiForgetChance: 1 });
    start([cards('h', 5), [card('a1', 'RED', 1), card('a2', 'RED', 2)]]);
    store().drawCard();
    // The computer player plays a number and forgets to call
    vi.advanceTimersByTime(AI_TURN);
    expect(store().catchTargetIndex).toBe(1);
    const { gameState } = store();
    gameStore.setState({ gameState: { ...gameState!, gameData: { ...data(), ...penalty(2, 1) } } });
    store().drawCard();
    expect(store().catchTargetIndex).toBe(1);
  });

  it('can be passed on to a computer player, who takes it', () => {
    start([[card('h1', 'BLUE', 'DRAW_THREE'), ...cards('h', 4)], cards('a', 5)], penalty(2, 1));
    store().playCardAction(0);
    expect(data().penalty).toMatchObject({ total: 5, size: 3, playedBy: 0 });
    vi.advanceTimersByTime(AI_TURN);
    // They borrow twice instead of drawing 5 cards
    expect(data()).toMatchObject({ penalty: null, debt: [0, 2] });
    expect(handSizes()).toEqual([4, 5]);
    expect(currentGame().currentPlayerIndex).toBe(0);
  });

  it('asks for a Huedown call when a Shield leaves one card', () => {
    start([[card('h1', 'RED', 9), ...cards('h', 1)], cards('a', 5)], penalty(4, 1));
    store().specialMoveAction(0, { kind: 'takePenalty', shieldCardId: 'h1' });
    expect(store().huedownTimerPlayerIndex).toBe(0);
    vi.advanceTimersByTime(HUEDOWN_TIME);
    expect(handSizes()[0]).toBe(3);
  });

  it('can end the round with a Shield as the last card', () => {
    start([[card('h1', 'RED', 9)], cards('a', 5)], penalty(4, 1));
    store().specialMoveAction(0, { kind: 'takePenalty', shieldCardId: 'h1' });
    expect(currentGame()).toMatchObject({ phase: 'ROUND_END', roundWinner: 0 });
    expect(store()).toMatchObject({ aiThinking: false, huedownTimerActive: false });
    store().endRoundAction();
    expect(currentGame().scores['human-0']).toBe(5);
  });
});

describe('debt', () => {
  it('can be repaid before drawing, but not after', () => {
    start([cards('h', 5), cards('a', 5)], { debt: [2, 0] });
    gameStore.setState({
      gameState: {
        ...currentGame(),
        deck: { ...currentGame().deck, drawPile: [card('d', 'RED', 2), ...cards('d', 9)] },
      },
    });
    store().drawCard();
    expect(store().hasDrawn).toBe(true);
    store().specialMoveAction(0, { kind: 'repay' });
    expect(store().message).toBe('Invalid move!');
    store().passAction();
    vi.advanceTimersByTime(AI_TURN);

    expect(currentGame().currentPlayerIndex).toBe(0);
    store().specialMoveAction(0, { kind: 'repay' });
    expect(data().debt).toEqual([1, 0]);
    expect(currentGame().currentPlayerIndex).toBe(1);
  });

  it('is repaid by a computer player who cannot play', () => {
    start([cards('h', 5), cards('a', 5)], { debt: [0, 1] }, { currentPlayerIndex: 1 });
    letComputerMove();
    expect(data().debt).toEqual([0, 0]);
    expect(store().lastAiAction).toBe('AI Player 1 made a move');
  });
});

describe('a bounty', () => {
  it('waits for the person to choose a card', () => {
    start([cards('h', 6), cards('a', 2), cards('b', 6)], penalty(14, 0), {
      currentPlayerIndex: 1,
    });
    letComputerMove();
    // Three tokens cover 9 of the 14
    expect(currentGame().question).toEqual({ kind: 'bounty', waitingFor: [0] });
    expect(handSizes()).toEqual([6, 7, 6]);
    vi.advanceTimersByTime(10 * AI_TURN);
    expect(currentGame().question).toBeDefined();

    store().specialMoveAction(0, { kind: 'bounty', cardId: 'h3' });
    expect(handIds(0)).toEqual(['h1', 'h2', 'h4', 'h5', 'h6']);
    expect(currentGame()).toMatchObject({ question: undefined, currentPlayerIndex: 2 });
    expect(store().aiThinking).toBe(true);
  });

  it('is chosen by a computer player, who can be caught if they forget to call', () => {
    gameStore.setState({ aiForgetChance: 1 });
    start([cards('h', 1), cards('a', 2), cards('b', 6)], penalty(4, 1));
    store().specialMoveAction(0, { kind: 'takePenalty' });
    expect(currentGame().question).toEqual({ kind: 'bounty', waitingFor: [1] });
    vi.advanceTimersByTime(AI_TURN);
    expect(handSizes()).toEqual([5, 1, 6]);
    expect(store().catchTargetIndex).toBe(1);
    store().catchAction();
    expect(handSizes()).toEqual([5, 3, 6]);
  });
});

describe('ghosts', () => {
  it('a person who becomes a ghost by drawing ends their turn', () => {
    start([cards('h', 24), cards('a', 5), cards('b', 5)]);
    store().drawCard();
    expect(data().ghosts).toEqual([true, false, false]);
    expect(handSizes()).toEqual([3, 5, 5]);
    expect(store().hasDrawn).toBe(false);
    expect(currentGame().currentPlayerIndex).toBe(1);
  });

  it('a person who becomes a ghost by drawing can end the round', () => {
    start([cards('h', 24), cards('a', 5)]);
    store().drawCard();
    expect(currentGame()).toMatchObject({ phase: 'ROUND_END', roundWinner: 1 });
    expect(store().aiThinking).toBe(false);
  });

  it('a computer player who becomes a ghost by drawing can end the round', () => {
    start([cards('h', 5), cards('a', 24)], {}, { currentPlayerIndex: 1 });
    letComputerMove();
    expect(currentGame()).toMatchObject({ phase: 'ROUND_END', roundWinner: 0 });
    expect(handSizes()).toEqual([5, 3]);
    expect(store()).toMatchObject({ aiThinking: false, lastAiAction: 'AI Player 1 drew a card' });
    store().endRoundAction();
    expect(currentGame().scores['human-0']).toBe(3);
  });
});

describe('whole rounds', () => {
  it.each([1, 3, 9])('end with %i computer players and a person who never plays', (computers) => {
    let value = computers;
    vi.spyOn(Math, 'random').mockImplementation(
      () => (value = (value * 16807 + 11) % 2147483647) / 2147483647,
    );
    store().startGame({
      game: 'ruthless',
      mode: 'SINGLE_PLAYER' as never,
      playerNames: ['Asha'],
      aiPlayerCount: computers,
      seed: computers,
    });
    for (let step = 0; step < 5000 && currentGame().phase === 'PLAYING'; step++) {
      const { question, currentPlayerIndex, players } = currentGame();
      if (question?.waitingFor.includes(0)) {
        store().specialMoveAction(0, { kind: 'bounty', cardId: players[0]!.hand[0]!.id });
      } else if (!question && currentPlayerIndex === 0) {
        if (data().penalty) store().specialMoveAction(0, { kind: 'takePenalty' });
        else if (store().hasDrawn) store().passAction();
        else store().drawCard();
      }
      vi.advanceTimersByTime(AI_TURN);
    }
    expect(currentGame().phase).toBe('ROUND_END');
  });
});
