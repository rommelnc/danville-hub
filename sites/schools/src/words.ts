// How a page says what the calendar says. The patterns are in docs/design/look-and-feel.md, "The big sentence".
import type { SchoolYear } from './calendar.ts';
import { add, daysBetween, say, type Day } from './days.ts';
import { nextSchoolDay, schoolOn, type Level } from './school-day.ts';

export const LEVELS: Record<Level, string> = { tk8: 'TK to 8th grade', high: 'High school' };

/** "Tuesday, January 5" */
export const long = (day: Day) => say(day, { weekday: 'long', month: 'long', day: 'numeric' });
/** "Jan 5" */
export const short = (day: Day) => say(day, { month: 'short', day: 'numeric' });
/** "Mon, Jan 4", "Dec 21 to Jan 1" or "Mar 17 to 19" */
export const span = (from: Day, through: Day) => {
  if (from === through) return say(from, { weekday: 'short', month: 'short', day: 'numeric' });
  return `${short(from)} to ${from.slice(0, 7) === through.slice(0, 7) ? Number(through.slice(8)) : short(through)}`;
};
/** The reason, ready to follow "it's": "winter break", "a teacher work day", "Presidents’ Day". */
export const reason = (why: string) =>
  (/^(Teacher|Staff|Day)\b/.test(why) ? 'a ' : '') + why.replace(/^(Winter|Spring|Fall|Teacher|Staff|Day)\b/, (word) => word.toLowerCase());

/**
 * Is there school on this day? One sentence to a line; the first is the headline.
 * People skim, so the bold words have to be true when they are all you read.
 */
export function answerFor(years: SchoolYear[], day: Day, level: Level, today: Day, live = false): string[] {
  const s = schoolOn(years, day, level);
  const past = day < today;
  // A day in another school year needs its year: "Tuesday, February 15, 2028".
  const near = Math.abs(daysBetween(today, day)) < 300;
  const name = near ? long(day) : say(day, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  const soon = !live ? '' : day === today ? 'today' : day === add(today, 1) ? 'tomorrow' : '';
  const dated = (what: string) => (soon ? `<b>${what} ${soon}</b>, ${name}` : `<b>${what}</b> on <b>${name}</b>`);
  const headline = `${past ? `There was ${dated('no school')}` : dated('No school')}.`;

  if (s.state === 'unknown')
    return [`<b>We don’t know about ${name}</b>.`, day < years[0]!.covers.from ? `We only keep calendars from ${say(years[0]!.covers.from, { month: 'long', year: 'numeric' })} on.` : 'We haven’t read that school calendar yet.'];

  const next = nextSchoolDay(years, day);
  if (s.state === 'summer') {
    if (past) return [headline, 'It was summer.'];
    return [headline, `It’s summer. ${next ? `<b>School starts ${long(next)}</b>.` : 'We haven’t read the calendar that says when school starts again.'}`];
  }
  if (s.state === 'off' || s.state === 'weekend') {
    // The first day of a break is past while the break goes on, and people still ask when it ends.
    const over = s.state === 'off' ? s.through < today : past;
    const back = !over && next && `Students are <b>back ${add(day, 1) === next ? (soon === 'today' ? 'tomorrow' : 'the next day') : long(next)}</b>.`;
    return [headline, `${over ? 'It was' : 'It’s'} ${s.state === 'off' ? reason(s.why) : 'the weekend'}.`, ...(back ? [back] : [])];
  }
  if (s.state === 'short') {
    const some = level === 'tk8' && schoolOn(years, day, 'high').state === 'on'; // younger grades only
    const why = /conferences/.test(s.why) ? `for ${s.why.toLowerCase()}` : `the ${s.why.toLowerCase()}`;
    return [`${past ? 'It was a' : 'A'} ${dated('short day')}${some ? `, for <b>${LEVELS.tk8}</b>` : ''}.`, `${past ? 'It was' : 'It’s'} ${why}${s.finals ? ', and finals' : ''}.`, ...(past ? [] : ['Check your school’s bell schedule for the time it lets out.'])];
  }
  if (past) return [`There was ${dated('school')}.`];
  const note = s.finals ? 'It’s a finals day.' : level === 'high' && schoolOn(years, day, 'tk8').state === 'short' ? `It’s a short day for ${LEVELS.tk8} only.` : '';
  const year = years.find(({ last }) => day <= last)!;
  const off = year.off.find(({ from }) => from > day);
  return [`Yes, there’s ${dated('school')}.`, ...(note ? [note] : []), `The <b>${off ? `next day off is ${long(off.from)}` : `last day of school is ${long(year.last)}`}</b>.`];
}

/** The school year people are asking about: this one, or the next once this one is over. */
export const currentYear = (years: SchoolYear[], today: Day) => years.find(({ last }) => today <= last) ?? years.at(-1)!;

/** Days off, short days and finals still ahead. When the year is over, all of them. */
export function ahead(year: SchoolYear, level: Level, today: Day) {
  const over = today > year.last;
  const coming = <T extends { through: Day }>(list: T[]) => list.filter(({ through }) => over || through >= today);
  return {
    over,
    off: coming(year.off),
    short: coming(year.short.filter(({ grades }) => grades === 'all' || grades === level)),
    finals: level === 'high' ? coming(year.finals) : [],
  };
}

/** What a search result or a shared link says. The school year and every date are written out, so an old copy is still true. */
export function summaryFor(years: SchoolYear[], today: Day): string {
  const year = currentYear(years, today);
  const dates = [
    ...(today < year.first ? [`first day of school, ${short(year.first)}`] : []),
    ...ahead(year, 'tk8', today).off.map(({ from, through, why }) => `${reason(why).replace(/^a /, '')}, ${from === through ? short(from) : span(from, through)}`),
    `last day of school, ${short(year.last)}`,
  ];
  return `San Ramon Valley public schools, ${year.year.replace('-', '–')}. Dates ahead: ${dates.slice(0, 4).join('; ')}.`.replaceAll('\u00a0', ' ');
}
