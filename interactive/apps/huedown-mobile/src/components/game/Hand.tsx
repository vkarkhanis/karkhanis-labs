import { useCallback, useEffect, useMemo, useRef, type ComponentRef } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { ALL_COLORS, CardType, type Card } from '@ki/huedown-engine';
import { BOARD_COLORS, CARD_COLORS } from '@ki/huedown-theme';
import type { CardSize } from '../../theme/cardSize';
import { handStep } from '../../theme/gameSizes';
import { cardName } from '../../theme/names';
import { CardFace } from '../CardFace';
import { ShieldBadge } from './RuthlessIcon';

const EDGE = 14;
const LIFT = 10;
const TYPES = Object.values(CardType);

/** Cards of one color together, low numbers first, and Wild cards at the end. */
function inOrder(a: Card, b: Card): number {
  const color = (card: Card) => (card.color ? ALL_COLORS.indexOf(card.color) : ALL_COLORS.length);
  return (
    color(a) - color(b) ||
    TYPES.indexOf(a.type) - TYPES.indexOf(b.type) ||
    (a.value ?? 0) - (b.value ?? 0)
  );
}

interface HandCardProps {
  card: Card;
  size: CardSize;
  playable: boolean;
  /** Whether it can be a Shield, and whether it is the one the person chose. */
  shield?: 'possible' | 'chosen';
  /** How many cards the chosen Shield blocks. */
  shieldBlocks: number;
  active: boolean;
  onPlay: () => void;
  onInvalid: () => void;
}

function HandCard(props: HandCardProps) {
  const { card, size, playable, shield, shieldBlocks, active, onPlay, onInvalid } = props;
  const shake = useRef(new Animated.Value(0)).current;

  const canTap = playable || shield !== undefined;
  let hint: string | undefined;
  if (playable) hint = 'You can play this card';
  else if (shield === 'chosen') hint = 'This is your Shield. Tap again to undo';
  else if (shield) hint = 'You can use this card as a Shield';

  const press = () => {
    if (canTap) {
      onPlay();
      return;
    }
    onInvalid();
    Animated.sequence(
      [-6, 6, -4, 4, 0].map((toValue) =>
        Animated.timing(shake, { toValue, duration: 60, useNativeDriver: true }),
      ),
    ).start();
  };

  return (
    <Pressable
      testID={shield ? 'shield-card' : playable ? 'playable-card' : 'hand-card'}
      accessibilityRole="button"
      accessibilityLabel={cardName(card)}
      accessibilityHint={hint}
      accessibilityState={{ disabled: !active, selected: shield === 'chosen' }}
      disabled={!active}
      onPress={press}
    >
      {/* Solid behind the card, so a faded card does not show the one it covers. */}
      <Animated.View
        importantForAccessibility="no-hide-descendants"
        style={{
          backgroundColor: BOARD_COLORS.felt,
          borderRadius: size.width * 0.12,
          transform: [{ translateX: shake }, { translateY: canTap ? -LIFT : 0 }],
        }}
      >
        <CardFace card={card} size={size} playable={canTap} disabled={!canTap} />
        {shield === 'chosen' && (
          <View style={[styles.chosen, { borderRadius: size.width * 0.12 + 2 }]} />
        )}
        {shield && (
          <View style={styles.badge}>
            <ShieldBadge blocks={shield === 'chosen' ? shieldBlocks : undefined} />
          </View>
        )}
      </Animated.View>
    </Pressable>
  );
}

interface HandProps {
  /** In the engine's order. The hand shows them sorted. */
  cards: Card[];
  playableIds: Set<string>;
  /** Cards that can be a Shield now, and the one the person chose. */
  shieldIds: Set<string>;
  chosenShieldId: string | null;
  /** How many cards the chosen Shield blocks. */
  shieldBlocks: number;
  /** Whether it is this player's turn. */
  active: boolean;
  cardSize: CardSize;
  width: number;
  onPlay: (card: Card) => void;
  onInvalid: () => void;
}

/** One row of cards that swipes sideways. It slides to a new card, or to one that can be played. */
export function Hand({
  cards,
  playableIds,
  shieldIds,
  chosenShieldId,
  shieldBlocks,
  active,
  cardSize,
  width,
  onPlay,
  onInvalid,
}: HandProps) {
  const sorted = useMemo(() => [...cards].sort(inOrder), [cards]);
  const step = handStep(cards.length, cardSize.width, width - EDGE * 2);

  const shieldOf = ({ id }: Card) => {
    if (!active || !shieldIds.has(id)) return undefined;
    return id === chosenShieldId ? 'chosen' : 'possible';
  };

  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
  const shownIds = useRef<Set<string> | null>(null);
  const scrollTarget = useRef<number | null>(null);

  const slide = useCallback(() => {
    if (scrollTarget.current === null) return;
    scroller.current?.scrollTo({ x: scrollTarget.current, animated: true });
  }, []);

  useEffect(() => {
    const before = shownIds.current;
    shownIds.current = new Set(sorted.map((card) => card.id));
    let index = before ? sorted.findIndex((card) => !before.has(card.id)) : -1;
    if (index < 0 && active) {
      index = sorted.findIndex((card) => playableIds.has(card.id) || shieldIds.has(card.id));
    }
    scrollTarget.current =
      index < 0 ? null : Math.max(0, EDGE + index * step + cardSize.width / 2 - width / 2);
    slide();
    // Only a new turn or a changed hand moves the row, so it never fights a swipe.
  }, [active, sorted]);

  return (
    <ScrollView
      ref={scroller}
      testID="hand"
      horizontal
      showsHorizontalScrollIndicator={false}
      // A card that was just drawn makes the row wider after the first try to slide to it.
      onContentSizeChange={slide}
      style={styles.row}
      contentContainerStyle={styles.cards}
    >
      {sorted.map((card, i) => (
        <View key={card.id} style={i > 0 && { marginLeft: step - cardSize.width }}>
          <HandCard
            card={card}
            size={cardSize}
            playable={active && playableIds.has(card.id)}
            shield={shieldOf(card)}
            shieldBlocks={shieldBlocks}
            active={active}
            onPlay={() => onPlay(card)}
            onInvalid={onInvalid}
          />
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  chosen: {
    position: 'absolute',
    top: -2,
    right: -2,
    bottom: -2,
    left: -2,
    borderWidth: 4,
    borderColor: CARD_COLORS.YELLOW,
  },
  // At the left, because the next card can cover the right side.
  badge: { position: 'absolute', left: 4, bottom: 5 },
  row: { flexGrow: 0 },
  cards: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: EDGE,
    paddingTop: LIFT + 4,
    paddingBottom: 12,
  },
});
