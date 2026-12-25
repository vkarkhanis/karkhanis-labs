import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CARD_COLORS, INK } from '@ki/huedown-theme';
import { DISPLAY_FONT } from '../../theme/fonts';

/** Covers the middle of the table while a person has to call Huedown. */
export function HuedownButton({ onPress }: { onPress: () => void }) {
  return (
    <View pointerEvents="box-none" style={styles.area}>
      <Pressable
        testID="huedown-button"
        accessibilityRole="button"
        accessibilityLabel="Huedown!"
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}
        onPress={onPress}
      >
        <Text style={styles.title} maxFontSizeMultiplier={1.2}>
          Huedown!
        </Text>
        <Text style={styles.hint} maxFontSizeMultiplier={1.2}>
          Tap it before time runs out
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  area: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  button: {
    paddingVertical: 18,
    paddingHorizontal: 28,
    borderRadius: 22,
    borderWidth: 4,
    borderColor: INK,
    backgroundColor: CARD_COLORS.YELLOW,
  },
  pressed: { opacity: 0.7 },
  title: { fontFamily: DISPLAY_FONT, fontSize: 36, color: INK, textAlign: 'center' },
  hint: { fontSize: 14, color: INK, textAlign: 'center' },
});
