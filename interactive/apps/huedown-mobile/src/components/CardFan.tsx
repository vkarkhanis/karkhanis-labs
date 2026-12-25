import { StyleSheet, View } from 'react-native';
import { CardColor, CardType, type Card } from '@ki/huedown-engine';
import type { CardSize } from '../theme/cardSize';
import { CardFace } from './CardFace';

/** One card of each colour, from left to right. */
const HAND: Card[] = [
  { id: 'red-7', type: CardType.Number, color: CardColor.Red, value: 7 },
  { id: 'yellow-skip', type: CardType.Skip, color: CardColor.Yellow, value: null },
  { id: 'green-draw2', type: CardType.DrawTwo, color: CardColor.Green, value: null },
  { id: 'blue-4', type: CardType.Number, color: CardColor.Blue, value: 4 },
];

const DEGREES_BETWEEN_CARDS = 18;
/** The outer cards' corners swing this far below the middle ones, as a part of a card's height. */
const CORNER_DROP = 0.21;

/** Four cards spread out like a hand, turning around a point below them. */
export function CardFan({ size }: { size: CardSize }) {
  return (
    <View
      testID="card-fan"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.fan, { height: size.height * (1.05 + CORNER_DROP) }]}
    >
      {HAND.map((card, i) => (
        <CardFace
          key={card.id}
          card={card}
          size={size}
          style={{
            position: 'absolute',
            bottom: size.height * CORNER_DROP,
            transformOrigin: ['50%', '150%', 0],
            transform: [{ rotate: `${(i - (HAND.length - 1) / 2) * DEGREES_BETWEEN_CARDS}deg` }],
          }}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  fan: { width: '100%', alignItems: 'center' },
});
