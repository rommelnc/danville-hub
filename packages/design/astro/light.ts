/** The color of the hills and the sky, from the date and the hour in the valley. Rebuilt from preview/today.js. */

export type Season = 'green' | 'turning' | 'gold' | 'rain';
export type Sky = 'morning' | 'day' | 'evening' | 'dusk' | 'night';

/**
 * The season and the sky at this moment. `dark`: the reader's device is set to dark.
 * Page.astro copies this function into the page as text, so it can't use anything outside itself.
 */
export function lightAt(now: Date, dark: boolean): { season: Season; sky: Sky } {
  const clock = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Los_Angeles',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    hourCycle: 'h23',
  });
  const part = Object.fromEntries(clock.formatToParts(now).map(({ type, value }) => [type, Number(value)]));
  const { year, month, day, minute, ...rest } = part as Record<'year' | 'month' | 'day' | 'hour' | 'minute', number>;
  const hour = rest.hour + minute / 60;
  /** How far the valley's clock is ahead of UTC, in hours: -8, or -7 in summer. */
  const offset = Math.round((Date.UTC(year, month - 1, day, rest.hour, minute) - now.getTime()) / 36e5);
  const dayOfYear = (Date.UTC(year, month - 1, day) - Date.UTC(year, 0, 1)) / 864e5;

  const season = month === 5 ? 'turning' : month === 11 ? 'rain' : month === 12 || month < 5 ? 'green' : 'gold';

  const tilt = ((-23.44 * Math.PI) / 180) * Math.cos(((2 * Math.PI) / 365) * (dayOfYear + 10));
  const halfDay = (Math.acos(-Math.tan((37.8 * Math.PI) / 180) * Math.tan(tilt)) / Math.PI) * 12;
  const noon = 12.13 + offset + 8;
  const rise = noon - halfDay;
  const set = noon + halfDay;
  if (dark) return { season, sky: hour > set - 1.5 && hour < set + 0.75 ? 'dusk' : 'night' };
  if (hour > rise - 1 && hour < rise + 2) return { season, sky: 'morning' };
  return { season, sky: hour >= rise + 2 && hour <= set - 1.5 ? 'day' : 'evening' };
}

export const seasonOf = (now: Date): Season => lightAt(now, false).season;
export const skyOf = (now: Date, dark: boolean): Sky => lightAt(now, dark).sky;
