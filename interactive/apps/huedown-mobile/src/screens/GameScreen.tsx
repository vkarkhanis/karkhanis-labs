import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  AppState,
  BackHandler,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  GamePhase,
  getCurrentPlayerPlayableCards,
  isWildCard,
  type Card,
  type CardColor,
} from '@ki/huedown-engine';
import { BOARD_COLORS, CARD_COLORS, INK, PAPER } from '@ki/huedown-theme';
import { ColorPicker } from '../components/game/ColorPicker';
import { CountdownButton } from '../components/game/CountdownButton';
import { GameTable } from '../components/game/GameTable';
import { Hand } from '../components/game/Hand';
import { RoundOver } from '../components/game/RoundOver';
import type { ScreenProps } from '../navigation/types';
import { useGameStore } from '../store/gameStore';
import { MUTED } from '../theme/colors';
import { gameSizesFor } from '../theme/gameSizes';
import { cardCount, inAppWords, playerName } from '../theme/names';
import { getRoundResult } from '../theme/roundResult';

/** The person always sits first. The rest are computer players. */
const ME = 0;
const DOUBLE_TAP_MS = 350;
const NOTICE_MS = 2000;

export function GameScreen({ navigation }: ScreenProps<'Game'>) {
  const { width, height } = useWindowDimensions();
  const store = useGameStore();
  const { gameState: game, resetGame, pauseGame, resumeGame } = store;

  const [notice, setNotice] = useState<string | null>(null);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), NOTICE_MS);
    return () => clearTimeout(timer);
  }, [notice]);

  // The game ends when this screen closes, so the table stays in view while it slides away.
  useEffect(() => resetGame, [resetGame]);

  // A phone call or another app must not cost the person cards.
  useEffect(() => {
    const listener = AppState.addEventListener('change', (state) =>
      state === 'active' ? resumeGame() : pauseGame(),
    );
    return () => listener.remove();
  }, [pauseGame, resumeGame]);

  const result = useMemo(() => game && getRoundResult(game), [game]);

  const askToQuit = useCallback(() => {
    Alert.alert('Quit this game?', 'Your scores will be lost.', [
      { text: 'Keep playing', style: 'cancel' },
      { text: 'Quit', style: 'destructive', onPress: () => navigation.popToTop() },
    ]);
    return true;
  }, [navigation]);

  useEffect(() => {
    const back = BackHandler.addEventListener('hardwareBackPress', askToQuit);
    return () => back.remove();
  }, [askToQuit]);

  // The second tap of a double tap can land on whatever moved under the finger, so it is ignored.
  const lastMove = useRef(0);
  const atOnce = (move: () => void) => {
    lastMove.current = Date.now();
    setNotice(null);
    move();
  };
  const once = (move: () => void) => {
    if (Date.now() - lastMove.current >= DOUBLE_TAP_MS) atOnce(move);
  };

  if (!game) return null;

  const me = game.players[ME]!;
  const current = game.players[game.currentPlayerIndex]!;
  const myTurn = game.phase === GamePhase.Playing && game.currentPlayerIndex === ME;
  const playableIds = new Set(
    myTurn ? getCurrentPlayerPlayableCards(game).map((card) => card.id) : [],
  );
  const forgot = store.catchTargetIndex === null ? null : game.players[store.catchTargetIndex]!;
  const sizes = gameSizesFor(width, height);

  const play = (card: Card) =>
    once(() => {
      const index = me.hand.indexOf(card);
      if (isWildCard(card)) store.openColorPicker(index);
      else store.playCardAction(index);
    });

  const chooseColor = (color: CardColor) =>
    once(() => {
      if (store.pendingWildCardIndex !== null) {
        store.playCardAction(store.pendingWildCardIndex, color);
      }
    });

  const nextRound = () => {
    // Scored and dealt in one step, so a second tap finds no finished round to score again.
    store.endRoundAction();
    store.startNewRoundAction();
  };

  let status = '';
  if (notice) status = notice;
  else if (forgot) status = `${playerName(forgot)} didn't call Huedown!`;
  else if (store.message) status = inAppWords(store.message);
  else if (store.aiThinking) status = `${playerName(current)} is thinking…`;
  else if (myTurn) status = store.hasDrawn ? 'Play a card or pass' : 'Your turn!';

  return (
    <SafeAreaView style={styles.screen}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Quit"
        style={({ pressed }) => [styles.quit, pressed && styles.pressed]}
        onPress={askToQuit}
      >
        <Text style={styles.quitText} maxFontSizeMultiplier={1.3}>
          ✕ Quit
        </Text>
      </Pressable>

      <View style={styles.table}>
        <GameTable
          game={game}
          cardSize={sizes.pile}
          canDraw={myTurn && !store.hasDrawn}
          onDraw={() => once(store.drawCard)}
        />
        {store.huedownTimerDeadline !== null && (
          <CountdownButton
            testID="huedown-button"
            title="Huedown!"
            hint="Tap it in time"
            label="Huedown!"
            deadline={store.huedownTimerDeadline}
            pausedAt={store.pausedAt}
            onPress={() => atOnce(store.pressHuedownButton)}
          />
        )}
        {forgot && (
          <CountdownButton
            testID="catch-button"
            title="Catch!"
            hint={`${playerName(forgot)} forgot`}
            label={`Catch ${playerName(forgot)}`}
            deadline={store.catchDeadline!}
            pausedAt={store.pausedAt}
            onPress={() => atOnce(store.catchAction)}
          />
        )}
      </View>

      <Text
        testID="status"
        accessibilityLiveRegion="polite"
        numberOfLines={1}
        adjustsFontSizeToFit
        maxFontSizeMultiplier={1.3}
        style={styles.status}
      >
        {status}
      </Text>

      <View style={styles.meRow}>
        <Text
          numberOfLines={1}
          maxFontSizeMultiplier={1.3}
          style={[styles.me, myTurn && styles.myTurn]}
        >
          {me.name}: {cardCount(me.hand.length)}
        </Text>
        {myTurn && store.hasDrawn && (
          <Pressable
            accessibilityRole="button"
            style={({ pressed }) => [styles.pass, pressed && styles.pressed]}
            onPress={() => once(store.passAction)}
          >
            <Text style={styles.passText} maxFontSizeMultiplier={1.3}>
              Pass
            </Text>
          </Pressable>
        )}
      </View>

      <Hand
        cards={me.hand}
        playableIds={playableIds}
        active={myTurn}
        cardSize={sizes.hand}
        width={width}
        onPlay={play}
        onInvalid={() => setNotice("You can't play that card")}
      />

      <ColorPicker
        visible={store.colorPickerOpen}
        onSelect={chooseColor}
        onCancel={() => once(store.closeColorPicker)}
      />
      <RoundOver
        result={result}
        onNextRound={() => once(nextRound)}
        onQuit={askToQuit}
        onPlayAgain={() => once(() => store.startGame(game.config))}
        onHome={() => navigation.popToTop()}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: BOARD_COLORS.felt },
  quit: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center', paddingHorizontal: 16 },
  quitText: { color: PAPER, fontSize: 16, fontWeight: '600' },
  pressed: { opacity: 0.7 },
  table: { flex: 1 },
  status: {
    minHeight: 24,
    paddingHorizontal: 16,
    color: CARD_COLORS.YELLOW,
    fontSize: 17,
    fontWeight: '700',
    textAlign: 'center',
  },
  meRow: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    paddingHorizontal: 16,
  },
  me: {
    flexShrink: 1,
    color: MUTED,
    fontSize: 15,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  myTurn: { color: CARD_COLORS.YELLOW, borderColor: CARD_COLORS.YELLOW },
  pass: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 24,
    borderRadius: 12,
    backgroundColor: PAPER,
  },
  passText: { color: INK, fontSize: 17, fontWeight: '700' },
});
