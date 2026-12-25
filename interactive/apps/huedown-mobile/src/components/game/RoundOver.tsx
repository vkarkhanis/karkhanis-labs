import { Modal, StyleSheet, Text, View } from 'react-native';
import type { Player } from '@ki/huedown-engine';
import { BOARD_COLORS, PAPER } from '@ki/huedown-theme';
import { playerName } from '../../theme/names';
import { Button } from '../Button';
import { Heading } from '../Heading';

interface RoundOverProps {
  /** Null while the round is still going. */
  winner: Player | null;
  onPlayAgain: () => void;
  onHome: () => void;
}

/** Says who won the round. KI-20 adds the scores. */
export function RoundOver({ winner, onPlayAgain, onHome }: RoundOverProps) {
  return (
    <Modal visible={winner !== null} transparent animationType="fade" onRequestClose={onHome}>
      {winner && (
        <View style={styles.screen}>
          <View style={styles.box}>
            <Heading fontSize={34}>
              {winner.isAI ? `${playerName(winner)} won` : 'You won!'}
            </Heading>
            <Text style={styles.message} maxFontSizeMultiplier={1.5}>
              {winner.isAI ? 'They played all their cards first.' : 'You played all your cards.'}
            </Text>
            <Button title="Play again" onPress={onPlayAgain} />
            <Button title="Home" quiet onPress={onHome} />
          </View>
        </View>
      )}
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: 'rgba(21, 17, 43, 0.75)',
  },
  box: {
    width: '100%',
    maxWidth: 400,
    padding: 24,
    gap: 12,
    borderRadius: 24,
    backgroundColor: BOARD_COLORS.feltLight,
  },
  message: { color: PAPER, fontSize: 17, textAlign: 'center', marginBottom: 8 },
});
