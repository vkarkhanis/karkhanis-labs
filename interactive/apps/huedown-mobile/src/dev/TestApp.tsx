import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  SafeAreaProvider,
  SafeAreaView,
  initialWindowMetrics,
} from 'react-native-safe-area-context';
import { ALL_COLORS, CardType, type Card } from '@ki/huedown-engine';
import { BOARD_COLORS, PAPER } from '@ki/huedown-theme';
import { App } from '../App';
import { CardBack } from '../components/CardBack';
import { CardFace } from '../components/CardFace';

const SIZE = { width: 64, height: 96 };
const ACTIONS = [CardType.Skip, CardType.Reverse, CardType.DrawTwo];

const wild = (type: CardType): Card => ({ id: type, type, color: null, value: null });
const WILDS = [wild(CardType.Wild), wild(CardType.WildDrawFour)];

const COLORED: Card[] = ALL_COLORS.flatMap((color) => [
  ...Array.from({ length: 10 }, (_, value) => ({
    id: `${color}-${value}`,
    type: CardType.Number,
    color,
    value,
  })),
  ...ACTIONS.map((type) => ({ id: `${color}-${type}`, type, color, value: null })),
]);

const SAMPLES = [...COLORED.slice(9, 13), ...WILDS];

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <>
      <Text style={styles.title}>{title}</Text>
      <View style={styles.cards}>{children}</View>
    </>
  );
}

function CardGallery() {
  return (
    <SafeAreaView style={styles.gallery}>
      <ScrollView contentContainerStyle={styles.content}>
        <Section title="Wild cards and the back">
          {WILDS.map((card) => (
            <CardFace key={card.id} card={card} size={SIZE} />
          ))}
          <CardBack size={SIZE} />
        </Section>
        <Section title="Cards you can play">
          {SAMPLES.map((card) => (
            <CardFace key={card.id} card={card} size={SIZE} playable />
          ))}
        </Section>
        <Section title="Not your turn">
          {SAMPLES.map((card) => (
            <CardFace key={card.id} card={card} size={SIZE} disabled />
          ))}
        </Section>
        <Section title="Every colored card">
          {COLORED.map((card) => (
            <CardFace key={card.id} card={card} size={SIZE} />
          ))}
        </Section>
      </ScrollView>
    </SafeAreaView>
  );
}

/** The app with a button that shows every card. index.js uses it only in test builds. */
export function TestApp() {
  const [showCards, setShowCards] = useState(false);

  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      {showCards ? <CardGallery /> : <App />}
      <SafeAreaView pointerEvents="box-none" style={styles.corner}>
        <Pressable
          accessibilityRole="button"
          style={styles.button}
          onPress={() => setShowCards(!showCards)}
        >
          <Text style={styles.buttonText}>{showCards ? 'Back to the app' : 'All cards'}</Text>
        </Pressable>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  gallery: { flex: 1, backgroundColor: BOARD_COLORS.felt },
  content: { padding: 16, paddingBottom: 80 },
  title: { color: PAPER, fontSize: 18, fontWeight: '700', marginTop: 16, marginBottom: 12 },
  cards: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  corner: { position: 'absolute', right: 16, bottom: 16 },
  button: { backgroundColor: PAPER, borderRadius: 12, padding: 14 },
  buttonText: { color: BOARD_COLORS.feltDark, fontSize: 16, fontWeight: '700' },
});
