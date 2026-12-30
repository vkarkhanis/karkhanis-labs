import { StyleSheet, Text, View } from 'react-native';
import { BOARD_COLORS, CARD_COLORS, PAPER } from '@ki/huedown-theme';
import type { News } from '../../theme/ruthless';
import { Ghost } from './RuthlessIcon';

/** Big news in the middle of the table, such as a new ghost. Taps go through to the table. */
export function NewsBubble({ news }: { news: News }) {
  return (
    <View pointerEvents="none" style={styles.area}>
      <View testID="big-news" accessible accessibilityLiveRegion="polite" style={styles.bubble}>
        <Ghost color={PAPER} size={40} />
        <Text style={styles.text} maxFontSizeMultiplier={1.3}>
          {news.text}
        </Text>
        {news.detail && (
          <Text style={styles.detail} maxFontSizeMultiplier={1.3}>
            {news.detail}
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  area: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  bubble: {
    maxWidth: 260,
    alignItems: 'center',
    gap: 6,
    padding: 16,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: CARD_COLORS.YELLOW,
    backgroundColor: BOARD_COLORS.feltDark,
  },
  text: { color: CARD_COLORS.YELLOW, fontSize: 18, fontWeight: '700', textAlign: 'center' },
  detail: { color: PAPER, fontSize: 15, textAlign: 'center' },
});
