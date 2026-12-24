import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadContent } from '@danville-hub/content';
import { expect, onTestFinished, test } from 'vitest';
import { guide } from '../src/guide/render.ts';

const FACTS = `
deck-fee: { kind: fee, text: "$10 & up", source: fees, section: "Page 18", checked: 2026-12-01 }
late-fee: { kind: fee, text: "$20", source: fees, section: "Page 4", checked: 2026-11-30 }
desk: { kind: phone, phone: 925-555-0100, source: desk-page, checked: 2026-12-01 }
write: { kind: email, email: a@example.org, source: desk-page, checked: 2026-12-01 }
hours: { kind: hours, text: "8 a.m. to 4 p.m.", source: desk-page, checked: 2026-12-01 }
closed: { kind: date, on: 2026-12-24, until: 2027-01-01, source: desk-page, checked: 2026-12-01 }
opens: { kind: date, on: 2027-01-04, source: desk-page, checked: 2026-12-01 }
`;
const SOURCES = `
fees: { title: Fee list, publisher: Town of Example, url: "https://town.example.org/fees", official: true }
desk-page: { title: Permit desk, publisher: Town of Example, url: "https://town.example.org/desk?a=1&b=2", official: true }
`;

function read(body: string, today = '2026-12-23', header = 'answer: ["Yes, **it does**.", "Closed {{closed}}, open {{opens}}."]') {
  const dir = mkdtempSync(join(tmpdir(), 'guide-'));
  onTestFinished(() => rmSync(dir, { recursive: true }));
  mkdirSync(join(dir, 'pages/permits'), { recursive: true });
  writeFileSync(join(dir, 'facts.yaml'), FACTS);
  writeFileSync(join(dir, 'sources.yaml'), SOURCES);
  writeFileSync(join(dir, 'pages/permits/other.md'), '---\ntitle: Other\nsummary: Other.\noriginals: [fees]\n---\n');
  writeFileSync(
    join(dir, 'pages/permits/deck.md'),
    `---\ntitle: Build a deck\nsummary: It costs {{deck-fee}}.\n${header}\noriginals: [fees]\n---\n\n${body}`,
  );
  const content = loadContent(dir, today);
  expect(content.problems).toEqual([]);
  const page = content.pages.find(({ path }) => path === 'permits/deck')!;
  return guide({ content, page, today, icons: 'icons.svg', address: (path) => `/x/${path}/` });
}

const STEPS = `## Your steps

1. ### Call first

   *You*

   - Costs {{deck-fee}}

   > - Do I need a drawing?

   {{desk}} {{write}}

   > We don't know how long.

2. ### Build

   Read [the list](source:desk-page).
`;

test('steps know who does them, their facts, what to ask, the buttons and the doubt', () => {
  const steps = read(STEPS).sections[0]!.steps;
  expect(steps.map(({ title }) => title)).toEqual(['Call first', 'Build']);
  const first = steps[0]!;
  expect(first.html).toContain('<p class="org">You</p><div class="facts"><span class="fact"><span>Costs $10 &amp; up</span></span></div>');
  expect(first.html).toContain('<ul class="speech"><li>Do I need a drawing?</li></ul>');
  expect(first.html).toContain('<a class="btn" href="tel:+19255550100">');
  expect(first.html).toContain('<a class="btn quiet" href="mailto:a@example.org">');
  expect(first.html).toMatch(/<div class="unknown">.*<p>We don’t know how long.<\/p><\/div><\/div>/);
});

test('a receipt names every source once, with its pages and the oldest check', () => {
  const [section] = read('## Fees\n\nPay {{deck-fee}} or {{late-fee}}. See [the desk](source:desk-page).\n').sections;
  expect(section!.html).toContain(
    '<a href="https://town.example.org/fees">Fee list</a>, pages 4 and 18, <a href="https://town.example.org/desk?a=1&amp;b=2">Permit desk</a>. Checked Nov 30',
  );
  expect(read('## Ask\n\nAnyone.\n').sections[0]!.html).not.toContain('receipt');
});

test('every ### title gets its own receipt', () => {
  const [section] = read('## Fees\n\n### Deck\n\n{{deck-fee}}\n\n### Desk\n\n{{hours}}\n').sections;
  expect(section!.html.match(/class="receipt"/g)).toHaveLength(2);
});

test('words about a date go away after its last day', () => {
  const body = '## Now\n\nClosed {{closed}}.\n\nAlways.\n';
  const before = read(body, '2026-12-23');
  expect(before.answer[1]).toEqual({ html: 'Closed December 24 to January 1, open Monday, January 4.', until: '2027-01-04' });
  expect(before.sections[0]!.html).toContain('<p data-until="2027-01-01">');
  expect(read(body, '2027-01-04').answer).toHaveLength(2);
  const after = read(body, '2027-01-05');
  expect(after.answer).toHaveLength(1);
  expect(after.sections[0]!.html).not.toContain('Closed');
});

test('facts count as old on the 91st day after the oldest check', () => {
  expect(read('## Fees\n\n{{late-fee}}\n').oldFrom).toBe('2027-03-01');
});

test('writes quotes, periods, links and unsafe letters the way a page needs them', () => {
  const html = (body: string) => read(`## A\n\n${body}\n`).sections[0]!.html;
  expect(html('It\'s "so" < {{hours}}. Then')).toContain('It’s “so” &lt; 8 a.m. to 4 p.m. Then');
  expect(html('See [other](other.md#fees) now.')).toContain('<a href="/x/permits/other/#fees">');
  expect(read('## A\n').description).toBe('It costs $10 & up.');
});

test('stops at something a guide cannot show', () => {
  expect(() => read('## A\n\n```\ncode\n```\n')).toThrow(/no place for "code"/);
  expect(() => read('Words first.\n')).toThrow(/start the text with a ## title/);
});
