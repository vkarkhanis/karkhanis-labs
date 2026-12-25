import { StyleSheet, View } from 'react-native';
import type { CardSize } from '../theme/cardSize';
import { CardBack } from './CardBack';

/** Bottom card first. Offsets are parts of a card's width. */
const PILE = [
  { x: -0.45, y: -0.2, rotate: '-24deg' },
  { x: 0.42, y: -0.3, rotate: '17deg' },
  { x: -0.2, y: 0.25, rotate: '38deg' },
  { x: 0.22, y: 0.15, rotate: '-8deg' },
] as const;

/** Four cards dropped face down in a messy pile. */
export function CardPile({ size }: { size: CardSize }) {
  return (
    <View
      testID="card-pile"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.pile, { height: size.height * 1.6 }]}
    >
      {PILE.map(({ x, y, rotate }) => (
        <CardBack
          key={rotate}
          size={size}
          style={{
            position: 'absolute',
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
