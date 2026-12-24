import type { CardColor } from '@ki/huedown-engine';
import { CARD_COLORS } from '../../theme/palette';

const COLORS: { color: CardColor; bg: string; label: string }[] = [
  { color: 'RED' as CardColor, bg: CARD_COLORS.RED, label: 'Red' },
  { color: 'YELLOW' as CardColor, bg: CARD_COLORS.YELLOW, label: 'Yellow' },
  { color: 'GREEN' as CardColor, bg: CARD_COLORS.GREEN, label: 'Green' },
  { color: 'BLUE' as CardColor, bg: CARD_COLORS.BLUE, label: 'Blue' },
];

interface ColorPickerProps {
  onSelect: (color: CardColor) => void;
  onCancel: () => void;
}

export function ColorPicker({ onSelect, onCancel }: ColorPickerProps) {
  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50" onClick={onCancel}>
      <div className="glass-panel p-8" onClick={(e) => e.stopPropagation()}>
        <h3 className="text-xl font-display text-center mb-6">Choose a Color</h3>
        <div className="grid grid-cols-2 gap-4">
          {COLORS.map(({ color, bg, label }) => (
            <button
              key={color}
              className="w-24 h-24 rounded-2xl border-4 border-white/20 hover:border-white
                         hover:scale-110 transition-all duration-200 shadow-lg"
              style={{ backgroundColor: bg }}
              onClick={() => onSelect(color)}
              aria-label={label}
            >
              <span className="text-white font-bold text-lg drop-shadow-md">{label}</span>
            </button>
          ))}
        </div>
        <button
          className="btn-secondary w-full mt-6"
          onClick={onCancel}
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
