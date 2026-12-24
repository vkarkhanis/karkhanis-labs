import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ColorPicker } from '../../components/game/ColorPicker';

function renderPicker() {
  const onSelect = vi.fn();
  const onCancel = vi.fn();
  render(<ColorPicker onSelect={onSelect} onCancel={onCancel} />);
  return { onSelect, onCancel };
}

describe('ColorPicker', () => {
  it.each([
    ['Red', 'RED'],
    ['Yellow', 'YELLOW'],
    ['Green', 'GREEN'],
    ['Blue', 'BLUE'],
  ])('%s selects %s without cancelling', (label, color) => {
    const { onSelect, onCancel } = renderPicker();
    fireEvent.click(screen.getByRole('button', { name: label }));
    expect(onSelect.mock.calls).toEqual([[color]]);
    expect(onCancel).not.toHaveBeenCalled();
  });

  it('cancels from the Cancel button and from the backdrop, but not from the panel', () => {
    const { onSelect, onCancel } = renderPicker();
    const heading = screen.getByText('Choose a Color');
    fireEvent.click(heading);
    expect(onCancel).not.toHaveBeenCalled();

    fireEvent.click(screen.getByText('Cancel'));
    expect(onCancel).toHaveBeenCalledTimes(1);

    fireEvent.click(heading.parentElement!.parentElement!);
    expect(onCancel).toHaveBeenCalledTimes(2);
    expect(onSelect).not.toHaveBeenCalled();
  });
});
