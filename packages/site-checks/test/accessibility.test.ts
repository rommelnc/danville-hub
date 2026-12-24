import { expect, test } from 'vitest';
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
