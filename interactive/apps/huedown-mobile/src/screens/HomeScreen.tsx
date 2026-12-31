import { ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BOARD_COLORS, CARD_COLORS, INK, PAPER } from '@ki/huedown-theme';
import { CardFan } from '../components/CardFan';
import { GameButton } from '../components/GameButton';
import { Heading } from '../components/Heading';
import type { ScreenProps } from '../navigation/types';
import { cardSizeFor } from '../theme/cardSize';
import { MUTED } from '../theme/colors';
import { RUTHLESS } from '../theme/ruthless';

export function HomeScreen({ navigation }: ScreenProps<'Home'>) {
  const { width, height } = useWindowDimensions();

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} alwaysBounceVertical={false}>
        <View style={styles.top}>
          <Heading fontSize={64}>Huedown</Heading>
          <Text style={styles.studio} maxFontSizeMultiplier={1.5}>
            Karkhanis Interactive
          </Text>
          <View style={styles.games}>
            <GameButton
              title="Huedown Classic"
              color={CARD_COLORS.BLUE}
              onPress={() => navigation.navigate('Setup')}
            />
            <GameButton
              title="Huedown Ruthless"
              color={CARD_COLORS.RED}
              onPress={() => navigation.navigate('Setup', { game: RUTHLESS })}
            />
            <GameButton
              title="Huedown Two-Face"
              color={CARD_COLORS.YELLOW}
              secondColor={CARD_COLORS.GREEN}
              textColor={INK}
            />
            <GameButton
              title="How to play"
              color={PAPER}
              textColor={INK}
              onPress={() => navigation.navigate('HowToPlay')}
            />
          </View>
        </View>
        <CardFan size={cardSizeFor(width, height)} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: BOARD_COLORS.felt },
  content: { flexGrow: 1, paddingBottom: 16 },
  top: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 },
  studio: { color: MUTED, fontSize: 16, marginTop: 4, textAlign: 'center' },
  games: { width: '100%', marginTop: 24, gap: 12 },
});
