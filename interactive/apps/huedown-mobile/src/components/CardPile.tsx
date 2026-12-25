import { StyleSheet, View } from 'react-native';
import { CARD_COLORS } from '@ki/huedown-theme';
import type { CardSize } from '../theme/cardSize';
import { PlainCard } from './PlainCard';

/** Bottom card first. Offsets are parts of a card's width. */
const PILE = [
  { color: CARD_COLORS.RED, x: -0.45, y: -0.2, rotate: '-24deg' },
  { color: CARD_COLORS.GREEN, x: 0.42, y: -0.3, rotate: '17deg' },
  { color: CARD_COLORS.BLUE, x: -0.2, y: 0.25, rotate: '38deg' },
  { color: CARD_COLORS.YELLOW, x: 0.22, y: 0.15, rotate: '-8deg' },
] as const;

/** Four cards dropped in a messy pile. */
export function CardPile({ size }: { size: CardSize }) {
  return (
    <View
      testID="card-pile"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.pile, { height: size.height * 1.6 }]}
    >
      {PILE.map(({ color, x, y, rotate }) => (
        <PlainCard
          key={color}
          color={color}
          size={size}
          style={{
            transform: [{ translateX: x * size.width }, { translateY: y * size.width }, { rotate }],
          }}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  pile: { width: '100%', alignItems: 'center', justifyContent: 'center' },
});
