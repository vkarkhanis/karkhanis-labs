import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BOARD_COLORS, PAPER } from '@ki/huedown-theme';
import { CardPile } from '../components/CardPile';
import { Heading } from '../components/Heading';
import type { ScreenProps } from '../navigation/types';
import { cardSizeFor } from '../theme/cardSize';

/** Stands in for the game setup until KI-19 builds it. */
export function SetupScreen({ navigation }: ScreenProps<'Setup'>) {
  const { width, height } = useWindowDimensions();

  return (
    <SafeAreaView style={styles.screen}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Back"
        style={({ pressed }) => [styles.back, pressed && styles.backPressed]}
        onPress={() => navigation.popToTop()}
      >
        <Text style={styles.backText} maxFontSizeMultiplier={1.5}>
          ‹ Back
        </Text>
      </Pressable>
      <View style={styles.content}>
        <CardPile size={cardSizeFor(width, height)} />
        <Heading fontSize={40}>Still shuffling…</Heading>
        <Text style={styles.message} maxFontSizeMultiplier={1.5}>
          The game will be ready to play here soon.
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: BOARD_COLORS.felt },
  back: { alignSelf: 'flex-start', minHeight: 48, justifyContent: 'center', paddingHorizontal: 20 },
  backPressed: { opacity: 0.6 },
  backText: { color: PAPER, fontSize: 18, fontWeight: '600' },
  content: { flex: 1, justifyContent: 'center', paddingHorizontal: 24, paddingBottom: 48 },
  message: { color: PAPER, fontSize: 18, lineHeight: 26, marginTop: 8, textAlign: 'center' },
});
