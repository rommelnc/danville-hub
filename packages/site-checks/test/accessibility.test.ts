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
  expect(found).toContain('color-contrast, dark');
  expect(found).not.toContain('light');
});

test('reports a page that scrolls sideways on a phone', async () => {
  expect(await check(html('<div style="width: 500px">Wide</div>'))).toContain('Scrolls sideways');
});
