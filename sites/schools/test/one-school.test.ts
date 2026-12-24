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
    ['country-club-elementary', 'email', 'Email the school.'],
    ['greenbrook-elementary', 'office', 'Try the office.'],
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

  test('says beside the button when a line answers at any hour', () => {
    expect(page('live-oak-elementary')).toMatchObject({ open: 'The line is open day and night', notes: ['Only an adult may call.'] });
    expect(page('alamo-elementary')).toMatchObject({ open: 'It’s voicemail, so any hour works', notes: [] });
    expect(page('bella-vista-elementary').open).toBeUndefined();
  });

  test('shows both when a school’s pages disagree about office hours', () => {
    expect(schools.filter((school) => oneSchool(school).office.otherHours.length > 0).map(({ id }) => id)).toEqual(['john-baldwin-elementary', 'dougherty-valley-high', 'monte-vista-high']);
    expect(page('monte-vista-high').office).toMatchObject({ hours: 'Weekdays 7 to 4', otherHours: ['7:30 to 4 on school days'] });
  });

  test('never gives a number we doubt without the doubt', () => {
    expect(schools.filter((school) => school.gap && oneSchool(school).phone).map(({ id }) => id)).toEqual(['del-amigo-high', 'venture-independent-study']);
    expect(page('venture-independent-study')).toMatchObject({ phone: '925-479-1212', summary: 'Kid sick? Call the attendance line.' });
    expect(page('del-amigo-high').summary).not.toMatch(/\d/);
    expect(page('bella-vista-elementary').summary).toBe('Kid sick? Call the attendance line. (925) 659-5899.');
    expect(page('creekside-elementary').summary).toBe('Kid sick? Try the office. (925) 314-2000.');
  });

  test('says what happens with no reason, or after too long', () => {
    expect(page('country-club-elementary').rules).toHaveLength(2);
    expect(page('alamo-elementary').rules).toEqual(["If you don't give a reason, the absence counts as unexcused."]);
    expect(page('bella-vista-elementary').rules).toEqual([]);
    expect(page('windemere-ranch-middle').rules).toEqual([
      "If you don't give a reason, the absence counts as unexcused.",
      'Tell the school within 48 hours, or the absence is changed to a "cut."',
    ]);
    expect(page('windemere-ranch-middle').otherRule).toBe("Another of the school's pages says within two school days of your kid's return.");
    expect(schools.filter((school) => oneSchool(school).otherRule).map(({ id }) => id)).toEqual(['windemere-ranch-middle']);
  });

  // Each list was read on the schools' own pages. One that is missing here would look like a school without the rule.
  test('gives the rule at every school that states it', () => {
    const say = (words: RegExp) => schools.filter((school) => oneSchool(school).rules.some((rule) => words.test(rule))).map(({ id }) => id.replace(/-(elementary|middle|high)$/, '')).sort();
    expect(say(/counts as unexcused/)).toEqual(['alamo', 'country-club', 'golden-view', 'john-baldwin', 'los-cerros', 'montevideo', 'neil-armstrong', 'quail-run', 'rancho-romero', 'stone-valley', 'walt-disney', 'windemere-ranch']);
    expect(say(/ 48 hours/)).toEqual(['coyote-creek', 'sycamore-valley', 'windemere-ranch']);
    expect(say(/^Tell the school within two (school )?days/)).toEqual(['california', 'charlotte-wood', 'country-club', 'diablo-vista', 'golden-view', 'john-baldwin', 'live-oak', 'los-cerros', 'montevideo', 'neil-armstrong', 'quail-run', 'rancho-romero', 'san-ramon-valley', 'stone-valley', 'twin-creeks', 'walt-disney']);
  });

  test('turns a phone menu into rows', () => {
    expect(page('dougherty-valley-high').menu).toEqual([
      { key: '1', letters: 'A to Guo' },
      { key: '2', letters: 'Gup to Kuo' },
      { key: '3', letters: 'Kur to Rav' },
      { key: '4', letters: 'Raw to Z' },
    ]);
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

  test('says nothing about bells when the school’s pages don’t, and says why a time could be wrong', () => {
    expect(page('bella-vista-elementary').bells).toEqual({ tables: [], rows: [], starts: undefined, complete: false, short: false, notes: [], doubts: [] });
    expect(page('live-oak-elementary').bells.doubts).toEqual(['The page gives no school year for this time.']);
    expect(page('walt-disney-elementary').bells.doubts).toHaveLength(1);
    expect(page('stone-valley-middle').bells).toMatchObject({ complete: true, short: false });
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
    expect(on('2028-06-15')).toBeUndefined();
    expect(on('2028-07-04')).toBeUndefined();
  });
});
