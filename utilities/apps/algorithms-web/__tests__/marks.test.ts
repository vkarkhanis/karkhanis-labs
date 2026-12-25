import { expect, it } from 'vitest';
import { parseMarks } from '../src/sorting/marks';

it.each([
  ['72, 45, 88', [72, 45, 88]],
  ['0,100', [0, 100]],
  ['  5   7 , 6, ', [5, 7, 6]],
  ['1,2,3,4,5,6,7,8', [1, 2, 3, 4, 5, 6, 7, 8]],
])('reads "%s"', (text, marks) => {
  expect(parseMarks(text)).toEqual(marks);
});

it.each([
  ['nothing', ''],
  ['one mark', '50'],
  ['nine marks', '1,2,3,4,5,6,7,8,9'],
  ['a mark over 100', '50, 101'],
  ['a negative mark', '50, -1'],
  ['a decimal', '50, 7.5'],
  ['a word', '50, ten'],
  ['a number in another notation', '50, 1e1'],
])('refuses %s', (_, text) => {
  expect(parseMarks(text)).toBeUndefined();
});
