/** A whole day, "2026-12-24". Never a moment, so it can't shift with the time zone. Comparing two days is comparing two strings. */
export type Day = string;

const at = (day: Day) => new Date(`${day}T12:00:00Z`);

export function add(day: Day, days: number): Day {
  const date = at(day);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** 0 is Sunday, 6 is Saturday. */
export const weekday = (day: Day) => at(day).getUTCDay();
export const isWeekend = (day: Day) => weekday(day) % 6 === 0;

/** The day it is here, wherever the reader or the server is. */
export const pacificToday = (now = new Date()): Day =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);

/** The day people ask about. After 3 p.m. school is out, so it's tomorrow: midnight is nine hours after 3 p.m. */
export const opensOn = (now = new Date()): Day => pacificToday(new Date(+now + 9 * 36e5));

export const daysBetween = (from: Day, to: Day) => Math.round((+at(to) - +at(from)) / 864e5);

export const say = (day: Day, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', ...options })
    .format(at(day))
    .replace(/ (\d+)(?=$|,)/, '\u00a0$1'); // keeps "January 5" on one line
