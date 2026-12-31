import { StyleSheet, Text, View } from 'react-native';
import type { Player } from '@ki/huedown-engine';
import { BOARD_COLORS, CARD_COLORS, PAPER } from '@ki/huedown-theme';
import { MUTED } from '../../theme/colors';
import { DISPLAY_FONT } from '../../theme/fonts';
import { cardCount, playerName } from '../../theme/names';
import { marksInWords, type Marks } from '../../theme/ruthless';
import { Robot } from './PlayerIcon';
import { Crown, Ghost, Token } from './RuthlessIcon';

export const SEAT_WIDTH = 54;

interface SeatProps {
  player: Player;
  seat: number;
  active: boolean;
  marks: Marks;
}

/** A computer player at the table: how many cards they hold, their number and their marks. */
export function Seat({ player, seat, active, marks }: SeatProps) {
  const color = active ? CARD_COLORS.YELLOW : PAPER;
  const Icon = marks.ghost ? Ghost : Robot;
  const label = [
    playerName(player),
    cardCount(player.hand.length),
    ...marksInWords(marks),
    ...(active ? ['playing now'] : []),
  ];

  return (
    <View
      testID="seat"
      accessible
      accessibilityLabel={label.join(', ')}
      style={[styles.seat, marks.ghost && styles.ghost, active && styles.active]}
    >
      <Text style={[styles.count, { color }]} maxFontSizeMultiplier={1.2}>
        {player.hand.length}
      </Text>
      <View style={styles.name}>
        <Icon color={color} />
        <Text style={[styles.number, { color }]} maxFontSizeMultiplier={1.2}>
          {seat}
        </Text>
      </View>
      {marks.crown && (
        <View style={styles.crown}>
          <Crown />
        </View>
      )}
      {marks.debt > 0 && (
        <View style={styles.tokens}>
          {Array.from({ length: marks.debt }, (_, i) => (
            <Token key={i} />
          ))}
        </View>
      )}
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
  ghost: { borderColor: MUTED, borderStyle: 'dashed', backgroundColor: BOARD_COLORS.feltDark },
  crown: { position: 'absolute', top: -11 },
  tokens: { position: 'absolute', bottom: -12, flexDirection: 'row', gap: 1 },
  count: { fontFamily: DISPLAY_FONT, fontSize: 19, lineHeight: 23 },
  name: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  number: { fontSize: 13, fontWeight: '700' },
});
