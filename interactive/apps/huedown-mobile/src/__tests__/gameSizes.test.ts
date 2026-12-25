import { gameSizesFor, handStep } from '../theme/gameSizes';

describe('handStep', () => {
  it('keeps a gap between a few cards', () => {
    expect(handStep(1, 72, 330)).toBe(72);
    expect(handStep(3, 72, 330)).toBe(78);
  });

  it('overlaps cards just enough to fit', () => {
    expect(handStep(6, 72, 330)).toBeCloseTo((330 - 72) / 5);
  });

  it('never leaves less than a finger of a card to tap, however many there are', () => {
    expect(handStep(20, 72, 330)).toBe(44);
  });

  it('keeps the middle of a large card uncovered', () => {
    expect(handStep(20, 120, 720)).toBe(72);
  });
});

describe('gameSizesFor', () => {
  it.each([
    [320, 568],
    [360, 640],
    [393, 852],
    [744, 1133],
    [1024, 1366],
  ])('fits both piles between the players at %i by %i', (width, height) => {
    const { pile } = gameSizesFor(width, height);
    const betweenSeats = Math.min(width, 560) - 16 - 2 * 54;
    expect(pile.width * 2 + 16).toBeLessThanOrEqual(betweenSeats);
  });
});
