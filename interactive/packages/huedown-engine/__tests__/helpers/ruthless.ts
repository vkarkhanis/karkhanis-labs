import {
  CardColor,
  CardType,
  GameMode,
  PlayDirection,
  createGame,
  ruthlessData,
  type Card,
  type GameState,
  type RuthlessData,
} from '../../src';

let made = 0;
const card = (type: CardType, color: CardColor | null, value: number | null = null): Card => ({
  id: `${type}-${++made}`,
  type,
  color,
  value,
});

export const { Red, Blue, Green, Yellow } = CardColor;
export const num = (color: CardColor, value: number) => card(CardType.Number, color, value);
export const skip = (color: CardColor) => card(CardType.Skip, color);
export const reverse = (color: CardColor) => card(CardType.Reverse, color);
export const draw2 = (color: CardColor) => card(CardType.DrawTwo, color);
export const draw3 = (color: CardColor) => card(CardType.DrawThree, color);
export const wild = () => card(CardType.Wild, null);
export const wild5 = () => card(CardType.WildDrawFive, null);
export const wild10 = () => card(CardType.WildDrawTen, null);
/** A hand of yellow 1s, which can't be played on the red 5 or used as a Shield against red. */
export const filler = (count: number) => Array.from({ length: count }, () => num(Yellow, 1));

export interface TestTable extends Partial<Omit<GameState, 'gameData'>> {
  /** One hand per player. Player 0 is to move unless `currentPlayerIndex` says otherwise */
  hands: Card[][];
  data?: Partial<RuthlessData>;
  drawPile?: Card[];
}

/** A Ruthless round with a red 5 on top of the discard pile and a long draw pile. */
export function table({ hands, data, drawPile = filler(60), ...changes }: TestTable): GameState {
  const state = createGame({
    game: 'ruthless',
    mode: GameMode.LocalMultiplayer,
    playerNames: hands.map((_, i) => `Player ${i + 1}`),
    aiPlayerCount: 0,
    seed: 1,
  });
  return {
    ...state,
    currentPlayerIndex: 0,
    direction: PlayDirection.Clockwise,
    currentColor: Red,
    players: state.players.map((p, i) => ({ ...p, hand: hands[i]! })),
    deck: { drawPile, discardPile: [num(Red, 5)] },
    gameData: { ...ruthlessData(state), ...data },
    ...changes,
  };
}

/** A penalty from player 1, who is not a ghost unless `changes` says so. */
export const penalty = (total: number, changes = {}) => ({
  total,
  size: 2,
  playedBy: 1,
  byGhost: false,
  ...changes,
});

export const handSizes = (state: GameState) => state.players.map((p) => p.hand.length);
export const cardCount = ({ players, deck }: GameState) =>
  deck.drawPile.length +
  deck.discardPile.length +
  players.reduce((sum, p) => sum + p.hand.length, 0);
