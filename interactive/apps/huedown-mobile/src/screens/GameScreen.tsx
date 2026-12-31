import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  AppState,
  BackHandler,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  GamePhase,
  canDrawOrPass,
  getCurrentPlayerPlayableCards,
  isShield,
  movingPlayers,
  rulesOf,
  type Card,
  type CardColor,
  type Penalty,
} from '@ki/huedown-engine';
import { BOARD_COLORS, CARD_COLORS, INK, PAPER } from '@ki/huedown-theme';
import { RuleBook } from '../components/RuleBook';
import { ColorPicker } from '../components/game/ColorPicker';
import { CountdownButton } from '../components/game/CountdownButton';
import { GameTable } from '../components/game/GameTable';
import { Hand } from '../components/game/Hand';
import { MyMarks } from '../components/game/MyMarks';
import { NewsBubble } from '../components/game/NewsBubble';
import { PenaltyPanel } from '../components/game/PenaltyPanel';
import { RoundOver } from '../components/game/RoundOver';
import { Token } from '../components/game/RuthlessIcon';
import type { ScreenProps } from '../navigation/types';
import { useGameStore } from '../store/gameStore';
import { MUTED } from '../theme/colors';
import { gameSizesFor } from '../theme/gameSizes';
import { cardCount, inAppWords, playerName } from '../theme/names';
import { getRoundResult } from '../theme/roundResult';
import {
  isNearlyGhost,
  marksOf,
  newsFrom,
  planPenalty,
  type News,
  type PenaltyPlan,
} from '../theme/ruthless';

interface PenaltyChoice {
  penalty: Penalty;
  shieldId: string | null;
  tokens: number;
}

/** The person always sits first. The rest are computer players. */
const ME = 0;
const DOUBLE_TAP_MS = 350;
const NOTICE_MS = 2000;
const BIG_NEWS_MS = 4000;

/** A value that goes away by itself after a while. While paused, it stays. */
function useFading<T>(ms: number, paused: boolean) {
  const [value, setValue] = useState<T | null>(null);
  useEffect(() => {
    if (value === null || paused) return;
    const timer = setTimeout(() => setValue(null), ms);
    return () => clearTimeout(timer);
  }, [value, ms, paused]);
  return [value, setValue] as const;
}

/** What the person is told when draw cards are coming. */
function penaltyWarning(cards: number, plan: PenaltyPlan): string {
  const { penalty, shield, blocks, draws, makesGhost, endsRound } = plan;
  if (endsRound) return `${cards} + ${draws} cards make you a ghost, and the round ends!`;
  if (makesGhost) return `${cards} + ${draws} cards make you a ghost!`;
  const shieldName = shield && `Your ${shield.color!.toLowerCase()} ${shield.value}`;
  if (shieldName && blocks === penalty.total) return `${shieldName} blocks all ${blocks}!`;
  if (draws === 0) return 'No cards for you!';
  const coming = `${cardCount(draws)} coming!`;
  return shieldName ? `${shieldName} blocks ${blocks}. ${coming}` : `You have ${cards}. ${coming}`;
}

export function GameScreen({ navigation }: ScreenProps<'Game'>) {
  const { width, height } = useWindowDimensions();
  const store = useGameStore();
  const { gameState: game, resetGame, pauseGame, resumeGame } = store;

  const [rulesOpen, setRulesOpen] = useState(false);
  const [notice, setNotice] = useFading<string>(NOTICE_MS, rulesOpen);
  const [bigNews, setBigNews] = useFading<News>(BIG_NEWS_MS, rulesOpen);
  const lastGame = useRef(game);
  useEffect(() => {
    const before = lastGame.current;
    lastGame.current = game;
    const news = before && game && newsFrom(before, game);
    if (news?.big) setBigNews(news);
    else if (news) setNotice(news.text);
  }, [game, setBigNews, setNotice]);

  /** What the person has chosen for a penalty. It counts only for that penalty. */
  const [choice, setChoice] = useState<PenaltyChoice | null>(null);

  // The game ends when this screen closes, so the table stays in view while it slides away.
  useEffect(() => resetGame, [resetGame]);

  // A phone call or another app must not cost the person cards. The rule book pauses the game too.
  useEffect(() => {
    const listener = AppState.addEventListener('change', (state) =>
      state === 'active' && !rulesOpen ? resumeGame() : pauseGame(),
    );
    return () => listener.remove();
  }, [pauseGame, resumeGame, rulesOpen]);

  const openRules = () => {
    // iOS can't open the book over another sheet that is still sliding in
    if (result || store.colorPickerOpen) return;
    pauseGame();
    setRulesOpen(true);
  };
  const closeRules = () => {
    setRulesOpen(false);
    resumeGame();
  };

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
  const thinker = game.players[movingPlayers(game)[0]!]!;
  const isPlaying = game.phase === GamePhase.Playing;
  const isMyBounty = isPlaying && !!game.question?.waitingFor.includes(ME);
  const myTurn = isPlaying && !game.question && game.currentPlayerIndex === ME;
  const marks = marksOf(game, ME);

  const penalty = myTurn ? planPenalty(game, null, 0)?.penalty : undefined;
  const { shieldId, tokens } =
    choice && choice.penalty === penalty ? choice : { shieldId: null, tokens: 0 };
  const plan = penalty ? planPenalty(game, shieldId, tokens) : null;

  const idsOf = (cards: Card[]) => new Set(cards.map((card) => card.id));
  const shieldIds = idsOf(plan ? me.hand.filter((card) => isShield(game, card)) : []);
  let playable: Card[] = [];
  if (isMyBounty) playable = me.hand;
  else if (myTurn) playable = getCurrentPlayerPlayableCards(game);
  const playableIds = idsOf(playable);
  const canDraw = myTurn && !store.hasDrawn && canDrawOrPass(game);
  const owesOnLastCard = marks.debt > 0 && me.hand.length === 1;
  const forgot = store.catchTargetIndex === null ? null : game.players[store.catchTargetIndex]!;
  const sizes = gameSizesFor(width, height);

  const play = (card: Card) =>
    once(() => {
      const index = me.hand.indexOf(card);
      if (isMyBounty) store.specialMoveAction(ME, { kind: 'bounty', cardId: card.id });
      else if (penalty && shieldIds.has(card.id)) {
        setChoice({ penalty, tokens, shieldId: shieldId === card.id ? null : card.id });
      } else if (rulesOf(game).needsColor(card)) store.openColorPicker(index);
      else store.playCardAction(index);
    });

  const takePenalty = () =>
    once(() => {
      const move = { kind: 'takePenalty', shieldCardId: plan!.shield?.id, debt: plan!.tokens };
      store.specialMoveAction(ME, move);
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
  if (isMyBounty) status = 'Bounty! Tap a card to throw it away';
  else if (notice) status = notice;
  else if (forgot) status = `${playerName(forgot)} didn't call Huedown!`;
  else if (store.message) status = inAppWords(store.message);
  else if (plan) status = penaltyWarning(me.hand.length, plan);
  else if (store.aiThinking) status = `${playerName(thinker)} is thinking…`;
  else if (myTurn && owesOnLastCard) status = 'Repay before your last card';
  else if (canDraw && isNearlyGhost(game, ME)) status = 'Careful! 1 more card makes you a ghost';
  else if (myTurn) status = store.hasDrawn ? 'Play a card or pass' : 'Your turn!';

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.topRow}>
        <TopButton name="Quit" sign="✕" onPress={askToQuit} />
        <TopButton name="Rules" sign="?" onPress={openRules} />
      </View>

      <View style={styles.table}>
        <GameTable
          game={game}
          cardSize={sizes.pile}
          canDraw={canDraw}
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
        {bigNews && <NewsBubble news={bigNews} />}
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

      {plan ? (
        <PenaltyPanel
          plan={plan}
          color={game.currentColor!}
          canPassOn={playableIds.size > 0}
          canShield={shieldIds.size > 0}
          marks={marks}
          onTokens={(count) => setChoice({ penalty: plan.penalty, shieldId, tokens: count })}
          onTake={takePenalty}
        />
      ) : (
        <View style={styles.meRow}>
          <Text
            numberOfLines={1}
            // Keeps the number of cards in view after a long name
            ellipsizeMode="middle"
            maxFontSizeMultiplier={1.3}
            style={[styles.me, myTurn && styles.myTurn]}
          >
            {me.name}: {cardCount(me.hand.length)}
          </Text>
          <MyMarks marks={marks} />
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
          {myTurn && !store.hasDrawn && marks.debt > 0 && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Repay 1 token"
              style={({ pressed }) => [styles.pass, pressed && styles.pressed]}
              onPress={() => once(() => store.specialMoveAction(ME, { kind: 'repay' }))}
            >
              <Text style={styles.passText} maxFontSizeMultiplier={1.3}>
                Repay 1
              </Text>
              <Token size={20} />
            </Pressable>
          )}
        </View>
      )}

      <Hand
        cards={me.hand}
        playableIds={playableIds}
        shieldIds={shieldIds}
        chosenShieldId={shieldId}
        shieldBlocks={plan?.blocks ?? 0}
        active={myTurn || isMyBounty}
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
      <Modal visible={rulesOpen} animationType="slide" onRequestClose={closeRules}>
        <RuleBook game={game.config.game} closeTitle="Back to the game" onClose={closeRules} />
      </Modal>
    </SafeAreaView>
  );
}

interface TopButtonProps {
  name: string;
  sign: string;
  onPress: () => void;
}

function TopButton({ name, sign, onPress }: TopButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={name}
      style={({ pressed }) => [styles.topButton, pressed && styles.pressed]}
      onPress={onPress}
    >
      <Text style={styles.topText} maxFontSizeMultiplier={1.3}>
        {sign} {name}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: BOARD_COLORS.felt },
  topRow: { flexDirection: 'row', justifyContent: 'space-between' },
  topButton: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 16 },
  topText: { color: PAPER, fontSize: 16, fontWeight: '600' },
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 20,
    borderRadius: 12,
    backgroundColor: PAPER,
  },
  passText: { color: INK, fontSize: 17, fontWeight: '700' },
});
