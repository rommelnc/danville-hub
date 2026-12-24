// Real words people typed while we tested the preview, and what each must show first.
// The day is Thursday, December 24, 2026, at noon, in Danville.
import { beforeEach, describe, expect, test } from 'vitest';
import { search, searchSheet } from '../preview/search.js';
import { state } from '../preview/state.js';
import phrases from './phrases.json' with { type: 'json' };

const words = (html: string) =>
  html.replace(/<svg.*?<\/svg>/gs, '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const FIRST = /<strong>(.*?)<\/strong>|class="need">(.*?)<\/span>|class="org">(.*?)<\/p>/s;

function look(text: string) {
  const { html, go = '' } = search(text);
  return { html, go, first: words(FIRST.exec(html)?.slice(1).find(Boolean) ?? '') };
}
const URGENT = /class="hit (urgent|care)"/;
const CLOSEST = 'We don’t have exactly that. This is the closest:';
const NOTHING = 'We don’t have that yet.';

beforeEach(() => {
  Object.assign(state, { day: '2026-12-24', hour: 12, town: 'danville' });
});

test.each(phrases.help)('help comes first for "%s"', (text, first) => {
  const found = look(text);
  expect(found.first).toBe(first);
  expect(found.html).toMatch(URGENT);
  expect(found.go).toBe('');
});

describe('the cards that come before any answer', () => {
  const buttons = (text: string) => [...search(text).html.matchAll(/<a class="btn[^"]*" href="(tel|sms):([+\d]+)">(.*?)<\/a>/gs)].map(([, , number = '', label = '']) => [number, words(label)]);

  test.each(phrases.help)('every button on the card for "%s" dials the number it shows', (text) => {
    expect(buttons(text).length).toBeGreaterThan(0);
    for (const [number = '', label = ''] of buttons(text)) expect(number.replace(/^\+1/, ''), label).toBe(label.replace(/\D/g, '').replace(/^1(?=\d{10})/, ''));
  });

  test.each(phrases.help.filter(([, first]) => /^(You don’t|Is someone)/.test(first ?? '')))('"%s" shows help and nothing else', (text, first) => {
    const { html } = search(text), care = first?.startsWith('You don’t');
    expect(html.match(/class="hit/g)).toHaveLength(1);
    expect(html).not.toMatch(/class="(list|calls)/);
    expect(buttons(text).map(([number]) => number)).toEqual(care ? ['988', '988', '911'] : ['911', '+18007997233', '+18004224453']);
  });

  test('911 and 988 are under the search box, whatever is typed', () => {
    for (const text of ['', 'trash', 'asdf']) expect(searchSheet(text)).toMatch(/href="tel:911".*href="tel:988"/s);
  });
});

test.each(phrases.sure.map(([text, first, go = '']) => [text, first, go]))('"%s" shows "%s"', (text, first, go) => {
  const found = look(text);
  expect(found.first).toBe(first);
  expect(found.go, 'where the Enter key leads').toBe(go);
  expect(found.html).not.toMatch(URGENT);
  expect(words(found.html)).not.toContain(CLOSEST);
});

test.each(phrases.spelling)('"%s" asks what was meant', (text, first) => {
  expect(look(text).first).toBe(first);
  expect(words(look(text).html)).toContain('Did you mean');
});

test.each(phrases.closest)('"%s" is offered as the closest, never as the answer', (text, first) => {
  expect(look(text).first).toBe(first);
  expect(words(look(text).html)).toContain(CLOSEST);
  expect(look(text).html).not.toMatch(URGENT);
  expect(look(text).go).toBe('');
});

test.each(phrases.none)('says it doesn’t have "%s"', (text) => {
  expect(look(text).first).toBe(NOTHING);
});

describe('what someone types', () => {
  test('never becomes part of the page', () => {
    expect(look('<img src=x onerror=alert(1)>').html).not.toContain('<img');
  });

  test('can be unfinished', () => {
    expect(words(search('garb', { typing: true }).html)).toContain('What day is my garbage picked up?');
  });

  test('can name another town, which then answers', () => {
    const found = look('garbage san ramon');
    expect(found.first).toBe('San Ramon');
    expect(words(found.html)).toContain('ACI');
    expect(words(found.html)).not.toContain('Republic Services');
  });
});
