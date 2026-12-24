import { expect, test } from 'vitest';
import { easter, typedDate } from '../src/dates.ts';

const find = (text: string, today = '2026-12-24', starts = '2026-08-13') => typedDate(text, today, starts);

test.each([
  ['jan 15', '2027-01-15'],
  ['15 january 2028', '2028-01-15'],
  ['8/12', '2027-08-12'], // before the first day of school, so next August
  ['8/13', '2026-08-13'],
  ['tomorrow', '2026-12-25'],
  ['monday', '2026-12-28'],
  ['last friday', '2026-12-18'],
  ['monday the 4th', '2027-01-04'],
  ['mlk day', '2027-01-18'],
  ['presidents day', '2027-02-15'],
  ['memorial day', '2027-05-31'],
  ['labor day', '2026-09-07'],
  ['thanksgiving', '2026-11-26'],
  ['thanksgiving 2027', '2027-11-25'],
  ['good friday', '2027-03-26'],
])('"%s" is %s', (text, day) => {
  expect(find(text)?.day).toBe(day);
});

test('after New Year, a day without a year is still in this school year', () => {
  expect([find('jan 15', '2027-01-20')?.day, find('march 3', '2027-01-20')?.day]).toEqual(['2027-01-15', '2027-03-03']);
  expect(find('october 5', '2027-01-20')?.day).toBe('2026-10-05');
  expect(find('october 5', '2027-08-20')?.day).toBe('2027-10-05');
});

test('a day that doesn’t exist is never bent into a real one', () => {
  expect(find('february 30')?.wrong).toBe('There’s no February 30.');
  expect(find('feb 29')?.wrong).toBe('There’s no February 29 in 2027.');
  expect(find('feb 29 2028')?.day).toBe('2028-02-29');
});

test('what is not a date stays not a date', () => {
  for (const text of ['24/7', '925-314-3330', 'summer camp', 'christmas tree']) expect(find(text), text).toBeUndefined();
});

test('the words around a date are kept', () => {
  expect(find('is the library open on jan 2')).toEqual({ day: '2027-01-02', rest: 'is the library open on' });
});

test('Easter moves the way the calendar says', () => {
  expect([2024, 2025, 2026, 2027, 2038].map(easter)).toEqual(['2024-03-31', '2025-04-20', '2026-04-05', '2027-03-28', '2038-04-25']);
});
