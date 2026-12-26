import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  AIActionType,
  registerGame,
  type AIAction,
  type Card,
  type GameRules,
} from '@ki/huedown-engine';
import { biddingGame } from '@ki/huedown-engine/testing';
import { currentGame, gameStore, handIds, setGame } from './store';
import { card } from '../src/testing';

const store = () => gameStore.getState();
const AI_TURN = 1000;
const HUEDOWN_TIME = 4000;

const wild = (id: string) => card(id, null, 'WILD');
const reds = (prefix: string, count = 3) =>
  Array.from({ length: count }, (_, i) => card(`${prefix}${i + 1}`, 'RED', i + 1));
const bid = (count: number, color = 'BLUE') => ({ kind: 'bid', count, color });
const special = (move: AIAction['move'], rest: Partial<AIAction> = {}): AIAction => ({
  type: AIActionType.SpecialMove,
  move,
  ...rest,
});

/** What the computer players decide. Each test sets it. */
const chooseAction = vi.fn<GameRules['computer']['chooseAction']>();
const chooseAfterDraw = vi.fn<GameRules['computer']['chooseAfterDraw']>();
const game: GameRules = {
  ...biddingGame,
  id: 'test-store',
  computer: { chooseAction, chooseAfterDraw },
};

beforeAll(() => registerGame(game));

beforeEach(() => {
  vi.useFakeTimers();
  chooseAction.mockReset().mockReturnValue(special(bid(0)));
  chooseAfterDraw.mockReset().mockReturnValue(null);
});

afterEach(() => {
  store().resetGame();
  gameStore.setState({ aiForgetChance: 0 });
  vi.clearAllTimers();
  vi.useRealTimers();
});

function start(hands: Card[][], opponents: 'ai' | 'human' = 'ai', state = {}): void {
  setGame({ game: game.id, hands, opponents, state });
}

/** The person plays a Wild, so everybody must bid. */
function askEverybody(mine = [wild('w'), ...reds('h')]): void {
  start([mine, reds('a'), reds('b')]);
  store().playCardAction(0);
  expect(currentGame().question?.waitingFor).toEqual([0, 1, 2]);
}

describe('a question for everybody', () => {
  it('lets the computer players answer together, and waits for the person', () => {
    askEverybody();
    expect(store().aiThinking).toBe(true);
    vi.advanceTimersByTime(AI_TURN);
    expect(currentGame().question?.waitingFor).toEqual([0]);
    expect(store().aiThinking).toBe(false);
    expect(store().lastAiAction).toBe('AI Player 2 made a move');

    vi.advanceTimersByTime(10 * AI_TURN);
    expect(chooseAction).toHaveBeenCalledTimes(2);

    store().specialMoveAction(0, bid(2));
    expect(handIds(0)).toEqual(['h1', 'h2', 'h3', 'd1', 'd2']);
    expect(currentGame()).toMatchObject({ currentPlayerIndex: 1, currentColor: 'BLUE' });
    expect(store().aiThinking).toBe(true);
  });

  it('lets the person answer first', () => {
    askEverybody();
    vi.advanceTimersByTime(AI_TURN / 2);
    store().specialMoveAction(0, bid(1));
    expect(currentGame().question?.waitingFor).toEqual([1, 2]);

    // The computer players start thinking again, and only once
    vi.advanceTimersByTime(AI_TURN / 2);
    expect(chooseAction).not.toHaveBeenCalled();
    vi.advanceTimersByTime(AI_TURN / 2);
    expect(chooseAction).toHaveBeenCalledTimes(2);
    expect(currentGame()).toMatchObject({ currentPlayerIndex: 1, question: undefined });
  });

  it('stops the person from drawing, passing or playing', () => {
    askEverybody();
    store().drawCard();
    store().passAction();
    store().playCardAction(0);
    expect(handIds(0)).toEqual(['h1', 'h2', 'h3']);
    expect(store().message).toBe('Invalid move!');
  });

  it('refuses a bad answer and asks again', () => {
    askEverybody();
    store().specialMoveAction(0, bid(99));
    expect(store().message).toBe('Invalid move!');
    expect(currentGame().question?.waitingFor).toEqual([0, 1, 2]);
    vi.advanceTimersByTime(2000);
    expect(store().message).toBeNull();
    store().specialMoveAction(0, bid(1));
    expect(currentGame()).toMatchObject({ question: undefined, currentColor: 'BLUE' });
  });

  it('stands still while the game is paused', () => {
    askEverybody();
    store().pauseGame();
    vi.advanceTimersByTime(10 * AI_TURN);
    expect(currentGame().question?.waitingFor).toEqual([0, 1, 2]);
    store().resumeGame();
    vi.advanceTimersByTime(AI_TURN);
    expect(currentGame().question?.waitingFor).toEqual([0]);
  });

  it('waits when a computer player gives an answer the rules refuse', () => {
    chooseAction.mockReturnValue(special({ kind: 'unknown' }));
    askEverybody();
    vi.advanceTimersByTime(10 * AI_TURN);
    expect(chooseAction).toHaveBeenCalledTimes(1);
    expect(store().aiThinking).toBe(false);
  });

  it('does nothing without a game', () => {
    store().specialMoveAction(0, bid(1));
    expect(store().gameState).toBeNull();
    expect(store().message).toBeNull();
  });
});

describe('a question while somebody still has to call Huedown', () => {
  it("keeps the person's time running when they answer", () => {
    askEverybody([wild('w'), card('h1', 'RED', 1)]);
    expect(store().huedownTimerPlayerIndex).toBe(0);
    vi.advanceTimersByTime(HUEDOWN_TIME / 2);

    store().specialMoveAction(0, bid(0));
    expect(store().huedownTimerPlayerIndex).toBe(0);
    vi.advanceTimersByTime(HUEDOWN_TIME / 2 - 1);
    expect(chooseAction).not.toHaveBeenCalled();
    expect(handIds(0)).toHaveLength(1);

    vi.advanceTimersByTime(1);
    expect(handIds(0)).toHaveLength(3);
    vi.advanceTimersByTime(AI_TURN);
    expect(currentGame().question).toBeUndefined();
  });

  it('lets them call after answering, without starting their time again', () => {
    askEverybody([wild('w'), card('h1', 'RED', 1)]);
    store().specialMoveAction(0, bid(0));
    store().pressHuedownButton();
    vi.advanceTimersByTime(AI_TURN);
    expect(currentGame().question).toBeUndefined();
    expect(store().huedownTimerActive).toBe(false);
    expect(handIds(0)).toEqual(['h1']);
  });

  it('ends their time when an answer gives them more cards', () => {
    start([[wild('w'), card('h1', 'RED', 1)], reds('a')]);
    store().playCardAction(0);
    gameStore.setState({
      gameState: { ...currentGame(), question: { kind: 'bid', waitingFor: [0] } },
    });
    store().specialMoveAction(0, bid(2));
    expect(handIds(0)).toEqual(['h1', 'd1', 'd2']);
    expect(store().huedownTimerActive).toBe(false);
    expect(store().aiThinking).toBe(true);
    vi.advanceTimersByTime(HUEDOWN_TIME);
    expect(handIds(0)).toEqual(['h1', 'd1', 'd2']);
  });

  it('gives the penalty when another person answers first', () => {
    start([[wild('w'), card('h1', 'RED', 1)], reds('a')], 'human');
    store().playCardAction(0);
    store().specialMoveAction(1, bid(1));
    expect(handIds(0)).toEqual(['h1', 'd1', 'd2']);
    expect(currentGame().question?.waitingFor).toEqual([0]);
    expect(store().huedownTimerActive).toBe(false);
  });

  it('lets a computer player be caught before the others answer', () => {
    gameStore.setState({ aiForgetChance: 1 });
    start([reds('h'), [wild('w'), card('a1', 'RED', 1)], reds('b')], 'ai', {
      currentPlayerIndex: 0,
    });
    chooseAction.mockReturnValueOnce({
      type: AIActionType.PlayCard,
      cardIndex: 0,
      shouldCallHuedown: true,
    });
    store().playCardAction(0);
    vi.advanceTimersByTime(AI_TURN);
    expect(store().catchTargetIndex).toBe(1);

    // Answering is a move, so it ends the chance, and it doesn't come back
    store().specialMoveAction(0, bid(0));
    expect(store().catchTargetIndex).toBeNull();
    vi.advanceTimersByTime(AI_TURN);
    expect(currentGame().question).toBeUndefined();
    expect(store().catchTargetIndex).toBeNull();
    expect(handIds(1)).toEqual(['a1']);
  });
});

describe('a special move by choice', () => {
  const trade = (cardId: string) => ({ kind: 'trade', cardId });

  it("ends the person's turn, also after drawing", () => {
    start([reds('h'), reds('a')]);
    gameStore.setState({ hasDrawn: true });
    store().specialMoveAction(0, trade('h1'));
    expect(handIds(0)).toEqual(['h2', 'h3', 'd1']);
    expect(store().hasDrawn).toBe(false);
    expect(store().aiThinking).toBe(true);
  });

  it('can be made by a computer player on their turn', () => {
    chooseAction.mockReturnValue(special(trade('a1')));
    start([reds('h'), reds('a')]);
    store().playCardAction(0);
    vi.advanceTimersByTime(AI_TURN);
    expect(handIds(1)).toEqual(['a2', 'a3', 'd1']);
    expect(currentGame().currentPlayerIndex).toBe(0);
    expect(store().aiThinking).toBe(false);
  });

  it('can come after a computer player draws, with a Huedown call', () => {
    chooseAction.mockReturnValue({ type: AIActionType.DrawCard });
    chooseAfterDraw.mockReturnValue(special(trade('a1'), { shouldCallHuedown: true }));
    start([reds('h'), [card('a1', 'GREEN', 1)]]);
    store().playCardAction(0);
    vi.advanceTimersByTime(AI_TURN);
    expect(handIds(1)).toEqual(['d1', 'd2']);
    expect(store().message).toBe('AI Player 1 calls Huedown!');
  });

  it('is replaced by drawing if the rules refuse it', () => {
    chooseAction.mockReturnValue(special(trade('not mine')));
    start([reds('h'), reds('a')]);
    store().playCardAction(0);
    vi.advanceTimersByTime(AI_TURN);
    expect(handIds(1)).toEqual(['a1', 'a2', 'a3', 'd1']);
    expect(currentGame().currentPlayerIndex).toBe(0);
  });
});

describe('a whole round of another game', () => {
  it.each([1, 3, 9])('ends with %i computer players and a person who only draws', (computers) => {
    registerGame(biddingGame);
    vi.spyOn(Math, 'random').mockImplementation(seeded(computers));
    store().startGame({
      game: biddingGame.id,
      mode: 'SINGLE_PLAYER' as never,
      playerNames: ['Asha'],
      aiPlayerCount: computers,
      seed: computers,
    });
    for (let step = 0; step < 5000 && currentGame().phase === 'PLAYING'; step++) {
      const { question, currentPlayerIndex } = currentGame();
      if (question?.waitingFor.includes(0)) store().specialMoveAction(0, bid(1));
      else if (!question && currentPlayerIndex === 0) {
        if (store().hasDrawn) store().passAction();
        else store().drawCard();
      }
      vi.advanceTimersByTime(AI_TURN);
    }
    expect(currentGame().phase).toBe('ROUND_END');
    vi.restoreAllMocks();
  });
});

/** The same "random" numbers in every run. */
function seeded(seed: number): () => number {
  let value = seed;
  return () => (value = (value * 16807 + 11) % 2147483647) / 2147483647;
}
