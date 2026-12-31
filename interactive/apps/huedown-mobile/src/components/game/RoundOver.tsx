import { useRef, type ComponentRef } from 'react';
import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BOARD_COLORS, CARD_COLORS, PAPER } from '@ki/huedown-theme';
import { points, type RoundResult } from '../../theme/roundResult';
import { Button } from '../Button';
import { Heading } from '../Heading';
import { Podium } from './Podium';
import { RaceBars } from './RaceBars';

interface RoundOverProps {
  /** Null while the round is still going. */
  result: RoundResult | null;
  onNextRound: () => void;
  onQuit: () => void;
  onPlayAgain: () => void;
  onHome: () => void;
}

/** The scores after a round. When somebody has won the whole game, the podium too. */
export function RoundOver({ result, onNextRound, onQuit, onPlayAgain, onHome }: RoundOverProps) {
  return (
    <Modal
      visible={result !== null}
      transparent
      animationType="fade"
      onRequestClose={result?.isGameOver ? onHome : onQuit}
    >
      {result?.isGameOver && (
        <Box
          title={result.winner.isAI ? `${result.winner.name} wins the game!` : 'You win the game!'}
          message={`${points(result.winner.total)} in ${result.round} ${result.round === 1 ? 'round' : 'rounds'}`}
          reason={result.reason}
          next={['Play again', onPlayAgain]}
          leave={['Home', onHome]}
        >
          <Podium standings={result.standings} />
          <RaceBars {...result} />
        </Box>
      )}
      {result && !result.isGameOver && (
        <Box
          title={result.winner.isAI ? `${result.winner.name} won` : 'You won!'}
          message={`Round ${result.round}. ${result.winner.isAI ? 'They' : 'You'} get ${points(result.winner.gained)}`}
          reason={result.reason}
          next={['Next round', onNextRound]}
          leave={['Quit', onQuit]}
        >
          <RaceBars {...result} />
        </Box>
      )}
    </Modal>
  );
}

interface BoxProps {
  title: string;
  message: string;
  reason: string | null;
  /** The two buttons, which stay in view while the scores scroll. */
  next: [title: string, onPress: () => void];
  leave: [title: string, onPress: () => void];
  children: React.ReactNode;
}

function Box({ title, message, reason, next, leave, children }: BoxProps) {
  const scores = useRef<ComponentRef<typeof ScrollView>>(null);
  const { top, bottom } = useSafeAreaInsets();
  return (
    <View style={[styles.screen, { paddingTop: top + 16, paddingBottom: bottom + 16 }]}>
      <View style={styles.box}>
        <Heading fontSize={32}>{title}</Heading>
        <Text style={styles.message} maxFontSizeMultiplier={1.4}>
          {message}
        </Text>
        {reason && (
          <Text testID="reason" style={styles.reason} maxFontSizeMultiplier={1.4}>
            {reason}
          </Text>
        )}
        {/* The scroll bar shows that there are more players than fit. */}
        <ScrollView
          ref={scores}
          testID="scores"
          style={styles.scores}
          contentContainerStyle={styles.scoresContent}
          indicatorStyle="white"
          persistentScrollbar
          onContentSizeChange={() => scores.current?.flashScrollIndicators()}
        >
          {children}
        </ScrollView>
        <View style={styles.buttons}>
          <View style={styles.next}>
            <Button title={next[0]} onPress={next[1]} />
          </View>
          <View style={styles.leave}>
            <Button title={leave[0]} quiet onPress={leave[1]} />
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    backgroundColor: 'rgba(21, 17, 43, 0.75)',
  },
  box: {
    width: '100%',
    maxWidth: 420,
    flexShrink: 1,
    padding: 20,
    gap: 10,
    borderRadius: 24,
    backgroundColor: BOARD_COLORS.feltLight,
  },
  message: { color: PAPER, fontSize: 16, textAlign: 'center' },
  reason: { color: CARD_COLORS.YELLOW, fontSize: 16, fontWeight: '700', textAlign: 'center' },
  // Takes only the room its rows need, and scrolls when there is less.
  scores: { flexGrow: 0, flexShrink: 1, marginBottom: 6, marginRight: -14 },
  // Keeps the scroll bar beside the numbers instead of on top of them.
  scoresContent: { paddingRight: 14 },
  buttons: { flexDirection: 'row', gap: 10 },
  next: { flex: 2 },
  leave: { flex: 1 },
});
