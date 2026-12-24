// The big sentence on the front page, for the days that are easy to get wrong, and for every day ahead.
import { join } from 'node:path';
import { loadContent } from '@danville-hub/content';
import type { Town } from '@danville-hub/design/astro/towns.ts';
import { add, loadCalendar, weekday } from '@danville-hub/schools';
import { describe, expect, test } from 'vitest';
import { holiday } from '../src/today/days.ts';
import { pickup, type GarbageDay } from '../src/today/garbage.ts';
import { todaysLines } from '../src/today/lines.ts';
import { loadServices, readServices } from '../src/today/services.ts';

const content = join(import.meta.dirname, '../content');
const { sources } = loadContent(content);
const services = loadServices(content, sources, '2026-12-24');
const known = { years: loadCalendar(), services };

const words = (html: string) => html.replace(/<\/?b>/g, '').replace(/\u00a0/g, ' ');
const lines = (day: string, hour: number, town: string, bin: number) =>
  todaysLines(known, { day, hour, town: town as Town, garbageDay: (bin || undefined) as GarbageDay | undefined });
const read = (day: string, hour: number, town = 'danville', bin = 0) => lines(day, hour, town, bin).map(({ html }) => words(html));
const days = (from: string, to: string) => {
  const list: string[] = [];
  for (let day = from; day <= to; day = add(day, 1)) list.push(day);
  return list;
};

const BREAK = 'No school until Tuesday, January 5.';

test.each([
  ['the evening before a closing', '2026-12-23', 19, [
    BREAK,
    'Town offices close Friday until Monday, January 4.',
    'Libraries are closed tomorrow and Friday.',
    'Friday’s garbage is picked up Saturday.',
  ]],
  ['the last hours an office is open', '2026-12-24', 9, [
    BREAK,
    'Town offices are open today, then closed until Monday, January 4.',
    'Libraries are closed today and tomorrow.',
    'Friday’s garbage is picked up Saturday.',
  ]],
  ['the same day, once it has shut', '2026-12-24', 17, [
    BREAK,
    'Town offices are closed until Monday, January 4.',
    'Libraries are closed today and tomorrow.',
    'Friday’s garbage is picked up Saturday.',
  ]],
  ['a day the library closes early', '2026-12-31', 16, [
    BREAK,
    'Town offices are closed until Monday.',
    'Libraries close at 5 today, and don’t open tomorrow.',
    'Friday’s garbage is picked up Saturday.',
  ]],
  ['the first Monday: offices open, school not yet', '2027-01-04', 9, [
    'No school today. Students are back tomorrow.',
    'Town offices are open again.',
    'Holiday trees go out on your garbage day this week.',
  ]],
  ['after 3 p.m., when people ask about tomorrow', '2027-01-04', 16, [
    'School is back tomorrow.',
    'Town offices are open again.',
    'Holiday trees go out on your garbage day this week.',
  ]],
  ['a long weekend coming', '2027-01-15', 12, [
    'No school Monday, for Martin Luther King Jr. Day.',
    'Libraries are closed Monday.',
  ]],
  ['an ordinary day, with the basics', '2027-01-21', 9, [
    'School today, as usual. The next day off is Monday, February 15.',
    'Danville Library opens at 10.',
  ]],
  ['short days for the younger grades', '2027-03-17', 9, [
    'Short school days for TK–8 through Friday.',
    'Danville Library opens at 10.',
  ]],
  ['summer', '2027-07-14', 9, [
    'School starts in 29 days, on Thursday, August 12.',
    'Danville Library opens at 10.',
  ]],
])('%s', (_name, day, hour, lines) => {
  expect(read(day, hour)).toEqual(lines);
});

// People skim, and read only the bold words. "No school … January 5" would tell them the opposite of "No school until January 5".
test('every day until the end of 2027, the words that turn a meaning around are bold', () => {
  const hidden: string[] = [];
  for (const day of days('2026-12-20', '2027-12-31')) {
    for (const hour of [9, 16]) {
      for (const bin of [0, 5]) {
        for (const { html } of lines(day, hour, 'danville', bin)) {
          const quiet = html.replace(/<b>.*?<\/b>/g, '…');
          if (/\b(until|through|from|back|no|closed?|opens?|don’t)\b/i.test(quiet)) hidden.push(`${day}: ${html}`);
        }
      }
    }
  }
  expect(hidden).toEqual([]);
});

describe('someone who told us their garbage day', () => {
  test('hears it first on the evening before', () => {
    expect(read('2027-01-21', 19, 'alamo', 5)[0]).toBe('Garbage goes out tonight.');
  });

  test('hears when a holiday moves it', () => {
    expect(read('2026-12-24', 9, 'danville', 5)).toContain('Your garbage is picked up Saturday, not Friday.');
    expect(pickup(services.garbage.republic, '2026-12-24', 5)).toMatchObject({ day: '2026-12-26', moved: true, lost: false });
  });

  test('puts the holiday tree out in the week they collect trees, not a pickup too early', () => {
    expect(read('2027-01-01', 19, 'danville', 5)[0]).toBe('Garbage goes out tonight.');
    expect(read('2027-01-02', 9, 'danville', 5).join(' ')).not.toContain('tree');
    expect(read('2027-01-03', 9, 'danville', 5)).toContain('Your holiday tree goes out Friday, with the garbage.');
    expect(read('2027-01-07', 19, 'danville', 5)[0]).toBe('Garbage and the holiday tree go out tonight.');
    expect(read('2027-01-08', 19, 'danville', 5).join(' ')).not.toContain('tree');
  });

  // Danville’s hauler names two holidays that move a pickup, and closes its own office on five more. San Ramon’s names three.
  test.each([
    ['Danville: a holiday their page doesn’t mention, the evening before', '2027-02-14', 19, 'danville', 1, 'Garbage should go out tonight, even with Presidents’ Day tomorrow.'],
    ['Danville: that same holiday', '2027-02-15', 9, 'danville', 1, 'Garbage day should be today, even on Presidents’ Day.'],
    ['Danville: later that week', '2027-02-18', 9, 'danville', 4, 'Garbage day should be today, even in the week of Presidents’ Day.'],
    ['Danville: later that week, the evening before', '2027-02-17', 19, 'danville', 4, 'Garbage should go out tonight, even in the week of Presidents’ Day.'],
    ['San Ramon: their page says it changes nothing', '2027-02-15', 9, 'san-ramon', 1, 'Garbage day is today.'],
    ['San Ramon: Thanksgiving moves it', '2027-11-24', 19, 'san-ramon', 4, 'Your garbage is picked up Friday, not Thursday.'],
    ['San Ramon: on Thanksgiving', '2027-11-25', 9, 'san-ramon', 4, 'Your garbage is picked up tomorrow, not today.'],
    ['San Ramon: the day after Thanksgiving moves too', '2027-11-26', 9, 'san-ramon', 5, 'Your garbage is picked up tomorrow, not today.'],
    ['Alamo: Thanksgiving, which their page doesn’t mention', '2027-11-25', 9, 'alamo', 4, 'Garbage day should be today, even on Thanksgiving.'],
    ['Danville: a holiday past the end of their list', '2028-01-17', 9, 'danville', 1, 'We don’t know about garbage this week, because of Martin Luther King Jr. Day.'],
    ['Danville: the day after Christmas past the end of their list', '2028-12-26', 9, 'danville', 2, 'We don’t know about garbage this week, because of Christmas Day.'],
    ['San Ramon: the week before that', '2028-12-20', 9, 'san-ramon', 1, 'We don’t know about garbage next week, because of Christmas Day.'],
    ['San Ramon: the evening before', '2028-12-24', 19, 'san-ramon', 1, 'We don’t know if garbage goes out tonight, because of Christmas Day.'],
    ['San Ramon: an ordinary week past the end of their list', '2028-08-08', 9, 'san-ramon', 2, 'Garbage day is today.'],
  ])('%s', (_name, day, hour, town, bin, line) => {
    expect(read(day, hour, town, bin)).toContain(line);
  });

  test('is told about next week once today’s truck has come', () => {
    expect(read('2027-01-21', 9, 'danville', 4)).toContain('Garbage day is today.');
    expect(read('2027-01-21', 19, 'danville', 4)).toContain('Your next garbage day is Thursday, January 28.');
  });
});

test('someone who has not told us their day hears about Thanksgiving only where it moves', () => {
  expect(read('2027-11-23', 9, 'san-ramon')).toContain('Thursday’s and Friday’s garbage comes a day late.');
  expect(read('2027-11-23', 9, 'danville').join(' ')).not.toMatch(/garbage/i);
});

// An office's list of closings ends somewhere. After that, a public holiday is a day we know nothing about.
describe('past the last day a list covers', () => {
  const HOLIDAYS = ['2027-01-18', '2027-02-15', '2027-03-31', '2027-05-31', '2027-06-18', '2027-07-05', '2027-09-06', '2027-10-11', '2027-11-11', '2027-11-25', '2027-11-26', '2027-12-24', '2027-12-31'];

  test('we know which weekdays of 2027 are public holidays', () => {
    const weekdays = days('2027-01-04', '2027-12-31').filter((day) => weekday(day) % 6 !== 0);
    expect(weekdays.filter((day) => holiday(day))).toEqual(HOLIDAYS);
  });

  test('nobody is told that the library is open on a holiday, or is sure to open', () => {
    expect(read('2028-01-17', 12)).toContain('We don’t know if Danville Library is open today.');
    expect(read('2028-01-12', 12)).toContain('Danville Library should be open until 8.');
    expect(read('2028-01-15', 20)).toContain('Danville Library should open Tuesday at 10.');
  });

  test('says so when we have not read a school year', () => {
    expect(read('2028-06-20', 9)).toContain('It’s summer. We haven’t read the next school calendar yet.');
    expect(read('2028-09-20', 9)).toContain('We haven’t read the next school calendar yet.');
  });

  test('the next school year is read too', () => {
    expect(read('2027-08-12', 9)[0]).toBe('School starts today, with a short day.');
    expect(read('2027-09-03', 9)[0]).toBe('No school Monday, for Labor Day.');
  });
});

test('a closing typed only through Friday ends on Monday, when the offices really open', () => {
  const thanksgiving = {
    ...services.offices,
    closings: { ...services.offices.closings, covers: { from: '2027-11-01', through: '2027-12-31' }, closed: [{ from: '2027-11-25', through: '2027-11-26' }] },
  };
  const offices = (day: string) =>
    todaysLines({ ...known, services: { ...services, offices: thanksgiving } }, { day, hour: 9, town: 'danville' }).filter(({ about }) => about === 'offices').map(({ html }) => words(html));
  expect(offices('2027-11-23')).toEqual(['Town offices close Thursday until Monday, November 29.']);
  expect(offices('2027-11-24')).toEqual(['Town offices are open today, then closed until Monday, November 29.']);
  expect(offices('2027-11-25')).toEqual(['Town offices are closed until Monday.']);
  expect(offices('2027-11-27')).toEqual(['Town offices are closed until Monday.']);
  expect(offices('2027-11-29')).toEqual(['Town offices are open again.']);
  expect(offices('2027-11-30')).toEqual([]);
});

test('a week off is not "from Monday until Monday"', () => {
  expect(read('2028-03-31', 9)[0]).toBe('No school from Monday, April 3 until Monday, April 10.');
});

describe('each town', () => {
  test('hears about its own library, and only Danville about the town offices', () => {
    expect(read('2027-01-22', 9, 'san-ramon')).toContain('San Ramon Library is open until 5.');
    expect(read('2027-01-22', 9, 'alamo')).toContain('Danville Library opens at 10.');
    for (const town of ['san-ramon', 'alamo', 'blackhawk', 'diablo']) expect(read('2026-12-24', 9, town).join(' '), town).not.toContain('Town offices');
  });

  test('has at least two lines on each of the next 60 days, each with a source', () => {
    for (const day of days('2026-12-24', add('2026-12-24', 60))) {
      for (const town of ['danville', 'san-ramon', 'alamo', 'blackhawk', 'diablo']) {
        for (const hour of [0, 9, 14, 16, 22]) {
          const found = lines(day, hour, town, 0);
          expect(found.length, `${day} ${hour} ${town}`).toBeGreaterThanOrEqual(2);
          for (const { about, sources: from, html } of found) {
            expect(from.length > 0 || about === 'school' || about === 'day', html).toBe(true);
            expect(from.filter((name) => !sources.has(name))).toEqual([]);
          }
        }
      }
    }
  });
});

describe('services.yaml', () => {
  const yaml = (closed: string) => `
offices: { name: Offices, hours: { monday: [9, 17] }, source: a, checked: 2026-12-01, closings: { covers: { from: 2026-12-01, through: 2026-12-31 }, closed: [${closed}], source: a, checked: 2026-12-01 } }
city-closings: { covers: { from: 2026-12-01, through: 2026-12-31 }, closed: [], source: a, checked: 2026-12-01 }
libraries: { danville: &library { name: Library, hours: { monday: [9, 17] }, source: a, checked: 2026-12-01 }, san-ramon: *library }
library-closings: { covers: { from: 2026-12-01, through: 2026-12-31 }, closed: [], source: a, checked: 2026-12-01 }
garbage: { republic: &hauler { name: Hauler, moved: [], unsure: [], through: 2026-12-31, trees: { from: 2027-01-04, through: 2027-01-08 }, source: a, checked: 2026-12-01 }, aci: *hauler }`;
  const readIt = (closed: string, today = '2026-12-02', from = ['a']) => () => readServices(yaml(closed), new Map(from.map((name) => [name, true])), today);

  test('is read when it is right', () => {
    expect(readIt('{ from: 2026-12-25 }')().offices.closings.closed).toEqual([{ from: '2026-12-25', through: '2026-12-25' }]);
  });
  test.each([
    ['a closing outside the days the list covers', readIt('{ from: 2027-01-01 }'), 'outside the days'],
    ['a closing that ends before it starts', readIt('{ from: 2026-12-25, through: 2026-12-24 }'), 'ends before it starts'],
    ['closings out of order', readIt('{ from: 2026-12-25 }, { from: 2026-12-24 }'), 'out of order'],
    ['a source we don’t have', readIt('', '2026-12-02', ['b']), 'no source is called "a"'],
    ['a check in the future', readIt('', '2026-11-30'), 'in the future'],
  ])('refuses %s', (_name, attempt, message) => {
    expect(attempt).toThrow(message);
  });
});
