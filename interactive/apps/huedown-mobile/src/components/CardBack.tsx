import { View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Rect } from 'react-native-svg';
import { HUE_ORDER, PAPER } from '@ki/huedown-theme';
import type { CardSize } from '../theme/cardSize';
import { CardShape, CardText, VIEW_BOX } from './CardParts';

/** The back of a card. Keep it the same as CardBack in the web app. */
export function CardBack({ size, style }: { size: CardSize; style?: StyleProp<ViewStyle> }) {
  return (
    <View
      testID="card-back"
      accessible
      accessibilityRole="image"
      accessibilityLabel="Card back"
      style={[size, style]}
    >
      <Svg width="100%" height="100%" viewBox={VIEW_BOX}>
        <CardShape />
        {/* Hues stepping down from left to right */}
        {HUE_ORDER.map((hue, i) => (
          <Rect
            key={hue}
            testID="hue-step"
            x={i * 25 + 4}
            y={18 + i * 19.5}
            width={17}
            height={35.1}
            rx={4}
            fill={hue}
          />
        ))}
        <CardText x={50} y={124.5} fontSize={16} centered fill={PAPER}>
          Huedown
        </CardText>
      </Svg>
    </View>
  );
}
