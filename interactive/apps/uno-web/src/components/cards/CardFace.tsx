import type { Card } from '@ki/uno-engine';

const COLOR_MAP: Record<string, string> = {
  RED: '#ED1C24',
  YELLOW: '#FFDE00',
  GREEN: '#00A651',
  BLUE: '#0072BC',
};

const TEXT_COLOR_MAP: Record<string, string> = {
  RED: '#FFFFFF',
  YELLOW: '#1A1A1A',
  GREEN: '#FFFFFF',
  BLUE: '#FFFFFF',
};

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
  const bgColor = isWild ? '#1A1A1A' : COLOR_MAP[card.color ?? ''] ?? '#666';
  const textColor = isWild ? '#FFFFFF' : TEXT_COLOR_MAP[card.color ?? ''] ?? '#FFFFFF';
  const symbol = getCardSymbol(card);
  const label = getCardLabel(card);

  const rx = width * 0.08;
  const centerX = width / 2;
  const centerY = height / 2;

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
      {/* Card border */}
      <rect
        x="1"
        y="1"
        width={width - 2}
        height={height - 2}
        rx={rx}
        fill="white"
        stroke="#ccc"
        strokeWidth="1"
      />

      {/* Card color fill */}
      <rect
        x="6"
        y="6"
        width={width - 12}
        height={height - 12}
        rx={rx - 2}
        fill={bgColor}
      />

      {/* Center oval */}
      <ellipse
        cx={centerX}
        cy={centerY}
        rx={width * 0.35}
        ry={height * 0.3}
        fill="white"
        opacity="0.9"
        transform={`rotate(-20, ${centerX}, ${centerY})`}
      />

      {/* Wild card rainbow stripes */}
      {isWild && (
        <>
          <rect x={centerX - 30} y={centerY - 30} width="15" height="60" fill="#ED1C24" opacity="0.7" rx="2" transform={`rotate(-20, ${centerX}, ${centerY})`} />
          <rect x={centerX - 15} y={centerY - 30} width="15" height="60" fill="#FFDE00" opacity="0.7" rx="2" transform={`rotate(-20, ${centerX}, ${centerY})`} />
          <rect x={centerX} y={centerY - 30} width="15" height="60" fill="#00A651" opacity="0.7" rx="2" transform={`rotate(-20, ${centerX}, ${centerY})`} />
          <rect x={centerX + 15} y={centerY - 30} width="15" height="60" fill="#0072BC" opacity="0.7" rx="2" transform={`rotate(-20, ${centerX}, ${centerY})`} />
        </>
      )}

      {/* Center symbol */}
      <text
        x={centerX}
        y={centerY + (isWild ? 2 : 8)}
        textAnchor="middle"
        dominantBaseline="middle"
        fill={isWild ? '#1A1A1A' : bgColor}
        fontSize={isWild ? width * 0.28 : width * 0.38}
        fontFamily="'Fredoka One', cursive"
        fontWeight="bold"
      >
        {symbol}
      </text>

      {/* Top-left index */}
      <text
        x="12"
        y="22"
        fill={textColor}
        fontSize={width * 0.16}
        fontFamily="'Fredoka One', cursive"
        fontWeight="bold"
      >
        {label}
      </text>

      {/* Bottom-right index (rotated) */}
      <text
        x={width - 12}
        y={height - 10}
        fill={textColor}
        fontSize={width * 0.16}
        fontFamily="'Fredoka One', cursive"
        fontWeight="bold"
        textAnchor="end"
        transform={`rotate(180, ${width - 12}, ${height - 16})`}
      >
        {label}
      </text>
    </svg>
  );
}
