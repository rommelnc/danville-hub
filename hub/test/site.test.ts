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

test('a date on our pages stays on one line', () => {
  const { dir } = inject('built');
  const pages = readdirSync(dir, { recursive: true, encoding: 'utf8' }).filter((file) => file.endsWith('.html'));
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

test('a page put on a Home Screen gets our icon, and a name a phone can show', () => {
  const { dir } = inject('built');
  const pages = readdirSync(dir, { recursive: true, encoding: 'utf8' }).filter((file) => file.endsWith('.html'));
  const names = new Map<string, string | undefined>();
  for (const file of pages) {
    const page = readFileSync(join(dir, file), 'utf8');
    const [, icon = ''] = /<link rel="apple-touch-icon" href="\/danville-hub\/([^"]+)">/.exec(page) ?? [];
    const png = readFileSync(join(dir, icon));
    expect([png.readUInt32BE(16), png.readUInt32BE(20)], file).toEqual([180, 180]);
    // With a start page in a manifest, the icon would open that one, and not the page people put there.
    expect(page, file).not.toMatch(/rel="?manifest/);
    names.set(file, /<meta name="apple-mobile-web-app-title" content="([^"]+)">/.exec(page)?.[1]);
  }
  for (const file of ['index.html', 'danville/index.html', 'alamo/index.html']) expect(names.get(file), file).toBe('Danville Hub');
  expect(names.get('school/alamo-elementary/index.html')).toBe('Alamo Elem.');
  expect(names.get('school/stone-valley-middle/index.html')).toBe('Stone Valley');
  expect(names.get('school/california-high/index.html')).toBe('Cal High');
  expect(names.get('school/san-ramon-valley-high/index.html')).toBe('SRV High');
  const schools = [...names].filter(([file]) => /^school\/(?!all|find)[^/]+\/index/.test(file)).map(([, name]) => name);
  expect(schools).toHaveLength(36);
  // Also different once a phone has cut them.
  expect(new Set(schools.map((name) => name!.slice(0, 12))).size).toBe(36);
  expect(schools.join()).not.toMatch(/Elementary/);
});
