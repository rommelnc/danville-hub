/**
 * The big sentence on the front page: one short line for each service that is not running as usual, then the useful basics
 * when little is different. The words are in docs/design/look-and-feel.md, "The big sentence".
 *
 * People skim, so the bold words must be true when they are all you read, and "until", "back" and "closed" are always
 * bold: "No school … January 5" would say the opposite of "No school until January 5".
 */
import type { Town } from '@danville-hub/design/astro/towns.ts';
import type { SchoolYear } from '@danville-hub/schools';
import { add, daysBetween, weekday, type Day } from '@danville-hub/schools/days.ts';
import { isSchoolDay, nextSchoolDay, schoolOn } from '@danville-hub/schools/school-day.ts';
import { long, reason } from '@danville-hub/schools/words.ts';
import { and, clock, holiday, hoursOn, inside, nameOf, nextOpen, sure, when } from './days.ts';
import { pickup, type GarbageDay } from './garbage.ts';
import type { Hauler, Range, Services } from './types.ts';

export interface Line {
  about: 'school' | 'offices' | 'library' | 'garbage' | 'trees' | 'day';
  html: string;
  /** Not as usual. */
  news: boolean;
  /** Something to do tonight, so it comes before the rest. */
  first?: boolean;
  /** Names in sources.yaml. The school's calendars have their own. */
  sources: string[];
}
export interface Now {
  day: Day;
  /** 0 to 24. */
  hour: number;
  town: Town;
  /** When they told us. */
  garbageDay?: GarbageDay | undefined;
}
export interface Known {
  years: SchoolYear[];
  services: Services;
}

const b = (text: string) => `<b>${text}</b>`;

export const haulerOf = (services: Services, town: Town) => services.garbage[town === 'san-ramon' ? 'aci' : 'republic'];
export const libraryOf = (services: Services, town: Town) => services.libraries[town === 'san-ramon' ? 'san-ramon' : 'danville'];

function schoolLine(years: SchoolYear[], day: Day, hour: number): Line {
  const line = (html: string, news = true): Line => ({ about: 'school', html, news, sources: [] });
  const asked = hour >= 15 ? add(day, 1) : day; // once school is out, people are asking about tomorrow
  const soon = when(asked, day);
  const school = schoolOn(years, asked, 'tk8');
  const next = nextSchoolDay(years, asked);
  if (school.state === 'unknown') return line('We haven’t read the next school calendar yet.');
  if (school.state === 'summer') {
    if (!next) return line('It’s summer. We haven’t read the next school calendar yet.');
    const days = daysBetween(day, next);
    return line(days === 1 ? `${b('School starts tomorrow')}.` : `${b('School starts')} in ${days} days, on ${b(long(next))}.`);
  }

  const year = years.find(({ covers }) => inside(covers, asked))!;
  if (asked === year.first || asked === year.last) {
    const short = school.state === 'short' ? ', with a short day' : '';
    return line(`${b(`School ${asked === year.last ? 'ends' : 'starts'} ${soon}`)}${short}.`);
  }
  if (school.state === 'short') {
    const only = schoolOn(years, asked, 'high').state === 'short' ? '' : ' for TK–8';
    if (asked === school.through) return line(`A ${b(`short school day ${soon}`)}${only}.`);
    return line(`${b('Short school days')}${only} ${b(`through ${when(school.through, day)}`)}.`);
  }
  if (school.state === 'on') {
    let before = add(asked, -1);
    while (schoolOn(years, before, 'tk8').state === 'weekend') before = add(before, -1);
    if (schoolOn(years, before, 'tk8').state === 'off') return line(`${b(`School is back ${soon}`)}.`);
    const usual = `${b(`School ${soon}`)}, as usual.`;
    const off = year.off.find(({ from }) => from > asked);
    if (!off) return line(`${usual} The ${b(`last day is ${long(year.last)}`)}.`, false);
    if (daysBetween(day, off.from) > 6) return line(`${usual} The ${b(`next day off is ${long(off.from)}`)}.`, false);
    const back = nextSchoolDay(years, off.from)!;
    const several = off.from !== off.through || year.off.some(({ from }) => from > off.from && from < back);
    // "From Monday until Monday" reads like a slip.
    const from = nameOf(off.from) === nameOf(back) ? long(off.from) : when(off.from, day);
    return line(several ? `${b(`No school from ${from} until ${long(back)}`)}.` : `${b(`No school ${when(off.from, day)}`)}, for ${reason(off.why)}.`);
  }

  // A day off, or a weekend.
  const back = next!;
  if (!year.off.some(({ from, through }) => through >= asked && from < back)) return line(`${b(`School is back ${when(back, day)}`)}.`, false);
  if (daysBetween(day, back) === 1) return line(`${b('No school today')}. Students are ${b('back tomorrow')}.`);
  return line(`${b(`No school until ${long(back)}`)}.`);
}

/**
 * Whether a kid could be missing school: there is school today, or tomorrow. After 3 p.m. today's is over, as in the line about
 * school. That line can be about the next day off instead, on an ordinary school morning too.
 */
export const schoolSoon = (years: SchoolYear[], day: Day, hour: number) => (hour < 15 && isSchoolDay(years, day)) || isSchoolDay(years, add(day, 1));

/** Only Danville's offices, around a closing on their own list or a public holiday past its end. We haven't found a list for the others. */
function officesLine({ offices }: Services, { day, hour, town }: Now): Line | undefined {
  if (town !== 'danville') return undefined;
  const { name, hours, closings } = offices;
  const doubt = [day, add(day, 1)].find((other) => {
    const open = hoursOn(hours, closings, other);
    return open && (other > day || hour < open[1]) && sure(closings, other) === 'unsure';
  });
  if (doubt)
    return { about: 'offices', html: `${b(`We don’t know if ${name.replace(/^T/, 't')} are open`)} ${when(doubt, day)}${doubt === day ? '. It’s' : ','} ${holiday(doubt)}.`, news: true, sources: [closings.source, offices.source] };
  // A list that ends on a Friday doesn't mean the offices open on Saturday.
  const opensAfter = ({ through }: Range) => nextOpen(hours, closings, add(through, 1));
  const closing = closings.closed.find((range) => add(range.from, -5) <= day && day <= opensAfter(range));
  if (!closing) return undefined;
  const line = (html: string): Line => ({ about: 'offices', html: `${html}.`, news: true, sources: [closings.source, offices.source] });
  const opens = opensAfter(closing);
  const lastDay = add(closing.from, -1);
  if (day < lastDay) return line(b(`${name} close ${when(closing.from, day)} until ${long(opens)}`));
  const today = hoursOn(hours, closings, day);
  if (day === lastDay && today && hour < today[1]) return line(`${b(`${name} are open today`)}, then ${b(`closed until ${long(opens)}`)}`);
  return line(b(day < opens ? `${name} are closed until ${when(opens, day)}` : `${name} are open again`));
}

function libraryLine(services: Services, { day, hour, town }: Now): Line {
  const { libraryClosings: closings } = services;
  const { name, hours, source } = libraryOf(services, town);
  const isClosed = (other: Day) => sure(closings, other) === 'closed';
  const openOn = (other: Day) => hoursOn(hours, closings, other);

  const news = (html: string): Line => ({ about: 'library', html: `${html}.`, news: true, sources: [closings.source] });
  // A closing on a day it never opens is not news.
  const closed = [0, 1, 2, 3, 4, 5].map((days) => add(day, days)).filter((other) => isClosed(other) && hoursOn(hours, { ...closings, closed: [] }, other));
  const days = closed.map((other) => when(other, day));
  const early = closings.early.find(({ on }) => on === day);
  if (early && hour < early.closes) return news(`${b(`Libraries close at ${clock(early.closes)} today`)}${days.length > 0 ? `, and ${b(`don’t open ${and(days)}`)}` : ''}`);
  if (days.length > 0) return news(`${b('Libraries are closed')} ${and(days.map(b))}`);

  const usual = (html: string): Line => ({ about: 'library', html: `${html}.`, news: false, sources: [source, closings.source] });
  // Past the end of the list, only "should".
  const known = (other: Day) => sure(closings, other) === 'known';
  const today = openOn(day);
  if (today && sure(closings, day) === 'unsure') return { ...usual(`${b(`We don’t know if ${name} is open`)} today`), news: true };
  if (today && hour < today[0]) return usual(b(`${name} ${known(day) ? 'opens' : 'should open'} at ${clock(today[0])}`));
  if (today && hour < today[1]) return usual(b(`${name} ${known(day) ? 'is' : 'should be'} open until ${clock(today[1])}`));
  const next = nextOpen(hours, closings, add(day, 1));
  return usual(b(`${name} ${known(next) ? 'opens' : 'should open'} ${when(next, day)} at ${clock(openOn(next)![0])}`));
}

function garbageLines(hauler: Hauler, { day, hour, garbageDay }: Now): Line[] {
  const { trees, moved, source } = hauler;
  const line = (html: string, news = true, about: Line['about'] = 'garbage'): Line => ({ about, html: `${html}.`, news, sources: [source] });
  const treesSoon = add(trees.from, -2) <= day && day <= trees.through;
  if (garbageDay) return [myGarbageLine(hauler, day, hour, garbageDay, treesSoon, line)];

  const lines: Line[] = [];
  const late = moved.filter((usual) => {
    const days = daysBetween(day, add(usual, 1));
    return days >= 0 && days < 6;
  });
  const [only] = late;
  if (only) {
    const names = b(`${and(late.map((usual) => `${nameOf(usual)}’s`))} garbage`);
    lines.push(line(late.length > 1 ? `${names} comes ${b('a day late')}` : `${names} is picked up ${b(when(add(only, 1), day))}`));
  }
  if (treesSoon) lines.push(line(`${b('Holiday trees')} go out on ${b('your garbage day')} ${day < trees.from ? 'next' : 'this'} week`, true, 'trees'));
  return lines;
}

function myGarbageLine(hauler: Hauler, day: Day, hour: number, mine: GarbageDay, treesSoon: boolean, line: (html: string, news?: boolean, about?: Line['about']) => Line): Line {
  const comesToday = pickup(hauler, day, mine).day === day;
  const next = pickup(hauler, comesToday && hour >= 12 ? add(day, 1) : day, mine);
  const days = daysBetween(day, next.day);
  const on = when(next.day, day);
  const tonight = days === 1 && hour >= 15;
  const tree = treesSoon && inside(hauler.trees, next.day); // the pickup before that week doesn't take trees
  const even = `even ${next.same ? 'on' : 'in the week of'} ${next.unsure}`;

  if (next.lost) {
    const thisWeek = weekday(day) > 0 && weekday(day) + days < 7;
    const what = tonight ? 'if garbage goes out tonight' : `about garbage ${thisWeek ? 'this' : 'next'} week`;
    return line(`${b(`We don’t know ${what}`)}, because of ${next.unsure}`);
  }
  if (tonight) {
    const doubt = next.same ? `even with ${next.unsure} tomorrow` : even;
    const html = next.unsure ? `${b('Garbage should go out tonight')}, ${doubt}` : b(`Garbage${tree ? ' and the holiday tree go' : ' goes'} out tonight`);
    return { ...line(html), first: true };
  }
  if (days === 0) {
    if (next.unsure) return line(`${b('Garbage day should be today')}, ${even}`);
    return line(`${b('Garbage day is today')}${next.moved ? ', a day late' : tree ? ', and the holiday tree can go too' : ''}`);
  }
  if (next.moved && days < 6) {
    const usual = add(next.day, -1);
    return line(`${b('Your garbage')} is picked up ${b(on)}, not ${usual === day ? 'today' : nameOf(usual)}`);
  }
  if (tree) return line(`${b('Your holiday tree')} goes out ${b(on)}, with the garbage`, true, 'trees');
  return line(next.unsure ? `Your ${b(`next garbage day should be ${on}`)}, ${even}` : `Your ${b(`next garbage day is ${on}`)}`, false);
}

export function todaysLines({ years, services }: Known, now: Now): Line[] {
  const { day, hour, town } = now;
  const offices = officesLine(services, now);
  const lines = [schoolLine(years, day, hour), ...(offices ? [offices] : []), libraryLine(services, now), ...garbageLines(haulerOf(services, town), now)];
  const news = lines.filter((line) => line.news).sort((x, y) => Number(y.first ?? false) - Number(x.first ?? false));
  const basics = lines.filter((line) => !line.news);
  if (news.length > 0) return news.length > 1 ? news : [...news, ...basics];
  const { state } = schoolOn(years, hour >= 15 ? add(day, 1) : day, 'tk8');
  if (state === 'on' || state === 'short') return basics;
  return [{ about: 'day', html: `An ${b(`ordinary ${nameOf(day)}`)}.`, news: false, sources: [] }, ...basics];
}
