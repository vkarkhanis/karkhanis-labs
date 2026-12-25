import { StyleSheet, Text } from 'react-native';
import { CARD_COLORS } from '@ki/huedown-theme';
import { DISPLAY_FONT } from '../theme/fonts';

/** One line of title text. It shrinks to fit instead of wrapping when the phone uses large text. */
export function Heading({ children, fontSize }: { children: string; fontSize: number }) {
  return (
    <Text
      accessibilityRole="header"
      numberOfLines={1}
      adjustsFontSizeToFit
      maxFontSizeMultiplier={1.3}
      style={[styles.heading, { fontSize }]}
    >
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  heading: { fontFamily: DISPLAY_FONT, color: CARD_COLORS.YELLOW, textAlign: 'center' },
});
