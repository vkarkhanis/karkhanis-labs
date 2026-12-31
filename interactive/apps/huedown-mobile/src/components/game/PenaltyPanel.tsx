import { Pressable, StyleSheet, Text, View } from 'react-native';
import { DEBT_COVERS } from '@ki/huedown-engine';
import { BOARD_COLORS, CARD_COLORS, PAPER } from '@ki/huedown-theme';
import { cardCount } from '../../theme/names';
import { tokenCount, type Marks, type PenaltyPlan } from '../../theme/ruthless';
import { Ghost, Token } from './RuthlessIcon';

interface PenaltyPanelProps {
  plan: PenaltyPlan;
  /** The color a Shield must have. */
  color: string;
  /** Whether a card in the hand can pass the penalty on. */
  canPassOn: boolean;
  /** Whether a card in the hand can be a Shield. */
  canShield: boolean;
  marks: Marks;
  onTokens: (count: number) => void;
  onTake: () => void;
}

/** The person's choices when draw cards are coming. Shields and draw cards are tapped in the hand. */
export function PenaltyPanel(props: PenaltyPanelProps) {
  const { plan, color, canPassOn, canShield, marks, onTokens, onTake } = props;
  const { penalty, shield, blocks, mostTokens, tokens, draws, makesGhost } = plan;
  const colorName = color.toLowerCase();

  const passOn = canPassOn
    ? 'tap a glowing draw card'
    : `you need ${penalty.size === 10 ? 'a +10' : `+${penalty.size} or bigger`}`;

  let shieldHint = `you need a ${colorName} number`;
  if (shield) shieldHint = `${colorName} ${shield.value} blocks ${blocks}. Tap it again to undo`;
  else if (canShield) shieldHint = `tap a ${colorName} number to block some`;

  let borrow = `1 token covers ${DEBT_COVERS} cards`;
  if (marks.ghost) borrow = "ghosts can't borrow";
  else if (mostTokens === 0 && blocks === penalty.total) borrow = 'no need, you blocked it all';
  else if (mostTokens === 0 && marks.debt > 0) borrow = `you already owe ${tokenCount(marks.debt)}`;
  else if (mostTokens === 0) borrow = 'not with your last card';

  return (
    <View testID="penalty-panel" style={styles.panel}>
      <Choice name="Pass it on" hint={passOn} />
      <Choice name="Shield" hint={shieldHint} />
      <Choice name="Borrow" hint={borrow} />
      <View style={styles.buttons}>
        {mostTokens > 0 && (
          <View style={styles.stepper}>
            <Step
              sign="−"
              label="Borrow 1 less"
              disabled={tokens === 0}
              onPress={() => onTokens(tokens - 1)}
            />
            <View
              accessible
              accessibilityLabel={`Borrow ${tokenCount(tokens)}`}
              style={styles.tokens}
            >
              <Text style={styles.count} maxFontSizeMultiplier={1.2}>
                {tokens}
              </Text>
              <Token size={20} />
            </View>
            <Step
              sign="+"
              label="Borrow 1 more"
              disabled={tokens === mostTokens}
              onPress={() => onTokens(tokens + 1)}
            />
          </View>
        )}
        <Pressable
          testID="take-penalty"
          accessibilityRole="button"
          accessibilityHint={makesGhost ? 'This turns you into a ghost' : undefined}
          style={({ pressed }) => [styles.take, pressed && styles.pressed]}
          onPress={onTake}
        >
          {makesGhost && <Ghost color={PAPER} size={20} />}
          <Text
            style={styles.takeText}
            numberOfLines={1}
            adjustsFontSizeToFit
            maxFontSizeMultiplier={1.3}
          >
            {draws > 0 ? `Draw ${cardCount(draws)}` : 'Draw nothing'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

function Choice({ name, hint }: { name: string; hint: string }) {
  return (
    <Text style={styles.hint} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.3}>
      <Text style={styles.name}>{name}: </Text>
      {hint}
    </Text>
  );
}

interface StepProps {
  sign: string;
  label: string;
  disabled: boolean;
  onPress: () => void;
}

function Step({ sign, label, disabled, onPress }: StepProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      style={({ pressed }) => [styles.step, disabled && styles.disabled, pressed && styles.pressed]}
      onPress={onPress}
    >
      <Text style={styles.sign} maxFontSizeMultiplier={1.2}>
        {sign}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  panel: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
    marginTop: 4,
    paddingHorizontal: 16,
    gap: 3,
  },
  hint: { color: PAPER, fontSize: 14, lineHeight: 19 },
  name: { color: CARD_COLORS.YELLOW, fontWeight: '700' },
  buttons: { flexDirection: 'row', gap: 10, marginTop: 5 },
  stepper: { flexDirection: 'row', alignItems: 'center' },
  step: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: BOARD_COLORS.feltLight,
  },
  sign: { color: PAPER, fontSize: 24, lineHeight: 28, fontWeight: '700' },
  disabled: { opacity: 0.4 },
  pressed: { opacity: 0.7 },
  tokens: {
    width: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  count: { color: PAPER, fontSize: 20, fontWeight: '700' },
  take: {
    flex: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 10,
    borderRadius: 12,
    backgroundColor: CARD_COLORS.RED,
  },
  takeText: { flexShrink: 1, color: PAPER, fontSize: 17, fontWeight: '700' },
});
