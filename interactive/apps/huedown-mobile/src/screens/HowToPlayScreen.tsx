import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BOARD_COLORS, CARD_COLORS } from '@ki/huedown-theme';
import { BackButton } from '../components/BackButton';
import { GameButton } from '../components/GameButton';
import { Heading } from '../components/Heading';
import type { ScreenProps } from '../navigation/types';
import { RUTHLESS } from '../theme/ruthless';

/** The choice between the rule books. */
export function HowToPlayScreen({ navigation }: ScreenProps<'HowToPlay'>) {
  return (
    <SafeAreaView style={styles.screen}>
      <BackButton onPress={() => navigation.popToTop()} />
      <ScrollView contentContainerStyle={styles.content} alwaysBounceVertical={false}>
        <Heading fontSize={36}>How to play</Heading>
        <View style={styles.books}>
          <GameButton
            title="Classic rules"
            color={CARD_COLORS.BLUE}
            onPress={() => navigation.navigate('Rules')}
          />
          <GameButton
            title="Ruthless rules"
            color={CARD_COLORS.RED}
            onPress={() => navigation.navigate('Rules', { game: RUTHLESS })}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: BOARD_COLORS.felt },
  content: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 24, paddingBottom: 48 },
  books: { marginTop: 24, gap: 12 },
});
