import type { SchoolYear } from './calendar.ts';
import { add, daysBetween, type Day } from './days.ts';
import { schoolOn } from './school-day.ts';
import { long } from './words.ts';

/** Days when "no school" is the news on a school's own page, and when students are back. */
export interface Break {
  from: Day;
  through: Day;
  /** "Tuesday, January 5" */
  back: string;
}

/**
 * Days off, with the weekends that touch them, until two days before school is back: the night before, a sick kid is the
 * news again. A plain weekend isn't a break. One that runs into days we have no calendar for is left out.
 */
export function breaksFrom(years: SchoolYear[], today: Day): Break[] {
  const found: Break[] = [];
  const state = (day: Day) => schoolOn(years, day, 'tk8').state;
  const closed = (day: Day) => ['off', 'summer', 'weekend'].includes(state(day));
  for (let day = today; state(day) !== 'unknown'; day = add(day, 1)) {
    if (!closed(day)) continue;
    const from = day;
    let isBreak = false;
    // Today can be the last weekend of a break that began before it.
    for (let before = add(from, -1); closed(before); before = add(before, -1)) isBreak ||= state(before) !== 'weekend';
    for (; closed(day); day = add(day, 1)) isBreak ||= state(day) !== 'weekend';
    if (state(day) === 'unknown') break;
    if (isBreak && daysBetween(from, day) > 1) found.push({ from, through: add(day, -2), back: long(day) });
  }
  return found;
}
