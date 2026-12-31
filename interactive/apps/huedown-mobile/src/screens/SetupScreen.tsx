import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GameMode } from '@ki/huedown-engine';
import { BOARD_COLORS, CARD_COLORS, HUE_ORDER, INK, PAPER } from '@ki/huedown-theme';
import { Button } from '../components/Button';
import { Heading } from '../components/Heading';
import type { ScreenProps } from '../navigation/types';
import { useGameStore } from '../store/gameStore';
import { MUTED } from '../theme/colors';
import { DISPLAY_FONT } from '../theme/fonts';
import { RUTHLESS } from '../theme/ruthless';

const DEFAULT_NAME = 'Player 1';
/** Rows of number cards. */
const COMPUTER_COUNTS = [
  [1, 2, 3],
  [4, 5, 6],
  [7, 8, 9],
];

export function SetupScreen({ navigation, route }: ScreenProps<'Setup'>) {
  const game = route.params?.game;
  const startGame = useGameStore((store) => store.startGame);
  const [name, setName] = useState(DEFAULT_NAME);
  const [computers, setComputers] = useState(3);

  const start = () => {
    startGame({
      game,
      mode: GameMode.SinglePlayer,
      playerNames: [name.trim() || DEFAULT_NAME],
      aiPlayerCount: computers,
    });
    // Leaving the game then goes Home, not back here
    navigation.replace('Game');
  };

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
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Heading fontSize={36}>{game === RUTHLESS ? 'Huedown Ruthless' : 'New Game'}</Heading>
        <Text style={styles.label} maxFontSizeMultiplier={1.5}>
          Your name
        </Text>
        <TextInput
          accessibilityLabel="Your name"
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholder={DEFAULT_NAME}
          placeholderTextColor={MUTED}
          maxLength={20}
          maxFontSizeMultiplier={1.5}
          selectTextOnFocus
          autoCorrect={false}
          autoComplete="off"
          importantForAutofill="no"
          returnKeyType="done"
        />
        <Text style={styles.label} maxFontSizeMultiplier={1.5}>
          Computer players
        </Text>
        <View accessibilityRole="radiogroup" style={styles.numbers}>
          {COMPUTER_COUNTS.map((row) => (
            <View key={row[0]} style={styles.row}>
              {row.map((count) => {
                const color = HUE_ORDER[(count - 1) % HUE_ORDER.length]!;
                const selected = count === computers;
                return (
                  <Pressable
                    key={count}
                    accessibilityRole="radio"
                    accessibilityLabel={`${count} computer ${count === 1 ? 'player' : 'players'}`}
                    accessibilityState={{ checked: selected }}
                    style={[styles.card, { backgroundColor: color }, selected && styles.selected]}
                    onPress={() => setComputers(count)}
                  >
                    <Text
                      style={[styles.number, { color: color === CARD_COLORS.YELLOW ? INK : PAPER }]}
                      maxFontSizeMultiplier={1.3}
                    >
                      {count}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>
        <Button title="Start Game" onPress={start} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: BOARD_COLORS.felt },
  back: { alignSelf: 'flex-start', minHeight: 48, justifyContent: 'center', paddingHorizontal: 20 },
  backPressed: { opacity: 0.6 },
  backText: { color: PAPER, fontSize: 18, fontWeight: '600' },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  label: { color: MUTED, fontSize: 16, marginTop: 16, marginBottom: 6 },
  input: {
    color: PAPER,
    fontSize: 18,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: BOARD_COLORS.feltLight,
  },
  numbers: { gap: 10, marginBottom: 24 },
  row: { flexDirection: 'row', gap: 10 },
  card: {
    flex: 1,
    height: 68,
    borderRadius: 12,
    borderWidth: 4,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0.6,
  },
  selected: { opacity: 1, borderColor: PAPER },
  number: { fontFamily: DISPLAY_FONT, fontSize: 28 },
});
