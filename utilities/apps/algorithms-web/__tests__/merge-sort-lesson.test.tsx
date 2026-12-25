import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, it } from 'vitest';
import { MARKS_RULE } from '../src/sorting/marks';
import { MergeSortLesson } from '../src/sorting/MergeSortLesson';

const user = userEvent.setup();
const press = (name: string) => user.click(screen.getByRole('button', { name }));
const slider = () => screen.getByRole<HTMLInputElement>('slider', { name: 'Step' });
const showLastStep = () => fireEvent.change(slider(), { target: { value: slider().max } });

async function useMarks(text: string) {
  const input = screen.getByRole('textbox', { name: 'Marks on the papers' });
  await user.clear(input);
  await user.type(input, `${text}{Enter}`);
}

beforeEach(() => void render(<MergeSortLesson />));

it('steps forwards and backwards, and starts again', async () => {
  const start = /^Each paper starts as its own small pile/;
  expect(screen.getByText(start)).toBeVisible();
  await press('Next');
  expect(screen.getByText(/A has 72 and B has 45/)).toBeVisible();
  expect(screen.getByText('So far: 1 comparison and 0 moves')).toBeVisible();
  await press('Next');
  await press('Back');
  expect(screen.getByText(/A has 72 and B has 45/)).toBeVisible();
  await press('Start again');
  expect(screen.getByText(start)).toBeVisible();
});

it('describes each paper in words, not only by colour', async () => {
  await press('Next');
  const oldPiles = within(screen.getByRole('region', { name: 'Piles of 1' }));
  expect(oldPiles.getByText('Paper A, 72 marks, being compared.')).toBeInTheDocument();
  await press('Next');
  expect(oldPiles.getByText('Paper B, 45 marks, moved to the new pile.')).toBeInTheDocument();
  const newPiles = within(screen.getByRole('region', { name: 'New piles' }));
  expect(newPiles.getByText('Paper B, 45 marks, just moved here.')).toBeInTheDocument();
});

it('ends with one finished pile, in order', () => {
  showLastStep();
  const pile = within(screen.getByRole('region', { name: 'Finished pile' }));
  expect(pile.getAllByText(/^Paper/).map((paper) => paper.textContent?.trim())).toEqual([
    'Paper F, 30 marks.',
    'Paper B, 45 marks.',
    'Paper D, 45 marks.',
    'Paper E, 61 marks.',
    'Paper A, 72 marks.',
    'Paper C, 88 marks.',
  ]);
  expect(screen.queryByRole('region', { name: 'New piles' })).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Play again' })).toBeVisible();
});

it("sorts the visitor's own marks from the first step", async () => {
  showLastStep();
  await useMarks('9, 3');
  expect(slider()).toHaveValue('0');
  await press('Next');
  expect(screen.getByText(/A has 9 and B has 3/)).toBeVisible();
});

it('explains marks it cannot use, and keeps the lesson as it was', async () => {
  await press('Next');
  await useMarks('9, 300');
  const input = screen.getByRole('textbox', { name: 'Marks on the papers' });
  expect(input).toBeInvalid();
  expect(input).toHaveAccessibleDescription(MARKS_RULE);
  expect(screen.getByRole('alert')).toHaveTextContent('These marks cannot be used.');
  expect(screen.getByText(/A has 72 and B has 45/)).toBeVisible();

  await user.type(input, '{Backspace}');
  expect(input).toBeValid();
  expect(screen.getByRole('alert')).toBeEmptyDOMElement();
});

it('does not read out steps that play by themselves', async () => {
  const text = screen.getByText(/^Each paper starts/);
  expect(text).toHaveAttribute('aria-live', 'polite');
  await press('Play');
  expect(text).toHaveAttribute('aria-live', 'off');
  await press('Pause');
  expect(text).toHaveAttribute('aria-live', 'polite');
});

it('changes the speed', async () => {
  const speed = screen.getByRole('combobox', { name: 'Speed' });
  expect(speed).toHaveDisplayValue('Normal');
  await user.selectOptions(speed, 'Fast');
  expect(speed).toHaveDisplayValue('Fast');
});
