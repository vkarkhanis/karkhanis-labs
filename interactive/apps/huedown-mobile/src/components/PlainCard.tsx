import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { PAPER } from '@ki/huedown-theme';
import type { CardSize } from '../theme/cardSize';

interface PlainCardProps {
  color: string;
  size: CardSize;
  style?: StyleProp<ViewStyle>;
}

/** A blank coloured card for decoration. */
export function PlainCard({ color, size, style }: PlainCardProps) {
  return (
    <View
      testID="plain-card"
      style={[
        styles.card,
        size,
        { backgroundColor: color, borderRadius: size.width * 0.12, borderWidth: size.width * 0.04 },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  card: { position: 'absolute', borderColor: PAPER },
});
