import { join } from 'node:path';
import { loadContent } from '@danville-hub/content';
import { expect, test } from 'vitest';
import { looseFacts } from '../../packages/content/src/loose-facts.ts';
import { dial, phoneText } from '../src/phone.ts';
import { cardFacts } from '../src/search/cards.ts';
import { deviceFacts } from '../src/kept/list.ts';
import { loadServices } from '../src/today/services.ts';
import { find, townIds, uses, whoToCall } from '../src/who/list.ts';
import { offices } from '../src/who/offices.ts';
import { officeRow } from '../src/who/row.ts';

const content = loadContent(join(import.meta.dirname, '../content'));
const TODAY = '2026-12-24';
const services = loadServices(join(import.meta.dirname, '../content'), content.sources, TODAY);
const rows = (town: (typeof townIds)[number], today = TODAY) =>
  whoToCall(town, content, today, services).groups.flatMap((group) => group.rows);
const whoDoes = (town: (typeof townIds)[number], need: string) =>
  rows(town).filter((row) => row.need.startsWith(need)).map((row) => row.who);

test.each(townIds)('%s has an office for every basic need', (town) => {
  for (const need of ['Police', 'Fire', 'Building permit', 'Water', 'Sewer', 'Garbage', 'Power', 'Public schools', 'Pothole']) {
    expect(whoDoes(town, need), need).not.toEqual([]);
  }
});

test('the town decides who answers', () => {
  expect(whoDoes('danville', 'Building permit')).toEqual(['Town of Danville, Permit Center']);
  expect(whoDoes('alamo', 'Building permit')).toEqual(['Contra Costa County, Permit Center']);
  expect(whoDoes('blackhawk', 'Police')).toEqual(['County Sheriff, dispatch']);
  expect(whoDoes('san-ramon', 'Garbage')).toEqual(['ACI of San Ramon']);
});

test('San Ramon shows both water agencies and both sewer agencies', () => {
  expect(whoDoes('san-ramon', 'Water, in')).toEqual(['Dublin San Ramon Services District', 'EBMUD']);
  expect(whoDoes('san-ramon', 'Sewer, in')).toEqual(['Dublin San Ramon Services District', 'Central San']);
});

test('says so where nobody has confirmed the sewer agency', () => {
  for (const town of ['blackhawk', 'diablo'] as const) {
    const sewer = rows(town).filter(({ need }) => need.startsWith('Sewer'));
    expect(sewer).toHaveLength(2);
    expect(sewer.every(({ unsure }) => unsure)).toBe(true);
  }
});

test('a list counts as old when its oldest fact is more than 90 days old', () => {
  const facts = new Map([...content.facts].map(([name, fact]) => [name, { ...fact, checked: '2026-12-23' }]));
  facts.set('fire-phone', { ...facts.get('fire-phone')!, checked: '2026-12-01' });
  expect(whoToCall('alamo', { ...content, facts }, TODAY, services)).toMatchObject({ checked: '2026-12-01', oldFrom: '2027-03-02' });
});

test('a closing shows until its last day, then goes away', () => {
  const closed = (today: string) => rows('danville', today).find(({ need }) => need === 'Building permit')?.closed.map(({ text }) => text);
  expect(closed('2027-01-03')).toEqual(['Closed December\u00a025 to January\u00a03']);
  expect(closed('2027-01-04')).toEqual([]);
});

test('the libraries show the next closings, and the day they close early', () => {
  const closed = (today: string) => rows('san-ramon', today).find(({ need }) => need === 'San Ramon Library')?.closed.map(({ text }) => text);
  expect(closed('2026-12-25')).toEqual(['Closed December\u00a024 and 25', 'Closes at 5 p.m. on December\u00a031', 'Closed January\u00a01']);
  expect(closed('2026-12-31')).toEqual(['Closes at 5 p.m. on December\u00a031', 'Closed January\u00a01', 'Closed January\u00a017 and 18']);
  expect(closed('2027-01-02')).toEqual(['Closed January\u00a017 and 18']);
  expect(closed('2027-01-19')).toEqual([]);
});

test('a town, city or county office says when we don’t know if it is open on a holiday', () => {
  const doubt = (town: (typeof townIds)[number], today: string, need = 'Building permit') => rows(town, today).find((row) => row.need === need)?.doubt;
  const january = { text: 'We don’t know if they’re open January\u00a018, a holiday. Call before you go.', until: '2027-01-18' };
  for (const town of townIds) expect(doubt(town, '2027-01-05'), town).toEqual(january);
  expect(doubt('danville', '2027-01-18')).toEqual(january);
  expect(doubt('danville', '2027-01-19')).toBeUndefined();
  // The town's and the city's own lists cover this year's end. We haven't found one for the county.
  for (const town of ['danville', 'san-ramon'] as const) expect(doubt(town, TODAY), town).toBeUndefined();
  expect(doubt('alamo', TODAY)?.text).toMatch(/^We don’t know if they’re open December\u00a024, 25/);
  // Nobody has to wonder about the police, or a company's phone line.
  expect(doubt('danville', '2027-01-05', 'Power is out')).toBeUndefined();
  const safety = offices.filter(({ area }) => area === 'Safety');
  expect(safety.every(({ holidays }) => !holidays)).toBe(true);
});

test('San Ramon’s offices are closed from Christmas to January 3', () => {
  const closed = (today: string) => rows('san-ramon', today).filter(({ who }) => who.startsWith('City of San Ramon')).map((row) => row.closed.map(({ text }) => text));
  const week = ['Closed December\u00a025 to January\u00a03'];
  for (const day of [TODAY, '2026-12-28', '2027-01-03']) expect(closed(day), day).toEqual([week, week, week, week]);
  expect(closed('2027-01-04').flat()).toEqual([]);
  // The number to call when they're closed is the police's own.
  const dispatch = phoneText(rows('san-ramon').find(({ who }) => who.startsWith('San Ramon Police'))!.phone!);
  const street = (today: string) => rows('san-ramon', today).find(({ need }) => need.startsWith('Pothole'))!;
  for (const day of [TODAY, '2027-01-03']) {
    expect(street(day).note, day).toBeUndefined();
    expect(street(day).meanwhile).toEqual({ text: `While they’re closed, call dispatch for anything that can’t wait: ${dispatch}.`, until: '2027-01-03' });
  }
  // The rest of the year, the city names only these for after hours.
  expect(street('2027-01-04')).toMatchObject({ note: `After hours, for a blocked storm drain, a fallen tree or flooding, call dispatch: ${dispatch}.`, meanwhile: undefined });
  const drawn = (day: string) => officeRow(street(TODAY), day, { icons: '', tiles: '' });
  expect(drawn('2027-01-03')).toContain('While they’re closed');
  expect(drawn('2027-01-03')).toContain('(925)\u00a0973-2779.');
  expect(drawn('2027-01-04')).not.toContain('While they’re closed');
  // The front page reads the same days from services.yaml.
  const fact = find(content.facts, 'san-ramon-closed') as { on: string; until: string };
  expect(services.cityClosings.closed).toEqual([{ from: fact.on, through: fact.until }]);
});

test('an office’s words can’t break the page', () => {
  const row = { ...rows('danville')[0]!, need: 'A <b> & "C"' };
  expect(officeRow(row, TODAY, { icons: '', tiles: '' })).toContain('<p class="org">A &lt;b> &amp; &quot;C&quot;</p>');
});

test('no number, date or time is typed into the list', () => {
  for (const { need, who, note = '', unsure = '' } of offices) {
    expect(looseFacts([need, who, note, unsure].join(' | '), ['Call 911', 'call 911', '988 Suicide'])).toEqual([]);
  }
});

test('what to do in an emergency is a fact with a source, not a note', () => {
  for (const office of offices.filter(({ area, note }) => area === 'Safety' && note)) expect(office.note, office.need).toBe('Call or text.');
  expect(rows('danville').find(({ need }) => need === 'You smell gas')?.note).toBe('Leave the area now. Then call 911.');
});

test('every fact is on a list, on a danger card, or on the page about this device', () => {
  const used = new Set([...offices.flatMap(uses), ...cardFacts, ...deviceFacts]);
  expect([...content.facts.keys()].filter((name) => !used.has(name))).toEqual([]);
});

test('phone numbers dial and read the way people here write them', () => {
  expect([dial('925-555-0100'), dial('1-800-555-0100'), dial('911')]).toEqual(['tel:+19255550100', 'tel:+18005550100', 'tel:911']);
  expect([dial('925-555-0100 ext. 12'), phoneText('925-555-0100 ext. 12')]).toEqual(['tel:+19255550100', '(925) 555-0100 ext. 12']);
  expect([phoneText('925-555-0100'), phoneText('1-800-555-0100'), phoneText('911')]).toEqual(['(925) 555-0100', '1-800-555-0100', '911']);
});

test('every row on a town’s page has its own address', () => {
  for (const town of townIds) {
    const ids = whoToCall(town, content, '2026-12-24', services).groups.flatMap(({ rows }) => rows.map(({ id }) => id));
    expect(new Set(ids).size, town).toBe(ids.length);
  }
});
