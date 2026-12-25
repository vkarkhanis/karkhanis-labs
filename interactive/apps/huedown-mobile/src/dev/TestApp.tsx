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
import { AI_FORGET_CHANCE, useGameStore } from '../store/gameStore';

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

/** Three computer players with two cards each, who always forget to call Huedown. */
function startCatching() {
  const pair = (color: string) =>
    COLORED.filter((card) => card.color === color && card.value !== null).slice(1, 3);
  useGameStore.setState({ aiForgetChance: 1 });
  gameFixtures(useGameStore).setGame({
    opponents: 'ai',
    hands: [COLORED.slice(0, 7), pair('RED'), pair('RED'), pair('RED')].map((hand, player) =>
      hand.map((card) => ({ ...card, id: `${player}-${card.id}` })),
    ),
    drawPile: COLORED.slice(13).map((card) => ({ ...card, id: `draw-${card.id}` })),
  });
}

/** The last round of a long game: the person holds two red cards and needs 20 points to win. */
function startNearlyWon() {
  const hand = (name: string, from: number) =>
    COLORED.slice(from, from + 5).map((card) => ({ ...card, id: `${name}-${card.id}` }));
  const { setGame, currentGame } = gameFixtures(useGameStore);
  setGame({
    opponents: 'ai',
    hands: [COLORED.slice(1, 3), hand('a', 15), hand('b', 28), hand('c', 41)],
    drawPile: COLORED.slice(13).map((card) => ({ ...card, id: `draw-${card.id}` })),
  });
  const game = currentGame();
  const scores = [480, 215, 430, 0];
  useGameStore.setState({
    gameState: {
      ...game,
      roundNumber: 11,
      scores: Object.fromEntries(game.players.map((player, i) => [player.id, scores[i]!])),
    },
  });
}

const SCENES = {
  'Big hand': startBigHand,
  Catch: startCatching,
  'Nearly 500': startNearlyWon,
};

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

type Shown = 'app' | 'cards' | 'game';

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
  const showApp = () => {
    useGameStore.setState({ aiForgetChance: AI_FORGET_CHANCE });
    setView('app');
  };

  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      {view === 'app' && <App />}
      {view === 'cards' && <CardGallery />}
      {view === 'game' && (
        <GameScreen {...({ navigation: { popToTop: showApp } } as GameScreenProps)} />
      )}
      {view !== 'game' && (
        <SafeAreaView pointerEvents="box-none" style={styles.corner}>
          {view === 'cards' ? (
            <CornerButton title="Back to the app" onPress={showApp} />
          ) : (
            <>
              {Object.entries(SCENES).map(([title, start]) => (
                <CornerButton
                  key={title}
                  title={title}
                  onPress={() => {
                    start();
                    setView('game');
                  }}
                />
              ))}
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
  corner: {
    position: 'absolute',
    right: 16,
    left: 16,
    bottom: 16,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    gap: 8,
  },
  button: { backgroundColor: PAPER, borderRadius: 12, padding: 12 },
  buttonText: { color: BOARD_COLORS.feltDark, fontSize: 14, fontWeight: '700' },
});
