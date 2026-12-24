import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { giveFacts, loadSchools } from '../src/index.ts';

const { schools, sources } = loadSchools();
const named = schools.map((school) => [school.name, school] as const);

test('has the same schools, bell schedules and calendars as the list we made of the 36 sites', () => {
  const rows = readFileSync(new URL('../schools.csv', import.meta.url), 'utf8').trim().split('\n').slice(1);
  expect(schools).toHaveLength(36);
  expect(rows).toHaveLength(36);
  schools.forEach(({ id, name, bells, calendar }, i) => {
    expect(rows[i]).toMatch(new RegExp(`^${name},`));
    for (const address of [sources.get(`${id}-home`)?.url, bells, calendar]) expect(rows[i]).toContain(`,${address},`);
  });
});

test.each(named)('%s: has its office, and how to report an absence or why we can’t say', (_, { facts, gap, town }) => {
  expect(facts.get('office-phone')?.kind).toBe('phone');
  expect(facts.get('office-hours')?.kind).toBe('hours');
  expect(facts.get('office-address')).toMatchObject({ kind: 'place', text: expect.stringContaining(`, ${town}, CA 94`) });
  const ways = [...facts.keys()].filter((name) => /^absence-(phone|email|online)/.test(name));
  expect(ways.length > 0 || gap !== undefined).toBe(true);
});

// This repository is public. A school's attendance address is fine, and a person's is not.
test.each(named)('%s: gives no one’s own email address', (_, { facts }) => {
  for (const fact of facts.values()) {
    if (fact.kind === 'email') expect(fact.email).toMatch(/^([a-z]+-?(attend|attendance)|rroffice-staff)@srvusd\.net$/i);
    else expect(JSON.stringify(fact)).not.toContain('@');
  }
});

test('refuses a fact that belongs to no school, or that cites another school', () => {
  const alamo = { ...schools[0]!, facts: undefined };
  const fact = schools[0]!.facts.get('office-phone')!;
  expect(giveFacts([alamo], new Map([['alamo-elementary-office-phone', fact]]))[0]!.facts.get('office-phone')).toBe(fact);
  expect(() => giveFacts([alamo], new Map([['bella-vista-elementary-office-phone', fact]]))).toThrow("doesn't start with");
  const wrong = { ...fact, source: 'bella-vista-elementary-home' };
  expect(() => giveFacts([alamo], new Map([['alamo-elementary-office-phone', wrong]]))).toThrow("another school's source");
});

test('links only to the schools’ own sites and files, with nothing about who shared them', () => {
  const links = [...sources.values()].map(({ url }) => url).concat(schools.flatMap(({ bells, calendar }) => [bells, calendar]));
  for (const link of links) {
    expect(link).toMatch(/^https:\/\/([a-z]+\.srvusd\.net|d16k74nzx9emoe\.cloudfront\.net|drive\.google\.com\/file\/d)\//);
    expect(link).not.toMatch(/[?#@]|%40/);
  }
});
