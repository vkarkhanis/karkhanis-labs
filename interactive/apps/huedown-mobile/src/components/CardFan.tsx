import { StyleSheet, View } from 'react-native';
import { HUE_ORDER } from '@ki/huedown-theme';
import type { CardSize } from '../theme/cardSize';
import { PlainCard } from './PlainCard';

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
      {HUE_ORDER.map((color, i) => (
        <PlainCard
          key={color}
          color={color}
          size={size}
          style={{
            bottom: size.height * CORNER_DROP,
            transformOrigin: ['50%', '150%', 0],
            transform: [
              { rotate: `${(i - (HUE_ORDER.length - 1) / 2) * DEGREES_BETWEEN_CARDS}deg` },
            ],
          }}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  fan: { width: '100%', alignItems: 'center' },
});
