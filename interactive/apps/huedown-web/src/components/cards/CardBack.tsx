import { HUE_ORDER, INK, PAPER } from '../../theme/palette';

interface CardBackProps {
  width?: number;
  height?: number;
  className?: string;
  onClick?: () => void;
}

export function CardBack({ width = 100, height = 150, className = '', onClick }: CardBackProps) {
  const stepWidth = width / HUE_ORDER.length;
  const stepHeight = height * 0.13;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className={`${className} ${onClick ? 'cursor-pointer hover:scale-105 transition-transform duration-200' : ''}`}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      aria-label="Draw pile"
    >
      <rect x="1" y="1" width={width - 2} height={height - 2} rx={width * 0.12} fill={INK} />

      {/* Hues stepping down from left to right */}
      {HUE_ORDER.map((hue, i) => (
        <rect
          key={hue}
          data-testid="hue-step"
          x={i * stepWidth + 4}
          y={height * 0.12 + i * stepHeight}
          width={stepWidth - 8}
          height={stepHeight * 1.8}
          rx={width * 0.04}
          fill={hue}
        />
      ))}

      <text
        x={width / 2}
        y={height * 0.83}
        textAnchor="middle"
        dominantBaseline="middle"
        fill={PAPER}
        fontSize={width * 0.16}
        fontFamily="'Fredoka One', cursive"
        fontWeight="bold"
      >
        Huedown
      </text>

      <rect
        x="1"
        y="1"
        width={width - 2}
        height={height - 2}
        rx={width * 0.12}
        fill="none"
        stroke={PAPER}
        strokeOpacity="0.35"
        strokeWidth="2"
      />
    </svg>
  );
}
