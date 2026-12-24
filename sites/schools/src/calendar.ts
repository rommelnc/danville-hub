import { readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { z } from 'zod';
import { add, isWeekend, type Day } from './days.ts';

const day = z.iso.date();
const words = z.string().trim().min(1);
const webPage = z.url({ protocol: /^https$/ });

/** A day, or several in a row. Without "through" it is one day. */
const days = { from: day, through: day.optional() };
const fillIn = <T extends { from: Day; through?: Day | undefined }>(range: T) => ({ ...range, through: range.through ?? range.from });

const schoolYear = z
  .strictObject({
    year: z.string().regex(/^\d{4}-\d{2}$/),
    covers: z.strictObject({ from: day, through: day }),
    first: day,
    last: day,
    source: z.strictObject({ title: words, page: webPage, url: webPage, approved: day, checked: day }),
    off: z.array(z.strictObject({ ...days, why: words }).transform(fillIn)),
    short: z.array(z.strictObject({ ...days, why: words, grades: z.enum(['all', 'tk8']) }).transform(fillIn)),
    finals: z.array(z.strictObject(days).transform(fillIn)),
  })
  .superRefine((year, problem) => {
    const say = (message: string) => problem.addIssue({ code: 'custom', message: `${year.year}: ${message}` });
    if (!(year.covers.from <= year.first && year.first < year.last && year.last <= year.covers.through))
      say('the first and last day of school must be in order, inside the days it covers');
    for (const [name, list] of Object.entries({ off: year.off, short: year.short, finals: year.finals })) {
      list.forEach(({ from, through }, i) => {
        if (through < from) say(`${name}: ${from} ends before it starts`);
        if (from < year.first || through > year.last) say(`${name}: ${from} is outside the school year`);
        if (isWeekend(from) || isWeekend(through)) say(`${name}: ${from} starts or ends on a weekend`);
        const before = list[i - 1];
        if (before && from <= before.through) say(`${name}: ${from} is out of order, or listed twice`);
      });
    }
    for (const { from, through } of [...year.short, ...year.finals])
      if (year.off.some((off) => from <= off.through && off.from <= through)) say(`${from} is both a school day and a day off`);
  });

export type SchoolYear = z.infer<typeof schoolYear>;

const schoolYears = z
  .array(schoolYear)
  .min(1)
  .refine((years) => years.every((y, i) => i === 0 || y.covers.from === add(years[i - 1]!.covers.through, 1)), {
    error: 'each school year must start covering the day after the one before it ends',
  });

/** Reads the calendar, and throws if anything in it can't be right. */
export function readCalendar(yaml: string): SchoolYear[] {
  return schoolYears.parse(parse(yaml));
}

export const loadCalendar = () => readCalendar(readFileSync(new URL('../calendar.yaml', import.meta.url), 'utf8'));

/** TK to 8th grade, or high school. They share days off, but not every short day. */
export type Level = 'tk8' | 'high';

export type SchoolDay =
  | { state: 'on'; finals: boolean }
  | { state: 'short'; from: Day; through: Day; why: string; finals: boolean }
  | { state: 'off'; from: Day; through: Day; why: string }
  | { state: 'weekend' }
  /** Before the first day of school or after the last one. */
  | { state: 'summer' }
  /** We have not read a calendar that covers this day. Never guess. */
  | { state: 'unknown' };

const on = <T extends { from: Day; through: Day }>(list: T[], day: Day) => list.find((r) => r.from <= day && day <= r.through);

/** Is there school on this day? Only from the district's calendar: a school can add short days of its own. */
export function schoolOn(years: SchoolYear[], day: Day, level: Level): SchoolDay {
  const year = years.find(({ covers }) => covers.from <= day && day <= covers.through);
  if (!year) return { state: 'unknown' };
  if (day < year.first || day > year.last) return { state: 'summer' };
  if (isWeekend(day)) return { state: 'weekend' };
  const off = on(year.off, day);
  if (off) return { state: 'off', from: off.from, through: off.through, why: off.why };
  const finals = level === 'high' && !!on(year.finals, day);
  const short = on(year.short.filter(({ grades }) => grades === 'all' || grades === level), day);
  return short ? { state: 'short', from: short.from, through: short.through, why: short.why, finals } : { state: 'on', finals };
}

export const isSchoolDay = (years: SchoolYear[], day: Day) => ['on', 'short'].includes(schoolOn(years, day, 'tk8').state);

/** The first school day after this one, or null when it is past the calendars we have read. */
export function nextSchoolDay(years: SchoolYear[], day: Day): Day | null {
  for (let next = add(day, 1); schoolOn(years, next, 'tk8').state !== 'unknown'; next = add(next, 1))
    if (isSchoolDay(years, next)) return next;
  return null;
}
