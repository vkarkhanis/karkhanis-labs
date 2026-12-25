import { StyleSheet, Text, View } from 'react-native';
import { BOARD_COLORS, CARD_COLORS, PAPER } from '@ki/huedown-theme';
import { points, type RoundResult } from '../../theme/roundResult';

const COMPUTER_BAR = '#8E83CF';

/** How much of the track this many points fill. */
const share = (count: number, target: number) =>
  `${Math.min(100, (count / target) * 100)}%` as const;

/** Everyone's points as a race to the winning score. The light end of a bar is new this round. */
export function RaceBars({ standings, target }: Pick<RoundResult, 'standings' | 'target'>) {
  return (
    <View style={styles.bars}>
      {standings.map(({ id, name, isAI, gained, total }) => {
        const color = isAI ? PAPER : CARD_COLORS.YELLOW;
        return (
          <View
            key={id}
            testID="race-bar"
            accessible
            accessibilityLabel={`${name}, ${points(total)}${gained ? `, ${gained} from this round` : ''}`}
          >
            <View style={styles.row}>
              <Text style={[styles.name, { color }]} numberOfLines={1} maxFontSizeMultiplier={1.4}>
                {name}
              </Text>
              {gained > 0 && (
                <Text style={styles.gained} maxFontSizeMultiplier={1.4}>
                  +{gained}
                </Text>
              )}
              <Text style={[styles.total, { color }]} maxFontSizeMultiplier={1.4}>
                {total}
              </Text>
            </View>
            <View style={styles.track}>
              <View style={[styles.fill, { width: share(total, target), backgroundColor: PAPER }]}>
                <View
                  testID="race-bar-before"
                  style={{
                    width: total ? share(total - gained, total) : '0%',
                    height: '100%',
                    backgroundColor: isAI ? COMPUTER_BAR : CARD_COLORS.YELLOW,
                  }}
                />
              </View>
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bars: { gap: 8 },
  row: { flexDirection: 'row', alignItems: 'baseline', gap: 8, marginBottom: 3 },
  name: { flex: 1, fontSize: 15, fontWeight: '600' },
  gained: { color: CARD_COLORS.YELLOW, fontSize: 14, fontWeight: '700' },
  total: { minWidth: 32, fontSize: 16, fontWeight: '700', textAlign: 'right' },
  track: {
    height: 12,
    borderRadius: 6,
    overflow: 'hidden',
    backgroundColor: BOARD_COLORS.feltDark,
  },
  fill: { height: '100%', borderRadius: 6, overflow: 'hidden' },
});
