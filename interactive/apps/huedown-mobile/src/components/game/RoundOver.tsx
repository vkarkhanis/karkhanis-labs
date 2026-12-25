import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BOARD_COLORS, PAPER } from '@ki/huedown-theme';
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
          buttons={
            <>
              <Button title="Play again" onPress={onPlayAgain} />
              <Button title="Home" quiet onPress={onHome} />
            </>
          }
        >
          <Podium standings={result.standings} />
          <RaceBars {...result} />
        </Box>
      )}
      {result && !result.isGameOver && (
        <Box
          title={result.winner.isAI ? `${result.winner.name} won` : 'You won!'}
          message={`Round ${result.round}. ${result.winner.isAI ? 'They' : 'You'} get ${points(result.winner.gained)}`}
          buttons={
            <>
              <Button title="Next round" onPress={onNextRound} />
              <Button title="Quit" quiet onPress={onQuit} />
            </>
          }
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
  /** They stay in view while the scores scroll. */
  buttons: React.ReactNode;
  children: React.ReactNode;
}

function Box({ title, message, buttons, children }: BoxProps) {
  const { top, bottom } = useSafeAreaInsets();
  return (
    <View style={[styles.screen, { paddingTop: top + 16, paddingBottom: bottom + 16 }]}>
      <View style={styles.box}>
        <Heading fontSize={32}>{title}</Heading>
        <Text style={styles.message} maxFontSizeMultiplier={1.4}>
          {message}
        </Text>
        <ScrollView testID="scores" style={styles.scores}>
          {children}
        </ScrollView>
        {buttons}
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
  // Takes only the room its rows need, and scrolls when there is less.
  scores: { flexGrow: 0, flexShrink: 1, marginBottom: 6 },
});
