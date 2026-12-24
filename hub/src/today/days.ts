// How to say a day, and how sure we are about it.
import { add, daysBetween, say, weekday, type Day } from '@danville-hub/schools/days.ts';
import { long, short } from '@danville-hub/schools/words.ts';
import { WEEKDAYS, type Closings, type Hours, type Range } from './types.ts';

export const inside = ({ from, through }: Range, day: Day) => from <= day && day <= through;
export const nameOf = (day: Day) => say(day, { weekday: 'long' });

/** "today", "tomorrow", "Friday" within a week, or "Monday, January 4" further out. */
export function when(day: Day, today: Day): string {
  const days = daysBetween(today, day);
  if (days === 0) return 'today';
  if (days === 1) return 'tomorrow';
  return days > 1 && days < 7 ? nameOf(day) : long(day);
}
/** 17 is "5", 8.5 is "8:30". */
export function clock(hour: number): string {
  const whole = Math.floor(hour);
  const minutes = Math.round((hour - whole) * 60);
  return `${whole > 12 ? whole - 12 : whole}${minutes ? `:${minutes}` : ''}`;
}
export const and = (items: string[]) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`);

const FIXED: Record<string, string> = {
  '01-01': 'New Year’s Day',
  '03-31': 'Cesar Chavez Day',
  '06-19': 'Juneteenth',
  '07-04': 'Independence Day',
  '11-11': 'Veterans Day',
  '12-24': 'Christmas Eve',
  '12-25': 'Christmas Day',
  '12-31': 'New Year’s Eve',
};
/** Month, weekday, which one in the month. Memorial Day is the last Monday, so it is worked out apart. */
const FLOATING: [month: number, weekday: number, which: number, name: string][] = [
  [1, 1, 3, 'Martin Luther King Jr. Day'],
  [2, 1, 3, 'Presidents’ Day'],
  [9, 1, 1, 'Labor Day'],
  [10, 1, 2, 'Indigenous Peoples’ Day'],
  [11, 4, 4, 'Thanksgiving'],
];
/**
 * The public holiday on this day, if there is one, also when it moves to a Friday or a Monday.
 * It never tells us that an office is closed. It tells us when not to guess.
 */
export function holiday(day: Day): string | undefined {
  const month = Number(day.slice(5, 7));
  const date = Number(day.slice(8));
  const on = weekday(day);
  const fixed = (other: Day) => FIXED[other.slice(5)];
  const moved = fixed(day) ?? (on === 5 ? fixed(add(day, 1)) : on === 1 ? fixed(add(day, -1)) : undefined);
  if (moved) return moved;
  if (month === 5 && on === 1 && date > 24) return 'Memorial Day';
  if (month === 11 && on === 5 && date > 22 && date < 30) return 'the day after Thanksgiving';
  return FLOATING.find(([m, d, which]) => m === month && d === on && which === Math.ceil(date / 7))?.[3];
}

/** "Nov 25 and 26, which are holidays", or "Jan 18, a holiday". `name` writes a day: short unless told otherwise. */
export const dayList = (days: Day[], name = short) => and(days.map((day, i) => (i > 0 && days[i - 1]!.slice(0, 7) === day.slice(0, 7) ? String(Number(day.slice(8))) : name(day))));
export const holidays = (days: Day[], name = short) => `${dayList(days, name)}, ${days.length === 1 ? 'a holiday' : 'which are holidays'}`;

/**
 * closed: the office's list says so. known: the list covers the day, and says nothing.
 * usual: the list doesn't reach an ordinary day. unsure: it doesn't reach a public holiday.
 */
export type Sure = 'closed' | 'known' | 'usual' | 'unsure';
export function sure({ covers, closed }: Closings, day: Day): Sure {
  if (closed.some((range) => inside(range, day))) return 'closed';
  return inside(covers, day) ? 'known' : holiday(day) ? 'unsure' : 'usual';
}

/** The hours an office really keeps on a day, or nothing when it's closed. */
export function hoursOn(hours: Hours, closings: Closings, day: Day): [opens: number, closes: number] | undefined {
  const usual = hours[WEEKDAYS[weekday(day)]!];
  if (!usual || sure(closings, day) === 'closed') return undefined;
  const early = closings.early.find(({ on }) => on === day);
  return [usual[0], Math.min(usual[1], early?.closes ?? 24)];
}
/** The first day an office opens, from this day on. A holiday its list doesn't reach is skipped, because we can't vouch for it. */
export function nextOpen(hours: Hours, closings: Closings, from: Day): Day {
  let day = from;
  while (!hoursOn(hours, closings, day) || sure(closings, day) === 'unsure') day = add(day, 1);
  return day;
}
