import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import type { Player } from '@ki/huedown-engine';
import { BOARD_COLORS, CARD_COLORS, PAPER } from '@ki/huedown-theme';
import { DISPLAY_FONT } from '../../theme/fonts';
import { cardCount, playerName } from '../../theme/names';

export const SEAT_WIDTH = 54;

function Robot({ color }: { color: string }) {
  return (
    <Svg width={16} height={16} viewBox="0 0 16 16">
      <Path d="M8,4 V1.5" stroke={color} strokeWidth={1.6} strokeLinecap="round" />
      <Rect x={2} y={4} width={12} height={10} rx={3} fill={color} />
      <Circle cx={5.7} cy={8.6} r={1.4} fill={BOARD_COLORS.feltDark} />
      <Circle cx={10.3} cy={8.6} r={1.4} fill={BOARD_COLORS.feltDark} />
    </Svg>
  );
}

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
