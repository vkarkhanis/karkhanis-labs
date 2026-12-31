import { StyleSheet, View } from 'react-native';
import { PAPER } from '@ki/huedown-theme';
import { marksInWords, type Marks } from '../../theme/ruthless';
import { Crown, Ghost, Token } from './RuthlessIcon';

/** The person's own crown, ghost and debt tokens, beside their name. */
export function MyMarks({ marks }: { marks: Marks }) {
  const words = marksInWords(marks);
  if (words.length === 0) return null;
  return (
    <View accessible accessibilityLabel={`You: ${words.join(', ')}`} style={styles.marks}>
      {marks.crown && <Crown size={26} />}
      {marks.ghost && <Ghost color={PAPER} size={24} />}
      {Array.from({ length: marks.debt }, (_, i) => (
        <Token key={i} size={18} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  marks: { flexDirection: 'row', alignItems: 'center', gap: 2 },
});
