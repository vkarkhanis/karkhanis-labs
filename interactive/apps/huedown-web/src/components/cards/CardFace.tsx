import type { Card } from '@ki/huedown-engine';
import { CARD_COLORS, HUE_ORDER, INK, PAPER } from '../../theme/palette';

const COLOR_MAP: Record<string, string> = CARD_COLORS;

function getCardSymbol(card: Card): string {
  switch (card.type) {
    case 'NUMBER':
      return String(card.value ?? '');
    case 'SKIP':
      return '\u{1F6AB}';
    case 'REVERSE':
      return '\u{1F504}';
    case 'DRAW_TWO':
      return '+2';
    case 'WILD':
      return 'W';
    case 'WILD_DRAW_FOUR':
      return '+4';
    default:
      return '?';
  }
}

function getCardLabel(card: Card): string {
  switch (card.type) {
    case 'NUMBER':
      return String(card.value ?? '');
    case 'SKIP':
      return 'Skip';
    case 'REVERSE':
      return 'Rev';
    case 'DRAW_TWO':
      return '+2';
    case 'WILD':
      return 'Wild';
    case 'WILD_DRAW_FOUR':
      return '+4';
    default:
      return '';
  }
}

interface CardFaceProps {
  card: Card;
  width?: number;
  height?: number;
  className?: string;
  onClick?: () => void;
  playable?: boolean;
  disabled?: boolean;
}

export function CardFace({
  card,
  width = 100,
  height = 150,
  className = '',
  onClick,
  playable = false,
  disabled = false,
}: CardFaceProps) {
  const isWild = card.type === 'WILD' || card.type === 'WILD_DRAW_FOUR';
  const bgColor = isWild ? INK : (COLOR_MAP[card.color ?? ''] ?? '#666');
  const textColor = card.color === 'YELLOW' ? INK : PAPER;
  const symbol = getCardSymbol(card);
  const label = getCardLabel(card);

  const centerX = width / 2;
  const centerY = height / 2;
  const diamond = width * 0.52;
  const diamondLeft = centerX - diamond / 2;
  const diamondTop = centerY - diamond / 2;
  const tilt = `rotate(45, ${centerX}, ${centerY})`;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className={`
        ${className}
        ${playable && !disabled ? 'cursor-pointer hover:-translate-y-2 transition-transform duration-200' : ''}
        ${playable ? 'ring-2 ring-white/50 rounded-xl' : ''}
        ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
      `}
      onClick={!disabled ? onClick : undefined}
      role={onClick ? 'button' : undefined}
      aria-label={`${card.color ?? 'Wild'} ${label}`}
    >
      <rect
        x="1"
        y="1"
        width={width - 2}
        height={height - 2}
        rx={width * 0.12}
        fill={bgColor}
        stroke={PAPER}
        strokeOpacity="0.35"
        strokeWidth="2"
      />

      {/* Center diamond */}
      <rect
        x={diamondLeft}
        y={diamondTop}
        width={diamond}
        height={diamond}
        rx={width * 0.08}
        fill={PAPER}
        transform={tilt}
      />

      {/* Wild cards show all four hues stepping down across the diamond */}
      {isWild &&
        HUE_ORDER.map((hue, i) => (
          <rect
            key={hue}
            x={centerX - width * 0.2}
            y={centerY - width * 0.2 + i * width * 0.1}
            width={width * 0.4}
            height={width * 0.1}
            fill={hue}
          />
        ))}

      {/* Center symbol */}
      <text
        x={centerX}
        y={centerY + width * 0.02}
        textAnchor="middle"
        dominantBaseline="middle"
        fill={INK}
        stroke={isWild ? PAPER : 'none'}
        strokeWidth={isWild ? width * 0.05 : 0}
        paintOrder="stroke"
        fontSize={width * 0.32}
        fontFamily="'Fredoka One', cursive"
        fontWeight="bold"
      >
        {symbol}
      </text>

      {/* Corner labels: top left, and the same turned upside down at bottom right */}
      {[0, 180].map((angle) => (
        <text
          key={angle}
          x={width * 0.1}
          y={width * 0.22}
          fill={textColor}
          fontSize={width * 0.16}
          fontFamily="'Fredoka One', cursive"
          fontWeight="bold"
          transform={`rotate(${angle}, ${centerX}, ${centerY})`}
        >
          {label}
        </text>
      ))}
    </svg>
  );
}
