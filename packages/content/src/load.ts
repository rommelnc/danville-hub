import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, posix } from 'node:path';
import type { Nodes, Root } from 'mdast';
import { fromMarkdown } from 'mdast-util-from-markdown';
import { parse } from 'yaml';
import { z } from 'zod';
import { todayHere } from './facts.ts';
import { looseFacts } from './loose-facts.ts';
import { fact, id, pageHeader, source, type Fact, type PageHeader, type Source } from './schema.ts';

export interface Page extends PageHeader {
  /** The address inside the site: "permits/decks". */
  path: string;
  body: Root;
  /** The lines of the large answer, ready to show. Empty when the page has none. */
  lines: Root[];
  /** The ids of the facts it uses, in order. */
  uses: string[];
  /** The ids of the sources it links to, as [the checklist](source:its-name). */
  cites: string[];
  /** The other pages it links to, by path. */
  links: string[];
}

export interface Content {
  sources: Map<string, Source>;
  facts: Map<string, Fact>;
  pages: Page[];
  /** Empty when everything is right. Each names the file and what to fix. */
  problems: string[];
}

const FACT = /\{\{\s*(.*?)\s*\}\}/g;

/** Reads one site's content folder: sources.yaml, facts.yaml and pages/. Reports every problem at once. */
export function loadContent(dir: string, today = todayHere()): Content {
  const problems: string[] = [];
  const sources = readRecords(dir, 'sources.yaml', source, problems);
  const facts = readRecords(dir, 'facts.yaml', fact, problems);

  for (const [name, { source: sourceId, checked, note }] of facts) {
    if (!sources.has(sourceId)) problems.push(`facts.yaml: ${name}: no source is called "${sourceId}"`);
    for (const words of looseFacts(note ?? '')) {
      problems.push(`facts.yaml: ${name}: note: "${words}" needs its own fact and source`);
    }
    if (checked > today) problems.push(`facts.yaml: ${name}: checked is in the future`);
  }

  const pages: Page[] = [];
  const pagesDir = join(dir, 'pages');
  const files = existsSync(pagesDir)
    ? readdirSync(pagesDir, { recursive: true, encoding: 'utf8' }).filter((file) => file.endsWith('.md'))
    : [];
  for (const file of files.map((name) => name.replaceAll('\\', '/')).sort()) {
    const page = readPage(join(pagesDir, file), file.replace(/\.md$/, ''), (message) =>
      problems.push(`pages/${file}${message}`),
    );
    if (!page) continue;
    pages.push(page);
    for (const name of page.originals) {
      const original = sources.get(name);
      if (!original) problems.push(`pages/${file}: no source is called "${name}"`);
      else if (!original.official) problems.push(`pages/${file}: the original "${name}" isn't official`);
    }
    for (const name of new Set(page.uses)) {
      if (!facts.has(name)) problems.push(`pages/${file}: no fact is called "${name}"`);
    }
    for (const name of new Set(page.cites)) {
      if (!sources.has(name)) problems.push(`pages/${file}: no source is called "${name}"`);
    }
  }
  for (const page of pages) {
    for (const link of new Set(page.links)) {
      if (!pages.some(({ path }) => path === link)) problems.push(`pages/${page.path}.md: there is no page at ${link}.md`);
    }
  }
  return { sources, facts, pages, problems };
}

function readRecords<T>(dir: string, file: string, shape: z.ZodType<T>, problems: string[]): Map<string, T> {
  const records = new Map<string, T>();
  const path = join(dir, file);
  if (!existsSync(path)) {
    problems.push(`${file}: missing`);
    return records;
  }
  const data = readYaml(readFileSync(path, 'utf8'), (message) => problems.push(`${file}${message}`));
  if (data === undefined) return records;
  if (data === null || typeof data !== 'object' || Array.isArray(data)) {
    problems.push(`${file}: should be a list of names, each with its details under it`);
    return records;
  }
  for (const [name, value] of Object.entries(data)) {
    const checkedName = id.safeParse(name);
    const record = shape.safeParse(value);
    for (const result of [checkedName, record]) {
      for (const issue of result.error?.issues ?? []) {
        problems.push(`${file}: ${[name, ...issue.path].join('.')}: ${issue.message}`);
      }
    }
    if (checkedName.success && record.success) records.set(name, record.data);
  }
  return records;
}

function readPage(file: string, path: string, report: (message: string) => void): Page | undefined {
  if (!path.split('/').every((part) => id.safeParse(part).success)) {
    report(': name files with lower-case words joined by dashes');
  }
  const [, header, markdown] = /^---\r?\n(.*?)\r?\n---\r?\n(.*)$/s.exec(readFileSync(file, 'utf8')) ?? [];
  if (header === undefined || markdown === undefined) {
    report(': should start with a header between two lines of ---');
    return undefined;
  }
  const parsed = pageHeader.safeParse(readYaml(header, report));
  if (!parsed.success) {
    for (const issue of parsed.error.issues) report(`: ${issue.path.join('.')}: ${issue.message}`);
    return undefined;
  }

  const { title, summary, notFacts, answer = [] } = parsed.data;
  const uses: string[] = [];
  const cites: string[] = [];
  const links: string[] = [];
  const read = (where: string, text: string) => {
    for (const [, name] of text.matchAll(FACT)) uses.push(name!);
    const rest = text.replaceAll(FACT, ' ');
    if (/\{\{|\}\}/.test(rest)) report(`${where}: write a fact on one line, as {{its-name}}`);
    for (const words of looseFacts(rest, notFacts)) {
      report(`${where}: "${words}" needs a source. Add it to facts.yaml and write {{its-name}} here, or list it under notFacts`);
    }
  };
  read(': title', title);
  read(': summary', summary);

  const body = fromMarkdown(markdown);
  const linesBefore = header.split('\n').length + 2;
  const check = (where: string, node: Nodes) => {
    if (node.type === 'html') {
      if (!/^<!--(?:(?!-->).)*-->$/s.test(node.value.trim())) report(`${where}: write Markdown, not HTML`);
      return;
    }
    if ('url' in node) {
      if (/^(?:tel|sms|mailto):/i.test(node.url)) report(`${where}: write {{its-name}} instead of a phone or email link`);
      if (/\{\{|%7B%7B/i.test(node.url)) report(`${where}: a fact can't be part of a web address`);
      if (node.url.startsWith('source:')) cites.push(node.url.slice('source:'.length));
      else if (node.url.startsWith('/')) report(`${where}: write "${node.url}" from this page, such as other-page.md`);
      else if (!/^(?:[a-z][a-z0-9+.-]*:|#)/i.test(node.url)) links.push(pageAt(path, node.url));
    }
    if ('value' in node) read(where, node.value);
    if ('alt' in node && node.alt) read(where, node.alt);
    if ('title' in node && node.title) read(where, node.title);
  };
  const lines = answer.map((line) => fromMarkdown(line));
  for (const line of lines) visit(line, (node) => check(': answer', node));
  visit(body, (node) => check(`:${linesBefore + (node.position?.start.line ?? 0)}`, node));
  return { ...parsed.data, path, body, lines, uses, cites, links };
}

/** The path of the page that a link such as "decks.md" or "../trees.md#fees" points to, seen from another page. */
export function pageAt(from: string, link: string): string {
  return posix.join(posix.dirname(from), link.replace(/#.*$/, '')).replace(/\.md$/, '');
}

function readYaml(text: string, report: (message: string) => void): unknown {
  try {
    return parse(text);
  } catch (error) {
    report(`: ${(error as Error).message.split('\n')[0]}`);
    return undefined;
  }
}

function visit(node: Nodes, see: (node: Nodes) => void): void {
  see(node);
  // The text of a bare link, <https://…>, is its address and not something we claim.
  if (node.type === 'link' && node.children.every((child) => child.type === 'text' && child.value === node.url)) return;
  if ('children' in node) for (const child of node.children) visit(child, see);
}
