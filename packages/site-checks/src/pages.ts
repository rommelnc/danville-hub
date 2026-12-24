import { readdirSync } from 'node:fs';

/** Every HTML file in a built site, as paths relative to its folder. An empty site is an error. */
export function listPages(dir: string): string[] {
  const pages = readdirSync(dir, { recursive: true, encoding: 'utf8' })
    .filter((file) => file.endsWith('.html'))
    .map((file) => file.replaceAll('\\', '/'))
    .sort();
  if (pages.length === 0) throw new Error(`No pages found in ${dir}. Build the site first.`);
  return pages;
}

/** The address path a file is served at: "a/index.html" becomes "<base>a/". */
export function pagePath(file: string, base: string): string {
  return base + file.replace(/(^|\/)index\.html$/, '$1');
}

export interface Problem {
  page: string;
  message: string;
}
