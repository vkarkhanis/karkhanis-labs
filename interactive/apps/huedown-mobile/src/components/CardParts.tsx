import { Rect, Text } from 'react-native-svg';
import type { TextProps } from 'react-native-svg';
import { INK, PAPER } from '@ki/huedown-theme';
import { DISPLAY_FONT } from '../theme/fonts';

/** Cards are drawn 100 wide and 150 high, then scaled to the size on screen. */
export const VIEW_BOX = '0 0 100 150';

/** Moves text down by this part of its size to center it: half the height of the font's small x. */
const TO_MIDDLE = 0.2635;

interface CardTextProps extends Omit<TextProps, 'children'> {
  children: string;
  y: number;
  fontSize: number;
  /** Puts the middle of the letters at y, instead of the line they stand on. */
  centered?: boolean;
}

/** Text in the title font, as bold as on web. The font has one weight, so a thin line thickens it. */
export function CardText({ children, y, fontSize, centered, ...props }: CardTextProps) {
  return (
    <Text
      stroke={props.fill}
      strokeWidth={fontSize / 24}
      strokeLinejoin="round"
      {...props}
      y={centered ? y + fontSize * TO_MIDDLE : y}
      fontSize={fontSize}
      fontFamily={DISPLAY_FONT}
      textAnchor={centered ? 'middle' : 'start'}
    >
      {children}
    </Text>
  );
}

/** The card's shape and its thin light edge. */
export function CardShape({ fill = INK }: { fill?: string }) {
  return (
    <Rect
      testID="card-shape"
      x={1}
      y={1}
      width={98}
      height={148}
      rx={12}
      fill={fill}
      stroke={PAPER}
      strokeOpacity={0.35}
      strokeWidth={2}
    />
  );
}
