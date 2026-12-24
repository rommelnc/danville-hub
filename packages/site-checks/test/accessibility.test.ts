import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { expect, onTestFinished, test } from 'vitest';
import { checkAccessibility } from '../src/accessibility.ts';
import { html, site } from './site.ts';

const check = async (page: string, more = {}) =>
  (await checkAccessibility(site({ 'index.html': page, ...more }), '/hub/')).map((p) => p.message).join('\n');

test('accepts a clear page', async () => {
  expect(await check(html('<p>Text</p>'))).toBe('');
});

test('reports an image without a description', async () => {
  expect(await check(html('<img src="a.svg">'))).toContain('image-alt');
});

test('reports faint text from a stylesheet, only in the color scheme that has it', async () => {
  const css = '@media (prefers-color-scheme: dark) { body { background: #000; color: #222 } }';
  const found = await check(html('<p>Text</p>', '<link rel="stylesheet" href="/hub/a.css">'), { 'a.css': css });
  expect(found).toMatch(/color-contrast.*dark\)/);
  expect(found).not.toContain('light)');
});

test('reports a problem that only shows on a wide screen', async () => {
  const css = '.menu { display: none } @media (min-width: 700px) { .menu { display: block } }';
  const page = html('<div class="menu"><img src="a.svg"></div>', `<style>${css}</style>`);
  const found = await check(page, { 'a.svg': '<svg xmlns="http://www.w3.org/2000/svg"/>' });
  expect(found).toMatch(/image-alt.*wide/);
  expect(found).not.toContain('phone');
});

test('reports a problem inside a closed section', async () => {
  const page = html('<details><summary>More</summary><img src="a.svg"></details>');
  expect(await check(page)).toContain('image-alt');
});

test('reports a problem in every section of an accordion', async () => {
  const section = (id: string) => `<details name="a"><summary>${id}</summary><img id="${id}" src="a.svg"></details>`;
  const found = await check(html(section('first') + section('last')), { 'a.svg': '<svg xmlns="http://www.w3.org/2000/svg"/>' });
  expect(found).toContain('id="first"');
  expect(found).toContain('id="last"');
});

test('never contacts other websites, so one that is down fails nothing', async () => {
  const requests: string[] = [];
  const outside = createServer((request, response) => {
    requests.push(request.url!);
    response.writeHead(503).end();
  });
  await new Promise<void>((done) => outside.listen(0, '127.0.0.1', done));
  onTestFinished(() => void outside.close());
  const { port } = outside.address() as AddressInfo;
  expect(await check(html(`<img src="http://127.0.0.1:${port}/a.png" alt="A map">`))).toBe('');
  expect(requests).toEqual([]);
});

test('names the right page when several are checked at once', async () => {
  const more = Object.fromEntries(Array.from({ length: 8 }, (_, i) => [`p${i}/index.html`, html('<p>Text</p>')]));
  more['p5/index.html'] = html('<img src="/hub/no.png">');
  const problems = await checkAccessibility(site({ 'index.html': html(''), ...more }), '/hub/');
  expect(new Set(problems.map(({ page }) => page))).toEqual(new Set(['p5/index.html']));
});

test('reports a file that only a stylesheet asks for and is missing', async () => {
  const page = html('<p>Text</p>', '<style>body { background: url(/hub/no.png) }</style>');
  expect(await check(page)).toContain("Couldn't load /hub/no.png");
});

test('skips a page that only redirects', async () => {
  const moved = '<!doctype html><meta http-equiv="refresh" content="0;url=/hub/">';
  expect(await check(html('<p>Text</p>'), { 'old/index.html': moved })).toBe('');
});

test('reports a page that scrolls sideways on a phone', async () => {
  expect(await check(html('<div style="width: 500px">Wide</div>'))).toContain('Scrolls sideways');
});
