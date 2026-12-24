// The parts of the school year page that change with the day and the grades. The build writes them into the page and the
// browser writes them again, from this one place, so the page reads the same with scripts off.
import type { SchoolYear } from './calendar.ts';
import { add, daysBetween, say, weekday, type Day } from './days.ts';
import { schoolOn, type Level } from './school-day.ts';
import { SUMMER } from './summer.ts';
import { ahead, answerFor, currentYear, LEVELS, long, short, span } from './words.ts';

export interface View {
  years: SchoolYear[];
  today: Day;
  /** The day the big sentence answers for. */
  asked: Day;
  level: Level;
  /** In a browser, which knows what day it is: say "today" and "tomorrow". The built page keeps to the date, so an old copy is still true. */
  live?: boolean;
  /** Where the shared line drawings are. */
  icons: string;
}

export const icon = (icons: string, name: string) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="${icons}#icon-${name}"/></svg>`;
const unknown = (icons: string, html: string) => `<div class="unknown">${icon(icons, 'ask')}<p>${html}</p></div>`;
const yearName = (year: SchoolYear) => year.year.replace('-', '–');

export function answerHtml({ years, asked, level, today, live }: View): string {
  const [first, ...rest] = answerFor(years, asked, level, today, live);
  const meant = `${Number(asked.slice(0, 4)) + 1}${asked.slice(4)}`;
  if (asked < years[0]!.covers.from && schoolOn(years, meant, level).state !== 'unknown') rest.push(`Did you mean <a href="?day=${meant}${level === 'high' ? '&amp;grades=high' : ''}" data-day="${meant}">${long(meant)}, ${meant.slice(0, 4)}</a>?`);
  return [`<h1>${first}</h1>`, ...rest.map((line) => `<p>${line}</p>`)].join(' ');
}

/** The day we read the oldest of the calendars the page shows or links to. */
const checkedDay = (years: SchoolYear[]) => [SUMMER.checked, ...years.map(({ source }) => source.checked)].sort()[0]!;

/** The same dashed box on every page when nobody has checked its facts for more than 90 days. */
export function staleHtml({ years, today, icons }: View): string {
  const checked = checkedDay(years);
  if (daysBetween(checked, today) <= 90) return '';
  const day = say(checked, { month: 'long', day: 'numeric', year: 'numeric' });
  return unknown(icons, `We last checked this on ${day}, so it may have changed. Open <a href="${years[0]!.source.page}">the official calendar</a> before you count on it.`);
}

const KINDS = { off: 'off', short: 'half', summer: 'out' } as Record<string, string>;

function cell({ years, today, asked, level, live }: View, day: Day): string {
  const s = schoolOn(years, day, level);
  const off = s.state === 'off';
  const now = live && day === today; // a built page doesn't know what day it is read
  // Days off in a row are drawn as one bar, with round ends.
  const joins = (n: 1 | -1) => add(day, n).slice(0, 7) === day.slice(0, 7) && schoolOn(years, add(day, n), level).state === 'off';
  const classes = ['d', KINDS[s.state], 'finals' in s && s.finals && 'test', now && 'now', off && !joins(-1) && 'l', off && !joins(1) && 'r'];
  const words = { on: 'school', off: `no school${off ? `, ${s.why}` : ''}`, short: `short day${s.state === 'short' ? `, ${s.why}` : ''}`, summer: 'summer', weekend: '', unknown: '' }[s.state];
  const finals = 'finals' in s && s.finals ? ', finals' : '';
  return `<td><button type="button" class="${classes.filter(Boolean).join(' ')}" data-day="${day}" tabindex="-1" aria-pressed="${day === asked}" aria-label="${long(day)}: ${words}${finals}${now ? ', today' : ''}"><span>${Number(day.slice(8))}</span></button></td>`;
}

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

function month(view: View, year: SchoolYear, first: Day): string {
  const mine = (day: Day) => day.slice(0, 7) === first.slice(0, 7);
  let rows = '';
  for (let monday = add(first, -((weekday(first) + 6) % 7)); monday < first || mine(monday); monday = add(monday, 7)) {
    const week = WEEKDAYS.map((_, i) => add(monday, i));
    if (week.some(mine) && week[4]! >= year.first && week[0]! <= year.last) rows += `<tr>${week.map((day) => (mine(day) ? cell(view, day) : '<td></td>')).join('')}</tr>`;
  }
  const newYear = first.startsWith(year.first.slice(0, 7)) || first.slice(5, 7) === '01';
  return `<div class="month"><h3>${say(first, { month: 'long' })}${newYear ? ` <span class="soft">${first.slice(0, 4)}</span>` : ''}</h3><table><thead><tr>${WEEKDAYS.map((name) => `<th scope="col" abbr="${name}">${name[0]}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>`;
}

const fold = (view: View, open: boolean, title: string, html: string) =>
  `<details class="gone"${open ? ' open' : ''}><summary>${title}<span class="turn">${icon(view.icons, 'down')}</span></summary>${html}</details>`;

function monthsOf(year: SchoolYear): Day[] {
  const months: Day[] = [];
  for (let first = `${year.first.slice(0, 7)}-01`; first <= year.last; first = `${add(first, 31).slice(0, 7)}-01`) months.push(first);
  return months;
}
const grid = (view: View, year: SchoolYear, months: Day[]) => `<div class="year">${months.map((first) => month(view, year, first)).join('')}</div>`;

/** This school year, with the months behind us folded away, then the next one, folded. */
export function yearsHtml(view: View): string {
  const { years, today, asked } = view;
  const now = currentYear(years, today);
  const months = monthsOf(now);
  const thisMonth = `${today.slice(0, 7)}-01`;
  const gone = today > now.last ? [] : months.filter((first) => first < thisMonth);
  const name = (first: Day) => say(first, { month: 'long' });
  const next = years[years.indexOf(now) + 1];
  return [
    gone.length ? fold(view, asked >= now.first && asked < thisMonth, gone.length > 1 ? `${name(gone[0]!)} to ${name(gone.at(-1)!)}` : name(gone[0]!), grid(view, now, gone)) : '',
    grid(view, now, months.filter((first) => !gone.includes(first))),
    next ? fold(view, asked >= next.first && asked <= next.last, `Next school year, ${yearName(next)}`, grid(view, next, monthsOf(next))) : '',
  ].join('');
}

/** During a break, its row asks about today, not about the day it began. */
const row = (today: Day, from: Day, through: Day, why: string) => `<li><button type="button" data-day="${from < today && today <= through ? today : from}"><b>${why}</b><span class="num">${span(from, through)}</span></button></li>`;

function lists(view: View, year: SchoolYear, heading = 'h3'): string {
  const { over, off, short: shortDays, finals } = ahead(year, view.level, view.today);
  const list = (title: string, items: { from: Day; through: Day; why?: string }[], tag = 'h3') =>
    items.length ? `<${tag}>${title}</${tag}><ul class="offs">${items.map(({ from, through, why }) => row(view.today, from, through, why ?? 'Finals')).join('')}</ul>` : '';
  const more = over ? '' : ' ahead';
  return list(`Days off${more}`, off, heading) + list(`Short days${more}`, shortDays) + list(`Finals${more}`, finals);
}

/** Every date in words, for this school year and the next. */
export function datesHtml(view: View): string {
  const now = currentYear(view.years, view.today);
  const next = view.years[view.years.indexOf(now) + 1];
  return lists(view, now, 'h2') + (next ? fold(view, false, `Dates for ${yearName(next)}`, lists(view, next)) : '');
}

export function keyHtml({ level, live }: View): string {
  const kinds = [['off l r', 'No school'], ['half', 'Short day'], ...(level === 'high' ? [['test', 'Finals']] : []), ...(live ? [['now', 'Today']] : []), ['you', 'The day in the answer']];
  return kinds.map(([kind, name]) => `<li><span class="d ${kind}"></span>${name}</li>`).join('');
}

/** Under the key: what our words mean, and what we decided that the district doesn't say. */
export const noteFor = (level: Level) =>
  'The district calls a short day a “minimum day.” Schools can add their own, and those aren’t here. ' +
  `The district’s calendar doesn’t say which grades have finals. We show them for high school${level === 'high' ? '' : ' only'}.`;

/** The button to the PDF behind the school year on screen. */
export function pdfHtml({ years, today, icons }: View): string {
  const { year, source } = currentYear(years, today);
  return `<a class="btn quiet" href="${source.url}">Open the district’s ${year.replace('-', '–')} calendar (PDF)${icon(icons, 'out')}</a>`;
}

export const titleFor = (level: Level) => `The school year for ${level === 'high' ? 'high school' : LEVELS.tk8}`;

/** "2 official sources, checked Dec 23", with the year once it isn't this year. */
export function checkedOn({ years, today }: View): string {
  const checked = checkedDay(years);
  return short(checked) + (checked.slice(0, 4) === today.slice(0, 4) ? '' : `, ${checked.slice(0, 4)}`);
}
