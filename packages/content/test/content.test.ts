import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, onTestFinished, test } from 'vitest';
import { factText, isStale, loadContent, pageAt, todayHere } from '../src/index.ts';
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
  ['a link that dials a number', 'pages/decks.md', 'https://town.example.org/questions/2026', 'tel:+19255550100', /phone or email link/],
  ['a link that writes an email', 'pages/decks.md', 'https://town.example.org/questions/2026', 'mailto:a@example.org', /phone or email link/],
  ['a fact inside a web address', 'pages/decks.md', 'questions/2026', '{{permit-phone}}', /part of a web address/],
  ['text between two comments', 'pages/decks.md', '<!-- A note for editors. -->', '<!-- a --> It is $50. <!-- b -->', /not HTML/],
  ['an original that is not official', 'sources.yaml', 'official: true', 'official: false', /isn't official/],
  ['a number in a note', 'facts.yaml', 'disagrees', 'says 30 inches', /note: "30" needs its own fact/],
  ['a fact inside a note', 'facts.yaml', 'disagrees', 'says {{permit-phone}}', /note: can't point to another fact/],
  ['a page without a title', 'pages/decks.md', 'title: Build a deck in the K-12 district\n', '', /title: missing/],
  ['a fact inside a fact', 'facts.yaml', 'needs a permit', 'needs {{permit-phone}}', /can't point to another fact/],
  ['a bare number excused as not a fact', 'pages/decks.md', '[K-12]', '["12", K-12]', /add the words around it/],
  ['HTML, which would hide text from the checks', 'pages/decks.md', '## Steps', '<p>Pay $50</p>', /not HTML/],
  ['a number typed into the answer', 'pages/decks.md', 'title:', 'answer: ["It costs **$50**"]\ntitle:', /answer: "\$50" needs a source/],
  ['an answer that uses an unknown fact', 'pages/decks.md', 'title:', 'answer: ["{{nope}}"]\ntitle:', /no fact is called "nope"/],
  ['a link to an unknown source', 'pages/decks.md', 'https://town.example.org/questions/2026', 'source:nope', /no source is called "nope"/],
  ['a link to a page that is not there', 'pages/decks.md', 'https://town.example.org/questions/2026', 'fences.md', /there is no page at fences.md/],
  ['a link that skips the page check', 'pages/decks.md', 'https://town.example.org/questions/2026', '/fences.md', /write "\/fences.md" from this page/],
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
  ['Open Mon–Fri, closed weekends', ['Mon', 'Fri', 'weekends']],
  ['The board skips every May', ['May']],
  ['Closed in May and on Labor Day', ['May', 'Labor Day']],
  ['In May, the office is closed. The May meeting is open.', ['May', 'May']],
  ['Closed from mid-May, and again in\nMay', ['May', 'May']],
  ['It costs a hundred dollars', ['hundred dollars']],
  ['Over five hundred square feet', ['five hundred square feet']],
  ['At least fifteen days, up to forty ft', ['fifteen days', 'forty ft']],
  ['Leave a ½ inch gap', ['½']],
  ["Quiet after five o'clock", ["five o'clock"]],
  ['Write to permits@example.org.', ['permits@example.org']],
  ['May I build a deck? Ask one person. They march on.', []],
])('in "%s" finds %j', (text, found) => {
  expect(looseFacts(text)).toEqual(found);
});

test('words listed as not facts excuse only themselves', () => {
  expect(looseFacts('Step 1: pay. Step 12: K-12 and $1', ['Step 1', 'K-12'])).toEqual(['12', '$1']);
});

test('accepts the ways a phone number is written, and a bare link', () => {
  for (const phone of ['911', '1-800-555-0100', '925-555-0100 ext. 12']) {
    expect(problemsAfter('facts.yaml', '925-555-0100', phone)).toEqual([]);
  }
  expect(problemsAfter('pages/decks.md', '## Steps', '<https://town.example.org/498>')).toEqual([]);
});

test('a link finds the page next to it, or one folder up', () => {
  expect(pageAt('permits/decks', 'fences.md')).toBe('permits/fences');
  expect(pageAt('permits/decks', '../trees.md#fees')).toBe('trees');
});

test('a fact is stale after 90 days', () => {
  const [fact] = loadContent(EXAMPLE, TODAY).facts.values();
  expect(isStale(fact!, '2027-03-01')).toBe(false);
  expect(isStale(fact!, '2027-03-02')).toBe(true);
});

test("today is the day in Danville, not the server's", () => {
  expect(todayHere(new Date('2026-12-24T07:59:00Z'))).toBe('2026-12-23');
});
