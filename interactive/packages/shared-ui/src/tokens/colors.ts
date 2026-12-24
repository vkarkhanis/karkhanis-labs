/**
 * Brand and game-agnostic color tokens.
 * Game-specific colors (e.g., Huedown card colors) live in their respective app themes.
 */
export const colors = {
  // Neutrals
  white: '#FFFFFF',
  black: '#000000',
  gray50: '#F9FAFB',
  gray100: '#F3F4F6',
  gray200: '#E5E7EB',
  gray300: '#D1D5DB',
  gray400: '#9CA3AF',
  gray500: '#6B7280',
  gray600: '#4B5563',
  gray700: '#374151',
  gray800: '#1F2937',
  gray900: '#111827',

  // Brand
  brandPrimary: '#6366F1',
  brandSecondary: '#8B5CF6',

  // Semantic
  success: '#22C55E',
  warning: '#F59E0B',
  error: '#EF4444',
  info: '#3B82F6',

  // Backgrounds
  backgroundLight: '#FFFFFF',
  backgroundDark: '#111827',
  backgroundOverlay: 'rgba(0, 0, 0, 0.5)',
} as const;

export type ColorToken = keyof typeof colors;
