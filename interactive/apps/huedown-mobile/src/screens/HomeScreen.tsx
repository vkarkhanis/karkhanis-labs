import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BOARD_COLORS } from '@ki/huedown-theme';
import { Button } from '../components/Button';
import { CardFan } from '../components/CardFan';
import { Heading } from '../components/Heading';
import type { ScreenProps } from '../navigation/types';
import { cardSizeFor } from '../theme/cardSize';
import { MUTED } from '../theme/colors';

export function HomeScreen({ navigation }: ScreenProps<'Home'>) {
  const { width, height } = useWindowDimensions();

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.top}>
        <Heading fontSize={64}>Huedown</Heading>
        <Text style={styles.studio} maxFontSizeMultiplier={1.5}>
          Karkhanis Interactive
        </Text>
        <View style={styles.button}>
          <Button title="New Game" onPress={() => navigation.navigate('Setup')} />
        </View>
      </View>
      <CardFan size={cardSizeFor(width, height)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: BOARD_COLORS.felt, paddingBottom: 16 },
  top: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 },
  studio: { color: MUTED, fontSize: 16, marginTop: 4, textAlign: 'center' },
  button: { width: '100%', marginTop: 40 },
});
