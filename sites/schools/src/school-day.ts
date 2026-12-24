// The rules only, without the reading and checking in calendar.ts, so that a page can send them to a browser.
import type { SchoolYear } from './calendar.ts';
import { add, isWeekend, type Day } from './days.ts';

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
