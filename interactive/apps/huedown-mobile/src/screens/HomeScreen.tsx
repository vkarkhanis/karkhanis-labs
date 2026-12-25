import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BOARD_COLORS, CARD_COLORS } from '@ki/huedown-theme';
import { CardFan } from '../components/CardFan';
import { Heading } from '../components/Heading';
import type { ScreenProps } from '../navigation/types';
import { cardSizeFor } from '../theme/cardSize';

export function HomeScreen({ navigation }: ScreenProps<'Home'>) {
  const { width, height } = useWindowDimensions();

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.top}>
        <Heading fontSize={64}>Huedown</Heading>
        <Text style={styles.studio} maxFontSizeMultiplier={1.5}>
          Karkhanis Interactive
        </Text>
        <Pressable
          accessibilityRole="button"
          style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
          onPress={() => navigation.navigate('Setup')}
        >
          <Text style={styles.buttonText} maxFontSizeMultiplier={1.5}>
            New Game
          </Text>
        </Pressable>
      </View>
      <CardFan size={cardSizeFor(width, height)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: BOARD_COLORS.felt, paddingBottom: 16 },
  top: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 },
  studio: { color: '#CFC9EA', fontSize: 16, marginTop: 4, textAlign: 'center' },
  button: {
    width: '100%',
    maxWidth: 360,
    marginTop: 40,
    paddingVertical: 16,
    borderRadius: 16,
    backgroundColor: CARD_COLORS.RED,
  },
  buttonPressed: { opacity: 0.8, transform: [{ scale: 0.97 }] },
  buttonText: { color: '#FFFFFF', fontSize: 20, fontWeight: '700', textAlign: 'center' },
});
