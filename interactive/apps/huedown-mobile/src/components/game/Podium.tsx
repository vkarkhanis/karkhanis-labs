import { StyleSheet, Text, View } from 'react-native';
import { CARD_COLORS, INK, PAPER } from '@ki/huedown-theme';
import { MUTED } from '../../theme/colors';
import { DISPLAY_FONT } from '../../theme/fonts';
import { points, type Standing } from '../../theme/roundResult';
import { Person, Robot, Trophy } from './PlayerIcon';

const STEPS = [
  { height: 104, color: CARD_COLORS.YELLOW },
  { height: 72, color: '#B8AFE6' },
  { height: 48, color: '#8E83CF' },
];

/** The best three players with points: second on the left, the winner in the middle, then third. */
export function Podium({ standings }: { standings: Standing[] }) {
  const [first, second, third] = standings.filter((player) => player.total > 0);

  return (
    <View style={styles.podium}>
      {[second, first, third].map((player) => {
        if (!player) return null;
        const { id, name, isAI, total, place } = player;
        const step = STEPS[place - 1]!;
        const color = place === 1 ? CARD_COLORS.YELLOW : PAPER;
        const Icon = isAI ? Robot : Person;
        return (
          <View
            key={id}
            testID="podium-place"
            accessible
            accessibilityLabel={`Place ${place}: ${name}, ${points(total)}`}
            style={styles.column}
          >
            {place === 1 && <Trophy size={44} />}
            <Icon color={color} size={24} />
            <Text style={[styles.name, { color }]} numberOfLines={2} maxFontSizeMultiplier={1.2}>
              {name}
            </Text>
            <Text style={styles.total} maxFontSizeMultiplier={1.2}>
              {total}
            </Text>
            <View style={[styles.step, { height: step.height, backgroundColor: step.color }]}>
              <Text style={styles.place} maxFontSizeMultiplier={1.2}>
                {place}
              </Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  podium: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 12,
    marginBottom: 20,
  },
  column: { flex: 1, maxWidth: 110, alignItems: 'center' },
  name: { marginTop: 6, fontSize: 14, lineHeight: 18, fontWeight: '700', textAlign: 'center' },
  total: { marginTop: 2, marginBottom: 10, color: MUTED, fontSize: 14 },
  step: {
    alignSelf: 'stretch',
    alignItems: 'center',
    paddingTop: 8,
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
  },
  place: { fontFamily: DISPLAY_FONT, fontSize: 28, lineHeight: 34, color: INK },
});
