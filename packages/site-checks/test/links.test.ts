import { expect, test } from 'vitest';
import { checkLinks } from '../src/links.ts';
import { html, site } from './site.ts';

const options = { base: '/hub/', origin: 'https://example.org' };
const check = (files: Record<string, string>) => checkLinks(site(files), options).map((p) => p.message);

test('accepts links that work', () => {
  const body = `
    <a href="/hub/permits/">Permits</a> <a href="permits/#fees">Fees</a> <a href="#top">Top</a>
    <a href="https://example.org/hub/permits/">Full address</a>
    <a href="https://www.danville.ca.gov/">Town</a> <a href="mailto:a@example.org">Write</a>
    <img src="/hub/a%20b.svg" alt="" srcset="/hub/a%20b.svg 1x, /hub/a%20b.svg 2x">
    <a href="permits/#:~:text=Fees">Passage</a> <a href="#in-pre">Example</a> <pre id="in-pre">Text</pre>
    <a href="webcal://example.org/dates.ics">Subscribe</a> <a href="sms:911">Text</a>`;
  expect(
    check({
      'index.html': html(body),
      'permits/index.html': html('<h2 id="fees">Fees</h2><a href="../">Back</a>'),
      'a b.svg': '<svg/>',
    }),
  ).toEqual([]);
});

test.each([
  ['a missing page', '<a href="/hub/nowhere/">x</a>', /doesn't exist/],
  ['a missing full address to ourselves', '<a href="https://example.org/hub/no/">x</a>', /doesn't exist/],
  ['a missing image', '<img src="/hub/no.png" alt="">', /doesn't exist/],
  ['a missing larger image', '<img srcset="/hub/no.png 2x" alt="">', /doesn't exist/],
  ['a missing larger image, written without spaces', '<img srcset="/hub/a.svg 1x,/hub/no.png 2x" alt="">', /no.png/],
  ['a missing link in a code block', '<pre><a href="/hub/no/">x</a></pre>', /doesn't exist/],
  ['a missing link shown without scripts', '<noscript><a href="/hub/no/">x</a></noscript>', /doesn't exist/],
  ['a missing embedded file', '<object data="/hub/no.pdf"></object>', /doesn't exist/],
  ['a missing preview image', '<meta property="og:image" content="https://example.org/hub/no.png">', /doesn't exist/],
  ['a missing section', '<a href="#nowhere">x</a>', /section/],
  ['a folder without its last slash', '<a href="/hub/permits">x</a>', /doesn't exist/],
  ['a link that forgets the base', '<a href="/permits/">x</a>', /leaves the site/],
  ['an empty link', '<a href="">x</a>', /empty/],
  ['a script address', '<a href="javascript:void(0)">x</a>', /javascript:/],
  ['a malformed address', '<a href="https://">x</a>', /not a valid/],
])('reports %s', (_name, body, message) => {
  const found = check({ 'index.html': html(body), 'permits/index.html': html(''), 'a.svg': '<svg/>' });
  expect(found).toHaveLength(1);
  expect(found[0]).toMatch(message);
});

test('checks pages that nothing links to', () => {
  expect(check({ 'index.html': html(''), 'orphan/index.html': html('<a href="/hub/no/">x</a>') })).toHaveLength(1);
});

test('refuses an empty site instead of passing it', () => {
  expect(() => check({ 'readme.txt': 'x' })).toThrow(/No pages/);
});
