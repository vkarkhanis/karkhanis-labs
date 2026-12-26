import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { BOARD_COLORS, CARD_COLORS } from '@ki/huedown-theme';

interface IconProps {
  color: string;
  size?: number;
}

export function Robot({ color, size = 16 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 16 16">
      <Path d="M8,4 V1.5" stroke={color} strokeWidth={1.6} strokeLinecap="round" />
      <Rect x={2} y={4} width={12} height={10} rx={3} fill={color} />
      <Circle cx={5.7} cy={8.6} r={1.4} fill={BOARD_COLORS.feltDark} />
      <Circle cx={10.3} cy={8.6} r={1.4} fill={BOARD_COLORS.feltDark} />
    </Svg>
  );
}

export function Person({ color, size = 16 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 16 16">
      <Circle cx={8} cy={5} r={3.4} fill={color} />
      <Path d="M1.8,15 A6.2,5.6 0 0 1 14.2,15 Z" fill={color} />
    </Svg>
  );
}

export function Trophy({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" testID="trophy">
      <Path
        d="M13,11 H6 V15 A8,8 0 0 0 14,23 M35,11 H42 V15 A8,8 0 0 1 34,23"
        fill="none"
        stroke={CARD_COLORS.YELLOW}
        strokeWidth={3.5}
      />
      <Path d="M12,6 H36 V18 A12,12 0 0 1 12,18 Z" fill={CARD_COLORS.YELLOW} />
      <Rect x={21} y={28} width={6} height={9} fill={CARD_COLORS.YELLOW} />
      <Rect x={13} y={36} width={22} height={6} rx={2} fill={CARD_COLORS.YELLOW} />
    </Svg>
  );
}
