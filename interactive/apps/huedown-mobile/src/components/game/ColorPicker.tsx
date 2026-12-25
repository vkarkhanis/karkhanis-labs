import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ALL_COLORS, type CardColor } from '@ki/huedown-engine';
import { BOARD_COLORS, CARD_COLORS, INK, PAPER } from '@ki/huedown-theme';
import { Button } from '../Button';
import { Heading } from '../Heading';

interface ColorPickerProps {
  visible: boolean;
  onSelect: (color: CardColor) => void;
  onCancel: () => void;
}

/** Slides up after a Wild card is tapped. The card is only played once a color is chosen. */
export function ColorPicker({ visible, onSelect, onCancel }: ColorPickerProps) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onCancel}>
      <View style={styles.screen}>
        <SafeAreaView edges={['bottom']} style={styles.sheet}>
          <Heading fontSize={26}>Choose a color</Heading>
          <View style={styles.colors}>
            {ALL_COLORS.map((color) => (
              <Pressable
                key={color}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.color,
                  { backgroundColor: CARD_COLORS[color] },
                  pressed && styles.pressed,
                ]}
                onPress={() => onSelect(color)}
              >
                <Text
                  style={[styles.name, { color: color === 'YELLOW' ? INK : PAPER }]}
                  maxFontSizeMultiplier={1.5}
                >
                  {color[0] + color.slice(1).toLowerCase()}
                </Text>
              </Pressable>
            ))}
          </View>
          <Button title="Cancel" quiet onPress={onCancel} />
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    padding: 20,
    gap: 16,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    backgroundColor: BOARD_COLORS.feltDark,
  },
  colors: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  color: {
    flexGrow: 1,
    flexBasis: '45%',
    minHeight: 76,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.7 },
  name: { fontSize: 20, fontWeight: '700' },
});
