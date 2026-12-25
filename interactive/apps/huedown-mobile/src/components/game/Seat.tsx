import { StyleSheet, Text, View } from 'react-native';
import type { Player } from '@ki/huedown-engine';
import { BOARD_COLORS, CARD_COLORS, PAPER } from '@ki/huedown-theme';
import { DISPLAY_FONT } from '../../theme/fonts';
import { cardCount, playerName } from '../../theme/names';
import { Robot } from './PlayerIcon';

export const SEAT_WIDTH = 54;

/** A computer player at the table: how many cards they hold, and their number. */
export function Seat({ player, seat, active }: { player: Player; seat: number; active: boolean }) {
  const color = active ? CARD_COLORS.YELLOW : PAPER;
  const name = playerName(player);

  return (
    <View
      testID="seat"
      accessible
      accessibilityLabel={`${name}, ${cardCount(player.hand.length)}${active ? ', playing now' : ''}`}
      style={[styles.seat, active && styles.active]}
    >
      <Text style={[styles.count, { color }]} maxFontSizeMultiplier={1.2}>
        {player.hand.length}
      </Text>
      <View style={styles.name}>
        <Robot color={color} />
        <Text style={[styles.number, { color }]} maxFontSizeMultiplier={1.2}>
          {seat}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  seat: {
    width: SEAT_WIDTH,
    alignItems: 'center',
    paddingVertical: 3,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: 'transparent',
    backgroundColor: BOARD_COLORS.feltLight,
  },
  active: { borderColor: CARD_COLORS.YELLOW, backgroundColor: BOARD_COLORS.feltDark },
  count: { fontFamily: DISPLAY_FONT, fontSize: 19, lineHeight: 23 },
  name: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  number: { fontSize: 13, fontWeight: '700' },
});
