import { factText, pageAt, STALE_AFTER_DAYS, type Content, type Fact, type Page } from '@danville-hub/content';
import type { List, ListItem, Nodes, Paragraph, RootContent } from 'mdast';
import { dial, phoneText } from '../phone.ts';

/** Everything the words need from around them. */
export interface Around {
  content: Content;
  page: Page;
  /** Today, as YYYY-MM-DD. */
  today: string;
  /** The address of another page of the same site, from its path. */
  address: (path: string) => string;
  /** The address of icons.svg in the finished site. */
  icons: string;
  /** Whether a smaller title, such as a step's, already stands above these words. */
  deep?: boolean;
}

export interface Step {
  id: string;
  title: string;
  html: string;
}

export interface Section {
  id: string;
  /** On a page to look things up in: its poster. */
  tile?: string;
  /** How many rows it has. */
  rows: number;
  title: string;
  /** What comes before the steps, or the whole section when it has none. */
  html: string;
  steps: Step[];
}

export interface Guide {
  /** The lines of the large answer. A line about dates knows the last day it is true. */
  answer: { html: string; until?: string }[];
  description: string;
  sources: { title: string; url: string }[];
  official: boolean;
  checked: string;
  /** The first day on which the oldest fact counts as old. */
  oldFrom: string;
  sections: Section[];
}

const FACT = /\{\{\s*(.*?)\s*\}\}/g;

/** Turns a page of the content folder into the parts of a guide. */
export function guide(around: Around): Guide {
  const { content, page } = around;
  const answer = page.lines
    .map((line) => ({
      // Each line is a paragraph of its own. The page adds the heading or the paragraph around it.
      html: inline(line.children.flatMap((node): Nodes[] => ('children' in node ? node.children : [node])), around),
      until: lastDay([line], content),
    }))
    .filter(({ until }) => !until || until >= around.today);

  const used = new Set([...page.originals, ...page.uses.map((name) => content.facts.get(name)!.source), ...page.cites]);
  const checked = [...used].map((name) => checkedOn(name, content)).sort()[0]!;

  const sections: { title: string; nodes: RootContent[] }[] = [];
  for (const node of page.body.children) {
    if (node.type === 'heading' && node.depth === 2) sections.push({ title: inline(node.children, around), nodes: [] });
    else if (sections.length === 0) throw new Error(`${page.path}: start the text with a ## title. The answer goes in the header.`);
    else sections.at(-1)!.nodes.push(node);
  }

  const titles = sections.map(({ nodes, title }) => ({ title, plain: strip(title), nodes }));
  const unknown = Object.keys(page.lookup?.tiles ?? {}).find((name) => !titles.some((section) => section.plain === curly(name)));
  if (unknown) throw new Error(`${page.path}: lookup has a tile for "${unknown}", but there is no such ## title`);
  const all = sections.map(({ title, nodes }) => section(title, nodes, around));
  const ids = all.flatMap(({ id, steps, html }) => [id, ...steps.map((one) => one.id), ...[html, ...steps.map((one) => one.html)].flatMap(rowIds)]);
  const twice = ids.find((id, index) => ids.indexOf(id) !== index);
  if (twice) throw new Error(`${page.path}: two titles share the address #${twice}. Change one`);

  return {
    answer,
    description: plain(page.summary, around),
    sources: [...used].map((name) => ({ title: sourceTitle(name, content), url: content.sources.get(name)!.url })),
    official: [...used].every((name) => content.sources.get(name)!.official),
    checked: shortDate(checked, around.today),
    oldFrom: addDays(checked, STALE_AFTER_DAYS + 1),
    sections: all,
  };
}

function section(title: string, nodes: RootContent[], around: Around): Section {
  const steps: Step[] = [];
  const rest: RootContent[] = [];
  for (const node of nodes) {
    if (node.type === 'list' && node.ordered && node.children.every((item) => item.children[0]?.type === 'heading')) {
      steps.push(...node.children.map((item, index) => step(item, index, around)));
    } else rest.push(node);
  }
  const { lookup } = around.page;
  const tile = Object.entries(lookup?.tiles ?? {}).find(([name]) => curly(name) === strip(title))?.[1];
  const rows = rest.reduce((sum, node) => sum + (isRows(node) ? node.children.length : 0), 0);
  // A page to look things up in puts each group in a block of its own, so its parts need none.
  if (lookup) askable(rest, title, around);
  const html = lookup ? blocks(rest, around) + receipt(rest, around) : areas(rest, around);
  return { id: slug(title), title, tile, rows, html, steps };
}

function step(item: ListItem, index: number, around: Around): Step {
  const [heading, ...rest] = item.children;
  let html = '';
  const [who] = rest;
  if (who?.type === 'paragraph' && who.children.length === 1 && who.children[0]!.type === 'emphasis') {
    html += `<p class="org">${inline(who.children[0].children, around)}</p>`;
    rest.shift();
  }
  const [facts] = rest;
  if (facts?.type === 'list' && !facts.ordered && !isRows(facts)) {
    const now = facts.children.filter((fact) => !isPast(fact, around));
    if (now.length > 0) html += `<div class="facts"${untilAll(now, around)}>${now.map((fact) => `<span class="fact"${until([fact], around)}><span>${itemWords(fact, around)}</span></span>`).join('')}</div>`;
    rest.shift();
  }
  askable(rest, heading?.type === 'heading' ? inline(heading.children, around) : '', around);
  html += blocks(rest, { ...around, deep: true }) + receipt(item.children, around);
  return { id: `step-${index + 1}`, title: heading?.type === 'heading' ? inline(heading.children, around) : '', html };
}

/** A section can hold several smaller ones, under ### titles. Each gets its own receipt. */
function areas(nodes: RootContent[], around: Around): string {
  const parts: RootContent[][] = [[]];
  for (const node of nodes) {
    if (node.type === 'heading') parts.push([]);
    parts.at(-1)!.push(node);
  }
  return parts
    .filter((part) => part.length > 0)
    .map((part) => {
      const [first, ...rest] = part;
      const title = first?.type === 'heading' ? `<h3>${inline(first.children, around)}</h3>` : '';
      askable(part, title, around);
      return `<div class="part">${title}${title ? blocks(rest, { ...around, deep: true }) : blocks(part, around)}${receipt(part, around)}</div>`;
    })
    .join('');
}

function blocks(nodes: readonly Nodes[], around: Around): string {
  return nodes.map((node) => block(node, around)).join('');
}

function block(node: Nodes, around: Around): string {
  if (isPast(node, around)) return '';
  const day = until([node], around);
  switch (node.type) {
    case 'paragraph':
      return buttons(node, around) ?? `<p${day}>${capital(inline(node.children, around))}</p>`;
    case 'list':
      if (isRows(node)) return `<ul class="list answers">${node.children.map((item) => row(item, around)).join('')}</ul>`;
      return list(node, node.ordered ? 'count' : 'bullets', around);
    case 'blockquote': {
      const [only] = node.children;
      if (node.children.length === 1 && only?.type === 'list') return list(only, 'speech', around);
      const now = node.children.filter((child) => !parts(child).every((part) => isPast(part, around)));
      if (now.length === 0) return '';
      return `<div class="unknown"${untilAll(now, around)}>${icon('ask', around)}<div>${blocks(now, around)}</div></div>`;
    }
    case 'html':
      return '';
    default:
      throw new Error(`${around.page.path}: a guide has no place for "${node.type}" yet`);
  }
}

/** A bulleted list where every item starts with a ### title: the thing, a short answer, and the rest on a tap. */
function isRows(node: Nodes): node is List & { ordered?: false | null } {
  return node.type === 'list' && !node.ordered && node.children.some((item) => item.children[0]?.type === 'heading');
}

const PRICE = /^(?:from |about )?\$\S+(?: (?:to|an?(?: square)?) \S+)?$/;

function row(item: ListItem, around: Around): string {
  const [heading, short, ...rest] = item.children;
  const fail = (problem: string) => {
    throw new Error(`${around.page.path}: ${problem}`);
  };
  if (heading?.type !== 'heading') return fail('every row in a list of rows starts with a ### title');
  const [only] = heading.children;
  const link = heading.children.length === 1 && only?.type === 'link' ? only : undefined;
  // What stands between round brackets at the end is the smaller second line.
  const [, name = '', small] = /^(.*?)(?: \((.*)\))?$/s.exec(inline(link ? link.children : heading.children, around))!;
  const title = strip(name);
  if (title.split(/\s+/).length > 6) fail(`the row "${title}" needs a name of six words or fewer`);

  const said = short?.type === 'paragraph' && short.children.length === 1 && short.children[0]!.type === 'emphasis' ? short.children[0]! : undefined;
  if (!said) return fail(`the row "${title}" needs a short answer in *italics* right under its title`);
  const answer = inline(said.children, around);
  const words = strip(answer);
  if (words.split(/\s+/).length > 4) fail(`the short answer "${words}" is longer than four words`);
  const unsure = words === 'Ask first';
  if (unsure && !calls(rest, around)) fail(`"${title}" has a doubt, so it needs a phone number to ask`);
  askable(rest, title, around);

  const look = PRICE.test(words) ? 'sum' : unsure ? 'fact unsure' : words === 'Your turn' ? 'fact yours' : 'fact';
  // A heading, so people who listen can jump from row to row.
  const tag = around.deep ? 'h4' : 'h3';
  const line =
    `<${tag} class="need">${name.replace(/^<b>(.*)<\/b>$/s, '$1')}${small ? `<small>${small}</small>` : ''}</${tag}>` + `<span class="${look}">${answer}</span>`;
  const id = `id="${slug(title)}"`;
  if (link) {
    if (rest.length > 0) fail(`the row "${title}" leads to another page, so it can't hold more`);
    const url = linkTo(link.url, around);
    return `<li ${id}><a class="row" href="${escape(url)}">${line}${icon(/^https?:/.test(url) ? 'out' : 'go', around)}</a></li>`;
  }
  if (rest.length === 0) return `<li ${id}${name.startsWith('<b>') ? ' class="total"' : ''}><div class="row">${line}</div></li>`;
  return (
    `<li ${id}><details><summary class="row">${line}${icon('down', around)}</summary>` +
    `<div class="more">${blocks(rest, { ...around, deep: true })}${receipt(item.children, around)}</div></details></li>`
  );
}

/** What we don't know comes with someone to ask, in the same step, row or part. */
function askable(nodes: readonly Nodes[], title: string, around: Around): void {
  const doubt = nodes.some((node) => node.type === 'blockquote' && node.children[0]?.type !== 'list');
  // A number inside a row is closed until a tap, so it doesn't count for the text around it.
  if (doubt && !calls(nodes.filter((node) => !isRows(node)), around)) {
    throw new Error(`${around.page.path}: "${strip(title)}" has a doubt, so it needs a phone number to ask`);
  }
}

/** Is there a number to call in here? */
function calls(nodes: readonly Nodes[], { content }: Around): boolean {
  let found = false;
  walk(nodes, (node) => {
    if (node.type === 'text') found ||= [...node.value.matchAll(FACT)].some(([, name]) => content.facts.get(name!)?.kind === 'phone');
  });
  return found;
}

/** A fact can start a sentence: "replacing any window needs a permit". */
const capital = (html: string) => html.replace(/^[a-z]/, (letter) => letter.toUpperCase());
const rowIds = (html: string) => [...html.matchAll(/<li id="([^"]*)"/g)].map(([, id]) => id!);
const strip = (html: string) => html.replace(/<[^>]*>/g, '').replaceAll('&amp;', '&');

function list(node: List, look: 'count' | 'bullets' | 'speech', around: Around): string {
  const now = node.children.filter((item) => !isPast(item, around));
  if (now.length === 0) return '';
  const tag = node.ordered ? 'ol' : 'ul';
  const items = now.map((item) => `<li${until([item], around)}>${itemWords(item, around)}</li>`).join('');
  return `<${tag} class="${look}"${untilAll(now, around)}>${items}</${tag}>`;
}

function itemWords(item: ListItem, around: Around): string {
  const [only] = item.children;
  return item.children.length === 1 && only?.type === 'paragraph' ? inline(only.children, around) : blocks(item.children, around);
}

/** A paragraph with nothing but links, phone numbers and email addresses becomes a row of buttons. */
function buttons(node: Paragraph, around: Around): string | undefined {
  const found: { url: string; label: string; icon?: string }[] = [];
  for (const child of node.children) {
    if (child.type === 'link') {
      const url = linkTo(child.url, around);
      found.push({ url, label: inline(child.children, around), icon: /^https?:/.test(url) ? 'out' : undefined });
    } else if (child.type === 'text') {
      if (child.value.replaceAll(FACT, '').trim() !== '') return undefined;
      for (const [, name] of child.value.matchAll(FACT)) {
        const fact = around.content.facts.get(name!)!;
        if (fact.kind === 'phone') found.push({ url: dial(fact.phone), label: phoneLabel(fact), icon: 'phone' });
        else if (fact.kind === 'email') found.push({ url: `mailto:${fact.email}`, label: `<span>${emailText(fact.email)}</span>`, icon: 'mail' });
        else return undefined;
      }
    } else if (child.type !== 'break') return undefined;
  }
  if (found.length === 0) return undefined;
  const all = found.map(({ url, label, icon: name }, index) => {
    const drawing = name ? icon(name, around) : '';
    const words = name === 'out' ? label + drawing : drawing + label;
    return `<a class="btn${index > 0 ? ' quiet' : ''}" href="${escape(url)}">${words}</a>`;
  });
  return `<p class="do">${all.join('')}</p>`;
}

function phoneLabel({ phone, office }: Extract<Fact, { kind: 'phone' }>): string {
  return office ? `<span>${escape(office)} <span class="num">${phoneText(phone)}</span></span>` : phoneText(phone);
}

/** An address too long for its line goes on after the @, not in the middle of a word. */
const emailText = (email: string) => escape(email).replace('@', '@<wbr>');

function inline(nodes: readonly Nodes[], around: Around): string {
  return curly(raw(nodes, around));
}

function raw(nodes: readonly Nodes[], around: Around): string {
  return nodes
    .map((node): string => {
      switch (node.type) {
        case 'text':
          return words(node.value, around);
        case 'strong':
          return `<b>${raw(node.children, around)}</b>`;
        case 'emphasis':
          return `<em>${raw(node.children, around)}</em>`;
        case 'link':
          return `<a href="${escape(linkTo(node.url, around))}">${raw(node.children, around)}</a>`;
        case 'break':
          return '<br>';
        default:
          throw new Error(`${around.page.path}: a guide has no place for "${node.type}" yet`);
      }
    })
    .join('');
}

function words(text: string, around: Around): string {
  let html = '';
  let from = 0;
  for (const found of text.matchAll(FACT)) {
    html += escape(text.slice(from, found.index)) + factHtml(around.content.facts.get(found[1]!)!, around.today);
    from = found.index + found[0].length;
  }
  return html + escape(text.slice(from));
}

function factHtml(fact: Fact, today: string): string {
  if (fact.kind === 'phone') return `<a class="num" href="${dial(fact.phone)}">${phoneText(fact.phone)}</a>`;
  if (fact.kind === 'email') return `<a href="mailto:${escape(fact.email)}">${emailText(fact.email)}</a>`;
  return escape(factWords(fact, today));
}

function factWords(fact: Fact, today: string): string {
  if (fact.kind === 'phone') return phoneText(fact.phone);
  if (fact.kind !== 'date') return factText(fact);
  return fact.until ? `${longDate(fact.on, today, false)} to ${longDate(fact.until, today, false)}` : longDate(fact.on, today, true);
}

function plain(text: string, { content, today }: Around): string {
  return curly(text.replaceAll(FACT, (_, name: string) => factWords(content.facts.get(name)!, today))).replaceAll('\u00a0', ' ');
}

/** Who says so, and when we checked: every source behind these words. */
function receipt(nodes: readonly Nodes[], around: Around): string {
  const { content, today } = around;
  const pagesOf = new Map<string, Set<string>>();
  const cite = (name: string, section?: string) => {
    const pages = pagesOf.get(name) ?? new Set();
    const [, page] = /^page (\d+)/i.exec(section ?? '') ?? [];
    if (page) pages.add(page);
    pagesOf.set(name, pages);
  };
  walk(withoutOpening(withoutPast(nodes, around)), (node) => {
    if (node.type === 'text') {
      for (const [, name] of node.value.matchAll(FACT)) {
        const fact = content.facts.get(name!)!;
        cite(fact.source, fact.section);
      }
    }
    if (node.type === 'link' && node.url.startsWith('source:')) cite(node.url.slice('source:'.length));
  });
  if (pagesOf.size === 0) return '';
  const names = [...pagesOf].map(([name, pages]) => {
    const where = [...pages].sort((a, b) => Number(a) - Number(b));
    const page = where.length === 0 ? '' : `, page${where.length > 1 ? 's' : ''} ${new Intl.ListFormat('en-US').format(where)}`;
    return `<a href="${escape(content.sources.get(name)!.url)}">${escape(sourceTitle(name, content))}</a>${page}`;
  });
  const checked = [...pagesOf.keys()].map((name) => checkedOn(name, content)).sort()[0]!;
  return `<p class="receipt">${icon('source', around)}<span>${names.join(', ')}. Checked ${shortDate(checked, today)}</span></p>`;
}

/** A row that opens has a receipt of its own inside. */
function withoutOpening(nodes: readonly Nodes[]): Nodes[] {
  return nodes.map((node) => (isRows(node) ? { ...node, children: node.children.filter((item) => item.children.length < 3) } : node));
}

/** The name of a source, as the receipt says it. */
function sourceTitle(name: string, content: Content): string {
  return content.sources.get(name)!.title;
}

/** The oldest day anyone checked a fact from this source. */
function checkedOn(source: string, content: Content): string {
  const days = [...content.facts.values()].filter((fact) => fact.source === source).map((fact) => fact.checked);
  if (days.length === 0) throw new Error(`No fact comes from the source "${source}", so nobody can say when it was checked`);
  return days.sort()[0]!;
}

function linkTo(url: string, { content, page, address }: Around): string {
  if (url.startsWith('source:')) return content.sources.get(url.slice('source:'.length))!.url;
  if (/^[a-z][a-z0-9+.-]*:/i.test(url) || url.startsWith('#')) return url;
  return address(pageAt(page.path, url)) + (/#.*$/.exec(url)?.[0] ?? '');
}

/** The last day these words are true, when they hold a date. */
function lastDay(nodes: readonly Nodes[], content: Content): string | undefined {
  const days: string[] = [];
  walk(nodes, (node) => {
    if (node.type !== 'text') return;
    for (const [, name] of node.value.matchAll(FACT)) {
      const fact = content.facts.get(name!);
      if (fact?.kind === 'date') days.push(fact.until ?? fact.on);
    }
  });
  return days.sort().at(-1);
}

function until(nodes: readonly Nodes[], { content }: Around): string {
  const day = lastDay(nodes, content);
  return day ? ` data-until="${day}"` : '';
}

/** A box or a list goes away only when everything in it does. */
function untilAll(nodes: readonly Nodes[], { content }: Around): string {
  const days = nodes.flatMap(parts).map((node) => lastDay([node], content));
  return days.every((day) => day !== undefined) ? ` data-until="${days.sort().at(-1)}"` : '';
}

/** What can go away by itself: a list goes line by line. */
function parts(node: Nodes): readonly Nodes[] {
  return node.type === 'list' ? node.children : [node];
}

function isPast(node: Nodes, { content, today }: Around): boolean {
  if (node.type !== 'paragraph' && node.type !== 'listItem') return false;
  // A row keeps its place. What is past inside it goes away by itself.
  if (node.type === 'listItem' && node.children[0]?.type === 'heading') return false;
  const day = lastDay([node], content);
  return day !== undefined && day < today;
}

/** The words that show today, so a receipt doesn't name a source for something that is gone. */
function withoutPast(nodes: readonly Nodes[], around: Around): Nodes[] {
  return nodes
    .filter((node) => !isPast(node, around))
    .map((node) => ('children' in node ? ({ ...node, children: withoutPast(node.children, around) } as Nodes) : node));
}

function walk(nodes: readonly Nodes[], see: (node: Nodes) => void): void {
  for (const node of nodes) {
    see(node);
    if ('children' in node) walk(node.children, see);
  }
}

function icon(name: string, { icons }: Around): string {
  return `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="${icons}#icon-${name}"/></svg>`;
}

function dateText(day: string, today: string, format: Intl.DateTimeFormatOptions): string {
  // The year only matters when the day is far away.
  const far = Math.abs(Date.parse(day) - Date.parse(today)) > 183 * 86_400_000;
  return new Intl.DateTimeFormat('en-US', { ...format, year: far ? 'numeric' : undefined, timeZone: 'UTC' })
    .format(new Date(day))
    .replace(/ (\d+)(?=$|,)/, '\u00a0$1'); // keeps "January 5" on one line
}
const longDate = (day: string, today: string, weekday: boolean) =>
  dateText(day, today, { month: 'long', day: 'numeric', weekday: weekday ? 'long' : undefined });
export const shortDate = (day: string, today: string) => dateText(day, today, { month: 'short', day: 'numeric' });

function addDays(day: string, days: number): string {
  return new Date(Date.parse(day) + days * 86_400_000).toISOString().slice(0, 10);
}

const slug = (html: string) =>
  html.replace(/<[^>]*>|&[^;]+;|[’']/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const escape = (text: string) => text.replace(/[&<>"]/g, (letter) => ESCAPES[letter]!);

/** Curly quotes, a time that stays on one line, and one period where a fact that ends in "p.m." ends the sentence too. Tags are left alone. */
function curly(html: string): string {
  let before = '';
  return html
    .split(/(<[^>]*>)/)
    .map((part) => {
      if (part.startsWith('<')) return part;
      let out = '';
      for (const letter of part.replaceAll('&quot;', '"').replace(/(\d) (?=[ap]\.m\.)/g, '$1\u00a0')) {
        const opens = before === '' || /[\s([]/.test(before);
        if (letter === '.' && before === '.') continue;
        out += letter === '"' ? (opens ? '“' : '”') : letter === "'" ? (opens ? '‘' : '’') : letter;
        before = letter;
      }
      return out;
    })
    .join('');
}
