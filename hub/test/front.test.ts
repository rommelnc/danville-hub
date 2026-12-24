// The parts of the front page below the big sentence, against dates written out by hand from the official lists.
import { join } from 'node:path';
import { loadContent } from '@danville-hub/content';
import type { Town } from '@danville-hub/design/astro/towns.ts';
import { add, loadCalendar, weekday } from '@danville-hub/schools';
import { describe, expect, test } from 'vitest';
import { frontData } from '../src/front/data.ts';
import { laterHtml, linesHtml, sourcesHtml, staleHtml, summary, weeksHtml } from '../src/front/draw.ts';
import { afterThat, twoWeeks, twoWeeksFrom, type Kind } from '../src/front/weeks.ts';
import type { GarbageDay } from '../src/today/garbage.ts';
import { loadServices } from '../src/today/services.ts';
import { townIds } from '../src/who/list.ts';

const folder = join(import.meta.dirname, '../content');
const content = loadContent(folder);
const services = loadServices(folder, content.sources, '2026-12-24');
const known = { years: loadCalendar(), services };
const dataFor = (town: Town) => frontData({ content, ...known, town, to: (path) => path, icons: '', tiles: '' });

const row = (name: string, day: string, town: Town = 'danville', garbageDay?: GarbageDay) => twoWeeks(known, { day, hour: 0, town, garbageDay }).find((one) => one.name === name);
const SIXTY = Array.from({ length: 60 }, (_, i) => add('2026-12-24', i));
const range = (from: string, through: string) => {
  const list: string[] = [];
  for (let day = from; day <= through; day = add(day, 1)) list.push(day);
  return list;
};

describe('every bar of the next 60 days shows what the official lists say', () => {
  const FACTS: Record<string, Partial<Record<Kind, string[]>>> = {
    School: { off: [...range('2026-12-24', '2027-01-04'), '2027-01-16', '2027-01-17', '2027-01-18', ...range('2027-02-13', '2027-02-16')] },
    'Town offices': { off: range('2026-12-25', '2027-01-03'), unknown: ['2027-01-18', '2027-02-15'] },
    Libraries: { off: ['2026-12-24', '2026-12-25', '2027-01-01', '2027-01-18', '2027-02-15'], half: ['2026-12-31'] },
    Garbage: { off: ['2026-12-25', '2027-01-01'], yours: ['2026-12-26', '2027-01-02'], unknown: ['2027-02-15'] },
    'Holiday trees': { yours: range('2027-01-04', '2027-01-08') },
  };
  test.each(Object.entries(FACTS))('%s', (name, facts) => {
    const last = add('2026-12-24', 59);
    for (const today of SIXTY) {
      const found = row(name, today);
      twoWeeksFrom(today).forEach((day, i) => {
        // The list above stops at the last of the 60 days.
        if (!found || day > last) return;
        for (const kind of ['off', 'half', 'yours', 'unknown'] as const) {
          if (name === 'School' && weekday(day) % 6 === 0) continue;
          expect(found.days[i] === kind, `${name}, ${day} seen from ${today}, ${kind}`).toBe(facts[kind]?.includes(day) ?? false);
        }
      });
    }
  });
});

test('every town has 14 days in each row on each of the 60 days, with a source', () => {
  for (const day of SIXTY) {
    for (const town of townIds) {
      for (const garbageDay of [undefined, 1, 5] as const) {
        const rows = twoWeeks(known, { day, hour: 0, town, garbageDay });
        expect(rows.length).toBeGreaterThanOrEqual(3);
        for (const { name, days, sources, words } of rows) {
          expect(days, `${name} ${day}`).toHaveLength(14);
          // The one row about not having found a list has no list to point at.
          if (!words.includes('haven’t found')) expect(sources.length, `${name} ${day}`).toBeGreaterThan(0);
        }
      }
    }
  }
});

test.each([
  ['School', '2026-12-24', undefined, 'Off until Tuesday, January 5. Monday, January 4, is a teacher work day'],
  ['Town offices', '2026-12-24', undefined, 'Closed Dec 25 to Jan 3'],
  ['Town offices', '2026-12-30', undefined, 'Closed Dec 30 to Jan 3'],
  ['Town offices', '2027-01-10', undefined, 'We don’t know if they’re open Jan 18, a holiday. Call before you go'],
  ['Town offices', '2027-01-19', undefined, 'Should keep usual hours'],
  ['Libraries', '2027-01-25', undefined, 'Usual hours'],
  ['Libraries', '2028-01-24', undefined, 'Should keep usual hours'],
  ['Town offices', '2027-11-20', undefined, 'We don’t know if they’re open Nov 25 and 26, which are holidays. Call before you go'],
  ['School', '2027-03-08', undefined, 'Off Mar 12. Short days for TK–8, Mar 17 to 19'],
  ['School', '2027-10-11', undefined, 'Off Oct 15. Short days for TK–8, Oct 18 to 22'],
  ['School', '2027-05-24', undefined, 'Off May 28 and May 31. Short day Jun 3'],
  ['Garbage', '2027-02-08', undefined, 'Republic Services doesn’t say if Presidents’ Day changes pickup'],
  ['Garbage', '2027-02-08', 1, 'Mon, Feb 8 and Mon, Feb 15. Republic Services doesn’t say if Presidents’ Day changes pickup'],
  ['Libraries', '2026-12-24', undefined, 'Closed Dec 24, Dec 25 and Jan 1. Close at 5 on Dec 31'],
  ['Garbage', '2026-12-24', undefined, 'Friday’s pickup moves to Saturday, both weeks'],
  ['Garbage', '2026-12-26', undefined, 'Friday’s pickup moves to Saturday, both weeks'],
  ['Garbage', '2026-12-27', undefined, 'Friday’s pickup moves to Saturday'],
  ['Garbage', '2026-12-24', 5, 'Sat, Dec 26 and Sat, Jan 2'],
  ['Garbage', '2026-12-24', 1, 'Mon, Dec 28 and Mon, Jan 4'],
  ['Garbage', '2027-01-10', undefined, 'No change that we know of'],
  ['Holiday tree', '2026-12-24', 5, 'Out Friday, January 8, with the garbage'],
] as const)('%s, on %s, for garbage day %s: %s', (name, day, bin, words) => {
  expect(row(name, day, 'danville', bin)?.words.replaceAll('\u00a0', ' ')).toBe(words);
});

test('San Ramon hears about Thanksgiving’s two late days, and the days the city’s offices are closed, or may be', () => {
  expect(row('Garbage', '2027-11-20', 'san-ramon')?.words).toBe('Thursday’s and Friday’s garbage comes a day late');
  expect(row('City offices', '2027-11-20', 'san-ramon')?.words.replaceAll('\u00a0', ' ')).toBe('We don’t know if they’re open Nov 25 and 26, which are holidays. Call before you go');
  expect(row('City offices', '2026-12-24', 'san-ramon')?.words.replaceAll('\u00a0', ' ')).toBe('Closed Dec 25 to Jan 3');
  expect(row('City offices', '2026-12-28', 'san-ramon')).toMatchObject({ words: 'Closed Dec\u00a028 to Jan\u00a03', days: expect.arrayContaining(['off']) });
  expect(row('City offices', '2026-12-28', 'san-ramon')?.days.slice(0, 8)).toEqual([...Array(7).fill('off'), 'open']);
  expect(row('City offices', '2027-01-19', 'san-ramon')).toBeUndefined();
  expect(row('County offices', '2026-12-24', 'alamo')?.words).toContain('We haven’t found their hours');
});

test('says when there are no later dates', () => {
  expect(laterHtml(dataFor('danville'), { day: '2028-06-01', hour: 9 })).toContain('We don’t have later dates yet.');
});

test('the dates after the two weeks start on the 15th day, are never past, and come in order', () => {
  expect(afterThat(known, { day: '2026-12-24', hour: 0, town: 'danville' })).toEqual([
    { from: '2027-01-18', what: 'No school: Martin Luther King Jr. Day', more: 'Monday. Libraries are closed. We don’t know if town offices are open' },
    { from: '2027-02-15', what: 'No school: Presidents’ Day', more: 'Monday. Libraries are closed. We don’t know if town offices are open' },
    { from: '2027-02-16', what: 'No school: Staff training day', more: 'Tuesday' },
  ]);
  expect(afterThat(known, { day: '2026-12-24', hour: 0, town: 'san-ramon' })[0]!.more).toBe('Monday. Libraries are closed. We don’t know if city offices are open');
  // The holiday nobody told us about can be inside a longer closing.
  expect(afterThat(known, { day: '2027-12-01', hour: 0, town: 'danville' }).map(({ more }) => more.replaceAll('\u00a0', ' ')).join()).toContain('We don’t know if town offices are open Dec 24');
  for (const day of SIXTY) {
    for (const town of townIds) {
      const found = afterThat(known, { day, hour: 0, town }).map(({ from }) => from);
      expect(found).toHaveLength(3);
      expect(found[0]! > add(day, 13)).toBe(true);
      expect(found).toEqual([...found].sort());
    }
  }
});

test('a holiday the town’s list doesn’t reach is one we say we don’t know', () => {
  const said = (day: string) => summary(dataFor('danville'), { day, hour: 9 });
  expect(said('2027-01-18')).toContain('We don’t know if town offices are open today. It’s Martin Luther King Jr. Day.');
  expect(said('2027-01-17')).toContain('We don’t know if town offices are open tomorrow, Martin Luther King Jr. Day.');
  expect(summary(dataFor('danville'), { day: '2027-01-18', hour: 18 })).not.toContain('town offices');
  expect(said('2027-01-19')).not.toContain('town offices');
});

test('a line whose facts nobody has checked for 90 days says so, and names them', () => {
  const data = dataFor('danville');
  const seen = Object.values(data.pages).map(({ checked }) => checked).sort();
  expect(staleHtml(data, { day: add(seen[0]!, 90), hour: 9 })).toBe('');
  const old = staleHtml(data, { day: add(seen.at(-1)!, 91), hour: 9 });
  expect(old).toContain('the library’s closing days');
  // Nothing is different about garbage that day, but its row is old too.
  expect(staleHtml(data, { day: '2027-04-06', hour: 9 })).toContain('the garbage days');
  expect(old).toContain('may have changed');
});

test('every source on the page is a link to an official page, and the number counts them', () => {
  for (const town of townIds) {
    const html = sourcesHtml(dataFor(town), { day: '2026-12-24', hour: 0 });
    const links = html.match(/<a href="https:\/\/[^"]+">/g)!;
    expect(new Set(links).size).toBe(links.length);
    expect(html).toContain(`${links.length} official sources`);
  }
});

test('nothing on the page reads "undefined", for any town, day or hour', () => {
  for (const town of townIds) {
    const data = dataFor(town);
    for (const day of SIXTY) {
      for (const hour of [0, 9, 16, 22]) {
        for (const garbageDay of [undefined, 3] as const) expect(linesHtml(data, { day, hour, garbageDay }) + weeksHtml(data, { day, hour, garbageDay })).not.toMatch(/undefined|NaN|null/);
      }
    }
  }
});
