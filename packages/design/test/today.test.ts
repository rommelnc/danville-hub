// The big sentence on the front page, for the days that are easy to get wrong.
import { describe, expect, test } from 'vitest';
import { add, nextOff, pickup, schoolBack, schoolOn, todaysLines, townNow } from '../preview/today.js';

const read = (day: string, hour: number, town = 'danville', bin = 0) =>
  todaysLines({ day, hour, town, bin }).map((line) => line.html.replace(/<\/?b>/g, '').replace(/\u00a0/g, ' '));

const BREAK = 'No school until Tuesday, January 5.';

test.each([
  ['the evening before a closing', '2026-12-23', 19, [
    BREAK,
    'Town offices close Friday until Monday, January 4.',
    'Libraries are closed tomorrow and Friday.',
    'Friday’s garbage is picked up Saturday.',
  ]],
  ['the last hours an office is open', '2026-12-24', 9, [
    BREAK,
    'Town offices are open today, then closed until Monday, January 4.',
    'Libraries are closed today and tomorrow.',
    'Friday’s garbage is picked up Saturday.',
  ]],
  ['the same day, once it has shut', '2026-12-24', 17, [
    BREAK,
    'Town offices are closed until Monday, January 4.',
    'Libraries are closed today and tomorrow.',
    'Friday’s garbage is picked up Saturday.',
  ]],
  ['a day the library closes early', '2026-12-31', 16, [
    BREAK,
    'Town offices are closed until Monday.',
    'Libraries close at 5 today, and don’t open tomorrow.',
    'Friday’s garbage is picked up Saturday.',
  ]],
  ['the first Monday: offices open, school not yet', '2027-01-04', 9, [
    'No school today. Students are back tomorrow.',
    'Town offices are open again.',
    'Holiday trees go out on your garbage day this week.',
  ]],
  ['after 3 p.m., when people ask about tomorrow', '2027-01-04', 16, [
    'School is back tomorrow.',
    'Town offices are open again.',
    'Holiday trees go out on your garbage day this week.',
  ]],
  ['a long weekend coming', '2027-01-15', 12, [
    'No school Monday, for Martin Luther King Jr. Day.',
    'Libraries are closed Monday.',
  ]],
  ['an ordinary day, with the basics', '2027-01-21', 9, [
    'School today, as usual. The next day off is Monday, February 15.',
    'Danville Library opens at 10.',
  ]],
  ['short days for the younger grades', '2027-03-17', 9, [
    'Short school days for TK–8 through Friday.',
    'Danville Library opens at 10.',
  ]],
  ['summer', '2027-07-14', 9, [
    'School starts in 29 days, on Thursday, August 12.',
    'Danville Library opens at 10.',
  ]],
])('%s', (_name, day, hour, lines) => {
  expect(read(day, hour)).toEqual(lines);
});

// People skim, and read only the bold words. "No school … January 5" would tell them the opposite of "No school until January 5".
test('every day of the school year, the words that turn a meaning around are bold', () => {
  const hidden: string[] = [];
  for (let day = '2026-12-20'; day <= '2027-08-13'; day = add(day, 1)) {
    for (const hour of [9, 16]) {
      for (const bin of [0, 5]) {
        for (const { html } of todaysLines({ day, hour, town: 'danville', bin })) {
          const quiet = html.replace(/<b>.*?<\/b>/g, '…');
          if (/\b(until|through|from|back|no|closed?|opens?|don’t)\b/i.test(quiet)) hidden.push(`${day}: ${html}`);
        }
      }
    }
  }
  expect(hidden).toEqual([]);
});

describe('someone who told us their garbage day', () => {
  test('hears it first on the evening before', () => {
    expect(read('2027-01-21', 19, 'alamo', 5)[0]).toBe('Garbage goes out tonight.');
  });

  test('hears when a holiday moves it', () => {
    expect(read('2026-12-24', 9, 'danville', 5)).toContain('Your garbage is picked up Saturday, not Friday.');
    expect(pickup('2026-12-24', 5)).toEqual({ day: '2026-12-26', moved: true });
  });
});

test('says so when we have not read a school year', () => {
  expect(schoolOn('2028-03-18').state).toBe('unknown');
  expect(schoolOn('2024-03-18').state).toBe('unknown');
});

test('counts a break together with the work day after it', () => {
  expect(schoolBack({ day: '2026-12-24' })[0].replace(/\u00a0/g, ' ')).toBe('Tuesday, January 5.');
  expect(nextOff({ day: '2026-12-24' })[0].replace(/\u00a0/g, ' ')).toBe('Monday, January 18.');
});

test('knows when an office is open right now', () => {
  expect(townNow({ day: '2026-12-24', hour: 12 })[0].replace(/\u00a0/g, ' ')).toBe('Yes, until 5. Then they’re closed until Monday, January 4.');
  expect(townNow({ day: '2026-12-26', hour: 12 })[0].replace(/\u00a0/g, ' ')).toBe('No. They open Monday, January 4 at 8:30.');
});
