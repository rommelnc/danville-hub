import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, onTestFinished, test } from 'vitest';
import { factText, isStale, loadContent, todayHere } from '../src/index.ts';
import { looseFacts } from '../src/loose-facts.ts';

const EXAMPLE = join(import.meta.dirname, 'example');
const TODAY = '2026-12-23';

/** The problems found after changing one piece of text in the example. */
function problemsAfter(file: string, from: string, to: string): string[] {
  const dir = mkdtempSync(join(tmpdir(), 'content-'));
  onTestFinished(() => rmSync(dir, { recursive: true }));
  cpSync(EXAMPLE, dir, { recursive: true });
  const before = readFileSync(join(dir, file), 'utf8');
  expect(before).toContain(from);
  writeFileSync(join(dir, file), before.replace(from, to));
  return loadContent(dir, TODAY).problems;
}

test('reads a page whose facts all have a source', () => {
  const { problems, pages, facts } = loadContent(EXAMPLE, TODAY);
  expect(problems).toEqual([]);
  expect(pages).toMatchObject([{ path: 'decks', uses: ['deck-permit', 'permit-phone', 'office-closed'] }]);
  expect([...facts.values()].map(factText)).toEqual([
    'a deck higher than 40 inches needs a permit',
    '925-555-0100',
    'Thursday, December 24, 2026 to Friday, January 1, 2027',
  ]);
});

test.each([
  ['a fact without a source', 'facts.yaml', '  source: permit-page\n', '', /^facts.yaml: deck-permit.source: /],
  ['a source nobody listed', 'facts.yaml', 'source: permit-page', 'source: other', /no source is called "other"/],
  ['a fact without a check date', 'facts.yaml', '  checked: 2026-12-01\n', '', /deck-permit.checked/],
  ['a check date in the future', 'facts.yaml', '2026-12-01', '2026-12-24', /in the future/],
  ['a day that does not exist', 'facts.yaml', 'on: 2026-12-24', 'on: 2026-02-30', /office-closed.on/],
  ['a range that ends before it starts', 'facts.yaml', '2027-01-01', '2026-12-01', /must be after/],
  ['a misspelled field', 'facts.yaml', 'section:', 'secton:', /secton/],
  ['the same name twice', 'facts.yaml', 'permit-phone:', 'deck-permit:', /unique/],
  ['a source without a web address', 'sources.yaml', 'https://town.example.org/permits', 'the counter', /url/],
  ['a page that uses an unknown fact', 'pages/decks.md', '{{permit-phone}}', '{{phone}}', /no fact is called "phone"/],
  ['a page without its original', 'pages/decks.md', '[permit-page]', '[]', /originals/],
  ['a number typed into the text', 'pages/decks.md', '{{permit-phone}}', '925-555-0100', /^pages\/decks.md:11: "925-555-0100" needs a source/],
  ['a number typed into the summary', 'pages/decks.md', '{{deck-permit}}', 'pay $50', /summary: "\$50"/],
  ['a fact name broken over two lines', 'pages/decks.md', '{{permit-phone}}', '{{permit-\nphone}}', /on one line/],
  ['HTML, which would hide text from the checks', 'pages/decks.md', '## Steps', '<p>Pay $50</p>', /not HTML/],
])('reports %s', (_name, file, from, to, message) => {
  expect(problemsAfter(file, from, to).join('\n')).toMatch(message);
});

test.each([
  ['Open until 7:30 p.m.', ['7:30']],
  ['It costs $5.17 per square foot', ['$5.17']],
  ['Call (925) 555-0100.', ['(925', '555-0100']],
  ['Closed on Fridays and in July', ['Fridays', 'July']],
  ['Allow three business weeks', ['three business weeks']],
  ['You may start at noon', ['noon']],
  ['May I build a deck? Ask one person.', []],
])('in "%s" finds %j', (text, found) => {
  expect(looseFacts(text)).toEqual(found);
});

test('a fact is stale after 90 days', () => {
  const [fact] = loadContent(EXAMPLE, TODAY).facts.values();
  expect(isStale(fact!, '2027-03-01')).toBe(false);
  expect(isStale(fact!, '2027-03-02')).toBe(true);
});

test("today is the day in Danville, not the server's", () => {
  expect(todayHere(new Date('2026-12-24T07:59:00Z'))).toBe('2026-12-23');
});
