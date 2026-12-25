import { useState, type ComponentProps } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  SafeAreaProvider,
  SafeAreaView,
  initialWindowMetrics,
} from 'react-native-safe-area-context';
import { ALL_COLORS, CardType, type Card } from '@ki/huedown-engine';
import { gameFixtures } from '@ki/huedown-store/testing';
import { BOARD_COLORS, PAPER } from '@ki/huedown-theme';
import { App } from '../App';
import { CardBack } from '../components/CardBack';
import { CardFace } from '../components/CardFace';
import { GameScreen } from '../screens/GameScreen';
import { useGameStore } from '../store/gameStore';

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

/** Ten players, and 20 cards in the person's hand. */
function startBigHand() {
  const cards = (count: number, name: string) =>
    COLORED.slice(0, count).map((card) => ({ ...card, id: `${name}-${card.id}` }));
  gameFixtures(useGameStore).setGame({
    opponents: 'ai',
    hands: [
      [...COLORED.slice(9, 27), ...WILDS],
      ...Array.from({ length: 9 }, (_, i) => cards(7, `computer-${i}`)),
    ],
    drawPile: cards(20, 'draw'),
  });
}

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

type Shown = 'app' | 'cards' | 'big hand';

type GameScreenProps = ComponentProps<typeof GameScreen>;

function CornerButton({ title, onPress }: { title: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" style={styles.button} onPress={onPress}>
      <Text style={styles.buttonText}>{title}</Text>
    </Pressable>
  );
}

/** The app with buttons for hard-to-reach screens. index.js uses it only in test builds. */
export function TestApp() {
  const [view, setView] = useState<Shown>('app');
  const showApp = () => setView('app');
  const showBigHand = () => {
    startBigHand();
    setView('big hand');
  };

  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      {view === 'app' && <App />}
      {view === 'cards' && <CardGallery />}
      {view === 'big hand' && (
        <GameScreen {...({ navigation: { popToTop: showApp } } as GameScreenProps)} />
      )}
      {view !== 'big hand' && (
        <SafeAreaView pointerEvents="box-none" style={styles.corner}>
          {view === 'cards' ? (
            <CornerButton title="Back to the app" onPress={showApp} />
          ) : (
            <>
              <CornerButton title="Big hand" onPress={showBigHand} />
              <CornerButton title="All cards" onPress={() => setView('cards')} />
            </>
          )}
        </SafeAreaView>
      )}
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  gallery: { flex: 1, backgroundColor: BOARD_COLORS.felt },
  content: { padding: 16, paddingBottom: 80 },
  title: { color: PAPER, fontSize: 18, fontWeight: '700', marginTop: 16, marginBottom: 12 },
  cards: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  corner: { position: 'absolute', right: 16, bottom: 16, flexDirection: 'row', gap: 12 },
  button: { backgroundColor: PAPER, borderRadius: 12, padding: 14 },
  buttonText: { color: BOARD_COLORS.feltDark, fontSize: 16, fontWeight: '700' },
});
