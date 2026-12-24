import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, inject, test } from 'vitest';

test('every page says it is unofficial, when it was published, and sets its sky first', () => {
  const { dir: outDir, since: before } = inject('built');

  const pages = readdirSync(outDir, { recursive: true, encoding: 'utf8' }).filter((file) => file.endsWith('.html'));
  expect(pages).not.toHaveLength(0);
  for (const file of pages) {
    const page = readFileSync(join(outDir, file), 'utf8');
    expect(page, file).toContain('is an unofficial volunteer site');
    expect(page, file).toContain('<b>Danville Hub</b><small>Unofficial');
    expect(page, file).toMatch(/<nav id="menu"[^]*\/school\/all\/">Find your school<\/a>[^]*<\/nav>/);
    // Not a module: those wait for the whole page, and the sky would change color in front of the reader.
    expect(page, file).toMatch(/<script>[^<]*prefers-color-scheme[^]*<\/head>/);
    const [, published] = /Last published <time datetime="([^"]+)"/.exec(page) ?? [];
    expect(Date.parse(published ?? ''), file).toBeGreaterThanOrEqual(before);
  }
});

// The School team's pages write some of their own dates.
test('a date on our pages stays on one line', () => {
  const { dir } = inject('built');
  const pages = readdirSync(dir, { recursive: true, encoding: 'utf8' }).filter((file) => file.endsWith('.html') && !file.startsWith('school'));
  expect(pages.length).toBeGreaterThan(10);
  for (const file of pages) {
    const words = readFileSync(join(dir, file), 'utf8').replace(/<(head|script|style)\b[^]*?<\/\1>/g, '').replace(/<[^>]+>/g, '');
    expect(words.match(/\b(Jan(uary)?|Feb(ruary)?|Mar(ch)?|Apr(il)?|May|June?|July?|Aug(ust)?|Sep(t|tember)?|Oct(ober)?|Nov(ember)?|Dec(ember)?) \d.*/)?.[0], file).toBeUndefined();
  }
});

test('on the guides a time stays on one line, and what only leads to a form stays off the paper', () => {
  const { dir } = inject('built');
  const guides = readdirSync(join(dir, 'danville/permits'), { recursive: true, encoding: 'utf8' }).filter((file) => file.endsWith('.html'));
  expect(guides.length).toBeGreaterThanOrEqual(4);
  for (const file of guides) {
    const page = readFileSync(join(dir, 'danville/permits', file), 'utf8');
    expect(page.replace(/<head>[^]*?<\/head>/, '').match(/.{0,20}\d [ap]\.m\./)?.[0], file).toBeUndefined();
    expect(page, file).toMatch(/<div class="no-print"[^>]*>\s*<h2[^>]*>This page is new/);
  }
});
