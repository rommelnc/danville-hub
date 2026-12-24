import { loadContent } from '@danville-hub/content';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { add, holdsOn, loadPlaces } from '../src/index.ts';

const { groups, sources, checked } = loadPlaces();
const places = groups.flatMap((group) => group.places);
const calls = groups.flatMap((group) => group.calls);
const content = loadContent(fileURLToPath(new URL('../content', import.meta.url)));

/** What a family sees in one row on one day. */
function rowOn(need: string, today: string) {
  const { short, about, more } = places.find((place) => place.need === need)!;
  const seen = (words: typeof short) => words.filter(holdsOn(today)).map(({ text }) => text);
  return { short: seen(short), about: seen(about), more: seen(more) };
}
const days = Array.from({ length: 365 }, (_, index) => add('2026-12-24', index));

test('every row leads somewhere, and says something about it', () => {
  expect(places.length).toBeGreaterThan(20);
  for (const { need, page, url, more, act } of places) {
    expect([page, url].filter(Boolean), need).toHaveLength(1);
    expect(Boolean(act), need).toBe(more.length > 0);
    for (const today of days) {
      const { short, about, more: inside } = rowOn(need, today);
      expect([...short, ...about].length, `${need} on ${today}`).toBeGreaterThan(0);
      expect(short.length, `${need} on ${today}`).toBeLessThan(2);
      expect(about.length, `${need} on ${today}`).toBeLessThan(2);
      if (more.length > 0) expect([short.length, inside.length > 0], `${need} on ${today}`).toEqual([1, true]);
      for (const answer of short) expect(answer.split(/\s+/).length, answer).toBeLessThan(5);
    }
  }
  expect(new Set(places.map(({ need }) => need)).size).toBe(places.length);
});

test('no row still tells people to act by a day that has passed', () => {
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const dated = new RegExp(`(${months.join('|')}) (\\d+)`, 'g');
  let found = 0;
  for (const { need, short, about, more } of places)
    for (const { text, until } of [...short, ...about, ...more]) {
      // Every date we give is in the 2026-27 school year.
      const last = [...text.matchAll(dated)]
        .map(([, month, date]) => {
          const number = months.indexOf(month!) + 1;
          return `${number > 7 ? 2026 : 2027}-${String(number).padStart(2, '0')}-${date!.padStart(2, '0')}`;
        })
        .sort()
        .at(-1);
      if (!last || / was May 1/.test(text)) continue;
      found++;
      expect(until, `${need}: ${text}`).toBeDefined();
      expect(until! <= last, `${need}: ${text}`).toBe(true);
    }
  expect(found).toBeGreaterThan(5);
});

test('uses every fact and page we read on the district’s site', () => {
  const read = [...content.sources].filter(([name]) => name.startsWith('district-')).map(([, { url }]) => url);
  expect(sources.map(({ url }) => url).sort()).toEqual(read.sort());
  const shown = JSON.stringify([places, calls]);
  for (const [name, fact] of content.facts)
    if (name.startsWith('district-') && 'text' in fact && fact.kind !== 'hours') expect(shown, name).toContain(fact.text.replace(/\.$/, '').slice(0, 40));
  expect(checked).toBe([...content.facts].filter(([name]) => name.startsWith('district-')).map(([, fact]) => fact.checked).sort()[0]);
});

test('phone rows name the office, its page and its hours, and say so when two pages disagree', () => {
  expect(calls).toMatchObject([
    { need: "Can't sign in?", phone: '925-824-1840', hours: 'Weekdays 7:30 to 4:30, except holidays', doubt: expect.stringContaining('employees only') },
    { need: 'A bus for special education', phone: '925-824-0264', hours: 'Weekdays 8 to 4', doubt: undefined },
  ]);
  expect(calls.map(({ page }) => page.title)).toEqual(['Technology Support', 'Transportation']);
});

test('the enrolling row changes on the day grades 1 to 12 open', () => {
  expect(rowOn('Enroll a kid', '2027-01-31')).toEqual({
    short: ['Sign-up is open'],
    about: ['Grades 1 to 12 for 2027-28: from February 1'],
    more: [
      'For 2026-27: all grades can sign up now.',
      'For 2027-28: TK and kindergarten can sign up now, first come, first served for space.',
      'February 1, 2027: sign-up for grades 1 to 12 opens for 2027-28.',
    ],
  });
  const after = rowOn('Enroll a kid', '2027-02-01');
  expect(after.about).toEqual([]);
  expect(after.more).toEqual([expect.stringMatching(/^For 2026-27/), expect.stringMatching(/^For 2027-28: all grades can sign up now/)]);
});

test('the transfer row drops each priority date when it passes, and then says it is closed', () => {
  const on = (today: string) => {
    const { short, about, more } = rowOn('Ask for another school', today);
    return [short[0], about[0], more.filter((text) => text.includes('priority')).length];
  };
  expect(on('2027-02-15')).toEqual(['By May 1, 2027', 'Sooner to get priority', 2]);
  expect(on('2027-02-16')).toEqual(['By May 1, 2027', 'TK to grade 4: by March 6 to get priority', 1]);
  expect(on('2027-03-07')).toEqual(['By May 1, 2027', undefined, 0]);
  expect(on('2027-05-01')).toEqual(['By May 1, 2027', undefined, 0]);
  expect(on('2027-05-02')).toEqual(['Closed for 2027-28', undefined, 0]);
});

// This repository is public.
test('links carry nothing about who shared them, and give no one’s email', () => {
  for (const { url = '' } of places) expect(url).not.toMatch(/usp=|ouid|%40|@|token=/);
  expect(JSON.stringify([places, calls])).not.toContain('@');
});
