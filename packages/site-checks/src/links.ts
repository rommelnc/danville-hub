import { existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import type { HTMLElement } from 'node-html-parser';
import { listPages, pagePath, readPage, type Problem } from './pages.ts';

export interface LinkOptions {
  /** Where the site is published, with a slash at both ends: "/danville-hub/". */
  base: string;
  /** The site's own origin, so full links to ourselves are checked too. */
  origin: string;
}

const ALLOWED_OUTSIDE = new Set(['http:', 'https:', 'mailto:', 'tel:', 'sms:', 'webcal:']);

/**
 * Finds links, images, scripts and styles in the pages that point to a file or a section the built
 * site doesn't have. Files that only a stylesheet or script asks for are caught by the accessibility
 * check, which loads each page in a browser. Other websites are not contacted: they can be down or refuse robots, and that must not
 * block an unrelated change.
 */
export function checkLinks(dir: string, { base, origin }: LinkOptions): Problem[] {
  const files = listPages(dir);
  const documents = new Map<string, HTMLElement>(
    files.map((file) => [join(dir, file), readPage(dir, file)]),
  );
  const problems: Problem[] = [];

  for (const file of files) {
    const pageUrl = new URL(pagePath(file, base), origin);
    const report = (message: string) => problems.push({ page: file, message });

    for (const link of linksIn(documents.get(join(dir, file))!)) {
      if (link.trim() === '') {
        report('A link is empty');
        continue;
      }
      const url = URL.canParse(link, pageUrl) ? new URL(link, pageUrl) : undefined;
      if (!url) {
        report(`"${link}" is not a valid address`);
        continue;
      }
      if (url.protocol === 'data:') continue;
      if (url.origin !== origin) {
        if (!ALLOWED_OUTSIDE.has(url.protocol)) report(`"${link}" uses ${url.protocol}`);
        continue;
      }
      if (!url.pathname.startsWith(base)) {
        report(`"${link}" leaves the site: it should start with ${base}`);
        continue;
      }

      const path = decode(url.pathname.slice(base.length));
      const target = join(dir, path === '' || path.endsWith('/') ? `${path}index.html` : path);
      if (!existsSync(target) || !statSync(target).isFile()) {
        report(`"${link}" goes to a page or file that doesn't exist`);
        continue;
      }
      const section = decode(url.hash.slice(1).split(':~:')[0]!);
      const targetDocument = documents.get(target);
      if (section && section !== 'top' && targetDocument && !hasId(targetDocument, section)) {
        report(`"${link}" goes to a section that doesn't exist`);
      }
    }
  }
  return problems;
}

function linksIn(document: HTMLElement): string[] {
  const links: string[] = [];
  for (const element of document.querySelectorAll('[href], [src], [srcset], [poster], object[data]')) {
    for (const name of ['href', 'src', 'poster', 'data']) {
      const value = element.getAttribute(name);
      if (value !== undefined) links.push(value);
    }
    // "small.png 1x,large.png 2x". An address can hold a comma, but can't start or end with one.
    const images = element.getAttribute('srcset') ?? '';
    for (const [, image] of images.matchAll(/([^\s,](?:\S*[^\s,])?)(?:\s+[^,]+)?\s*(?:,|$)/g)) {
      links.push(image!);
    }
  }
  for (const meta of document.querySelectorAll('meta[property="og:image"], meta[name="twitter:image"]')) {
    links.push(meta.getAttribute('content') ?? '');
  }
  return links;
}

function hasId(document: HTMLElement, id: string): boolean {
  return document.querySelectorAll('[id]').some((element) => element.getAttribute('id') === id);
}

function decode(text: string): string {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}
