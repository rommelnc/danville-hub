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

// The School and Town teams' pages write their own dates.
test('a date on our pages stays on one line', () => {
  const { dir } = inject('built');
  const pages = readdirSync(dir, { recursive: true, encoding: 'utf8' }).filter((file) => file.endsWith('.html') && !/^(school|danville.permits)/.test(file));
  expect(pages.length).toBeGreaterThan(10);
  for (const file of pages) {
    const words = readFileSync(join(dir, file), 'utf8').replace(/<(head|script|style)\b[^]*?<\/\1>/g, '').replace(/<[^>]+>/g, '');
    expect(words.match(/\b(January|February|March|April|May|June|July|August|September|October|November|December) \d.*/)?.[0], file).toBeUndefined();
  }
});
