export interface CardSize {
  width: number;
  height: number;
}

const HEIGHT_TO_WIDTH = 1.5;
const MAX_WIDTH = 220;

/**
 * Largest card that keeps a whole fan on screen (it is almost three cards wide), leaves room for
 * the text on short phones and stays sensible on tablets.
 */
export function cardSizeFor(screenWidth: number, screenHeight: number): CardSize {
  const width = Math.round(Math.min(screenWidth * 0.32, screenHeight * 0.18, MAX_WIDTH));
  return { width, height: Math.round(width * HEIGHT_TO_WIDTH) };
}
