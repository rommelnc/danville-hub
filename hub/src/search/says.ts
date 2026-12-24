// The answer to a question about a day, a week or a break. The first line is the headline. The words follow
// docs/design/look-and-feel.md, "Open, closed, and days we don't know".
import type { Town } from '@danville-hub/design/astro/towns.ts';
import { add, weekday, type Day } from '@danville-hub/schools/days.ts';
import { nextSchoolDay, schoolOn } from '@danville-hub/schools/school-day.ts';
import { answerFor, LEVELS, long, reason } from '@danville-hub/schools/words.ts';
import type { Asked } from '@danville-hub/search';
import { and, clock, holiday, hoursOn, nameOf, nextOpen, sure } from '../today/days.ts';
import { dial, phoneText } from '../phone.ts';
import { libraryOf } from '../today/lines.ts';
import type { Closings, Hours } from '../today/types.ts';
import type { SearchData } from './data.ts';

type Years = SearchData['years'];
const b = (text: string) => `<b>${text}</b>`;
const UNREAD = 'We haven’t read that school calendar yet.';
/** "Tuesday, January 5", with the year when it isn't this one's near future. */
const dated = (day: Day, today: Day) => (Math.abs(Date.parse(day) - Date.parse(today)) < 300 * 864e5 ? long(day) : `${long(day)}, ${day.slice(0, 4)}`);

function forDay(years: Years, day: Day, level: 'tk8' | 'high' | 'both', today: Day): string[] {
  const lines = answerFor(years, day, level === 'high' ? 'high' : 'tk8', today);
  const high = level === 'both' && schoolOn(years, day, 'high');
  return high && 'finals' in high && high.finals ? [...lines, 'High schools have finals.'] : lines;
}

function forWeek(years: Years, monday: Day): string[] {
  const days = [0, 1, 2, 3, 4].map((i) => ({ day: add(monday, i), ...schoolOn(years, add(monday, i), 'tk8') }));
  const week = `the week of ${long(monday).replace(/^\w+, /, '')}`;
  if (days.some(({ state }) => state === 'unknown')) return [`${b(`We don’t know about ${week}`)}.`, UNREAD];
  const off = days.filter(({ state }) => state === 'off' || state === 'summer');
  const short = days.filter(({ state }) => state === 'short');
  if (off.length === 5) {
    const back = nextSchoolDay(years, days[4]!.day);
    return [`${b(`No school ${week}`)}.`, back ? `Students are ${b(`back ${long(back)}`)}.` : UNREAD];
  }
  const names = (list: typeof days) => and(list.map(({ day }) => nameOf(day)));
  const why = [...new Set(off.flatMap((day) => (day.state === 'off' ? [reason(day.why)] : [])))];
  const some = short.length > 0 && schoolOn(years, short[0]!.day, 'high').state !== 'short' ? `, for ${LEVELS.tk8}` : '';
  return [
    off.length > 0 ? `${b(`School ${week}, except ${names(off)}`)}.` : `${b('School every day')} ${week}.`,
    ...(why.length > 0 ? [`It’s ${and(why)}.`] : []),
    ...(short.length > 0 ? [`${b(`${names(short)} ${short.length > 1 ? 'are short days' : 'is a short day'}`)}${some}.`] : []),
  ];
}

function forBreak(years: Years, name: string, typed: string | undefined, today: Day): string[] {
  const unknown = (year: string) => [`${b(`We don’t know about ${name.replace(/^[WS]/, (letter) => letter.toLowerCase())} ${year}`)}.`, UNREAD];
  if (name === 'Summer') {
    const year = years.find(({ last }) => (typed ? last.startsWith(typed) : (nextSchoolDay(years, last) ?? last) > today));
    if (!year) return unknown(typed ?? '');
    const next = nextSchoolDay(years, year.last);
    return [`Summer starts after ${b(dated(year.last, today))}, the last day of school.`, next ? `${b(`School starts again ${dated(next, today)}`)}.` : UNREAD];
  }
  // The district calls Thanksgiving's a fall break in some years.
  const same = (why: string) => why === name || (name === 'Thanksgiving break' && why === 'Fall break');
  const breaks = years.flatMap(({ off }) => off.filter(({ why }) => same(why)));
  const found = typed ? breaks.find(({ from, through }) => from.startsWith(typed) || through.startsWith(typed)) : (breaks.find(({ through }) => through >= today) ?? breaks.at(-1));
  if (!found) return unknown(typed ?? '');
  const back = nextSchoolDay(years, found.through);
  const was = found.through < today;
  return [
    `${name} ${was ? 'was' : 'is'} ${b(`${dated(found.from, today)}, to ${dated(found.through, today)}`)}.`,
    ...(back ? [was ? `Students came back ${dated(back, today)}.` : `Students are ${b(`back ${dated(back, today)}`)}.`] : []),
  ];
}

/** One office on one day. `open` and `closed` are the verbs for its name: "is" or "are". */
function forHours(name: string, are: 'is' | 'are', hours: Hours, closings: Closings, day: Day, today: Day, phone: string | undefined): string[] {
  const now = hoursOn(hours, closings, day);
  const how = sure(closings, day);
  const on = dated(day, today);
  const [it, s] = are === 'is' ? ['It', 's'] : ['They', ''];
  if (!now) {
    const next = nextOpen(hours, closings, add(day, 1));
    const known = sure(closings, next) === 'known';
    const again = `${it} ${b(`${known ? `open${s}` : 'should open'} again ${dated(next, today)}`)} at ${clock(hoursOn(hours, closings, next)![0])}.`;
    return [day < today ? `${b(`${name} ${are === 'is' ? 'was' : 'were'} closed`)} on ${b(on)}.` : `${b(`${name} ${are} closed on ${on}`)}.`, ...(next >= today ? [again] : [])];
  }
  if (how === 'unsure') {
    const call = phone ? `: <a class="num" href="${dial(phone)}">${phoneText(phone)}</a>` : '';
    return [`${b(`We don’t know if ${name.replace(/^Town/, 'town')} ${are} open on ${on}`)}.`, `It’s ${holiday(day)}, and our list of closings doesn’t reach it. Call before you go${call}.`];
  }
  const early = closings.early.some((other) => other.on === day);
  const verb = day < today && how === 'known' ? (are === 'is' ? 'was' : 'were') : how === 'known' ? are : 'should be';
  return [
    `${b(`${name} ${verb} open ${clock(now[0])} to ${clock(now[1])} on ${on}`)}.`,
    ...(early ? [day < today ? 'It closed early that day.' : 'It closes early that day.'] : []),
    ...(how === 'usual' && weekday(day) !== 0 ? ['Those are the usual hours. Our list of closings doesn’t reach that day.'] : []),
  ];
}

export function saysAbout(asked: Asked, town: Town, today: Day, { years, services, offices }: Pick<SearchData, 'years' | 'services' | 'offices'>): string[] {
  const phoneOf = (need: string) => offices.find((row) => row.need === need)?.phone;
  switch (asked.about) {
    case 'school':
      return forDay(years, asked.day, asked.level, today);
    case 'school-week':
      return forWeek(years, asked.monday);
    case 'school-break':
      return forBreak(years, asked.name, asked.year, today);
    case 'no-such-day':
      return [`${b(asked.says)}`, 'Try another date.'];
    case 'hours': {
      if (asked.office !== 'library') return forHours(services.offices.name, 'are', services.offices.hours, services.offices.closings, asked.day, today, phoneOf('Anything else at the town'));
      const { name, hours } = libraryOf(services, town);
      return forHours(name, 'is', hours, services.libraryClosings, asked.day, today, phoneOf(name));
    }
  }
}
