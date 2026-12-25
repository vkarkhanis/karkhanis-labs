import type { Card } from '@ki/huedown-engine';
import { HUE_ORDER, INK, PAPER, SIGN_STROKE, getCardDesign } from '@ki/huedown-theme';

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
  const { background, labelColor, label, symbol, isWild } = getCardDesign(card);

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
        fill={background}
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
      {typeof symbol === 'string' ? (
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
      ) : (
        <g transform={`translate(${centerX}, ${centerY}) scale(${width / 100})`}>
          <path d={symbol.lines} fill="none" stroke={INK} strokeWidth={SIGN_STROKE} />
          {symbol.solid && <path d={symbol.solid} fill={INK} />}
        </g>
      )}

      {/* Corner labels: top left, and the same turned upside down at bottom right */}
      {[0, 180].map((angle) => (
        <text
          key={angle}
          x={width * 0.1}
          y={width * 0.22}
          fill={labelColor}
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
