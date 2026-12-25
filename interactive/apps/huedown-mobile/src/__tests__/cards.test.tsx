import { StyleSheet } from 'react-native';
import { render, screen } from '@testing-library/react-native';
import { CARD_COLORS, HUE_ORDER } from '@ki/huedown-theme';
import { CardFan } from '../components/CardFan';
import { CardPile } from '../components/CardPile';
import { cardSizeFor } from '../theme/cardSize';

const size = { width: 100, height: 150 };
const hidden = { includeHiddenElements: true };
const cardStyles = () =>
  screen.getAllByTestId('plain-card', hidden).map((card) => StyleSheet.flatten(card.props.style));

describe('card decorations', () => {
  it('fans one card of each colour evenly around the middle', async () => {
    await render(<CardFan size={size} />);
    expect(cardStyles().map((s) => s.backgroundColor)).toEqual([...HUE_ORDER]);
    expect(cardStyles().map((s) => s.transform)).toEqual(
      ['-27deg', '-9deg', '9deg', '27deg'].map((rotate) => [{ rotate }]),
    );
  });

  it('piles up one card of each colour', async () => {
    await render(<CardPile size={size} />);
    expect(
      cardStyles()
        .map((s) => s.backgroundColor)
        .sort(),
    ).toEqual(Object.values(CARD_COLORS).sort());
  });

  it.each([
    ['fan', CardFan, 'card-fan'],
    ['pile', CardPile, 'card-pile'],
  ])('hides the %s from screen readers', async (_name, Cards, testID) => {
    await render(<Cards size={size} />);
    expect(screen.queryByTestId(testID)).toBeNull();
    expect(screen.getByTestId(testID, hidden)).toBeOnTheScreen();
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
