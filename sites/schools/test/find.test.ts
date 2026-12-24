import { loadContent } from '@danville-hub/content';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { loadPlaces } from '../src/index.ts';

const { groups, sources, checked } = loadPlaces();
const places = groups.flatMap((group) => group.places);
const calls = groups.flatMap((group) => group.calls);
const content = loadContent(fileURLToPath(new URL('../content', import.meta.url)));

test('every row leads somewhere, and says something about it', () => {
  expect(places.length).toBeGreaterThan(20);
  for (const { need, about, page, url } of places) {
    expect([page, url].filter(Boolean), need).toHaveLength(1);
    expect(about, need).toMatch(/\S/);
  }
  expect(new Set(places.map(({ need }) => need)).size).toBe(places.length);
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

test('says that kindergarten is open, and which transfer dates only give priority', () => {
  const about = (need: string) => places.find((place) => place.need === need)!.about;
  expect(about('Enroll a kid')).toMatch(/sign up for TK and kindergarten now/);
  expect(about('Ask for another school')).toMatch(/by May 1, 2027\. To get priority, ask by February 15 for kids now in grades 5 to 11/);
});

// This repository is public.
test('links carry nothing about who shared them, and give no one’s email', () => {
  for (const { url = '' } of places) expect(url).not.toMatch(/usp=|ouid|%40|@|token=/);
  expect(JSON.stringify([places, calls])).not.toContain('@');
});
