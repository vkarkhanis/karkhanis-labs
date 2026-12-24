import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { CardBack } from '../../components/cards/CardBack';
import { HUE_ORDER } from '../../theme/palette';

describe('CardBack', () => {
  it('renders an SVG with Huedown text', () => {
    const { container } = render(<CardBack />);
    const texts = container.querySelectorAll('text');
    const labels = Array.from(texts).map((t) => t.textContent);
    expect(labels).toContain('Huedown');
  });

  it('fires onClick when clicked', () => {
    const onClick = vi.fn();
    render(<CardBack onClick={onClick} />);
    const svg = screen.getByRole('button');
    fireEvent.click(svg);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('does not render role=button without onClick', () => {
    const { container } = render(<CardBack />);
    const svg = container.querySelector('svg');
    expect(svg?.getAttribute('role')).toBeNull();
  });

  it('respects custom width and height', () => {
    const { container } = render(<CardBack width={120} height={180} />);
    const svg = container.querySelector('svg');
    expect(svg?.getAttribute('width')).toBe('120');
    expect(svg?.getAttribute('height')).toBe('180');
  });

  it('shows the four hues stepping down', () => {
    render(<CardBack />);
    const steps = screen.getAllByTestId('hue-step');
    expect(steps.map((s) => s.getAttribute('fill'))).toEqual([...HUE_ORDER]);
    const tops = steps.map((s) => Number(s.getAttribute('y')));
    expect(tops).toEqual([...tops].sort((a, b) => a - b));
    expect(new Set(tops).size).toBe(HUE_ORDER.length);
  });
});
