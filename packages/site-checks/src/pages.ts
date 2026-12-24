import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse, type HTMLElement } from 'node-html-parser';

/** Every HTML file in a built site, as paths relative to its folder. An empty site is an error. */
export function listPages(dir: string): string[] {
  const pages = readdirSync(dir, { recursive: true, encoding: 'utf8' })
    .filter((file) => file.endsWith('.html'))
    .map((file) => file.replaceAll('\\', '/'))
    .sort();
  if (pages.length === 0) throw new Error(`No pages found in ${dir}. Build the site first.`);
  return pages;
}

/** Reads a page. By default the parser treats what is inside `pre` and `noscript` as plain text. */
export function readPage(dir: string, file: string): HTMLElement {
  const blockTextElements = { script: true, style: true };
  return parse(readFileSync(join(dir, file), 'utf8'), { blockTextElements });
}

/** The address path a file is served at: "a/index.html" becomes "<base>a/". */
export function pagePath(file: string, base: string): string {
  return base + file.replace(/(^|\/)index\.html$/, '$1');
}

export interface Problem {
  page: string;
  message: string;
}
