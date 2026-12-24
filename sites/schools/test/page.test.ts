import { expect, test } from 'vitest';
import { add, daysBetween, loadCalendar, weekday, type Day, type Level } from '../src/index.ts';
import { answerHtml, checkedOn, datesHtml, keyHtml, noteFor, pdfHtml, staleHtml, yearsHtml, type View } from '../src/page.ts';

const years = loadCalendar();
const view = (today: Day, asked = today, level: Level = 'tk8'): View => ({ years, today, asked, level, live: true, icons: 'icons.svg' });
const text = (html: string) => html.replace(/<[^>]+>/g, ' ').replaceAll('\u00a0', ' ').replace(/\s+/g, ' ').trim();
const day = (html: string, date: Day) => new RegExp(`<button[^>]*data-day="${date}"[^>]*>`).exec(html)?.[0].replaceAll('\u00a0', ' ') ?? '';
const folds = (html: string) => [...html.matchAll(/<details class="gone"( open)?><summary>([^<]+)/g)].map(([, open, title]) => [title, !!open]);

test('the year folds the months behind us and the next school year away', () => {
  expect(folds(yearsHtml(view('2026-12-24')))).toEqual([['August to November', false], ['Next school year, 2027–28', false]]);
  expect(folds(yearsHtml(view('2026-09-10')))).toEqual([['August', false], ['Next school year, 2027–28', false]]);
  expect(folds(yearsHtml(view('2026-08-20')))).toEqual([['Next school year, 2027–28', false]]);
});

test('a day someone asked for is never folded away', () => {
  expect(folds(yearsHtml(view('2026-12-24', '2026-10-02')))[0]).toEqual(['August to November', true]);
  expect(folds(yearsHtml(view('2026-12-24', '2027-11-11')))[1]).toEqual(['Next school year, 2027–28', true]);
});

test('once the last day is behind us, the next school year comes first', () => {
  const html = yearsHtml(view('2027-06-04'));
  expect(folds(html)).toEqual([]);
  expect(day(html, '2027-08-12')).toContain('half');
  expect(day(html, '2027-06-03')).toBe('');
});

test('every weekday of both school years is there once, and says itself in full', () => {
  const html = yearsHtml(view('2026-12-24', '2027-01-05', 'high'));
  const all = [...html.matchAll(/data-day="([\d-]+)"/g)].map(([, date]) => date);
  expect(new Set(all).size).toBe(all.length);
  expect(day(html, '2026-12-24')).toContain('aria-label="Thursday, December 24: no school, Winter break, today"');
  expect(day(html, '2027-01-05')).toMatch(/aria-pressed="true".*aria-label="Tuesday, January 5: school"/);
  expect(day(html, '2027-06-03')).toContain('aria-label="Thursday, June 3: short day, Last day of school, finals"');
  expect(day(html, '2027-03-18')).toContain('Thursday, March 18: school"');
  expect(day(yearsHtml(view('2026-12-24')), '2027-03-18')).toContain('short day, Parent conferences"');
});

test('days off in a row join into one bar, with round ends', () => {
  const html = yearsHtml(view('2026-12-24'));
  const shape = (date: Day) => /class="([^"]*)"/.exec(day(html, date))![1];
  expect([shape('2027-02-15'), shape('2027-02-16')]).toEqual(['d off l', 'd off r']);
  expect(shape('2027-01-01')).toBe('d off l r'); // the break began in another month
});

test('the lists hold what is still ahead, in words', () => {
  const tk8 = text(datesHtml(view('2027-03-18')));
  expect(tk8).toContain('Days off ahead Spring break Apr 2 to 9 Day off for students Fri, May 28 Memorial Day Mon, May 31 Short days ahead Parent conferences Mar 17 to 19 Last day of school Thu, Jun 3 Dates for 2027–28');
  expect(tk8).not.toContain('Finals');
  const high = text(datesHtml(view('2027-03-18', undefined, 'high')));
  expect(high).toContain('Short days ahead Last day of school Thu, Jun 3 Finals ahead');
});

test('during a break, its row asks about today', () => {
  expect(datesHtml(view('2026-12-24'))).toContain('data-day="2026-12-24"><b>Winter break');
  expect(datesHtml(view('2026-12-18'))).toContain('data-day="2026-12-21"><b>Winter break');
});

test('a date typed with last year’s number offers the one people meant', () => {
  expect(text(answerHtml(view('2026-12-24', '2026-01-05')))).toContain('Did you mean Tuesday, January 5, 2027');
  // A link looks like something to tap, and works in a new tab. Its page opens on the same grades.
  expect(answerHtml(view('2026-12-24', '2026-01-05'))).toContain('<a href="?day=2027-01-05" data-day="2027-01-05">');
  expect(answerHtml({ ...view('2026-12-24', '2026-01-05'), level: 'high' })).toContain('<a href="?day=2027-01-05&amp;grades=high" data-day="2027-01-05">');
  expect(answerHtml(view('2026-12-24', '2029-01-05'))).not.toContain('Did you mean');
  expect(folds(yearsHtml(view('2026-12-24', '2029-01-05')))).toEqual([['August to November', false], ['Next school year, 2027–28', false]]);
});

test('finals are in the key for high school only', () => {
  expect(keyHtml(view('2026-12-24'))).not.toContain('Finals');
  expect(keyHtml(view('2026-12-24', undefined, 'high'))).toContain('Finals');
  for (const level of ['tk8', 'high'] as const) expect(noteFor(level)).toContain('doesn’t say which grades have finals');
});

test('facts nobody has checked for more than 90 days say so', () => {
  const old = years.map((year) => ({ ...year, source: { ...year.source, checked: '2026-12-23' } }));
  expect(staleHtml({ ...view('2027-03-23'), years: old })).toBe('');
  expect(text(staleHtml({ ...view('2027-03-24'), years: old }))).toBe('We last checked this on December 23, 2026, so it may have changed. Open the official calendar before you count on it.');
  expect(text(checkedOn({ ...view('2027-01-01'), years: old }))).toBe('Dec 23, 2026');
});

test('a built page doesn’t mark a day as today, because it can be read on another one', () => {
  const built = { ...view('2026-12-24'), live: false };
  expect(day(yearsHtml(built), '2026-12-24')).not.toMatch(/today|now/);
  expect(keyHtml(built)).not.toContain('Today');
});

test('the button opens the calendar of the school year on screen', () => {
  expect(pdfHtml(view('2027-06-03'))).toContain(years[0]!.source.url);
  expect(pdfHtml(view('2027-06-04'))).toContain(years[1]!.source.url);
});

test('every day of finals has its bar, on a short day too', () => {
  const html = yearsHtml(view('2026-12-24', undefined, 'high'));
  const shape = (date: Day) => /class="([^"]*)"/.exec(day(html, date))![1]!.split(' ');
  const finals = years.flatMap((year) => year.finals).flatMap(({ from, through }) => Array.from({ length: daysBetween(from, through) + 1 }, (_, i) => add(from, i)));
  expect(finals.length).toBeGreaterThan(6);
  for (const date of finals) if (weekday(date) % 6 !== 0) expect(shape(date), date).toContain('test');
  for (const last of ['2027-06-03', '2028-06-01']) expect(shape(last)).toEqual(expect.arrayContaining(['half', 'test']));
});
