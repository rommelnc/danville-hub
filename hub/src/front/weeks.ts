/**
 * The next two weeks, one row for each service. The words say everything, and the bar shows the same thing: 14 columns,
 * one for each day. Then the next three dates after that. docs/design/look-and-feel.md, "Front page".
 */
import type { Town } from '@danville-hub/design/astro/towns.ts';
import { add, say, weekday, type Day } from '@danville-hub/schools/days.ts';
import type { SchoolYear } from '@danville-hub/schools';
import { isSchoolDay, nextSchoolDay, schoolOn } from '@danville-hub/schools/school-day.ts';
import { long, reason, short } from '@danville-hub/schools/words.ts';
import { and, clock, dayList, holiday, holidays, hoursOn, inside, nameOf, sure } from '../today/days.ts';
import { pickup } from '../today/garbage.ts';
import { haulerOf, libraryOf, type Known, type Now } from '../today/lines.ts';
import type { Closings, Hours, Range, Services } from '../today/types.ts';

/**
 * off: closed. half: a short day. yours: something goes out. unknown: we don't know. rest: closed as every week.
 * none: nothing that day. later: just after these two weeks. open: as usual.
 */
export type Kind = 'open' | 'off' | 'half' | 'yours' | 'unknown' | 'rest' | 'none' | 'later';
export interface WeeksRow {
  name: string;
  words: string;
  /** What each of the 14 days is. */
  days: Kind[];
  /** Names in sources.yaml, or "school" for the district's calendar. */
  sources: string[];
  /** Offers to mark the reader's garbage day, or to change it. */
  pick?: 'day' | 'change';
}

export const twoWeeksFrom = (day: Day) => Array.from({ length: 14 }, (_, i) => add(day, i));
const weekend = (day: Day) => weekday(day) % 6 === 0;
const sentences = (list: (string | false | undefined)[]) => list.filter(Boolean).join('. ');

/** "Dec 24, Dec 25 and Jan 1", or "Dec 25 to Jan 3". */
const spans = (ranges: Range[]) =>
  and(
    ranges.flatMap(({ from, through }) => {
      if (from === through) return [short(from)];
      if (add(from, 1) === through) return [short(from), short(through)];
      return [`${short(from)} to ${from.slice(0, 7) === through.slice(0, 7) ? Number(through.slice(8)) : short(through)}`];
    }),
  );

function schoolRow(years: SchoolYear[], days: Day[]): WeeksRow {
  const [day, end] = [days[0]!, days.at(-1)!];
  const stateOf = (other: Day) => schoolOn(years, other, 'tk8').state;
  const isOff = (other: Day) => ['off', 'summer'].includes(stateOf(other));
  const kind = (other: Day): Kind => {
    const state = stateOf(other);
    if (state === 'weekend') {
      const saturday = weekday(other) === 6;
      // A weekend inside a break is part of the break.
      return isOff(add(other, saturday ? 2 : 1)) && isOff(add(other, saturday ? -1 : -2)) ? 'off' : 'rest';
    }
    return ({ unknown: 'unknown', short: 'half', on: 'open', off: 'off', summer: 'off' } as const)[state];
  };
  const row = (words: string): WeeksRow => ({ name: 'School', words, days: days.map(kind), sources: ['school'] });
  if (stateOf(day) === 'unknown') return row('We haven’t read the next calendar yet');

  const soon = <T extends Range>(list: T[]) => list.filter(({ from, through }) => through >= day && from <= end).map((range) => ({ ...range, from: range.from < day ? day : range.from }));
  const offs = soon(years.flatMap(({ off }) => off));
  const halves = soon(years.flatMap((year) => year.short));
  const dates = (since: Day, then: string) => {
    const off = offs.filter(({ from }) => from >= since);
    // A short day that only the younger grades have says so.
    const half = (grades: 'all' | 'tk8') => {
      const list = halves.filter((one) => one.from >= since && one.grades === grades);
      const many = list.length > 1 || list[0]?.from !== list[0]?.through;
      return list.length > 0 && `Short day${many ? 's' : ''}${grades === 'all' ? '' : ' for TK–8,'} ${spans(list)}`;
    };
    return [off.length > 0 && `${then} ${spans(off)}`, half('all'), half('tk8')];
  };
  const out = !isSchoolDay(years, day) && (stateOf(day) === 'summer' || (offs[0] !== undefined && offs[0].from <= add(day, 2)));
  if (!out) return row(sentences(dates(day, 'Off')) || 'On every weekday');
  const back = nextSchoolDay(years, day);
  if (!back) return row('Off. We haven’t read when it starts again');
  // A work day after a break surprises people.
  const last = offs.filter(({ from }) => from < back).at(-1);
  const extra = last && last !== offs[0] && last.from === last.through && /work|training/.test(last.why) && `${long(last.from)}, is ${reason(last.why)}`;
  return row(sentences([`Off until ${long(back)}`, extra, ...dates(back, 'Then off')]));
}

/** An office with a list of closings. A public holiday that its list doesn't reach is dashed; the days around it are not. */
function officeRow(name: string, hours: Hours, closings: Closings, days: Day[], sources: string[]): WeeksRow {
  const usual = (day: Day) => hoursOn(hours, { ...closings, closed: [], early: [] }, day);
  const doubts = days.filter((day) => usual(day) && sure(closings, day) === 'unsure');
  const early = closings.early.filter(({ on }) => days.includes(on));
  const shut = closedDays(hours, closings).filter(({ from, through }) => through >= days[0]! && from <= days.at(-1)!);
  const words = sentences([
    shut.length > 0 && `Closed ${spans(shut.map(({ from, through }) => ({ from: from < days[0]! ? days[0]! : from, through })))}`,
    ...early.map(({ on, closes }) => `Close at ${clock(closes)} on ${short(on)}`),
    doubts.length > 0 && `We don’t know if they’re open ${holidays(doubts)}. Call before you go`,
  ]);
  const kind = (day: Day): Kind => {
    if (doubts.includes(day)) return 'unknown';
    if (shut.some((range) => inside(range, day))) return 'off';
    if (!usual(day)) return 'rest';
    return early.some(({ on }) => on === day) ? 'half' : 'open';
  };
  // Past the end of its list, "should".
  const vouched = days.every((day) => !usual(day) || sure(closings, day) !== 'usual');
  return { name, words: words || (vouched ? 'Usual hours' : 'Should keep usual hours'), days: days.map(kind), sources };
}

/** The town's or city's own list of closings. We haven't found one for the county. */
function listFor({ offices, cityClosings }: Services, town: Town): { name: string; hours: Hours; closings: Closings; sources: string[] } | undefined {
  if (town === 'danville') return { name: 'Town offices', hours: offices.hours, closings: offices.closings, sources: [offices.closings.source, offices.source] };
  return town === 'san-ramon' ? { name: 'City offices', hours: WEEKDAYS_ONLY, closings: cityClosings, sources: [cityClosings.source] } : undefined;
}
/** For the city, we only say which days. */
const WEEKDAYS_ONLY: Hours = { monday: [9, 17], tuesday: [9, 17], wednesday: [9, 17], thursday: [9, 17], friday: [9, 17] };

/** Its closings, without the days at either end when it never opens anyway. */
function closedDays(hours: Hours, closings: Closings): Range[] {
  const opens = (day: Day) => hoursOn(hours, { ...closings, closed: [], early: [] }, day);
  return closings.closed.flatMap(({ from, through }) => {
    const all: Day[] = [];
    for (let day = from; day <= through; day = add(day, 1)) all.push(day);
    const first = all.find(opens);
    return first ? [{ from: first, through }] : [];
  });
}

function garbageRows({ services }: Known, { town, garbageDay }: Now, days: Day[]): WeeksRow[] {
  const hauler = haulerOf(services, town);
  const { moved, unsure, trees, through } = hauler;
  const [day, end] = [days[0]!, days.at(-1)!];
  const sources = [hauler.source];
  if (garbageDay) {
    const mine: ReturnType<typeof pickup>[] = [];
    for (let from = day; ; ) {
      const next = pickup(hauler, from, garbageDay);
      if (next.day > end) break;
      mine.push(next);
      from = add(next.day, 1);
    }
    const doubt = mine.find((next) => next.unsure);
    const kind = (other: Day): Kind => {
      const found = mine.find((next) => next.day === other);
      return found ? (found.unsure ? 'unknown' : 'yours') : 'none';
    };
    const on = and(mine.map((next) => say(next.day, { weekday: 'short', month: 'short', day: 'numeric' })));
    const rows: WeeksRow[] = [{ name: 'Garbage', words: sentences([on, doubt && `${doubt.lost ? 'We don’t know' : `${hauler.name} doesn’t say`} if ${doubt.unsure} changes pickup`]), days: days.map(kind), sources, pick: 'change' }];
    const tree = pickup(hauler, trees.from, garbageDay).day;
    // It can fall just after these two weeks, and then the bar points on.
    if (tree >= day && tree <= add(end, 7)) rows.push({ name: 'Holiday tree', words: `Out ${long(tree)}, with the garbage`, days: days.map((other) => (other === tree ? 'yours' : tree > end && other === end ? 'later' : 'none')), sources });
    return rows;
  }

  // Yesterday's pickup can come today.
  const late = moved.filter((usual) => add(usual, 1) >= day && usual <= end);
  const doubts = days.filter((other) => !weekend(other) && (unsure.includes(other) || (other > through && holiday(other))));
  const names = [...new Set(late.map(nameOf))];
  const comes =
    names.length === 1
      ? `${names[0]}’s pickup moves to ${nameOf(add(late[0]!, 1))}${late.length > 1 ? ', both weeks' : ''}`
      : `${and(names.map((name) => `${name}’s`))} garbage comes a day late`;
  const rows: WeeksRow[] = [
    {
      name: 'Garbage',
      words: sentences([late.length > 0 && comes, ...doubts.map((other) => `${other > through ? 'We don’t know' : `${hauler.name} doesn’t say`} if ${holiday(other) ?? short(other)} changes pickup`)]) || 'No change that we know of',
      days: days.map((other): Kind => (doubts.includes(other) ? 'unknown' : moved.includes(add(other, -1)) ? 'yours' : moved.includes(other) ? 'off' : weekday(other) === 0 ? 'rest' : 'open')),
      sources,
      pick: 'day',
    },
  ];
  if (trees.from <= end && trees.through >= day) rows.push({ name: 'Holiday trees', words: `Out on your garbage day, ${spans([trees])}`, days: days.map((other) => (inside(trees, other) ? 'yours' : 'none')), sources });
  return rows;
}

export function twoWeeks(known: Known, now: Now): WeeksRow[] {
  const { years, services } = known;
  const days = twoWeeksFrom(now.day);
  const { libraryClosings } = services;
  const list = listFor(services, now.town);
  const rows = [schoolRow(years, days)];
  if (list) {
    const found = officeRow(list.name, list.hours, list.closings, days, list.sources);
    // We don't have the city's hours, so it has a row only when a day is different.
    if (now.town === 'danville' || found.days.some((kind) => kind === 'off' || kind === 'unknown')) rows.push(found);
  } else {
    const doubts = days.filter((day) => !weekend(day) && holiday(day));
    if (doubts.length > 0)
      rows.push({
        name: 'County offices',
        words: `We haven’t found their hours for ${holidays(doubts)}. Call before you go`,
        days: days.map((day) => (doubts.includes(day) ? 'unknown' : weekend(day) ? 'rest' : 'open')),
        sources: [],
      });
  }
  const { hours, source } = libraryOf(services, now.town);
  rows.push(officeRow('Libraries', hours, libraryClosings, days, [libraryClosings.source, source]));
  return [...rows, ...garbageRows(known, now, days)];
}

export interface Later {
  from: Day;
  what: string;
  more: string;
}
/** Three days worth knowing after the two weeks. Things on the same day share one entry. */
export function afterThat({ years, services }: Known, { day, town }: Now): Later[] {
  const end = add(day, 13);
  const { libraryClosings } = services;
  const list = listFor(services, town);
  const from = (ranges: Range[], what: string) => ranges.map((range) => ({ ...range, what, more: '' }));
  const all = [
    ...years.flatMap(({ off }) => off.map(({ why, ...range }) => ({ ...range, what: why === 'Day off for students' ? 'No school for students' : `No school: ${why}`, more: '' }))),
    ...years.flatMap((year) =>
      year.short.map(({ why, grades, ...range }) => (grades === 'all' ? { ...range, what: why, more: 'A short day' } : { ...range, what: 'Short school days for TK–8', more: why })),
    ),
    ...(list ? from(closedDays(list.hours, list.closings), `${list.name} are closed`) : []),
    ...from(closedDays(libraryOf(services, town).hours, libraryClosings), 'Libraries are closed'),
  ];
  // A holiday no list of theirs tells us about. Next to "Libraries are closed", saying nothing would read as "open".
  const unsure = (on: Day) => (list ? hoursOn(list.hours, list.closings, on) && sure(list.closings, on) === 'unsure' : !weekend(on) && holiday(on));
  const theirs = town === 'danville' ? 'town' : town === 'san-ramon' ? 'city' : 'county';
  const found = new Map<Day, Later & { through: Day }>();
  for (const { from: on, through, what, more } of all.sort((x, y) => (x.from < y.from ? -1 : x.from > y.from ? 1 : 0))) {
    if (on <= end) continue;
    const first = found.get(on);
    if (first) Object.assign(first, { more: sentences([first.more, what]), through: through > first.through ? through : first.through });
    else found.set(on, { from: on, through, what, more: sentences([on === through ? nameOf(on) : `Through ${long(through)}`, more]) });
  }
  return [...found.values()].slice(0, 3).map(({ from: on, through, what, more }) => {
    const all: Day[] = [];
    for (let other = on; other <= through; other = add(other, 1)) if (unsure(other)) all.push(other);
    const when = through === on ? '' : ` ${dayList(all)}`;
    return { from: on, what, more: sentences([more, all.length > 0 && `We don’t know if ${theirs} offices are open${when}`]) };
  });
}
