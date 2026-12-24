import { loadContent } from '@danville-hub/content';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { loadPlaces } from '../src/index.ts';

const { groups, sources, checked } = loadPlaces();
const places = groups.flatMap((group) => group.places);
const content = loadContent(fileURLToPath(new URL('../content', import.meta.url)));

test('every row leads somewhere, and says something about it', () => {
  expect(places.length).toBeGreaterThan(20);
  for (const { need, about, page, url, phone } of places) {
    expect([page, url, phone].filter(Boolean), need).toHaveLength(1);
    expect(about, need).toMatch(/\S/);
  }
  expect(new Set(places.map(({ need }) => need)).size).toBe(places.length);
});

test('uses every fact and page we read on the district’s site', () => {
  const read = [...content.sources].filter(([name]) => name.startsWith('district-')).map(([, { url }]) => url);
  expect(sources.map(({ url }) => url).sort()).toEqual(read.sort());
  const shown = JSON.stringify(places);
  for (const [name, fact] of content.facts)
    if (name.startsWith('district-') && 'text' in fact && fact.kind !== 'hours') expect(shown, name).toContain(fact.text.replace(/\.$/, '').slice(0, 40));
  expect(checked).toMatch(/^2026-12-2\d$/);
});

test('phone rows say when someone answers', () => {
  expect(places.filter(({ phone }) => phone)).toEqual([
    { need: "Can't sign in, or other tech help", about: 'Help desk. Weekdays 7:30 to 4:30, except holidays.', phone: '925-824-1840', act: 'Call' },
    { need: 'A bus for special education', about: expect.stringMatching(/Weekdays 8 to 4\.$/), phone: '925-824-0264', act: 'Call' },
  ]);
});

// This repository is public.
test('links carry nothing about who shared them, and give no one’s email', () => {
  for (const { url = '' } of places) expect(url).not.toMatch(/usp=|ouid|%40|@|token=/);
  expect(JSON.stringify(places)).not.toContain('@');
});
