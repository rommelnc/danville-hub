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
