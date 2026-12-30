import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { ClipPath, Defs, G, Path, Rect } from 'react-native-svg';
import type { Card } from '@ki/huedown-engine';
import { HUE_ORDER, INK, PAPER, SIGN_STROKE, getCardDesign } from '@ki/huedown-theme';
import type { CardSize } from '../theme/cardSize';
import { cardName } from '../theme/names';
import { CardShape, CardText, VIEW_BOX } from './CardParts';

interface CardFaceProps {
  card: Card;
  size: CardSize;
  /** Puts a ring around a card that can be played now. */
  playable?: boolean;
  /** Fades a card while it is not the player's turn. */
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

const BURST_BAND = 25;

/**
 * The front of a card. Keep it the same as CardFace in the web app, which has no bursts because it has
 * no Ruthless.
 */
export function CardFace({ card, size, playable, disabled, style }: CardFaceProps) {
  const { background, labelColor, label, symbol, isWild, burst } = getCardDesign(card);

  const symbolSize = burst ? 36 : 32;

  return (
    <View
      testID="card-face"
      accessible
      accessibilityRole="image"
      accessibilityLabel={cardName(card)}
      style={[size, disabled && styles.disabled, style]}
    >
      <Svg width="100%" height="100%" viewBox={VIEW_BOX}>
        <CardShape fill={background} />
        {burst ? (
          <G testID="card-burst" transform="translate(50 75)">
            <Path d={burst} fill={PAPER} />
            {isWild && (
              <>
                <Defs>
                  <ClipPath id="burst">
                    <Path d={burst} />
                  </ClipPath>
                </Defs>
                <G clipPath="url(#burst)">
                  {HUE_ORDER.map((hue, i) => (
                    <Rect
                      key={hue}
                      testID="hue-band"
                      x={-50}
                      y={(i - 2) * BURST_BAND}
                      width={100}
                      height={BURST_BAND}
                      fill={hue}
                    />
                  ))}
                </G>
              </>
            )}
          </G>
        ) : (
          <Rect
            x={24}
            y={49}
            width={52}
            height={52}
            rx={8}
            fill={PAPER}
            transform="rotate(45 50 75)"
          />
        )}
        {isWild &&
          !burst &&
          HUE_ORDER.map((hue, i) => (
            <Rect
              key={hue}
              testID="hue-band"
              x={30}
              y={55 + i * 10}
              width={40}
              height={10}
              fill={hue}
            />
          ))}

        {typeof symbol === 'string' ? (
          <>
            {isWild && (
              <CardText x={50} y={77} fontSize={symbolSize} centered fill={PAPER} strokeWidth={5}>
                {symbol}
              </CardText>
            )}
            <CardText x={50} y={77} fontSize={symbolSize} centered fill={INK}>
              {symbol}
            </CardText>
          </>
        ) : (
          <G testID="card-sign" transform="translate(50 75)">
            <Path d={symbol.lines} fill="none" stroke={INK} strokeWidth={SIGN_STROKE} />
            {symbol.solid && <Path d={symbol.solid} fill={INK} />}
          </G>
        )}

        {/* The same label in two corners, upside down in the second */}
        {[0, 180].map((angle) => (
          <G key={angle} transform={`rotate(${angle} 50 75)`}>
            <CardText x={10} y={22} fontSize={16} fill={labelColor}>
              {label}
            </CardText>
          </G>
        ))}
      </Svg>
      {playable && (
        <View
          testID="playable-ring"
          style={[styles.ring, { borderRadius: size.width * 0.12 + 2 }]}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  disabled: { opacity: 0.5 },
  ring: {
    position: 'absolute',
    top: -2,
    right: -2,
    bottom: -2,
    left: -2,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.5)',
  },
});
