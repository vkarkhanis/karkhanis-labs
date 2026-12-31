import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { PlayDirection, getTopDiscard, type GameState } from '@ki/huedown-engine';
import { CARD_COLORS, INK, PAPER } from '@ki/huedown-theme';
import type { CardSize } from '../../theme/cardSize';
import { MUTED } from '../../theme/colors';
import { cardCount } from '../../theme/names';
import { marksOf, ruthlessIn } from '../../theme/ruthless';
import { CardBack } from '../CardBack';
import { CardFace } from '../CardFace';
import { SEAT_WIDTH, Seat } from './Seat';

interface ArrowProps {
  pointsRight: boolean;
  width?: number;
}

export function Arrow({ pointsRight, width = 72 }: ArrowProps) {
  return (
    <Svg
      width={width}
      height={(width * 16) / 72}
      viewBox="0 0 72 16"
      testID={pointsRight ? 'arrow-right' : 'arrow-left'}
    >
      <Path
        d={pointsRight ? 'M3,8 H66 M59,2 L67,8 L59,14' : 'M69,8 H6 M13,2 L5,8 L13,14'}
        fill="none"
        stroke={MUTED}
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

interface GameTableProps {
  game: GameState;
  cardSize: CardSize;
  canDraw: boolean;
  onDraw: () => void;
}

/**
 * The computer players sit around the two piles, and the person sits at the bottom. Clockwise from
 * the person is up the left side, across the top and down the right side.
 */
export function GameTable({ game, cardSize, canDraw, onDraw }: GameTableProps) {
  const seats = game.players
    .slice(1)
    .map((player, i) => (
      <Seat
        key={player.id}
        player={player}
        seat={i + 1}
        active={game.currentPlayerIndex === i + 1}
        marks={marksOf(game, i + 1)}
      />
    ));
  const perSide = Math.floor(seats.length / 3);
  const left = seats.slice(0, perSide);
  const top = seats.slice(perSide, seats.length - perSide);
  const right = seats.slice(seats.length - perSide);

  const clockwise = game.direction === PlayDirection.Clockwise;
  const topCard = getTopDiscard(game);
  const color = game.currentColor;
  const penalty = ruthlessIn(game)?.penalty;

  return (
    <View style={styles.table}>
      <View testID="seats-top" style={styles.top}>
        {top}
      </View>
      <View style={styles.middle}>
        <View testID="seats-left" style={[styles.side, styles.upwards]}>
          {left}
        </View>
        <View style={styles.center}>
          <View
            accessible
            accessibilityLabel={clockwise ? 'Play goes clockwise' : 'Play goes counter-clockwise'}
          >
            <Arrow pointsRight={clockwise} />
          </View>
          <View style={styles.piles}>
            <Pressable
              testID="draw-pile"
              accessibilityRole="button"
              accessibilityLabel={`Draw pile, ${cardCount(game.deck.drawPile.length)}`}
              accessibilityState={{ disabled: !canDraw }}
              disabled={!canDraw}
              onPress={onDraw}
              style={({ pressed }) => pressed && styles.pressed}
            >
              <View importantForAccessibility="no-hide-descendants">
                <CardBack size={cardSize} />
              </View>
              {canDraw && (
                <View style={[styles.ring, { borderRadius: cardSize.width * 0.12 + 3 }]} />
              )}
            </Pressable>
            {topCard && (
              <View>
                <CardFace card={topCard} size={cardSize} />
                {penalty && (
                  <View
                    testID="penalty"
                    accessible
                    accessibilityLabel={`Penalty: ${cardCount(penalty.total)}`}
                    style={styles.penalty}
                  >
                    <Text style={styles.penaltyText} maxFontSizeMultiplier={1.2}>
                      +{penalty.total}
                    </Text>
                  </View>
                )}
              </View>
            )}
          </View>
          {color && (
            <View
              accessible
              accessibilityLabel={`Match ${color.toLowerCase()}`}
              style={styles.match}
            >
              <Text style={styles.matchText} maxFontSizeMultiplier={1.2}>
                Match
              </Text>
              <View style={[styles.color, { backgroundColor: CARD_COLORS[color] }]}>
                <Text
                  style={[styles.colorText, { color: color === 'YELLOW' ? INK : PAPER }]}
                  maxFontSizeMultiplier={1.2}
                >
                  {color.toLowerCase()}
                </Text>
              </View>
            </View>
          )}
          <Arrow pointsRight={!clockwise} />
        </View>
        <View testID="seats-right" style={styles.side}>
          {right}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  table: { flex: 1, width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 8 },
  top: { flexDirection: 'row', justifyContent: 'space-evenly', paddingHorizontal: 24 },
  middle: { flex: 1, flexDirection: 'row', justifyContent: 'space-between' },
  side: { width: SEAT_WIDTH, justifyContent: 'space-evenly' },
  upwards: { flexDirection: 'column-reverse' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  piles: { flexDirection: 'row', gap: 16 },
  pressed: { transform: [{ scale: 0.95 }] },
  ring: {
    position: 'absolute',
    top: -3,
    right: -3,
    bottom: -3,
    left: -3,
    borderWidth: 2,
    borderColor: PAPER,
  },
  penalty: {
    position: 'absolute',
    top: -12,
    right: -18,
    minWidth: 36,
    alignItems: 'center',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: INK,
    backgroundColor: PAPER,
  },
  penaltyText: { color: INK, fontSize: 17, fontWeight: '700' },
  match: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  matchText: { color: MUTED, fontSize: 15 },
  color: { borderRadius: 10, paddingHorizontal: 10, paddingVertical: 2 },
  colorText: { fontSize: 15, fontWeight: '700', textTransform: 'capitalize' },
});
