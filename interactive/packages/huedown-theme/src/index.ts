/** The Huedown palette. Every card, screen and Tailwind color comes from here. */
export const CARD_COLORS = {
  RED: '#D7263D',
  YELLOW: '#F5B041',
  GREEN: '#1B998B',
  BLUE: '#4361EE',
} as const;

/** Card colors from top to bottom, as they step down the card back and Wild cards. */
export const HUE_ORDER = [
  CARD_COLORS.RED,
  CARD_COLORS.YELLOW,
  CARD_COLORS.GREEN,
  CARD_COLORS.BLUE,
] as const;

export const INK = '#1B1735';
export const PAPER = '#FBF7EF';

export const BOARD_COLORS = {
  felt: '#2D2654',
  feltLight: '#3D3470',
  feltDark: '#15112B',
} as const;
