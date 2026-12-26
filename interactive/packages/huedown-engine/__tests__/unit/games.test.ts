import { beforeAll, describe, expect, it } from 'vitest';
import {
  CardColor,
  CardType,
  GameMode,
  GamePhase,
  callHuedown,
  createGame,
  drawCardAction,
  endRound,
  getCurrentPlayerPlayableCards,
  getGameRules,
  makeSpecialMove,
  movingPlayers,
  passTurn,
  playCard,
  registerGame,
  rulesOf,
  startNewRound,
  type Card,
  type GameConfig,
  type GameState,
} from '../../src';
import { biddingGame } from '../../src/testing';

const config: GameConfig = {
  game: biddingGame.id,
  mode: GameMode.LocalMultiplayer,
  playerNames: ['Asha', 'Ben', 'Chen'],
  aiPlayerCount: 0,
  seed: 3,
};
const { Red, Blue, Green } = CardColor;

const number = (id: string, color: CardColor, value: number): Card => ({
  id,
  type: CardType.Number,
  color,
  value,
});
const wild: Card = { id: 'w', type: CardType.Wild, color: null, value: null };

/** Player 0 to move on a red 5, with a Wild and three other cards. */
function game(changes: Partial<GameState> = {}): GameState {
  const state = createGame(config);
  const hands = [
    [wild, number('low', Blue, 2), number('high', Blue, 8), number('red', Red, 1)],
    [number('b1', Blue, 1), number('b2', Blue, 2)],
    [number('c1', Green, 1), number('c2', Green, 2)],
  ];
  return {
    ...state,
    currentPlayerIndex: 0,
    currentColor: Red,
    players: state.players.map((p, i) => ({ ...p, hand: hands[i]! })),
    deck: { ...state.deck, discardPile: [number('top', Red, 5)] },
    ...changes,
  };
}

const bid = (count: number, color: CardColor = Blue) => ({ kind: 'bid', count, color });
const handSizes = (state: GameState) => state.players.map((p) => p.hand.length);

beforeAll(() => registerGame(biddingGame));

describe('choosing a game', () => {
  it('plays Classic when the config names no game', () => {
    const state = createGame({ ...config, game: undefined });
    expect(rulesOf(state)).toBe(getGameRules('classic'));
    expect(state.gameData).toBeUndefined();
    expect(state.question).toBeUndefined();
  });

  it('gives the same Classic game with and without its name', () => {
    const { config: _, ...unnamed } = createGame({ ...config, game: undefined });
    const { config: __, ...named } = createGame({ ...config, game: 'classic' });
    expect(named).toEqual(unnamed);
  });

  it('refuses a game it does not know', () => {
    expect(() => createGame({ ...config, game: 'nope' })).toThrow('Unknown game "nope"');
    expect(() => getGameRules('nope')).toThrow('Unknown game "nope"');
  });

  it('refuses a second game with the same id, but not the same game again', () => {
    expect(() => registerGame(biddingGame)).not.toThrow();
    expect(() => registerGame({ ...biddingGame })).toThrow('already a game');
  });

  it('has no special moves in Classic', () => {
    expect(makeSpecialMove(createGame({ ...config, game: 'classic' }), 0, bid(1))).toBeNull();
  });
});

describe('a game with its own rules', () => {
  it('uses its own deck and round start', () => {
    const state = createGame(config);
    const { drawPile, discardPile } = state.deck;
    expect(drawPile.length + discardPile.length + 3 * 7).toBe(80);
    expect(state.gameData).toEqual({ bids: [] });
  });

  it('uses its own legal plays', () => {
    expect(getCurrentPlayerPlayableCards(game()).map((c) => c.id)).toEqual(['w', 'high', 'red']);
    expect(playCard(game(), 1)).toBeNull();
    expect(playCard(game(), 2)).toMatchObject({ currentPlayerIndex: 1, currentColor: Blue });
  });

  it('uses its own points', () => {
    const state = game();
    const players = state.players.map((p, i) => (i === 0 ? { ...p, hand: [wild] } : p));
    const won = playCard({ ...state, players }, 0)!;
    expect(won).toMatchObject({ phase: GamePhase.RoundEnd, roundWinner: 0 });
    expect(won.question).toBeUndefined();
    expect(endRound(won)!.scores).toEqual({ 'human-0': 4, 'human-1': 0, 'human-2': 0 });
  });

  it('starts the next round with its own deck, and no question left over', () => {
    const ended = game({
      phase: GamePhase.RoundEnd,
      question: { kind: 'bid', waitingFor: [1] },
      gameData: { bids: ['old'] },
    });
    const next = startNewRound(ended)!;
    expect(next.question).toBeUndefined();
    expect(next.gameData).toEqual({ bids: [] });
    expect(handSizes(next)).toEqual([7, 7, 7]);
  });

  it('can be saved as JSON in the middle of a question and carried on', () => {
    const asked = makeSpecialMove(playCard(game(), 0)!, 1, bid(2))!;
    const loaded = JSON.parse(JSON.stringify(asked)) as GameState;
    expect(loaded).toEqual(asked);
    expect(makeSpecialMove(loaded, 0, bid(0))).toEqual(makeSpecialMove(asked, 0, bid(0)));
  });
});

describe('questions', () => {
  it('stops every other move until all players have answered', () => {
    const asked = playCard(game(), 0)!;
    expect(asked).toMatchObject({ currentPlayerIndex: 0, currentColor: null });
    expect(movingPlayers(asked)).toEqual([0, 1, 2]);
    expect(getCurrentPlayerPlayableCards(asked)).toEqual([]);
    expect(playCard(asked, 0)).toBeNull();
    expect(drawCardAction(asked)).toBeNull();
    expect(passTurn(asked)).toBeNull();
  });

  it('takes answers in any order and then goes on', () => {
    let state = playCard(game(), 0)!;
    state = makeSpecialMove(state, 2, bid(3, Green))!;
    expect(movingPlayers(state)).toEqual([0, 1]);
    state = makeSpecialMove(state, 0, bid(1))!;
    state = makeSpecialMove(state, 1, bid(0))!;
    expect(state.question).toBeUndefined();
    expect(state).toMatchObject({ currentPlayerIndex: 1, currentColor: Green });
    expect(handSizes(state)).toEqual([3, 2, 5]);
  });

  it('refuses a second answer, a bad answer and an answer after the round', () => {
    const asked = makeSpecialMove(playCard(game(), 0)!, 2, bid(3))!;
    expect(makeSpecialMove(asked, 2, bid(1))).toBeNull();
    expect(makeSpecialMove(asked, 1, bid(9))).toBeNull();
    expect(makeSpecialMove(asked, 1, { kind: 'trade', cardId: 'b1' })).toBeNull();
    expect(makeSpecialMove({ ...asked, phase: GamePhase.RoundEnd }, 1, bid(1))).toBeNull();
  });

  it("forgets the next player's old Huedown call when the turn moves on", () => {
    let state = callHuedown(playCard(game(), 0)!, 1)!;
    state = makeSpecialMove(state, 0, bid(0))!;
    state = makeSpecialMove(state, 1, bid(0))!;
    expect(state.players[1]!.hasCalledHuedown).toBe(true);
    state = makeSpecialMove(state, 2, bid(0))!;
    expect(state.players[1]!.hasCalledHuedown).toBe(false);
  });
});

describe('special moves by choice', () => {
  it('lets only the current player make one', () => {
    const trade = { kind: 'trade', cardId: 'low' };
    expect(makeSpecialMove(game(), 1, { kind: 'trade', cardId: 'b1' })).toBeNull();
    expect(makeSpecialMove(game(), 0, { kind: 'trade', cardId: 'not mine' })).toBeNull();
    expect(makeSpecialMove(game(), 0, bid(1))).toBeNull();

    const traded = makeSpecialMove(game(), 0, trade)!;
    expect(traded.currentPlayerIndex).toBe(1);
    expect(handSizes(traded)).toEqual([4, 2, 2]);
    expect(traded.deck.discardPile[0]!.id).toBe('low');
  });
});
