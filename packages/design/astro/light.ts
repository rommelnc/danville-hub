/** The color of the hills and the sky, from the date and the hour in the valley. Rebuilt from preview/today.js. */

export type Season = 'green' | 'turning' | 'gold' | 'rain';
export type Sky = 'morning' | 'day' | 'evening' | 'dusk' | 'night';

const clock = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Los_Angeles',
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: 'numeric',
  minute: 'numeric',
  hourCycle: 'h23',
});

function here(now: Date) {
  const part = Object.fromEntries(clock.formatToParts(now).map(({ type, value }) => [type, Number(value)]));
  const { year, month, day, hour, minute } = part as Record<'year' | 'month' | 'day' | 'hour' | 'minute', number>;
  /** How far the valley's clock is ahead of UTC, in hours: -8, or -7 in summer. */
  const offset = Math.round((Date.UTC(year, month - 1, day, hour, minute) - now.getTime()) / 36e5);
  const dayOfYear = (Date.UTC(year, month - 1, day) - Date.UTC(year, 0, 1)) / 864e5;
  return { month, hour: hour + minute / 60, offset, dayOfYear };
}

export function seasonOf(now: Date): Season {
  const { month } = here(now);
  if (month === 5) return 'turning';
  if (month === 11) return 'rain';
  return month === 12 || month < 5 ? 'green' : 'gold';
}

/** `dark`: the reader's device is set to dark. */
export function skyOf(now: Date, dark: boolean): Sky {
  const { hour, offset, dayOfYear } = here(now);
  const tilt = ((-23.44 * Math.PI) / 180) * Math.cos(((2 * Math.PI) / 365) * (dayOfYear + 10));
  const halfDay = (Math.acos(-Math.tan((37.8 * Math.PI) / 180) * Math.tan(tilt)) / Math.PI) * 12;
  const noon = 12.13 + offset + 8;
  const rise = noon - halfDay;
  const set = noon + halfDay;

  if (dark) return hour > set - 1.5 && hour < set + 0.75 ? 'dusk' : 'night';
  if (hour > rise - 1 && hour < rise + 2) return 'morning';
  return hour >= rise + 2 && hour <= set - 1.5 ? 'day' : 'evening';
}
