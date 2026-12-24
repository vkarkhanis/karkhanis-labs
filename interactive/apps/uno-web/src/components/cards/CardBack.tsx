interface CardBackProps {
  width?: number;
  height?: number;
  className?: string;
  onClick?: () => void;
}

export function CardBack({
  width = 100,
  height = 150,
  className = '',
  onClick,
}: CardBackProps) {
  const rx = width * 0.08;
  const centerX = width / 2;
  const centerY = height / 2;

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

      {/* Red background */}
      <rect
        x="6"
        y="6"
        width={width - 12}
        height={height - 12}
        rx={rx - 2}
        fill="#ED1C24"
      />

      {/* Inner black oval */}
      <ellipse
        cx={centerX}
        cy={centerY}
        rx={width * 0.35}
        ry={height * 0.28}
        fill="#1A1A1A"
        transform={`rotate(-20, ${centerX}, ${centerY})`}
      />

      {/* UNO text */}
      <text
        x={centerX}
        y={centerY + 4}
        textAnchor="middle"
        dominantBaseline="middle"
        fill="#FFDE00"
        fontSize={width * 0.3}
        fontFamily="'Fredoka One', cursive"
        fontWeight="bold"
        transform={`rotate(-20, ${centerX}, ${centerY})`}
      >
        UNO
      </text>

      {/* Decorative corner dots */}
      <circle cx="14" cy="14" r="3" fill="white" opacity="0.5" />
      <circle cx={width - 14} cy="14" r="3" fill="white" opacity="0.5" />
      <circle cx="14" cy={height - 14} r="3" fill="white" opacity="0.5" />
      <circle cx={width - 14} cy={height - 14} r="3" fill="white" opacity="0.5" />
    </svg>
  );
}
