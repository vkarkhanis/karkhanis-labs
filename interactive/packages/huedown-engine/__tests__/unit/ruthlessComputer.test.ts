import { describe, expect, it } from 'vitest';
import {
  AIActionType,
  drawCardAction,
  getGameRules,
  type AIAction,
  type Card,
  type GameState,
} from '../../src';
import {
  Blue,
  Green,
  Red,
  Yellow,
  draw2,
  draw3,
  filler,
  num,
  penalty,
  reverse,
  skip,
  table,
  wild,
  wild10,
  wild5,
} from '../helpers/ruthless';

const { computer } = getGameRules('ruthless');
const choose = (state: GameState, playerIndex = 0) =>
  computer.chooseAction(state, playerIndex, () => 0.5);
const draws = { type: AIActionType.DrawCard };
const makes = (move: AIAction['move'], shouldCallHuedown = false) => ({
  type: AIActionType.SpecialMove,
  move,
  shouldCallHuedown,
});

/** The card player 0 plays from this hand, or the whole action if they do something else. */
function plays(hand: Card[], changes: Partial<Parameters<typeof table>[0]> = {}) {
  const action = choose(table({ hands: [hand, filler(6), filler(6)], ...changes }));
  return action.type === AIActionType.PlayCard ? hand[action.cardIndex!] : action;
}

describe('a computer player on a normal turn', () => {
  it('draws if nothing can be played, and repays if they are in debt', () => {
    expect(plays(filler(4))).toEqual(draws);
    expect(plays(filler(4), { data: { debt: [1, 0, 0] } })).toEqual(makes({ kind: 'repay' }));
  });

  it('repays before their debt can stop them from winning', () => {
    const hand = [num(Red, 1), num(Red, 2)];
    expect(plays(hand, { data: { debt: [1, 0, 0] } })).toEqual(makes({ kind: 'repay' }));
    const more = [...hand, num(Red, 3)];
    expect(plays(more, { data: { debt: [1, 0, 0] } })).toBe(more[2]);
  });

  it('plays a colored draw card before other cards, and keeps wild cards', () => {
    const [two, three] = [draw2(Red), draw3(Red)];
    const [s, r, n] = [skip(Red), reverse(Red), num(Red, 8)];
    expect(plays([wild10(), wild5(), wild(), n, r, s, two, three])).toBe(three);
    expect(plays([wild10(), wild5(), wild(), n, r, s])).toBe(s);
    expect(plays([wild10(), wild5(), wild(), n, r])).toBe(r);
    expect(plays([wild10(), wild5(), wild(), n])).toBe(n);
    const w = wild();
    expect(plays([wild10(), wild5(), w])).toBe(w);
  });

  it('uses the biggest draw card against a player with few cards', () => {
    const ten = wild10();
    const hand = [draw3(Red), ten, wild5(), num(Red, 1)];
    expect(plays(hand, { hands: [hand, filler(3), filler(9)] })).toBe(ten);
  });

  it('does so as a ghost too, but not against another ghost', () => {
    const ten = wild10();
    const hand = [num(Red, 1), num(Red, 2), ten];
    expect(plays(hand, { data: { ghosts: [true, false, false] } })).toBe(ten);
    expect(plays(hand, { data: { ghosts: [true, true, false] } })).toBe(hand[1]);
  });

  it('plays a 0 when others are in debt, and avoids it when they are', () => {
    const zero = num(Red, 0);
    const hand = [zero, skip(Red), num(Red, 4), num(Yellow, 9)];
    expect(plays(hand, { data: { debt: [0, 1, 0] } })).toBe(zero);
    expect(plays(hand)).toBe(hand[1]);
    const numbers = [zero, num(Blue, 5), ...filler(3)];
    expect(plays(numbers, { data: { debt: [1, 1, 0] } })).toBe(numbers[1]);
  });

  it('plays a Reverse like a Skip with two players', () => {
    const hand = [reverse(Red), skip(Red), num(Red, 1)];
    expect(plays(hand, { hands: [hand, filler(6)] })).toBe(hand[0]);
  });

  it('chooses the color they have most of, and calls with two cards', () => {
    const state = table({ hands: [[wild(), num(Green, 1)], filler(6)] });
    expect(choose(state)).toEqual({
      type: AIActionType.PlayCard,
      cardIndex: 0,
      chosenColor: Green,
      shouldCallHuedown: true,
    });
  });
});

describe('a computer player after drawing', () => {
  const after = (hand: Card[], drawnCard: Card) => {
    const { state, drawnCard: card } = drawCardAction(
      table({ hands: [hand, filler(6), filler(6)], drawPile: [drawnCard, ...filler(9)] }),
    )!;
    return computer.chooseAfterDraw(state, 0, card, () => 0.5);
  };

  it('plays the card if they can, and passes if not', () => {
    const played = { type: AIActionType.PlayCard, cardIndex: 1, shouldCallHuedown: true };
    expect(after(filler(1), num(Red, 1))).toEqual(played);
    expect(after(filler(1), wild())).toEqual({ ...played, chosenColor: Yellow });
    expect(after(filler(1), num(Blue, 1))).toBeNull();
  });

  it('passes if the card made them a ghost', () => {
    expect(after(filler(14), num(Red, 1))).toBeNull();
  });
});

describe('a computer player facing a penalty', () => {
  const facing = (hand: Card[], total: number, data = {}) =>
    choose(
      table({ hands: [hand, filler(6), filler(6)], data: { penalty: penalty(total), ...data } }),
    );
  const takes = (shield: Card | undefined, debt: number, calls = false) =>
    makes({ kind: 'takePenalty', shieldCardId: shield?.id, debt }, calls);

  it('passes it on with the smallest card that is big enough', () => {
    const hand = [wild10(), draw3(Blue), draw2(Green), num(Red, 9)];
    expect(facing(hand, 2)).toMatchObject({ type: AIActionType.PlayCard, cardIndex: 2 });
    const bigger = { penalty: penalty(5, { size: 3 }) };
    expect(facing(hand, 5, bigger)).toMatchObject({ type: AIActionType.PlayCard, cardIndex: 1 });
  });

  it('shields, borrows and draws the rest', () => {
    const [low, high] = [num(Red, 2), num(Red, 6)];
    expect(facing([low, high, ...filler(3)], 10)).toEqual(takes(high, 1));
    expect(facing(filler(5), 10)).toEqual(takes(undefined, 3));
    expect(facing(filler(5), 10, { debt: [2, 0, 0] })).toEqual(takes(undefined, 1));
    // One card is not worth a token
    expect(facing(filler(5), 4)).toEqual(takes(undefined, 1));
  });

  it('wins with a last card as a Shield, and calls when one card is left', () => {
    const nine = num(Red, 9);
    expect(facing([nine], 5)).toEqual(takes(nine, 0));
    expect(facing([nine, num(Blue, 1)], 5)).toEqual(takes(nine, 0, true));
  });

  it('shields with a 0 only without debt of their own', () => {
    const zero = num(Red, 0);
    expect(facing([zero, ...filler(4)], 2)).toEqual(takes(zero, 1));
    expect(facing([zero, ...filler(4)], 2, { debt: [2, 0, 0] })).toEqual(takes(undefined, 1));
  });

  it('borrows nothing as a ghost', () => {
    expect(facing(filler(5), 9, { ghosts: [true, false, false] })).toEqual(takes(undefined, 0));
  });
});

describe('a computer player who earned a bounty', () => {
  const question = { kind: 'bounty', waitingFor: [1] };
  const discards = (hand: Card[]) => choose(table({ hands: [filler(6), hand], question }), 1);

  it('discards the card they need least, and calls with two cards', () => {
    const low = num(Blue, 1);
    const hand = [wild(), draw2(Red), num(Blue, 9), low, skip(Red)];
    expect(discards(hand)).toEqual(makes({ kind: 'bounty', cardId: low.id }));
    expect(discards([wild(), low])).toEqual(makes({ kind: 'bounty', cardId: low.id }, true));
    const s = skip(Red);
    expect(discards([wild(), s, wild10()])).toEqual(makes({ kind: 'bounty', cardId: s.id }));
  });
});
