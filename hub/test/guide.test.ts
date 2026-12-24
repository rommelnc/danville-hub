import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadContent } from '@danville-hub/content';
import { expect, onTestFinished, test } from 'vitest';
import { openRow, tidy } from '../src/guide/after.ts';
import { guide } from '../src/guide/render.ts';

const FACTS = `
deck-fee: { kind: fee, text: "$10 & up", source: fees, section: "Page 18", checked: 2026-12-01 }
late-fee: { kind: fee, text: "$20", source: fees, section: "Page 4", checked: 2026-11-30 }
area-fee: { kind: fee, text: "$5 a square foot", source: fees, checked: 2026-12-01 }
line: { kind: phone, phone: 925-555-0101, office: Desk & door, source: desk-page, checked: 2026-12-01 }
desk: { kind: phone, phone: 925-555-0100, source: desk-page, checked: 2026-12-01 }
write: { kind: email, email: a@example.org, source: desk-page, checked: 2026-12-01 }
hours: { kind: hours, text: "8 a.m. to 4 p.m.", source: desk-page, checked: 2026-12-01 }
opinion: { kind: rule, text: "ask twice", source: blog, checked: 2026-12-01 }
closed: { kind: date, on: 2026-12-24, until: 2027-01-01, source: desk-page, checked: 2026-12-01 }
opens: { kind: date, on: 2027-01-04, source: desk-page, checked: 2026-12-01 }
`;
const SOURCES = `
fees: { title: Fee list, publisher: Town of Example, url: "https://town.example.org/fees", official: true }
desk-page: { title: Permit desk, publisher: Town of Example, url: "https://town.example.org/desk?a=1&b=2", official: true }
blog: { title: Local blog, publisher: A neighbor, url: "https://blog.example.org/", official: false }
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
    `---\ntitle: Build a deck\nsummary: It costs {{deck-fee}}. We open {{opens}}.\n${header}\noriginals: [fees]\n---\n\n${body}`,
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
    '<a href="https://town.example.org/fees">Fee list</a>, pages 4 and 18, <a href="https://town.example.org/desk?a=1&amp;b=2">Permit desk</a>. Checked Nov\u00a030',
  );
  expect(read('## Ask\n\nAnyone.\n').sections[0]!.html).not.toContain('receipt');
});

test('a receipt follows the source of each fact, and forgets what is past', () => {
  const one = (body: string, today?: string) => read(`## A\n\n${body}\n`, today).sections[0]!.html;
  expect(one('Open {{hours}}.')).toMatch(/>Permit desk<\/a>. Checked Dec\u00a01</);
  expect(one('Open {{hours}}.')).not.toContain('Fee list');
  expect(one('Pay {{deck-fee}}.\n\nClosed {{closed}}.', '2027-01-02')).not.toContain('Permit desk');
});

test('the list of sources holds originals, facts and links, and says if one is not official', () => {
  expect(read('## A\n').sources.map(({ title }) => title)).toEqual(['Fee list', 'Permit desk']);
  const linked = read('## A\n\nSee [this](source:blog).\n');
  expect(linked.sources.map(({ title }) => title)).toContain('Local blog');
  expect([read('## A\n').official, linked.official]).toEqual([true, false]);
});

test('every ### title gets its own receipt', () => {
  const [section] = read('## Fees\n\n### Deck\n\n{{deck-fee}}\n\n### Desk\n\n{{hours}}\n').sections;
  expect(section!.html.match(/class="receipt"/g)).toHaveLength(2);
});

test('words about a date go away after its last day', () => {
  const body = '## Now\n\nClosed {{closed}}.\n\nAlways.\n';
  const before = read(body, '2026-12-23');
  expect(before.answer[1]).toEqual({ html: 'Closed December\u00a024 to January\u00a01, open Monday, January\u00a04.', until: '2027-01-04' });
  expect(before.sections[0]!.html).toContain('<p data-until="2027-01-01">');
  expect(read(body, '2027-01-04').answer).toHaveLength(2);
  expect(read(body, '2027-01-01').sections[0]!.html).toContain('Closed');
  expect(read(body, '2027-01-02').sections[0]!.html).not.toContain('Closed');
  const after = read(body, '2027-01-05');
  expect(after.answer).toHaveLength(1);
  expect(after.sections[0]!.html).not.toContain('Closed');
});

test('dated bullets, step facts and boxes go away, and leave nothing empty behind', () => {
  const body = `## Now

- Closed {{closed}}
- Always

> Closed {{closed}}.
>
> Never mind.

> Shut {{closed}}.

{{desk}}

1. ### Go

   *You*

   - Shut {{closed}}
`;
  const [before, after] = ['2027-01-01', '2027-01-02'].map((today) => read(body, today).sections[0]!);
  expect(before!.html).toContain('<ul class="bullets"><li data-until="2027-01-01">Closed');
  expect(before!.html).toMatch(/<div class="unknown"><svg.*?<p data-until="2027-01-01">Closed/);
  expect(before!.html).toMatch(/<div class="unknown" data-until="2027-01-01"><svg.*?Shut/);
  expect(before!.steps[0]!.html).toContain('<div class="facts" data-until="2027-01-01"><span class="fact" data-until="2027-01-01">');
  expect(after!.html).toContain('<ul class="bullets"><li>Always</li></ul>');
  expect(after!.html).not.toMatch(/Closed|Shut/);
  expect(after!.html.match(/class="unknown"/g)).toHaveLength(1);
  expect(after!.steps[0]!.html).toBe('<p class="org">You</p>');
});

test('a box looks inside its lists, and a list with only past lines goes away', () => {
  const body = `## Now

> Closed {{closed}}.
>
> - Shut {{closed}}
> - Always

- Shut {{closed}}

> Closed {{closed}}.
>
> - Shut {{closed}}

{{desk}}
`;
  const [before, after] = ['2027-01-01', '2027-01-02'].map((today) => read(body, today).sections[0]!.html);
  expect(before).toMatch(/<div class="unknown"><svg.*?<li>Always<\/li>/);
  expect(before).toContain('<div class="unknown" data-until="2027-01-01">');
  expect(after!.match(/class="unknown"/g)).toHaveLength(1);
  expect(after!.match(/<ul/g)).toHaveLength(1);
});

test('a date stays on one line', () => {
  const { sections } = read('## Now\n\nShut {{closed}}.\n');
  expect(sections[0]!.html).toContain('Shut December\u00a024 to January\u00a01.');
});

test('facts count as old on the 91st day after the oldest check', () => {
  expect(read('## Fees\n\n{{late-fee}}\n').oldFrom).toBe('2027-03-01');
});

test('writes quotes, periods, links and unsafe letters the way a page needs them', () => {
  const html = (body: string) => read(`## A\n\n${body}\n`).sections[0]!.html;
  expect(html('It\'s "so" < {{hours}}. Then')).toContain('It’s “so” &lt; 8\u00a0a.m. to 4\u00a0p.m. Then');
  expect(html('Until "**Issued**", the **town**\'s **{{hours}}**.')).toContain('“<b>Issued</b>”, the <b>town</b>’s <b>8\u00a0a.m. to 4\u00a0p.m.</b><');
  expect(html('See [other](other.md#fees) now.')).toContain('<a href="/x/permits/other/#fees">');
  expect(read('## A\n').description).toBe('It costs $10 & up. We open Monday, January 4.'); // Plain spaces, for search engines
});

const ROWS = `## How much

- ### Deck (With **stairs**, {{hours}})

  *{{late-fee}}*

- ### Fence

  *Ask first*

  > Nobody says.

  {{line}}

- ### Roof

  *Your turn*

  {{opinion}}, or {{deck-fee}}.

- ### [Other work](other.md)

  *Yes, {{late-fee}}*

- ### **In all**

  *about {{late-fee}}*
`;

test('rows show the short answer, open for the rest, and have an address', () => {
  const [section] = read(ROWS).sections;
  const { html, rows } = section!;
  expect(rows).toBe(5);
  expect(html).toContain(
    '<li id="deck"><div class="row"><h3 class="need">Deck<small>With <b>stairs</b>, 8\u00a0a.m. to 4\u00a0p.m.</small></h3><span class="sum">$20</span></div></li>',
  );
  expect(html).toMatch(/<li id="fence"><details><summary class="row"><h3 class="need">Fence<\/h3><span class="fact unsure">Ask first<\/span><svg.*?#icon-down/);
  expect(html).toContain('<span>Desk &amp; door <span class="num">(925) 555-0101</span></span></a>');
  expect(html).toMatch(/<li id="roof">.*?<span class="fact yours">Your turn<\/span>.*?<div class="more"><p>Ask twice, or/);
  expect(html).toMatch(/<li id="other-work"><a class="row" href="\/x\/permits\/other\/">.*?<span class="fact">Yes, \$20<\/span><svg.*?#icon-go/);
  expect(html).toContain('<li id="in-all" class="total"><div class="row"><h3 class="need">In all</h3><span class="sum">about $20</span>');
});

test('the name of a row is a heading, one level below the title above it', () => {
  const list = '- ### Fence\n\n  *Yes*\n';
  const name = (body: string, step = false) => {
    const [first] = read(body).sections;
    return /<(h\d) class="need">/.exec(step ? first!.steps[0]!.html : first!.html)?.[1];
  };
  expect(name(`## Yard\n\n${list}`)).toBe('h3');
  expect(name(`## Yard\n\n### In front\n\n${list}`)).toBe('h4');
  expect(name(`## Yard\n\n1. ### Ask\n\n${list.replace(/^(?=.)/gm, '   ')}`, true)).toBe('h4');
});

test('a price for each square foot is as large as any other', () => {
  expect(read('## Costs\n\n- ### School fee\n\n  *{{area-fee}}*\n').sections[0]!.html).toContain('<span class="sum">$5 a square foot</span>');
});

test('an email address too long for its line goes on after the @', () => {
  const { html } = read('## Ask\n\nWrite to {{write}} first.\n\n{{write}}\n').sections[0]!;
  expect(html).toContain('Write to <a href="mailto:a@example.org">a@<wbr>example.org</a> first.');
  expect(html).toMatch(/<a class="btn" href="mailto:a@example.org"><svg.*?<\/svg><span>a@<wbr>example.org<\/span><\/a>/);
});

test('a row that opens has its own receipt, and the list names only what the others need', () => {
  const { html } = read(ROWS).sections[0]!;
  const [fence, roof, list] = [...html.matchAll(/class="receipt">.*?<\/p>/g)].map(([receipt]) => receipt);
  expect(fence).toContain('Permit desk');
  expect(fence).not.toContain('Fee list');
  expect(roof).toMatch(/Local blog.*Fee list<\/a>, page 18/);
  expect(list).toMatch(/Permit desk.*Fee list<\/a>, page 4\./);
  expect(list).not.toContain('Local blog');
});

test('a row stays when something dated inside it goes away', () => {
  const body = '## Now\n\n- ### Desk\n\n  *Closed*\n\n  Closed {{closed}}.\n\n  Always.\n';
  expect(read(body).sections[0]!.html).toContain('<li id="desk"><details>');
  const after = read(body, '2027-01-02').sections[0]!.html;
  expect(after).toContain('<li id="desk"><details>');
  expect(after).not.toContain('Closed December');
});

test.each([
  ['no short answer', '- ### Fence\n\n  Some words.\n', /"Fence" needs a short answer/],
  ['a long short answer', '- ### Fence\n\n  *Yes, but only if tall*\n', /longer than four words/],
  ['a long name', '- ### A fence that is behind the house\n\n  *Yes*\n', /six words or fewer/],
  ['a doubt with nobody to ask', '- ### Fence\n\n  *Ask first*\n\n  Call them.\n', /needs a phone number/],
  ['a dashed box with nobody to ask', '- ### Fence\n\n  *Yes*\n\n  > Maybe.\n', /needs a phone number/],
  ['a dashed box in a step with nobody to ask', '1. ### Build\n\n   > Maybe.\n', /"Build" has a doubt, so it needs a phone number/],
  ['a dashed box in plain text with nobody to ask', 'Words.\n\n> Maybe.\n', /needs a phone number/],
  ['a dashed box whose only number is in a closed row', '1. ### Build\n\n   > Maybe.\n\n   - ### Fence\n\n     *Ask first*\n\n     {{line}}\n', /"Build" has a doubt/],
  ['an item without a title', '- ### Fence\n\n  *Yes*\n\n- Shed\n', /starts with a ### title/],
  ['a link that also holds words', '- ### [Fence](other.md)\n\n  *Yes*\n\n  More.\n', /can't hold more/],
  ['the same name twice', '- ### Fence\n\n  *Yes*\n\n- ### Fence\n\n  *No*\n', /share the address #fence/],
])('stops at a row with %s', (_, rows, problem) => {
  expect(() => read(`## Yard\n\n${rows}`)).toThrow(problem);
});

test('a page to look things up in has a poster for every group', () => {
  const lookup = (tiles: string) => `answer: ["Yes."]\nlookup: { asks: "Permit?", tiles: { ${tiles} } }`;
  const page = read('## Kid\'s yard\n\n- ### Fence\n\n  *Yes*\n', undefined, lookup('"Kid\'s yard": fence'));
  expect(page.sections[0]).toMatchObject({ tile: 'fence', rows: 1 });
  expect(page.sections[0]!.html).toMatch(/^<ul class="list answers">/);
  expect(() => read('## Yard\n', undefined, lookup('Roof: house'))).toThrow(/no such ## title/);
});

test('an old copy drops what is past, and shows the note about old facts', () => {
  const gone: string[] = [];
  const words = ['2027-01-01', '2027-01-04'].map((until) => ({ dataset: { until }, remove: () => gone.push(until) }));
  const note = { dataset: { from: '2027-03-01' }, hidden: true };
  const page = { querySelectorAll: (what: string) => (what === '[data-until]' ? words : [note]) } as unknown as ParentNode;
  tidy(page, new Date('2027-01-02T07:59:00Z')); // Still January 1 in Danville
  expect(gone).toEqual([]);
  tidy(page, new Date('2027-01-02T08:00:00Z'));
  expect([gone, note.hidden]).toEqual([['2027-01-01'], true]);
  tidy(page, new Date('2027-03-01T08:00:00Z'));
  expect(note.hidden).toBe(false);
});

test('an address opens its row', () => {
  const opened: string[] = [];
  const row = (id: string) => ({ querySelector: () => ({ setAttribute: (name: string) => opened.push(`${id} ${name}`) }) });
  const page = { getElementById: (id: string) => (id === 'fence' ? row(id) : null) } as unknown as Document;
  openRow(page, '#fence');
  openRow(page, '#nothing');
  openRow(page, '');
  expect(opened).toEqual(['fence open']);
});

test('stops at something a guide cannot show', () => {
  expect(() => read('## A\n\n```\ncode\n```\n')).toThrow(/no place for "code"/);
  expect(() => read('Words first.\n')).toThrow(/start the text with a ## title/);
});

test("every guide's poster is in the shared drawings", () => {
  const root = join(import.meta.dirname, '../..');
  const tiles = readFileSync(join(root, 'packages/design/art/tiles.svg'), 'utf8');
  for (const { path, tile, lookup } of loadContent(join(root, 'sites/town/content')).pages) {
    for (const name of [tile, ...Object.values(lookup?.tiles ?? {})]) expect(tiles, path).toContain(`id="tile-${name}"`);
  }
});
