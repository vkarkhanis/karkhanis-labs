import Svg, { Circle, Path } from 'react-native-svg';
import { BOARD_COLORS, CARD_COLORS, INK, PAPER } from '@ki/huedown-theme';

export function Ghost({ color, size = 16 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 16 16" testID="ghost">
      <Path d="M2,15 V7 A6,6 0 0 1 14,7 V15 L12,13 L10,15 L8,13 L6,15 L4,13 Z" fill={color} />
      <Circle cx={6} cy={7} r={1.4} fill={BOARD_COLORS.feltDark} />
      <Circle cx={10} cy={7} r={1.4} fill={BOARD_COLORS.feltDark} />
    </Svg>
  );
}

export function Crown({ size = 22 }: { size?: number }) {
  return (
    <Svg width={size} height={(size * 16) / 22} viewBox="0 0 22 16" testID="crown">
      <Path
        d="M2,14.5 V3 L7,7.5 L11,1.5 L15,7.5 L20,3 V14.5 Z"
        fill={CARD_COLORS.YELLOW}
        stroke={INK}
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** One debt token: a red coin with a minus. */
export function Token({ size = 14 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 14 14" testID="token">
      <Circle cx={7} cy={7} r={6} fill={CARD_COLORS.RED} stroke={PAPER} strokeWidth={1.5} />
      <Path d="M4,7 H10" stroke={PAPER} strokeWidth={2} />
    </Svg>
  );
}

/** A shield, with a tick once it is chosen. */
export function ShieldBadge({ chosen, size = 22 }: { chosen: boolean; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 22 22" testID="shield-badge">
      <Path
        d="M11,1.5 L19.5,4.5 V10.5 C19.5,15.5 15.5,19 11,20.5 C6.5,19 2.5,15.5 2.5,10.5 V4.5 Z"
        fill={chosen ? CARD_COLORS.YELLOW : PAPER}
        stroke={INK}
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
      {chosen && (
        <Path
          d="M6.8,11 L10,14 L15.2,8"
          fill="none"
          stroke={INK}
          strokeWidth={2.4}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </Svg>
  );
}
