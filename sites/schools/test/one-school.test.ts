import { describe, expect, test } from 'vitest';
import { breaksFrom, brief, loadCalendar, loadSchools, oneSchool, parts, startsAndEnds } from '../src/index.ts';

const { schools } = loadSchools();
const page = (id: string) => oneSchool(schools.find((school) => school.id === id)!);
const plain = (html: string) => html.replace(/<\/?b>/g, '');

describe('what to do when a kid is sick', () => {
  test.each([
    ['alamo-elementary', 'call', 'Call the attendance line.'],
    ['quail-run-elementary', 'call', 'Call by 8 a.m.'],
    ['coyote-creek-elementary', 'email', 'Email the school before 8 a.m.'],
    ['diablo-vista-middle', 'portal', 'Tell the school in the parent portal.'],
    ['monte-vista-high', 'lines', 'Call your line by 9 a.m.'],
    ['greenbrook-elementary', 'office', 'Call the office.'],
  ])('%s: %s', (id, way, what) => {
    expect(page(id).way).toBe(way);
    expect(plain(page(id).what)).toBe(what);
  });

  test('every page has something to tap that fits its sentence', () => {
    for (const school of schools) {
      const { way, phone, lines, email, portal, office } = oneSchool(school);
      const has = { call: phone, email, portal, lines: lines.length > 1, office: office.phone && school.gap }[way];
      expect(has, school.name).toBeTruthy();
    }
  });

  test('lines by last name cover the alphabet once', () => {
    for (const id of ['california-high', 'monte-vista-high', 'san-ramon-valley-high']) {
      const letters = page(id).lines.flatMap((line) => {
        const [from, to] = line.letters!.split(' to ').map((letter) => letter.charCodeAt(0));
        return Array.from({ length: to! - from! + 1 }, (_, i) => String.fromCharCode(from! + i));
      });
      expect(letters.join('')).toBe('ABCDEFGHIJKLMNOPQRSTUVWXYZ');
    }
  });

  test('what to have ready is a list that loses none of the school’s words', () => {
    expect(page('alamo-elementary').ready).toEqual(['Your kid’s name and teacher', 'The date', 'The reason', 'Your name and how you are related', 'Your phone number']);
    expect(page('rancho-romero-elementary').ready.at(-1)).toBe('Their symptoms, briefly, if they’re ill');
    expect(page('bella-vista-elementary').ready).toEqual([]);
    const letters = (words: string) => words.toLowerCase().replace(/child|kid/g, '').replace(/[^a-z]/g, '');
    for (const { name, facts } of schools) {
      const say = facts.get('absence-say');
      if (say && 'text' in say) expect(letters(parts(say.text).join('')), name).toBe(letters(say.text.replace(/, and (?=your|how|who|the)/g, ', ')));
    }
  });
});

describe('bell times', () => {
  test('reads both halves of a split class', () => {
    expect(startsAndEnds('8 to 11:30 a.m. for early birds, or 9 a.m. to 12:30 p.m. for late birds')).toEqual({ starts: ['8', '9'], ends: ['11:30', '12:30'] });
    expect(startsAndEnds('9:30 a.m. to noon')).toEqual({ starts: ['9:30'], ends: ['noon'] });
  });

  test('gives every grade a time for every kind of day', () => {
    const times = (id: string) => page(id).bells.tables.map(({ cells }) => cells.map((cell) => cell.times.join(' or ')));
    expect(times('alamo-elementary')).toEqual([
      ['11:30', '11:30 or 12:30', '1:50 or 2:30', '2:30'],
      ['11:30', '11:30', '12:50', '12:50'],
      ['10:30 or noon', '10:30', 'noon', 'noon'],
      ['8', '8 or 9', '8 or 8:40', '8'],
    ]);
    expect(times('sycamore-valley-elementary')[0]).toEqual(['11:30 or 3', '11:30 or 12:30', '1:50 or 2:30', '2:30']);
    expect(times('walt-disney-elementary')).toEqual(times('sycamore-valley-elementary'));
  });

  test('says when we only know part', () => {
    expect(page('california-high').bells).toMatchObject({ complete: true, rows: [{ days: 'Most days', text: '8:30 to 2:40, or to 3:45 with a B period' }, { days: 'Wednesdays' }] });
    expect(page('monte-vista-high').bells.complete).toBe(false);
    expect(page('charlotte-wood-middle').bells).toMatchObject({ complete: false, starts: '8:15, or 9:30 on Wednesday' });
  });

  test('shortens hours', () => expect(brief('Monday to Friday, 7:30 a.m. to 4 p.m.')).toBe('Weekdays 7:30 to 4'));
});

describe('breaks', () => {
  const breaks = breaksFrom(loadCalendar(), '2026-12-24');
  const on = (day: string) => breaks.find(({ from, through }) => from <= day && day <= through)?.back.replace('\u00a0', ' ');

  test('a break lasts until two days before school is back', () => {
    expect(on('2026-12-24')).toBe('Tuesday, January 5');
    expect(on('2027-01-03')).toBe('Tuesday, January 5');
    expect(on('2027-01-04')).toBeUndefined();
  });
  test('counts from the last weekend of a break, but not from a plain weekend', () => {
    expect(breaksFrom(loadCalendar(), '2027-04-10')[0]).toMatchObject({ from: '2027-04-10', back: 'Monday, April\u00a012' });
    expect(on('2027-01-09')).toBeUndefined();
  });
  test('says nothing after the last calendar we have read', () => {
    expect(breaks.at(-1)!.through < '2028-06-30').toBe(true);
    expect(on('2028-07-04')).toBeUndefined();
  });
});
