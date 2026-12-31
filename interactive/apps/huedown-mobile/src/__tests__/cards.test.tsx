import { StyleSheet } from 'react-native';
import { render, screen } from '@testing-library/react-native';
import { ALL_COLORS, CardType, type Card, type CardColor } from '@ki/huedown-engine';
import { CARD_COLORS, HUE_ORDER, INK } from '@ki/huedown-theme';
import { CardBack } from '../components/CardBack';
import { CardFace } from '../components/CardFace';
import { CardFan } from '../components/CardFan';
import { cardSizeFor } from '../theme/cardSize';

const size = { width: 100, height: 150 };
const hidden = { includeHiddenElements: true };
const makeCard = (type: CardType, color: CardColor | null, value: number | null = null): Card => ({
  id: 'test',
  type,
  color,
  value,
});
const styleOf = (testID: string) =>
  screen.getAllByTestId(testID, hidden).map((card) => StyleSheet.flatten(card.props.style));
/** Native SVG elements get colours as numbers, so read them back as hex. */
const fillsOf = (testID: string) =>
  screen
    .getAllByTestId(testID, hidden)
    .map(({ props }) => `#${(props.fill.payload & 0xffffff).toString(16).padStart(6, '0')}`)
    .map((hex) => hex.toUpperCase());

describe('CardFace', () => {
  const cards: [string, Card, string][] = [
    ...ALL_COLORS.flatMap((color): [string, Card, string][] => [
      ...Array.from({ length: 10 }, (_, value): [string, Card, string] => [
        `${color} ${value}`,
        makeCard(CardType.Number, color, value),
        CARD_COLORS[color],
      ]),
      [`${color} Skip`, makeCard(CardType.Skip, color), CARD_COLORS[color]],
      [`${color} Rev`, makeCard(CardType.Reverse, color), CARD_COLORS[color]],
      [`${color} +2`, makeCard(CardType.DrawTwo, color), CARD_COLORS[color]],
      [`${color} +3`, makeCard(CardType.DrawThree, color), CARD_COLORS[color]],
    ]),
    ['Wild Wild', makeCard(CardType.Wild, null), INK],
    ['Wild +4', makeCard(CardType.WildDrawFour, null), INK],
    ['Wild +5', makeCard(CardType.WildDrawFive, null), INK],
    ['Wild +10', makeCard(CardType.WildDrawTen, null), INK],
  ];

  it.each(cards)('draws %s', async (name, card, background) => {
    await render(<CardFace card={card} size={size} />);
    expect(screen.getByRole('image', { name })).toBeOnTheScreen();
    expect(fillsOf('card-shape')).toEqual([background]);
  });

  it.each([
    ['a drawn sign on Skip', CardType.Skip, 1],
    ['a drawn sign on Reverse', CardType.Reverse, 2],
  ])('puts %s', async (_name, type, paths) => {
    await render(<CardFace card={makeCard(type, ALL_COLORS[0]!)} size={size} />);
    expect(screen.getByTestId('card-sign')).toBeOnTheScreen();
    expect(JSON.stringify(screen.toJSON()).match(/"RNSVGPath"/g)).toHaveLength(paths);
  });

  it.each([
    ['+2', makeCard(CardType.DrawTwo, ALL_COLORS[0]!), 0, 0],
    ['+3', makeCard(CardType.DrawThree, ALL_COLORS[0]!), 1, 0],
    ['+5', makeCard(CardType.WildDrawFive, null), 1, 4],
    ['+10', makeCard(CardType.WildDrawTen, null), 1, 4],
  ])('gives %s the right shape', async (_name, card, bursts, hues) => {
    await render(<CardFace card={card} size={size} />);
    expect(screen.queryAllByTestId('card-burst')).toHaveLength(bursts);
    expect(screen.queryAllByTestId('hue-band')).toHaveLength(hues);
  });

  it('shows all four hues on wild cards only', async () => {
    const { rerender } = await render(
      <CardFace card={makeCard(CardType.Wild, null)} size={size} />,
    );
    expect(fillsOf('hue-band')).toEqual([...HUE_ORDER]);
    await rerender(<CardFace card={makeCard(CardType.Number, ALL_COLORS[0]!, 1)} size={size} />);
    expect(screen.queryByTestId('hue-band')).toBeNull();
  });

  it.each([
    ['a plain card', {}, false, undefined],
    ['a playable card', { playable: true }, true, undefined],
    ['a card on another turn', { disabled: true }, false, 0.5],
  ])('shows %s', async (_name, state, hasRing, opacity) => {
    await render(<CardFace card={makeCard(CardType.Wild, null)} size={size} {...state} />);
    expect(screen.queryAllByTestId('playable-ring')).toHaveLength(hasRing ? 1 : 0);
    expect(styleOf('card-face')[0]!.opacity).toBe(opacity);
  });
});

describe('CardBack', () => {
  it('steps the four hues down from left to right', async () => {
    await render(<CardBack size={size} />);
    expect(screen.getByRole('image', { name: 'Card back' })).toBeOnTheScreen();
    expect(fillsOf('hue-step')).toEqual([...HUE_ORDER]);
    const steps = screen.getAllByTestId('hue-step').map(({ props }) => [props.x, props.y]);
    expect(steps).toEqual([4, 29, 54, 79].map((x, i) => [x, 18 + i * 19.5]));
    expect(fillsOf('card-shape')).toEqual([INK]);
  });
});

describe('card decorations', () => {
  it('fans the Rainbow hand evenly around the middle', async () => {
    await render(<CardFan size={size} />);
    const cards = screen.getAllByTestId('card-face', hidden);
    expect(cards.map((card) => card.props.accessibilityLabel)).toEqual([
      'RED 7',
      'YELLOW Skip',
      'GREEN +2',
      'BLUE 4',
    ]);
    expect(styleOf('card-face').map((s) => s.transform)).toEqual(
      ['-27deg', '-9deg', '9deg', '27deg'].map((rotate) => [{ rotate }]),
    );
  });

  it('hides the fan from screen readers', async () => {
    await render(<CardFan size={size} />);
    expect(screen.queryByTestId('card-fan')).toBeNull();
    expect(screen.getByTestId('card-fan', hidden)).toBeOnTheScreen();
  });
});

describe('cardSizeFor', () => {
  it.each([320, 360, 393, 440, 744, 1024])('keeps the whole fan on a screen %i wide', (width) => {
    const card = cardSizeFor(width, 2000);
    const outerTilt = (27 * Math.PI) / 180;
    const farthestCorner =
      (card.width / 2) * Math.cos(outerTilt) + card.height * 1.5 * Math.sin(outerTilt);
    expect(farthestCorner).toBeLessThan(width / 2);
  });

  it.each([
    ['a small phone, limited by height', 320, 568, 102],
    ['a tall phone, limited by width', 393, 1000, 126],
    ['a tablet, limited by the maximum', 1024, 1366, 220],
  ])('fits %s', (_name, screenWidth, screenHeight, width) => {
    const card = cardSizeFor(screenWidth, screenHeight);
    expect(card.width).toBe(width);
    expect(card.height).toBe(Math.round(width * 1.5));
  });
});
