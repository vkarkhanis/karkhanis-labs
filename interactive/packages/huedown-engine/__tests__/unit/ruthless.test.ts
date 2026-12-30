import { describe, expect, it } from 'vitest';
import {
  CardColor,
  CardType,
  GameMode,
  GamePhase,
  PlayDirection,
  callHuedown,
  canDrawOrPass,
  challengeHuedown,
  createGame,
  crownHolder,
  drawCardAction,
  endRound,
  getCurrentPlayerPlayableCards,
  getGameRules,
  getTopDiscard,
  makeSpecialMove,
  passTurn,
  playCard,
  ruthlessData,
  startNewRound,
  type Card,
  type GameState,
} from '../../src';
import {
  Blue,
  Green,
  Red,
  Yellow,
  cardCount,
  draw2,
  draw3,
  filler,
  handSizes,
  num,
  penalty,
  reverse,
  skip,
  table,
  wild,
  wild10,
  wild5,
} from '../helpers/ruthless';

const rules = getGameRules('ruthless');
const take = (state: GameState, move: { shieldCardId?: unknown; debt?: unknown } = {}) =>
  makeSpecialMove(state, state.currentPlayerIndex, { kind: 'takePenalty', ...move });
const repay = (state: GameState) =>
  makeSpecialMove(state, state.currentPlayerIndex, { kind: 'repay' });
const bounty = (state: GameState, playerIndex: number, card: Card) =>
  makeSpecialMove(state, playerIndex, { kind: 'bounty', cardId: card.id });
const ghosts = (...indexes: number[]) => Array.from({ length: 10 }, (_, i) => indexes.includes(i));

describe('Ruthless cards (3.1)', () => {
  const deck = rules.buildDeck();
  const count = (type: CardType) => deck.filter((card) => card.type === type).length;

  it('has the 140 cards of the rules, each with its own id', () => {
    expect(deck).toHaveLength(140);
    expect(new Set(deck.map((card) => card.id)).size).toBe(140);
    expect(Object.fromEntries(Object.values(CardType).map((type) => [type, count(type)]))).toEqual({
      NUMBER: 80,
      SKIP: 12,
      REVERSE: 12,
      DRAW_TWO: 12,
      DRAW_THREE: 8,
      WILD: 8,
      WILD_DRAW_FOUR: 0,
      WILD_DRAW_FIVE: 4,
      WILD_DRAW_TEN: 4,
    });
  });

  it('has the same cards in every color, with two of each number', () => {
    for (const color of Object.values(CardColor)) {
      const cards = deck.filter((card) => card.color === color);
      expect(cards).toHaveLength(31);
      for (let value = 0; value <= 9; value++) {
        expect(cards.filter((card) => card.value === value)).toHaveLength(2);
      }
    }
  });

  it('gives points for the cards left in other hands', () => {
    const cards = [num(Red, 0), num(Red, 9), skip(Red), reverse(Red), draw2(Red), draw3(Red)];
    expect(cards.map(rules.cardPoints)).toEqual([0, 9, 20, 20, 20, 20]);
    expect([wild(), wild5(), wild10()].map(rules.cardPoints)).toEqual([50, 50, 50]);
  });

  it('starts every round with a number card and 7 cards each', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const state = createGame({
        game: 'ruthless',
        mode: GameMode.SinglePlayer,
        playerNames: ['Asha'],
        aiPlayerCount: 9,
        seed,
      });
      expect(getTopDiscard(state)!.type).toBe(CardType.Number);
      expect(state.currentPlayerIndex).toBe(0);
      expect(handSizes(state)).toEqual(Array(10).fill(7));
      expect(cardCount(state)).toBe(140);
    }
  });

  it('lets a card of the same color, number or symbol be played, and any wild card', () => {
    const playable = [num(Red, 1), num(Blue, 5), draw3(Red), wild(), wild5(), wild10()];
    const others = [num(Blue, 1), draw2(Blue), skip(Blue)];
    const state = table({ hands: [[...playable, ...others], filler(5)] });
    expect(getCurrentPlayerPlayableCards(state)).toEqual(playable);

    const onDrawTwo = { ...state, deck: { ...state.deck, discardPile: [draw2(Green)] } };
    expect(getCurrentPlayerPlayableCards(onDrawTwo)).toContain(others[1]);
  });

  it('lets a Wild Draw Five be played with a card of the current color in hand', () => {
    const state = table({ hands: [[wild5(), num(Red, 1), num(Red, 2)], filler(5)] });
    expect(playCard(state, 0)).toBeNull();
    expect(playCard(state, 0, Blue)).toMatchObject({ currentColor: Blue, currentPlayerIndex: 1 });
  });

  it('skips and turns around as in Classic', () => {
    const hands = [[skip(Red), reverse(Red), ...filler(2)], filler(5), filler(5)];
    expect(playCard(table({ hands }), 0)!.currentPlayerIndex).toBe(2);
    expect(playCard(table({ hands }), 1)).toMatchObject({
      currentPlayerIndex: 2,
      direction: PlayDirection.CounterClockwise,
    });
    expect(playCard(table({ hands: hands.slice(0, 2) }), 1)!.currentPlayerIndex).toBe(0);
  });
});

describe('Growing penalties (3.2)', () => {
  it('adds up as in the example: 2, then 3, then 5 make 10', () => {
    const late = draw2(Blue);
    let state = table({
      hands: [
        [draw2(Red), ...filler(4)],
        [draw3(Blue), ...filler(5)],
        [late, wild5(), ...filler(5)],
        [num(Green, 6), ...filler(3)],
      ],
    });
    state = playCard(state, 0)!;
    expect(ruthlessData(state).penalty).toMatchObject({ total: 2, size: 2, playedBy: 0 });
    state = playCard(state, 0)!;
    expect(ruthlessData(state).penalty).toMatchObject({ total: 5, size: 3, playedBy: 1 });

    // A Draw Two can't be added after the Draw Three
    expect(getCurrentPlayerPlayableCards(state)).not.toContain(late);
    expect(playCard(state, 0)).toBeNull();
    state = playCard(state, 1, Green)!;
    expect(ruthlessData(state).penalty).toMatchObject({ total: 10, size: 5, playedBy: 2 });
    expect(handSizes(state)).toEqual([4, 5, 6, 4]);

    state = take(state)!;
    expect(handSizes(state)).toEqual([4, 5, 6, 14]);
    expect(state.currentPlayerIndex).toBe(0);
    expect(ruthlessData(state).penalty).toBeNull();
    expect(canDrawOrPass(state)).toBe(true);
  });

  it('can be passed on with the same size in another color, but not with other cards', () => {
    const hand = [draw2(Blue), draw3(Green), wild10(), wild(), skip(Red), num(Red, 5)];
    const state = table({ hands: [hand, filler(5)], data: { penalty: penalty(2) } });
    expect(getCurrentPlayerPlayableCards(state)).toEqual(hand.slice(0, 3));
  });

  it('must be passed on or taken before anything else', () => {
    const state = table({ hands: [filler(5), filler(5)], data: { penalty: penalty(2) } });
    expect(canDrawOrPass(state)).toBe(false);
    expect(drawCardAction(state)).toBeNull();
    expect(passTurn(state)).toBeNull();
    expect(makeSpecialMove(state, 1, { kind: 'takePenalty' })).toBeNull();
  });

  it('can only be taken when there is one', () => {
    expect(take(table({ hands: [filler(5), filler(5)] }))).toBeNull();
  });

  it('is won by passing it on with a last card, which then has no effect', () => {
    const state = table({ hands: [[draw2(Blue)], filler(5)], data: { penalty: penalty(2) } });
    const won = playCard(state, 0)!;
    expect(won).toMatchObject({ phase: GamePhase.RoundEnd, roundWinner: 0 });
    expect(handSizes(won)).toEqual([0, 5]);
  });

  it('gives what is left when both piles run out', () => {
    const state = table({
      hands: [filler(5), filler(5), filler(5)],
      data: { penalty: penalty(10) },
      drawPile: filler(4),
    });
    expect(handSizes(take(state)!)).toEqual([9, 5, 5]);
  });
});

describe('Shield (3.3)', () => {
  const facing = (hand: Card[], total: number, data = {}) =>
    table({
      hands: [hand, filler(9), filler(9)],
      currentColor: Blue,
      data: { penalty: penalty(total), ...data },
    });

  it('takes its number off, as in the example: a blue 6 against 10 leaves 4', () => {
    const six = num(Blue, 6);
    const state = take(facing([six, ...filler(9)], 10), { shieldCardId: six.id })!;
    expect(handSizes(state)).toEqual([13, 9, 9]);
    expect(getTopDiscard(state)).toBe(six);
    expect(state).toMatchObject({ currentPlayerIndex: 1, currentColor: Blue });
  });

  it('loses what is more than the penalty', () => {
    const nine = num(Blue, 9);
    const state = take(facing([nine, ...filler(4)], 2), { shieldCardId: nine.id })!;
    expect(handSizes(state)).toEqual([4, 9, 9]);
  });

  it.each([
    ['another color', num(Red, 6)],
    ['a card that is not a number', skip(Blue)],
  ])('refuses %s', (_, card) => {
    expect(take(facing([card, ...filler(4)], 5), { shieldCardId: card.id })).toBeNull();
  });

  it('refuses a card from somebody else, and a second Shield', () => {
    const six = num(Blue, 6);
    const other = num(Blue, 3);
    const state = facing([six, other, ...filler(4)], 10);
    expect(take(state, { shieldCardId: 'nobody has this' })).toBeNull();
    const shielded = take(state, { shieldCardId: six.id })!;
    expect(take(shielded, { shieldCardId: other.id })).toBeNull();
  });

  it('wins the round as a last card if nothing is left', () => {
    const six = num(Blue, 6);
    const won = take(facing([six], 5), { shieldCardId: six.id })!;
    expect(won).toMatchObject({ phase: GamePhase.RoundEnd, roundWinner: 0 });
    expect(handSizes(won)).toEqual([0, 9, 9]);
  });

  it('as a last card, draws what is left and does not allow debt', () => {
    const six = num(Blue, 6);
    const state = facing([six], 10);
    expect(take(state, { shieldCardId: six.id, debt: 1 })).toBeNull();
    expect(handSizes(take(state, { shieldCardId: six.id })!)).toEqual([4, 9, 9]);
  });

  it('cannot be a last card in debt', () => {
    const six = num(Blue, 6);
    const state = facing([six], 5, { debt: [1, 0, 0] });
    expect(take(state, { shieldCardId: six.id })).toBeNull();
    expect(take(state)).not.toBeNull();
  });
});

describe('Debt (3.4)', () => {
  const facing = (total: number, debt: number[], hand = filler(5)) =>
    table({ hands: [hand, filler(9), filler(9)], data: { penalty: penalty(total), debt } });

  it('covers 3 cards for each token, as in the example', () => {
    const state = take(facing(7, [1, 0, 0]), { debt: 2 })!;
    expect(ruthlessData(state).debt).toEqual([3, 0, 0]);
    expect(handSizes(state)).toEqual([6, 9, 9]);
  });

  it('can cover less than 3 cards', () => {
    const state = take(facing(2, [0, 0, 0]), { debt: 1 })!;
    expect(ruthlessData(state).debt).toEqual([1, 0, 0]);
    expect(handSizes(state)).toEqual([5, 9, 9]);
  });

  it('comes after the Shield', () => {
    const four = num(Red, 4);
    const state = facing(8, [0, 0, 0], [four, ...filler(4)]);
    expect(take(state, { shieldCardId: four.id, debt: 3 })).toBeNull();
    const taken = take(state, { shieldCardId: four.id, debt: 1 })!;
    expect(handSizes(taken)).toEqual([5, 9, 9]);
  });

  it.each([
    ['more than 3 tokens in all', 10, [2, 0, 0], 2],
    ['more tokens than the penalty needs', 3, [0, 0, 0], 2],
    ['less than none', 5, [0, 0, 0], -1],
    ['half a token', 5, [0, 0, 0], 0.5],
    ['something that is not a number', 5, [0, 0, 0], '1'],
  ])('refuses %s', (_, total, debt, tokens) => {
    expect(take(facing(total, debt), { debt: tokens })).toBeNull();
  });

  it('is repaid one token at a time with a whole turn', () => {
    const state = table({ hands: [filler(5), filler(5)], data: { debt: [2, 0] } });
    const paid = repay(state)!;
    expect(ruthlessData(paid).debt).toEqual([1, 0]);
    expect(handSizes(paid)).toEqual([5, 5]);
    expect(paid.currentPlayerIndex).toBe(1);
  });

  it('cannot be repaid without debt, against a penalty or after drawing', () => {
    const hands = [filler(5), filler(5)];
    const state = table({ hands, data: { debt: [1, 0] } });
    expect(repay(table({ hands }))).toBeNull();
    expect(repay(table({ hands, data: { debt: [1, 0], penalty: penalty(2) } }))).toBeNull();

    const drawn = drawCardAction(state)!.state;
    expect(repay(drawn)).toBeNull();
    // Their next turn is a new one
    const nextTurn = passTurn(passTurn(drawn)!)!;
    expect(nextTurn.currentPlayerIndex).toBe(0);
    expect(repay(nextTurn)).not.toBeNull();
  });

  it('can be repaid by the next player after somebody draws and plays', () => {
    const drawn = drawCardAction(
      table({
        hands: [filler(5), filler(5)],
        drawPile: [num(Red, 2), ...filler(9)],
        data: { debt: [0, 1] },
      }),
    )!;
    expect(repay(playCard(drawn.state, 5)!)).not.toBeNull();
  });

  it('charges a card for each token when a 0 is played, starting with the next player', () => {
    const order = [num(Green, 1), num(Green, 2), num(Green, 3), num(Green, 4)];
    const state = table({
      hands: [[num(Red, 0), ...filler(4)], filler(5), filler(5), filler(5)],
      data: { debt: [1, 2, 0, 1] },
      drawPile: [...order, ...filler(9)],
    });
    const played = playCard(state, 0)!;
    expect(handSizes(played)).toEqual([5, 7, 5, 6]);
    expect(played.players[1]!.hand.slice(5)).toEqual(order.slice(0, 2));
    expect(played.players[3]!.hand[5]).toBe(order[2]);
    expect(played.players[0]!.hand[4]).toBe(order[3]);
    expect(ruthlessData(played).debt).toEqual([1, 2, 0, 1]);

    const other = playCard({ ...state, direction: PlayDirection.CounterClockwise }, 0)!;
    expect(other.players[3]!.hand[5]).toBe(order[0]);
  });

  it('charges interest for a 0 used as a Shield, before new debt', () => {
    const zero = num(Red, 0);
    const state = facing(5, [1, 1, 0], [zero, ...filler(4)]);
    const taken = take(state, { shieldCardId: zero.id, debt: 1 })!;
    // 4 cards left, 1 for interest on the old token and 2 of the penalty
    expect(handSizes(taken)).toEqual([7, 10, 9]);
    expect(ruthlessData(taken).debt).toEqual([2, 1, 0]);
  });

  it('charges nothing for other cards, or for a 0 that wins the round', () => {
    const data = { debt: [0, 2] };
    const one = table({ hands: [[num(Red, 1), ...filler(2)], filler(5)], data });
    expect(handSizes(playCard(one, 0)!)).toEqual([2, 5]);
    const last = playCard(table({ hands: [[num(Red, 0)], filler(5)], data }), 0)!;
    expect(last.roundWinner).toBe(0);
    expect(handSizes(last)).toEqual([0, 5]);
  });

  it('stops a player from playing their last card', () => {
    const hands = [[num(Red, 1)], filler(5)];
    const state = table({ hands, data: { debt: [1, 0] } });
    expect(getCurrentPlayerPlayableCards(state)).toEqual([]);
    expect(playCard(state, 0)).toBeNull();
    expect(playCard(table({ hands }), 0)!.roundWinner).toBe(0);
  });

  it('does not cover the Huedown penalty', () => {
    const state = table({
      hands: [filler(1), filler(5)],
      data: { debt: [1, 0] },
      huedownPenaltyTarget: 0,
    });
    const caught = challengeHuedown(state, 1, 0)!;
    expect(handSizes(caught)).toEqual([3, 5]);
    expect(ruthlessData(caught).debt).toEqual([1, 0]);
  });

  it('ends with the round and is worth no points', () => {
    const state = table({
      hands: [[num(Red, 1)], [num(Red, 7)]],
      data: { debt: [0, 3], ghosts: [false, true] },
    });
    const scored = endRound(playCard(state, 0)!)!;
    expect(scored.scores).toEqual({ 'human-0': 7, 'human-1': 0 });
    expect(ruthlessData(startNewRound(scored)!)).toEqual({
      debt: [0, 0],
      ghosts: [false, false],
      penalty: null,
      hasDrawn: false,
    });
  });
});

describe('Ghosts (3.5)', () => {
  it('14 cards are not enough, and 15 are', () => {
    const hands = [filler(12), filler(5), filler(5)];
    const safe = take(table({ hands, data: { penalty: penalty(2) } }))!;
    expect(ruthlessData(safe).ghosts).toEqual([false, false, false]);
    expect(handSizes(safe)).toEqual([14, 5, 5]);

    const state = table({ hands, data: { penalty: penalty(3), debt: [2, 1, 0] } });
    const ghost = take(state)!;
    expect(ruthlessData(ghost)).toMatchObject({ ghosts: [true, false, false], debt: [0, 1, 0] });
    expect(handSizes(ghost)).toEqual([3, 5, 5]);
    expect(cardCount(ghost)).toBe(cardCount(state));
    // Their old cards are under the pile
    expect(getTopDiscard(ghost)).toBe(getTopDiscard(state));
    expect(ghost.deck.discardPile[0]).toBe(hands[0]![0]);
    expect(ghost).toMatchObject({ phase: GamePhase.Playing, currentPlayerIndex: 1 });
  });

  it('a normal draw can make a ghost, which ends the turn and brings nobody back', () => {
    const drawn = num(Red, 9);
    const state = table({
      hands: [filler(14), filler(5), filler(5), filler(5)],
      data: { ghosts: ghosts(3).slice(0, 4), debt: [1, 0, 0, 0] },
      drawPile: [drawn, ...filler(9)],
    });
    const result = drawCardAction(state)!;
    expect(result.drawnCard).toBe(drawn);
    expect(handSizes(result.state)).toEqual([3, 5, 5, 5]);
    expect(getCurrentPlayerPlayableCards(result.state)).toEqual([]);
    expect(ruthlessData(result.state)).toMatchObject({
      ghosts: [true, false, false, true],
      debt: [0, 0, 0, 0],
    });
    expect(passTurn(result.state)!.currentPlayerIndex).toBe(1);
  });

  it('can use a Shield, but not take debt', () => {
    const five = num(Red, 5);
    const state = table({
      hands: [[five, ...filler(2)], filler(5), filler(5)],
      data: { penalty: penalty(8), ghosts: [true, false, false] },
    });
    expect(take(state, { debt: 1 })).toBeNull();
    expect(handSizes(take(state, { shieldCardId: five.id })!)).toEqual([5, 5, 5]);
  });

  it('gets 3 new cards for a last card, which still has its effect', () => {
    const state = table({
      hands: [[draw2(Red)], filler(5), filler(5)],
      data: { ghosts: [true, false, false] },
    });
    const played = playCard(state, 0)!;
    expect(played).toMatchObject({
      phase: GamePhase.Playing,
      roundWinner: null,
      currentPlayerIndex: 1,
      huedownPenaltyTarget: null,
    });
    expect(handSizes(played)).toEqual([3, 5, 5]);
    expect(ruthlessData(played).penalty).toMatchObject({ total: 2, playedBy: 0, byGhost: true });
  });

  it('gets 3 new cards for a last card used as a Shield, only if nothing is left', () => {
    const four = num(Red, 4);
    const facing = (total: number) =>
      table({
        hands: [[four], filler(5), filler(5)],
        data: { penalty: penalty(total), ghosts: [true, false, false] },
      });
    const covered = take(facing(4), { shieldCardId: four.id })!;
    expect(covered.phase).toBe(GamePhase.Playing);
    expect(handSizes(covered)).toEqual([3, 5, 5]);
    expect(handSizes(take(facing(5), { shieldCardId: four.id })!)).toEqual([1, 5, 5]);
  });

  it('starts again with 3 cards at 15, and brings no other ghost back', () => {
    const state = table({
      hands: [filler(13), filler(5), filler(5), filler(5)],
      data: { penalty: penalty(2, { byGhost: true }), ghosts: ghosts(0, 1).slice(0, 4) },
    });
    const taken = take(state)!;
    expect(handSizes(taken)).toEqual([3, 5, 5, 5]);
    expect(ruthlessData(taken).ghosts).toEqual([true, true, false, false]);
  });

  it('comes back with 7 new cards when its draw card makes somebody a ghost', () => {
    const state = table({
      hands: [filler(13), filler(2), filler(5)],
      data: { penalty: penalty(2, { byGhost: true }), ghosts: [false, true, false] },
    });
    const taken = take(state)!;
    expect(ruthlessData(taken).ghosts).toEqual([true, false, false]);
    expect(handSizes(taken)).toEqual([3, 7, 5]);
    expect(taken.phase).toBe(GamePhase.Playing);
    expect(cardCount(taken)).toBe(cardCount(state));
  });

  it('only the player of the last draw card counts, and not a normal player', () => {
    const state = table({
      hands: [filler(10), [draw3(Blue), ...filler(3)], filler(5), filler(4)],
      currentPlayerIndex: 1,
      direction: PlayDirection.CounterClockwise,
      data: { penalty: penalty(2, { playedBy: 3, byGhost: true }), ghosts: ghosts(3).slice(0, 4) },
    });
    const taken = take(playCard(state, 0)!)!;
    expect(ruthlessData(taken).ghosts).toEqual([true, false, false, true]);
    expect(handSizes(taken)).toEqual([3, 3, 5, 4]);
  });

  it('comes back when its 0 makes somebody a ghost, but only once', () => {
    const state = table({
      hands: [[num(Red, 0), num(Red, 1)], filler(14), filler(14), filler(5), filler(5)],
      data: { ghosts: ghosts(0).slice(0, 5), debt: [0, 1, 1, 0, 0] },
    });
    const played = playCard(state, 0)!;
    expect(ruthlessData(played)).toMatchObject({
      ghosts: [false, true, true, false, false],
      debt: [0, 0, 0, 0, 0],
    });
    expect(handSizes(played)).toEqual([7, 3, 3, 5, 5]);
    // They no longer have one card, so there is nothing to call
    expect(played.huedownPenaltyTarget).toBeNull();
    expect(cardCount(played)).toBe(cardCount(state));
  });

  it('the last player who is not a ghost wins the round', () => {
    const state = table({
      hands: [filler(14), filler(5)],
      data: { penalty: penalty(2) },
    });
    const won = take(state)!;
    expect(won).toMatchObject({ phase: GamePhase.RoundEnd, roundWinner: 1, question: undefined });
    expect(handSizes(won)).toEqual([3, 5]);
    // Three yellow 1s
    expect(endRound(won)!.scores).toEqual({ 'human-0': 0, 'human-1': 3 });
  });

  it('a draw can end the round too', () => {
    const state = table({ hands: [filler(14), filler(5)] });
    const won = drawCardAction(state)!.state;
    expect(won).toMatchObject({ phase: GamePhase.RoundEnd, roundWinner: 1 });
    expect(passTurn(won)).toBeNull();
  });

  it('checks for a winner after a ghost has come back', () => {
    const state = table({
      hands: [filler(14), filler(3)],
      data: { penalty: penalty(2, { byGhost: true }), ghosts: [false, true] },
    });
    // This can't happen in a real round of two, but it shows the order
    const taken = take(state)!;
    expect(taken).toMatchObject({ phase: GamePhase.RoundEnd, roundWinner: 1 });
    expect(handSizes(taken)).toEqual([3, 7]);
  });

  it('stops charging interest once somebody has won', () => {
    const state = table({
      hands: [[num(Red, 0), num(Red, 1)], filler(14), filler(4)],
      data: { ghosts: [false, false, true], debt: [1, 1, 0] },
    });
    const won = playCard(state, 0)!;
    expect(won).toMatchObject({
      phase: GamePhase.RoundEnd,
      roundWinner: 0,
      huedownPenaltyTarget: null,
    });
    expect(handSizes(won)).toEqual([1, 3, 4]);
  });

  it('a 0 used as a Shield can end the round before the penalty is drawn', () => {
    const zero = num(Red, 0);
    const state = table({
      hands: [[zero, ...filler(3)], filler(14)],
      data: { penalty: penalty(5), debt: [0, 1] },
    });
    const won = take(state, { shieldCardId: zero.id, debt: 1 })!;
    expect(won).toMatchObject({ phase: GamePhase.RoundEnd, roundWinner: 0 });
    expect(handSizes(won)).toEqual([3, 3]);
  });

  it('a player made a ghost by their own 0 draws the penalty without debt', () => {
    const zero = num(Red, 0);
    const state = table({
      hands: [[zero, ...filler(13)], filler(5), filler(5)],
      data: { penalty: penalty(5), debt: [2, 0, 0] },
    });
    const taken = take(state, { shieldCardId: zero.id, debt: 1 })!;
    expect(ruthlessData(taken)).toMatchObject({ ghosts: [true, false, false], debt: [0, 0, 0] });
    expect(handSizes(taken)).toEqual([8, 5, 5]);
  });
});

describe('Bounty (3.6)', () => {
  /** Player 0 faces a penalty from player 1. */
  const facing = (sizes: number[], total: number, data = {}, hand = filler(sizes[0]!)) =>
    table({
      hands: [hand, ...sizes.slice(1).map((size) => filler(size))],
      data: { penalty: penalty(total), ...data },
    });

  it('gives the crown to the player with the fewest cards, unless there is a tie', () => {
    const crown = (sizes: number[], ...ghostIndexes: number[]) =>
      crownHolder(
        table({
          hands: sizes.map((size) => filler(size)),
          data: { ghosts: ghosts(...ghostIndexes).slice(0, sizes.length) },
        }),
      );
    expect(crown([4, 3, 5])).toBe(1);
    expect(crown([3, 3, 5])).toBeNull();
    expect(crown([4, 1, 5], 1)).toBe(0);
    expect(crown([3, 1, 3], 1)).toBeNull();
  });

  it('lets the player of the last draw card discard a card under the pile', () => {
    const asked = take(facing([2, 5, 5], 4))!;
    expect(asked.question).toEqual({ kind: 'bounty', waitingFor: [1] });
    expect(playCard(asked, 0)).toBeNull();

    const card = asked.players[1]!.hand[2]!;
    const paid = bounty(asked, 1, card)!;
    expect(paid.question).toBeUndefined();
    expect(handSizes(paid)).toEqual([6, 4, 5]);
    expect(paid.deck.discardPile[0]).toBe(card);
    expect(getTopDiscard(paid)).toBe(getTopDiscard(asked));
    expect(paid.currentPlayerIndex).toBe(1);
  });

  it('has no effect for the discarded card', () => {
    const zero = num(Red, 0);
    const state = table({
      hands: [filler(2), [zero, ...filler(4)], filler(5)],
      data: { penalty: penalty(4), debt: [0, 0, 2] },
    });
    expect(handSizes(bounty(take(state)!, 1, zero)!)).toEqual([6, 4, 5]);
  });

  it('refuses a card from another hand, another player and another answer', () => {
    const asked = take(facing([2, 5, 5], 4))!;
    expect(bounty(asked, 1, asked.players[0]!.hand[0]!)).toBeNull();
    expect(bounty(asked, 0, asked.players[0]!.hand[0]!)).toBeNull();
    expect(makeSpecialMove(asked, 1, { kind: 'repay' })).toBeNull();
    expect(makeSpecialMove(facing([2, 5], 4), 0, { kind: 'bounty', cardId: 'x' })).toBeNull();
  });

  it.each([
    ['fewer than 4 cards are drawn', facing([2, 5, 5], 3), {}],
    ['debt covers some of the 4 cards', facing([2, 5, 5], 6), { debt: 1 }],
    ['nobody wears the crown', facing([5, 5, 6], 4), {}],
    ['somebody else wears the crown', facing([5, 6, 2], 4), {}],
    ['the player who takes it is a ghost', facing([2, 5, 5], 4, { ghosts: ghosts(0) }), {}],
    ['it would be a last card', facing([0, 1, 5], 4), {}],
  ])('gives none if %s', (_, state, move) => {
    expect(take(state, move)!.question).toBeUndefined();
  });

  it('counts only the cards that are left to draw', () => {
    const state = facing([2, 5, 5], 10);
    const short = { ...state, deck: { drawPile: filler(3), discardPile: [num(Red, 5)] } };
    expect(take(short)!.question).toBeUndefined();
  });

  it('checks the crown before the Shield is played', () => {
    const two = num(Red, 2);
    // With 5 cards they share the lowest number, and only the Shield brings them down to 4
    const state = facing([5, 5, 6], 6, {}, [two, ...filler(4)]);
    const taken = take(state, { shieldCardId: two.id })!;
    expect(handSizes(taken)).toEqual([8, 5, 6]);
    expect(taken.question).toBeUndefined();
  });

  it('comes after a ghost has come back, and not after the round has ended', () => {
    const data = { penalty: penalty(10, { byGhost: true }), ghosts: [false, true, false] };
    const asked = take(facing([10, 9, 11], 10, data))!;
    expect(ruthlessData(asked).ghosts).toEqual([true, false, false]);
    expect(asked.players[1]!.hand).toHaveLength(7);
    expect(asked.question).toEqual({ kind: 'bounty', waitingFor: [1] });

    expect(take(facing([10, 11], 10))).toMatchObject({ roundWinner: 1, question: undefined });
  });

  it('must be followed by a Huedown call if one card is left', () => {
    const asked = take(facing([1, 2, 5], 4))!;
    const card = asked.players[1]!.hand[0]!;
    const paid = bounty(asked, 1, card)!;
    expect(paid.huedownPenaltyTarget).toBe(1);
    expect(handSizes(challengeHuedown(paid, 0, 1)!)).toEqual([5, 3, 5]);
    expect(bounty(callHuedown(asked, 1)!, 1, card)!.huedownPenaltyTarget).toBeNull();
  });
});

describe('Calling Huedown (1)', () => {
  const nine = num(Red, 9);
  const facing = (hand: Card[], debt = [0, 0]) =>
    table({ hands: [hand, filler(5)], data: { penalty: penalty(3), debt } });

  it('is needed after a Shield leaves one card', () => {
    const state = facing([nine, num(Red, 1)]);
    expect(take(state, { shieldCardId: nine.id })!.huedownPenaltyTarget).toBe(0);
    const called = take(callHuedown(state, 0)!, { shieldCardId: nine.id })!;
    expect(called.huedownPenaltyTarget).toBeNull();
  });

  it('is not needed again after borrowing or repaying with one card', () => {
    const borrowed = take(facing([nine]), { debt: 1 })!;
    expect(handSizes(borrowed)[0]).toBe(1);
    expect(borrowed.huedownPenaltyTarget).toBeNull();
    const inDebt = table({ hands: [[nine], filler(5)], data: { debt: [1, 0] } });
    expect(repay(inDebt)!.huedownPenaltyTarget).toBeNull();
  });

  it('is needed for ghosts too', () => {
    const state = table({
      hands: [[nine, num(Yellow, 1)], filler(5), filler(5)],
      data: { ghosts: [true, false, false] },
    });
    expect(playCard(state, 0)!.huedownPenaltyTarget).toBe(0);
  });

  it('is not needed when interest gives a player more cards', () => {
    const state = table({
      hands: [[num(Red, 0), nine], filler(5)],
      data: { debt: [1, 0] },
    });
    const played = playCard(state, 0)!;
    expect(handSizes(played)).toEqual([2, 5]);
    expect(played.huedownPenaltyTarget).toBeNull();
    // Without debt it is needed
    const noDebt = { ...state, gameData: { ...ruthlessData(state), debt: [0, 0] } };
    expect(playCard(noDebt, 0)!.huedownPenaltyTarget).toBe(0);
  });
});

it('refuses a special move it does not know', () => {
  const state = table({ hands: [filler(5), filler(5)] });
  expect(makeSpecialMove(state, 0, { kind: 'unknown' })).toBeNull();
});
