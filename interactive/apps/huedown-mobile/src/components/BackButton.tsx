import { Pressable, StyleSheet, Text } from 'react-native';
import { PAPER } from '@ki/huedown-theme';

interface BackButtonProps {
  title?: string;
  onPress: () => void;
}

/** Sits in the top left corner of a screen. */
export function BackButton({ title = 'Back', onPress }: BackButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      style={({ pressed }) => [styles.back, pressed && styles.pressed]}
      onPress={onPress}
    >
      <Text style={styles.text} maxFontSizeMultiplier={1.5}>
        ‹ {title}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  back: { alignSelf: 'flex-start', minHeight: 48, justifyContent: 'center', paddingHorizontal: 20 },
  pressed: { opacity: 0.6 },
  text: { color: PAPER, fontSize: 18, fontWeight: '600' },
});
