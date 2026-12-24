// The parts of the front page that change with the day, the hour and the reader's garbage day. The build writes them, and
// the browser writes them again, from this one place.
import type { Town } from '@danville-hub/design/astro/towns.ts';
import { daysBetween, say, weekday, type Day } from '@danville-hub/schools/days.ts';
import { long, short } from '@danville-hub/schools/words.ts';
import { and } from '../today/days.ts';
import type { GarbageDay } from '../today/garbage.ts';
import { todaysLines, type Known, type Line, type Now } from '../today/lines.ts';
import { icon, tile, type Art } from '../who/row.ts';
import { afterThat, twoWeeks, twoWeeksFrom, type Kind, type WeeksRow } from './weeks.ts';

/** An official page, and the day someone last opened it. */
export interface Source {
  title: string;
  url: string;
  checked: Day;
}
export interface FrontData extends Known, Art {
  town: Town;
  /** After this many days without a check, a fact counts as old. */
  staleAfter: number;
  /** By name in sources.yaml. The school calendars are on their own. */
  pages: Record<string, Source>;
  /** The addresses of the pages the lines lead to. */
  school: string;
  who: string;
}
export type Moment = Omit<Now, 'town'>;

const TILES: Record<Line['about'], string> = { school: 'pack', offices: 'tower', library: 'book', garbage: 'bin', trees: 'tree', day: 'cal' };
/** The same, by the name of a row in the two weeks. */
const ROWS: Record<string, Line['about']> = { School: 'school', 'Town offices': 'offices', Libraries: 'library', Garbage: 'garbage', 'Holiday trees': 'trees', 'Holiday tree': 'trees' };
/** What we may have to call old, for the box under the answer. */
const NAMES: Record<Line['about'], string> = { school: 'the school calendar', offices: 'the town offices’ closing days', library: 'the library’s closing days', garbage: 'the garbage days', trees: 'the garbage days', day: '' };

const linesFor = (data: FrontData, now: Moment) => todaysLines(data, { ...now, town: data.town });

/** Each line starts with the picture of its service, and leads to the page or the part of this page that says more. */
export function linesHtml(data: FrontData, now: Moment): string {
  const href: Record<Line['about'], string> = { school: data.school, offices: `${data.who}#around-town`, library: `${data.who}#school-and-library`, garbage: '#two-weeks', trees: '#two-weeks', day: '#two-weeks' };
  return linesFor(data, now)
    .map(({ about, html }, i) => {
      const line = `<a class="line" href="${href[about]}">${tile(data, TILES[about])}<span>${html}\u00a0${icon(data, 'go')}</span></a>`;
      return i === 0 ? `<h1>${line}</h1>` : `<p>${line}</p>`;
    })
    .join('');
}

/** The same lines as plain text, with their date: what a search result or a shared link says. */
export const summary = (data: FrontData, now: Moment) =>
  `${long(now.day)}: ${linesFor(data, now).map(({ html }) => html.replace(/<[^>]+>/g, '')).join(' ')}`.replaceAll('\u00a0', ' ');

function calendars({ years }: FrontData, day: Day): Source[] {
  const year = years.find(({ last }) => day <= last) ?? years.at(-1)!;
  return [{ title: `School district calendar, ${year.year.replace('-', '–')} (PDF)`, url: year.source.url, checked: year.source.checked }];
}
const pagesOf = (data: FrontData, names: string[], day: Day) => names.flatMap((name) => (name === 'school' ? calendars(data, day) : [data.pages[name]!]));
const oldest = (pages: Source[]) => pages.map(({ checked }) => checked).sort()[0]!;
/** "Dec 23", with the year when it was another one. */
const checkedOn = (day: Day, today: Day) => `${short(day)}${day.slice(0, 4) === today.slice(0, 4) ? '' : `, ${day.slice(0, 4)}`}`;

/** Says which lines and rows rest on a page nobody has opened for 90 days. */
export function staleHtml(data: FrontData, now: Moment): string {
  const rows = rowsFor(data, now).flatMap(({ name, sources }) => (sources.length > 0 ? [{ about: ROWS[name]!, sources }] : []));
  const old = [...linesFor(data, now), ...rows].flatMap(({ about, sources }) =>
    pagesOf(data, about === 'school' ? ['school'] : sources, now.day)
      .filter(({ checked }) => daysBetween(checked, now.day) > data.staleAfter)
      .map((page) => ({ page, name: NAMES[about] })),
  );
  if (old.length === 0) return '';
  const names = and([...new Set(old.map(({ name }) => name))]);
  const day = say(oldest(old.map(({ page }) => page)), { month: 'long', day: 'numeric', year: 'numeric' });
  return `<div class="unknown">${icon(data, 'ask')}<p>We last checked ${names} on ${day}, so this may have changed. Open the official page before you count on it.</p></div>`;
}

export function sourcesHtml(data: FrontData, now: Moment): string {
  const names = [...linesFor(data, now).flatMap(({ about, sources }) => (about === 'school' ? ['school'] : sources)), ...rowsFor(data, now).flatMap(({ sources }) => sources)];
  const pages = pagesOf(data, [...new Set(names)], now.day);
  return `<summary>${icon(data, 'source')}<span>${pages.length} official sources, checked ${checkedOn(oldest(pages), now.day)}</span><span class="turn">${icon(data, 'down')}</span></summary>
    <ul>${pages.map(({ title, url }) => `<li><a href="${url}">${title}</a></li>`).join('')}</ul>`;
}

const rowsFor = (data: FrontData, now: Moment) => twoWeeks(data, { ...now, town: data.town });

/** What a row of the two weeks says, for someone who can't see it change. */
export const rowWords = (data: FrontData, now: Moment, name: string) => rowsFor(data, now).find((row) => row.name === name)?.words ?? '';

function bar({ days, name }: WeeksRow): string {
  const parts: { kind: Kind; at: number; long: number }[] = [];
  days.forEach((kind, i) => {
    const last = parts.at(-1);
    // Two pickups in a row are two pickups.
    if (last?.kind === kind && !(kind === 'yours' && name === 'Garbage')) last.long++;
    else parts.push({ kind, at: i + 1, long: 1 });
  });
  return `<div class="bar" aria-hidden="true">${parts.map(({ kind, at, long: wide }) => `<i${kind === 'open' ? '' : ` class="${kind}"`} style="grid-column:${at}/span ${wide}"></i>`).join('')}</div>`;
}
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
const PICK = {
  day: `<span class="mine" hidden>Tell us your day and we’ll mark it: <span>${DAYS.map((name, i) => `<button type="button" data-bin="${i + 1}">${name}</button>`).join('')}</span></span>`,
  change: '<button type="button" class="textlink" data-bin="0">Change my day</button>',
};

export function weeksHtml(data: FrontData, now: Moment): string {
  const rows = rowsFor(data, now);
  const heads = twoWeeksFrom(now.day).map((day, i) => {
    const classes = [weekday(day) % 6 === 0 && 'rest', i === 0 && 'is-today'].filter(Boolean).join(' ');
    return `<span${classes ? ` class="${classes}"` : ''}><small>${say(day, { weekday: 'narrow' })}</small>${Number(day.slice(8))}</span>`;
  });
  const pages = pagesOf(data, [...new Set(rows.flatMap(({ sources }) => sources))], now.day);
  return `<div class="weeks"><div class="days" aria-hidden="true">${heads.join('')}</div>
    <ul>${rows.map((row) => `<li><h3>${row.name}</h3><p>${row.words}.${row.pick ? ` ${PICK[row.pick]}` : ''}</p>${bar(row)}</li>`).join('')}</ul></div>
    <p class="receipt">${icon(data, 'source')}<span>${pages.map(({ title, url }) => `<a href="${url}">${title}</a>`).join(', ')}. Checked ${checkedOn(oldest(pages), now.day)}</span></p>`;
}

const later = (data: FrontData, now: Moment) =>
  afterThat(data, { ...now, town: data.town })
    .map(({ from, what, more }) => `<li><p class="day"><small>${say(from, { month: 'short' })}</small>${Number(from.slice(8))}</p><div><h3>${what}</h3><p class="soft small">${more}</p></div></li>`)
    .join('');

export const laterHtml = (data: FrontData, now: Moment) => later(data, now) || '<li><p class="soft">We don’t have later dates yet.</p></li>';

export const isGarbageDay = (day: number): day is GarbageDay => [1, 2, 3, 4, 5].includes(day);
