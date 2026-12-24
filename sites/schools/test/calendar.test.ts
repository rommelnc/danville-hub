import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { add, isSchoolDay, isWeekend, loadCalendar, nextSchoolDay, readCalendar, schoolOn, type Day } from '../src/index.ts';

const years = loadCalendar();
const yaml = readFileSync(new URL('../calendar.yaml', import.meta.url), 'utf8');

function* eachDay(from: Day, through: Day) {
  for (let day = from; day <= through; day = add(day, 1)) yield day;
}
const schoolWeek = (from: Day, through: Day) => [...eachDay(from, through)].filter((day) => !isWeekend(day));

/** What the district's PDF prints: each month's count of school days, and its list of dates. */
function printed(year: string) {
  const months: { month: string; students: number; dates: { days: Day[]; label: string }[] }[] = [];
  for (const line of readFileSync(new URL(`district/${year}.txt`, import.meta.url), 'utf8').trim().split('\n')) {
    const heading = /^## (\d{4}-\d{2}), (\d+) students$/.exec(line);
    const entry = /^(\d+)(?:([-/])(\d+))? (.+)$/.exec(line);
    if (heading) months.push({ month: heading[1]!, students: Number(heading[2]), dates: [] });
    else if (entry) {
      const { month, dates } = months.at(-1)!;
      const on = (date: string) => `${month}-${date.padStart(2, '0')}`;
      const [, from, joint, to, label] = entry as unknown as [string, string, string?, string?, string?];
      // "23-27" is a range, "25/27" is two days.
      dates.push({ label: label!, days: !to ? [on(from)] : joint === '/' ? [on(from), on(to)] : schoolWeek(on(from), on(to)) });
    } else if (!line.startsWith('#')) throw new Error(`Can't read "${line}"`);
  }
  return months;
}

/** What we call a day that the district's PDF prints as `label`. */
const ourWords = (label: string) =>
  label
    .replace(/ \(.*\)$/, '')
    .replace(/^Floating Work Day$/, 'Teacher work day')
    .replace(/^TK-12 Staff Development Day$/, 'Staff training day')
    .replace(/^TK-8 Conferences$/, 'Parent conferences')
    .replace(/^(First|Last) Day of School$/, '$1 day of school')
    .replace(/^School Recess$/, 'Day off for students')
    .replace(/ Break$/, ' break')
    .replace(/^President's Day Holiday$/, 'Presidents’ Day')
    .replace(/(?: Day)? Holiday$/, ' Day');

describe.each(years)('$year matches the district’s PDF', (year) => {
  const months = printed(year.year);
  const labelled = (words: RegExp) =>
    [...new Set(months.flatMap(({ dates }) => dates.filter(({ label }) => words.test(label)).flatMap(({ days }) => days)))]
      .filter((day) => year.first <= day && day <= year.last)
      .sort();
  const listed = (list: { from: Day; through: Day }[]) => list.flatMap(({ from, through }) => schoolWeek(from, through));

  test('first and last day of school', () => {
    expect(labelled(/^First Day of School/)).toEqual([year.first]);
    expect(labelled(/^Last Day of School/)).toEqual([year.last]);
  });

  test('days off', () => {
    expect(listed(year.off)).toEqual(labelled(/Holiday|Work Day|Staff Development|Break|Recess/));
  });

  test('the reason for each day off and short day', () => {
    const labels = (day: Day) => months.flatMap(({ dates }) => dates.filter(({ days }) => days.includes(day)).map(({ label }) => label));
    for (const { from, why } of year.off) expect(labels(from).map((label) => ourWords(label)), from).toContain(why);
    for (const { from, why } of year.short) expect(labels(from).map((label) => ourWords(label)), from).toContain(why);
  });

  test('short days', () => {
    expect(listed(year.short)).toEqual(labelled(/Min\. Day/));
    expect(listed(year.short.filter(({ grades }) => grades === 'tk8'))).toEqual(labelled(/^TK-8 .*Min\. Day/));
  });

  test('finals', () => {
    expect(listed(year.finals)).toEqual(labelled(/Final/));
  });

  test('school days in each month, and 180 in the year', () => {
    expect(months).toHaveLength(12);
    const count = (month: string) => [...eachDay(year.covers.from, year.covers.through)].filter((d) => d.startsWith(month) && isSchoolDay(years, d)).length;
    expect(months.map(({ month }) => [month, count(month)])).toEqual(months.map(({ month, students }) => [month, students]));
    expect(months.reduce((sum, { students }) => sum + students, 0)).toBe(180);
  });
});

describe('is there school', () => {
  test.each([
    ['2026-12-18', 'on', 'the day before winter break'],
    ['2026-12-19', 'weekend', 'a Saturday next to a break'],
    ['2026-12-24', 'off', 'in winter break'],
    ['2027-01-04', 'off', 'a work day right after the break'],
    ['2027-01-05', 'on', 'the first day back'],
    ['2027-06-04', 'summer', 'the day after the last day'],
    ['2027-08-11', 'summer', 'the day before school starts again'],
    ['2027-08-12', 'short', 'the first day of the next year'],
    ['2026-06-30', 'unknown', 'before the calendars we have read'],
    ['2028-07-01', 'unknown', 'after the calendars we have read'],
  ])('%s: %s, %s', (day, state) => {
    expect(schoolOn(years, day, 'tk8').state).toBe(state);
  });

  test('conferences are short days for TK to 8th grade only', () => {
    expect(schoolOn(years, '2027-03-18', 'tk8')).toMatchObject({ state: 'short', through: '2027-03-19' });
    expect(schoolOn(years, '2027-03-18', 'high')).toEqual({ state: 'on', finals: false });
  });

  test('finals are for high school only', () => {
    expect(schoolOn(years, '2027-06-01', 'high')).toEqual({ state: 'on', finals: true });
    expect(schoolOn(years, '2027-06-01', 'tk8')).toEqual({ state: 'on', finals: false });
    expect(schoolOn(years, '2027-06-03', 'high')).toMatchObject({ state: 'short', finals: true });
  });

  test('the next school day skips weekends, breaks and summer, and stops where our calendars end', () => {
    expect(nextSchoolDay(years, '2026-12-18')).toBe('2027-01-05');
    expect(nextSchoolDay(years, '2027-06-03')).toBe('2027-08-12');
    expect(nextSchoolDay(years, '2028-06-01')).toBeNull();
    expect(nextSchoolDay(years, '2030-01-01')).toBeNull();
  });
});

describe('a calendar that can’t be right is refused', () => {
  test.each([
    ['a range that ends before it starts', 'from: 2026-11-23, through: 2026-11-27', 'from: 2026-11-23, through: 2026-11-20', /ends before it starts/],
    ['a day off on a weekend', 'from: 2026-09-07', 'from: 2026-09-06', /weekend/],
    ['days out of order', 'from: 2026-10-02', 'from: 2026-08-31', /out of order/],
    ['a day off outside the year', 'from: 2027-05-31, why: Memorial Day', 'from: 2027-06-07, why: Memorial Day', /outside the school year/],
    ['a short day in a break', 'from: 2027-03-17, through: 2027-03-19', 'from: 2027-04-05, through: 2027-04-07', /both a school day and a day off/],
    ['a gap between two years', 'covers: { from: 2027-07-01', 'covers: { from: 2027-07-02', /the day after/],
    ['a date that doesn’t exist', 'last: 2027-06-03', 'last: 2027-06-31', /date/i],
    ['a misspelled word', 'checked:', 'cheked:', /cheked/],
  ])('%s', (_, right, wrong, problem) => {
    expect(yaml).toContain(right);
    expect(() => readCalendar(yaml.replace(right, wrong))).toThrow(problem);
  });
});
