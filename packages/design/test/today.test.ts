// The big sentence on the front page, for the days that are easy to get wrong.
import { describe, expect, test } from 'vitest';
import { add, holiday, libraryNow, libraryOn, nextOff, pickup, schoolBack, schoolOn, todaysLines, townNow, townOn } from '../preview/today.js';

const words = (html: string) => html.replace(/<\/?b>/g, '').replace(/\u00a0/g, ' ');
const read = (day: string, hour: number, town = 'danville', bin = 0) =>
  todaysLines({ day, hour, town, bin }).map((line) => words(line.html));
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
        for (const { html } of todaysLines({ day, hour, town: 'danville', bin })) {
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
    expect(pickup('2026-12-24', 5)).toEqual({ day: '2026-12-26', moved: true, unsure: '', same: false, lost: false });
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
describe('past the last day an office’s own list covers', () => {
  const HOLIDAYS = ['2027-01-18', '2027-02-15', '2027-03-31', '2027-05-31', '2027-06-18', '2027-07-05', '2027-09-06', '2027-10-11', '2027-11-11', '2027-11-25', '2027-11-26', '2027-12-24', '2027-12-31'];

  test('we know which weekdays of 2027 are public holidays', () => {
    const weekdays = days('2027-01-04', '2027-12-31').filter((day) => ![0, 6].includes(new Date(`${day}T12:00Z`).getUTCDay()));
    expect(weekdays.filter((day) => holiday(day))).toEqual(HOLIDAYS);
  });

  test.each(HOLIDAYS)('on %s nobody is told that town offices are open', (day) => {
    expect(townNow({ day, hour: 10 })[0]).toBe(`We don’t know. Today is ${holiday(day)}.`);
    for (const counter of [false, true]) expect(townOn(day, counter)[0]).toMatch(/^<b>We don’t know about /);
  });

  test('on an ordinary day they “should be” open', () => {
    expect(townNow({ day: '2027-01-21', hour: 10 })[0]).toBe('They should be, until 5.');
    expect(townOn('2027-01-21').map(words)[0]).toBe('Town offices should be open 8:30 to 5 on Thursday, January 21.');
  });

  test('the library’s list reaches the end of 2027, and no further', () => {
    for (const day of ['2027-07-05', '2027-09-06', '2027-11-25', '2027-12-31']) expect(libraryOn(day, 'danville')[0], day).toContain('is closed on');
    expect(read('2027-07-05', 12).join(' ')).not.toMatch(/library is open/i);
    expect(libraryOn('2028-01-17', 'danville')[0]).toMatch(/^<b>We don’t know about /);
    expect(libraryNow({ day: '2028-01-17', hour: 12, town: 'danville' })).toBe('We don’t know. Today is Martin Luther King Jr. Day.');
    expect(libraryNow({ day: '2028-01-12', hour: 12, town: 'danville' })).toBe('It should be open, until 8.');
    expect(read('2028-01-17', 12)).toContain('We don’t know if Danville Library is open today.');
    expect(read('2028-01-12', 12)).toContain('Danville Library should be open until 8.');
  });
});

test('knows that the permit counter closes early on the second Thursday', () => {
  expect(words(townOn('2027-01-14', true)[0])).toContain('7:30 to noon and 1 to 2');
  expect(words(townOn('2027-01-21', true)[0])).toContain('7:30 to noon and 1 to 4');
});

test('says so when we have not read a school year', () => {
  expect(schoolOn('2028-03-18').state).toBe('unknown');
  expect(schoolOn('2024-03-18').state).toBe('unknown');
});

test('counts a break together with the work day after it', () => {
  expect(schoolBack({ day: '2026-12-24' })[0].replace(/\u00a0/g, ' ')).toBe('Tuesday, January 5.');
  expect(nextOff({ day: '2026-12-24' })[0].replace(/\u00a0/g, ' ')).toBe('Monday, January 18.');
});

test('knows when an office is open right now', () => {
  expect(townNow({ day: '2026-12-24', hour: 12 })[0].replace(/\u00a0/g, ' ')).toBe('Yes, until 5. Then they’re closed until Monday, January 4.');
  expect(townNow({ day: '2026-12-26', hour: 12 })[0].replace(/\u00a0/g, ' ')).toBe('No. They open Monday, January 4 at 8:30.');
});
