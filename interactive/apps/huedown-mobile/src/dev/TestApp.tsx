import { useState, type ComponentProps } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  SafeAreaProvider,
  SafeAreaView,
  initialWindowMetrics,
} from 'react-native-safe-area-context';
import { ALL_COLORS, CardType, type Card, type RuthlessData } from '@ki/huedown-engine';
import { gameFixtures } from '@ki/huedown-store/testing';
import { BOARD_COLORS, PAPER } from '@ki/huedown-theme';
import { App } from '../App';
import { CardBack } from '../components/CardBack';
import { CardFace } from '../components/CardFace';
import { GameScreen } from '../screens/GameScreen';
import { AI_FORGET_CHANCE, useGameStore } from '../store/gameStore';
import { RUTHLESS } from '../theme/ruthless';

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

const RUTHLESS_CARDS: Card[] = [
  ...ALL_COLORS.map((color) => ({
    id: `${color}-DRAW_THREE`,
    type: CardType.DrawThree,
    color,
    value: null,
  })),
  wild(CardType.WildDrawFive),
  wild(CardType.WildDrawTen),
];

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

/** Cards by their gallery id, such as "RED-3", with new ids so that a card can be in play twice. */
const named = (owner: string, ...ids: string[]) =>
  ids.map((id, i) => {
    const card = [...COLORED, ...WILDS, ...RUTHLESS_CARDS].find((other) => other.id === id)!;
    return { ...card, id: `${owner}-${i}-${id}` };
  });

const YELLOWS = [
  'YELLOW-1',
  'YELLOW-2',
  'YELLOW-3',
  'YELLOW-4',
  'YELLOW-5',
  'YELLOW-6',
  'YELLOW-7',
];

/** A round of Ruthless with a red card on the pile, and the person to move. */
function startRuthless(mine: string[], others: string[][], data: Partial<RuthlessData> = {}) {
  const hands = [mine, ...others].map((ids, player) => named(String(player), ...ids));
  gameFixtures(useGameStore).setGame({
    game: RUTHLESS,
    opponents: 'ai',
    hands,
    drawPile: COLORED.map((card) => ({ ...card, id: `draw-${card.id}` })),
    state: {
      gameData: {
        debt: hands.map(() => 0),
        ghosts: hands.map(() => false),
        penalty: null,
        hasDrawn: false,
        ...data,
      },
    },
  });
}

/** Ten cards are coming from Computer 3. The person can pass them on, shield, borrow or draw. */
const startPenalty = () =>
  startRuthless(
    ['RED-6', 'RED-9', 'BLUE-2', 'GREEN-SKIP', 'YELLOW-4', 'WILD_DRAW_TEN', 'BLUE-7'],
    [YELLOWS, YELLOWS.slice(0, 4), YELLOWS.slice(0, 5)],
    { penalty: { total: 10, size: 5, playedBy: 3, byGhost: false }, debt: [0, 2, 0, 0] },
  );

/** The fullest table: ten players with every mark, 14 cards in hand and a penalty. */
const startBigPenalty = () =>
  startRuthless(
    [
      ...YELLOWS,
      'RED-0',
      'RED-9',
      'BLUE-2',
      'GREEN-SKIP',
      'BLUE-DRAW_THREE',
      'WILD',
      'WILD_DRAW_TEN',
    ],
    Array.from({ length: 9 }, (_, i) => YELLOWS.slice(0, i === 4 ? 2 : 7)),
    {
      penalty: { total: 25, size: 3, playedBy: 9, byGhost: false },
      debt: [1, 3, 0, 3, 2, 0, 3, 1, 0, 3],
      ghosts: Array.from({ length: 10 }, (_, i) => i === 2 || i === 8),
    },
  );

/** Two players. The person holds 14 cards, so one more makes them a ghost and ends the round. */
const startLastPlayer = () =>
  startRuthless([...YELLOWS, ...YELLOWS], [YELLOWS.slice(0, 5)], { debt: [1, 0] });

/** Four players. The person holds 14 cards, so one more makes them a ghost. */
const startNearlyGhost = () =>
  startRuthless([...YELLOWS, ...YELLOWS], [YELLOWS, YELLOWS, YELLOWS.slice(0, 6)]);

/** Computer 1 has the crown and can't block or borrow, so a +5 earns a bounty. */
const startBounty = () =>
  startRuthless(
    ['WILD_DRAW_FIVE', 'BLUE-2', 'GREEN-8', 'BLUE-9', 'BLUE-4', 'BLUE-5'],
    [YELLOWS.slice(0, 3), YELLOWS, YELLOWS],
    { debt: [0, 3, 0, 0] },
  );

/** The person is a ghost. Computer 1 holds 13 cards, so a +5 brings the person back. */
const startComeback = () =>
  startRuthless(
    ['WILD_DRAW_FIVE', 'BLUE-2', 'GREEN-8'],
    [[...YELLOWS, ...YELLOWS.slice(0, 6)], YELLOWS, YELLOWS],
    { ghosts: [true, false, false, false], debt: [0, 3, 0, 0] },
  );

const SCENES = {
  'Big hand': startBigHand,
  Catch: startCatching,
  'Nearly 500': startNearlyWon,
  Penalty: startPenalty,
  'Big penalty': startBigPenalty,
  'Nearly a ghost': startNearlyGhost,
  'Last player': startLastPlayer,
  Bounty: startBounty,
  Comeback: startComeback,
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
        <Section title="Only in Ruthless">
          {RUTHLESS_CARDS.map((card) => (
            <CardFace key={card.id} card={card} size={SIZE} />
          ))}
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
