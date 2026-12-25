import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { CardFace } from '../../components/cards/CardFace';
import { CARD_COLORS, HUE_ORDER, INK } from '@ki/huedown-theme';
import type { Card } from '@ki/huedown-engine';
import { CardColor, CardType } from '@ki/huedown-engine';

function makeCard(overrides: Partial<Card> = {}): Card {
  return {
    id: 'test-card-1',
    type: 'NUMBER',
    color: 'RED',
    value: 5,
    ...overrides,
  } as Card;
}

describe('CardFace', () => {
  it('renders a number card with correct label', () => {
    const card = makeCard({ type: CardType.Number, value: 7, color: CardColor.Red });
    const { container } = render(<CardFace card={card} />);
    // Should render SVG with card number
    const texts = container.querySelectorAll('text');
    const labels = Array.from(texts).map((t) => t.textContent);
    expect(labels).toContain('7');
  });

  it('renders a Skip card', () => {
    const card = makeCard({ type: CardType.Skip, color: CardColor.Blue, value: undefined });
    const { container } = render(<CardFace card={card} />);
    const texts = container.querySelectorAll('text');
    const labels = Array.from(texts).map((t) => t.textContent);
    expect(labels).toContain('Skip');
  });

  it('renders a Reverse card', () => {
    const card = makeCard({ type: CardType.Reverse, color: CardColor.Green, value: undefined });
    const { container } = render(<CardFace card={card} />);
    const texts = container.querySelectorAll('text');
    const labels = Array.from(texts).map((t) => t.textContent);
    expect(labels).toContain('Rev');
  });

  it('renders a Draw Two card', () => {
    const card = makeCard({ type: CardType.DrawTwo, color: CardColor.Yellow, value: undefined });
    const { container } = render(<CardFace card={card} />);
    const texts = container.querySelectorAll('text');
    const labels = Array.from(texts).map((t) => t.textContent);
    expect(labels).toContain('+2');
  });

  it('renders a Wild card with all four hues', () => {
    const card = makeCard({ type: CardType.Wild, color: null, value: undefined });
    const { container } = render(<CardFace card={card} />);
    const texts = container.querySelectorAll('text');
    const labels = Array.from(texts).map((t) => t.textContent);
    expect(labels).toContain('W');
    expect(labels).toContain('Wild');
    const fills = Array.from(container.querySelectorAll('rect')).map((r) => r.getAttribute('fill'));
    expect(fills).toEqual(expect.arrayContaining([...HUE_ORDER]));
  });

  it('renders a Wild Draw Four card', () => {
    const card = makeCard({ type: CardType.WildDrawFour, color: null, value: undefined });
    const { container } = render(<CardFace card={card} />);
    const texts = container.querySelectorAll('text');
    const labels = Array.from(texts).map((t) => t.textContent);
    expect(labels).toContain('+4');
  });

  it.each([CardType.Skip, CardType.Reverse])('draws our own sign on a %s card', (type) => {
    const card = makeCard({ type, value: undefined });
    const { container } = render(<CardFace card={card} width={80} />);
    const sign = container.querySelector('g');
    expect(sign?.getAttribute('transform')).toBe('translate(40, 75) scale(0.8)');
    expect(sign?.querySelector('path')?.getAttribute('stroke')).toBe(INK);
    // Only the two corner labels are text, so no emoji is left.
    expect(container.querySelectorAll('text')).toHaveLength(2);
    expect(container.textContent).toMatch(/^[A-Za-z]+$/);
  });

  it('fires onClick when clicked', () => {
    const card = makeCard();
    const onClick = vi.fn();
    render(<CardFace card={card} onClick={onClick} />);
    const svg = screen.getByRole('button');
    fireEvent.click(svg);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('does not fire onClick when disabled', () => {
    const card = makeCard();
    const onClick = vi.fn();
    render(<CardFace card={card} onClick={onClick} disabled />);
    const svg = screen.getByLabelText('RED 5');
    fireEvent.click(svg);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('applies playable styling when playable=true', () => {
    const card = makeCard();
    const { container } = render(<CardFace card={card} playable />);
    const svg = container.querySelector('svg');
    expect(svg?.className.baseVal).toContain('ring-2');
  });

  it('respects custom width and height', () => {
    const card = makeCard();
    const { container } = render(<CardFace card={card} width={120} height={180} />);
    const svg = container.querySelector('svg');
    expect(svg?.getAttribute('width')).toBe('120');
    expect(svg?.getAttribute('height')).toBe('180');
  });

  it('uses correct background color for each card color', () => {
    const colors = [
      { color: CardColor.Red, hex: CARD_COLORS.RED },
      { color: CardColor.Yellow, hex: CARD_COLORS.YELLOW },
      { color: CardColor.Green, hex: CARD_COLORS.GREEN },
      { color: CardColor.Blue, hex: CARD_COLORS.BLUE },
    ];

    for (const { color, hex } of colors) {
      const card = makeCard({ color: color as Card['color'] });
      const { container } = render(<CardFace card={card} />);
      const rects = container.querySelectorAll('rect');
      const fills = Array.from(rects).map((r) => r.getAttribute('fill'));
      expect(fills).toContain(hex);
    }
  });
});
