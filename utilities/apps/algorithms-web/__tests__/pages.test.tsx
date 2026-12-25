import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { catalogue, type CatalogueEntry } from '@ki/algorithms/catalogue';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AlgorithmFacts } from '../src/AlgorithmFacts';
import { CodeExample } from '../src/CodeExample';
import { LessonList } from '../src/LessonList';
import { sortPapers } from '../src/sorting/merge-sort.example';

const mergeSort = catalogue.find(({ id }) => id === 'merge-sort') as CatalogueEntry;

describe('every algorithm in the library', () => {
  it.each(catalogue.map(({ id, name }) => [id, name]))('%s has a lesson page', (id, name) => {
    const file = resolve(import.meta.dirname, `../${id}.html`);
    expect(existsSync(file)).toBe(true);
    const page = new DOMParser().parseFromString(readFileSync(file, 'utf8'), 'text/html');
    expect(page.title).toBe(`${name}, step by step | Karkhanis Labs`);
    expect(page.querySelector('h1')?.textContent).toBe(name);
    expect(page.querySelector('meta[name=description]')?.getAttribute('content')).toBeTruthy();
  });
});

it('lists each lesson with a link', () => {
  render(<LessonList algorithms={[mergeSort]} />);
  expect(screen.getByRole('link', { name: 'Merge sort' })).toHaveAttribute(
    'href',
    '/algorithms/merge-sort',
  );
  expect(screen.getByText('Example: Putting exam papers in order of marks')).toBeVisible();
});

it('shows the speed, memory and advice from the catalogue', () => {
  render(<AlgorithmFacts algorithm={mergeSort} />);
  expect(screen.getByText('Slowest').nextElementSibling).toHaveTextContent('O(n log n)');
  expect(screen.getByText('Extra memory').nextElementSibling).toHaveTextContent('O(n)');
  expect(screen.getByText('Keeps equal items in order').nextElementSibling).toHaveTextContent(
    'Yes',
  );
  for (const advice of [...mergeSort.useWhen, ...mergeSort.avoidWhen]) {
    expect(screen.getByText(advice)).toBeVisible();
  }
});

it('says when equal items can change order, and leaves that out for other algorithms', () => {
  const { stable, ...notASort } = mergeSort;
  expect(stable).toBe(true);
  const { rerender } = render(<AlgorithmFacts algorithm={{ ...mergeSort, stable: false }} />);
  expect(screen.getByText('Keeps equal items in order').nextElementSibling).toHaveTextContent('No');
  rerender(<AlgorithmFacts algorithm={notASort} />);
  expect(screen.queryByText('Keeps equal items in order')).not.toBeInTheDocument();
});

it('shows code that works', () => {
  render(<CodeExample code={'\nmergeSort(papers);\n'} />);
  expect(screen.getByText('mergeSort(papers);')).toBeVisible();

  const papers = [
    { student: 'Asha', marks: 72 },
    { student: 'Ben', marks: 45 },
  ];
  expect(sortPapers(papers).map(({ student }) => student)).toEqual(['Ben', 'Asha']);
  expect(() => sortPapers([papers[0]!, { student: 'Chen', marks: NaN }])).toThrow();
});
