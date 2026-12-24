import { describe, expect, test } from 'vitest';
import { add, answerFor, loadCalendar, opensOn, pacificToday, summaryFor, type Day, type Level } from '../src/index.ts';
import { span } from '../src/words.ts';

const years = loadCalendar();
const words = (html: string) => html.replace(/<\/?b>/g, '').replaceAll('\u00a0', ' ');
const read = (day: Day, level: Level = 'tk8', today = '2026-12-24') => answerFor(years, day, level, today).map(words).join(' ');

// Only a browser knows what day it is. A built page keeps to the date, so an old copy stays true.
test.each<[string, Day, Day, Level, string]>([
  ['today', '2026-12-24', '2026-12-24', 'tk8', 'No school today, Thursday, December 24. It’s winter break. Students are back Tuesday, January 5.'],
  ['the evening before school is back', '2027-01-05', '2027-01-04', 'tk8', 'Yes, there’s school tomorrow, Tuesday, January 5. The next day off is Monday, January 18.'],
  ['back the next day', '2027-01-04', '2027-01-04', 'tk8', 'No school today, Monday, January 4. It’s a teacher work day. Students are back tomorrow.'],
  ['a Friday evening', '2027-01-09', '2027-01-08', 'tk8', 'No school tomorrow, Saturday, January 9. It’s the weekend. Students are back Monday, January 11.'],
  ['a short day', '2027-03-18', '2027-03-18', 'tk8', 'A short day today, Thursday, March 18, for TK to 8th grade. It’s for parent conferences. Check your school’s bell schedule for the time it lets out.'],
  ['two days away', '2027-01-06', '2027-01-04', 'tk8', 'Yes, there’s school on Wednesday, January 6. The next day off is Monday, January 18.'],
])('in a browser: %s', (_, day, today, level, answer) => {
  expect(answerFor(years, day, level, today, true).map(words).join(' ')).toBe(answer);
});

test('after 3 p.m. people ask about tomorrow', () => {
  expect(opensOn(new Date('2027-01-04T22:59:00Z'))).toBe('2027-01-04');
  expect(opensOn(new Date('2027-01-04T23:00:00Z'))).toBe('2027-01-05');
  expect(opensOn(new Date('2027-06-02T22:00:00Z'))).toBe('2027-06-03');
});

test('what a search result says: the year, and the next four dates', () => {
  expect(summaryFor(years, '2026-12-24')).toBe('San Ramon Valley public schools, 2026–27. Dates ahead: winter break, Dec 21 to Jan 1; teacher work day, Jan 4; Martin Luther King Jr. Day, Jan 18; Presidents’ Day, Feb 15.');
  expect(summaryFor(years, '2027-06-10')).toContain('2027–28. Dates ahead: first day of school, Aug 12; Labor Day, Sep 6;');
});

describe('is there school on a day', () => {
  test.each<[string, Day, Level, string]>([
    ['in a break, back after the work day that follows it', '2026-12-24', 'tk8', 'No school on Thursday, December 24. It’s winter break. Students are back Tuesday, January 5.'],
    ['the day before school is back', '2027-01-04', 'tk8', 'No school on Monday, January 4. It’s a teacher work day. Students are back the next day.'],
    ['a holiday keeps its capital letters', '2027-02-15', 'tk8', 'No school on Monday, February 15. It’s Presidents’ Day. Students are back Wednesday, February 17.'],
    ['a long weekend', '2027-01-16', 'tk8', 'No school on Saturday, January 16. It’s the weekend. Students are back Tuesday, January 19.'],
    ['an ordinary day', '2027-01-06', 'tk8', 'Yes, there’s school on Wednesday, January 6. The next day off is Monday, January 18.'],
    ['conferences, for the younger grades', '2027-03-18', 'tk8', 'A short day on Thursday, March 18, for TK to 8th grade. It’s for parent conferences. Check your school’s bell schedule for the time it lets out.'],
    ['conferences, for high school', '2027-03-18', 'high', 'Yes, there’s school on Thursday, March 18. It’s a short day for TK to 8th grade only. The next day off is Friday, April 2.'],
    ['finals', '2027-06-02', 'high', 'Yes, there’s school on Wednesday, June 2. It’s a finals day. The last day of school is Thursday, June 3.'],
    ['a short day for everyone', '2027-06-03', 'high', 'A short day on Thursday, June 3. It’s the last day of school, and finals. Check your school’s bell schedule for the time it lets out.'],
    ['the first day of a break that is still on', '2026-12-21', 'tk8', 'There was no school on Monday, December 21. It’s winter break. Students are back Tuesday, January 5.'],
    ['summer', '2027-07-10', 'tk8', 'No school on Saturday, July 10. It’s summer. School starts Thursday, August 12.'],
    ['the summer after our last calendar', '2028-06-12', 'tk8', 'No school on Monday, June 12, 2028. It’s summer. We haven’t read the calendar that says when school starts again.'],
    ['a year we have not read', '2028-12-25', 'tk8', 'We don’t know about Monday, December 25, 2028. We haven’t read that school calendar yet.'],
    ['a year we no longer keep', '2025-01-01', 'tk8', 'We don’t know about Wednesday, January 1, 2025. We only keep this school year and the next.'],
    ['a day off in the past', '2026-10-02', 'tk8', 'There was no school on Friday, October 2. It was a teacher work day.'],
    ['what the district calls a recess', '2027-05-28', 'tk8', 'No school on Friday, May 28. It’s a day off for students. Students are back Tuesday, June 1.'],
    ['a school day in the past', '2026-12-18', 'tk8', 'There was school on Friday, December 18.'],
  ])('%s', (_, day, level, answer) => {
    expect(read(day, level)).toBe(answer);
  });

  // People skim. "No school … January 5" would tell them the opposite of "No school until January 5".
  test('every day we know, the words that turn the meaning around are bold', () => {
    const hidden: string[] = [];
    for (let day = '2026-06-30'; day <= '2028-07-01'; day = add(day, 1))
      for (const level of ['tk8', 'high'] as const) {
        // The headline has to be true on its own. The other lines are allowed a plain "we haven't read".
        for (const line of answerFor(years, day, level, '2026-12-24')) {
          const quiet = line.replace(/<b>.*?<\/b>/g, '…');
          if (/\b(no|back|until|starts|don’t)\b/i.test(quiet) && !quiet.startsWith('We ') && !quiet.includes('We haven’t')) hidden.push(line);
        }
      }
    expect(hidden).toEqual([]);
  });
});

test('dates in a list', () => {
  const plain = (from: Day, through: Day) => words(span(from, through));
  expect(plain('2027-01-04', '2027-01-04')).toBe('Mon, Jan 4');
  expect(plain('2026-12-21', '2027-01-01')).toBe('Dec 21 to Jan 1');
  expect(plain('2027-03-17', '2027-03-19')).toBe('Mar 17 to 19');
});

test('today is the day in Danville, not where the server is', () => {
  expect(pacificToday(new Date('2026-12-24T07:59:00Z'))).toBe('2026-12-23');
  expect(pacificToday(new Date('2026-12-24T08:00:00Z'))).toBe('2026-12-24');
  expect(pacificToday(new Date('2027-07-01T06:59:00Z'))).toBe('2027-06-30');
});
