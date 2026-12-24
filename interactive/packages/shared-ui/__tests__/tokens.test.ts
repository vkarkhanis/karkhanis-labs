import { describe, it, expect } from 'vitest';
import { colors, fontSizes, fontWeights, lineHeights, spacing } from '../src';

const isAscending = (values: number[]): boolean =>
  values.every((value, i) => i === 0 || value > values[i - 1]!);

describe('design tokens', () => {
  it.each(Object.entries(colors))('color %s is a hex or rgba value', (_name, value) => {
    expect(value).toMatch(/^(#[0-9A-F]{6}|rgba\(\d{1,3}, \d{1,3}, \d{1,3}, (0|1|0?\.\d+)\))$/);
  });

  it('numeric scales increase from smallest to largest', () => {
    expect(isAscending(Object.values(spacing))).toBe(true);
    expect(isAscending(Object.values(fontSizes))).toBe(true);
    expect(isAscending(Object.values(lineHeights))).toBe(true);
    expect(isAscending(Object.values(fontWeights).map(Number))).toBe(true);
  });
});
