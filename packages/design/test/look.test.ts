// The look keeps its promises: words stand out in every light, every picture and source is there, and it stays light to load.
import { readFileSync, readdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { describe, expect, test } from 'vitest';
import { CALLS, CHECKED, DATES, QUESTIONS, SOURCES, TOWNS } from '../preview/data.js';
import { stale } from '../preview/parts.js';
import { add } from '../preview/today.js';

const file = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url));
const css = file('tokens.css').toString();
const tiles = file('art/tiles.svg').toString();

type Colors = Record<string, string>;
const colorsIn = (rules: string): Colors =>
  Object.fromEntries([...rules.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/gi)].map(([, name, value]) => [name, value]));
function rule(selector: string): Colors {
  const start = css.indexOf(`${selector} `);
  expect(start, `${selector} is in tokens.css`).toBeGreaterThan(-1);
  return colorsIn(css.slice(css.indexOf('{', start), css.indexOf('}', start)));
}

describe('contrast', () => {
  const day = colorsIn([...css.matchAll(/^:root \{[^}]*\}/gm)].join('\n'));
  const night = rule(':root[data-theme="dark"]');
  const lights: Record<string, Colors> = {
    day: {},
    morning: rule(':root[data-sky="morning"]'),
    evening: rule(':root[data-sky="evening"]'),
    night,
    dusk: { ...night, ...rule(':root[data-theme="dark"][data-sky="dusk"]') },
  };
  const seasons: Record<string, Colors> = {
    green: {},
    turning: rule(':root[data-season="turning"]'),
    gold: rule(':root[data-season="gold"]'),
    rain: rule(':root[data-season="rain"]'),
  };

  const light = (hex: string) => {
    const [r = 0, g = 0, b = 0] = [1, 3, 5]
      .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const contrast = (a: string, b: string) => {
    const [low = 0, high = 0] = [light(a), light(b)].sort((x, y) => x - y);
    return (high + 0.05) / (low + 0.05);
  };

  const words = [
    ['on-sky', 'sky'], ['on-sky-soft', 'sky'], ['ink', 'paper'], ['ink-soft', 'paper'], ['ink', 'tint'], ['ink-soft', 'tint'],
    ['on-ground', 'ground'], ['on-ground-soft', 'ground'], ['on-print', 'print'], ['on-print-soft', 'print'],
    ['on-off', 'off'], ['ink', 'short'], ['on-block', 'block'],
  ];
  const shapes = [
    ['line-strong', 'paper'], ['poppy-line', 'paper'], ['poppy-line', 'sky'], ['off', 'paper'], ['open', 'paper'],
    ['focus', 'paper'], ['focus', 'sky'], ['poppy', 'print'], ['poppy', 'ground'],
  ];
  const all = Object.keys(lights).flatMap((l) => Object.keys(seasons).map((s) => [l, s] as const));

  test.each(all)('words and shapes stand out in the %s light over %s hills', (l, s) => {
    const colors = { ...day, ...seasons[s], ...lights[l] };
    const weak = (pairs: string[][], least: number) =>
      pairs.filter(([a = '', b = '']) => contrast(colors[a] ?? '', colors[b] ?? '') < least).map((pair) => pair.join(' on '));
    expect(weak(words, 4.5), 'words need 4.5 to 1').toEqual([]);
    expect(weak(shapes, 3), 'shapes need 3 to 1').toEqual([]);
    expect(contrast('#0f2018', colors['poppy'] ?? ''), 'ink on orange').toBeGreaterThan(4.5);
  });

  test('a device set to dark gets the same rules as someone who picks dark', () => {
    const inside = (selector: string) => {
      const start = css.indexOf(`${selector} {`);
      expect(start, `${selector} is in tokens.css`).toBeGreaterThan(-1);
      return css.slice(css.indexOf('{', start) + 1, css.indexOf('}', start)).replace(/\s+/g, ' ').trim();
    };
    expect(inside(':root:not([data-theme])')).toBe(inside(':root[data-theme="dark"]'));
    expect(inside(':root:not([data-theme])[data-sky="dusk"]')).toBe(inside(':root[data-theme="dark"][data-sky="dusk"]'));
  });
});

describe('pictures', () => {
  test('every office in the phone list has its poster', () => {
    const missing = CALLS.filter((call) => !tiles.includes(`id="tile-${call.tile}"`)).map((call) => call.need);
    expect(missing).toEqual([]);
  });

  test('every town has its view, colored only by the tokens', () => {
    const drawn = readdirSync(new URL('../skylines', import.meta.url));
    for (const town of Object.values(TOWNS)) expect(drawn).toContain(`${town.drawing}.svg`);
    for (const name of drawn) {
      const svg = file(`skylines/${name}`).toString();
      expect(svg.match(/class="land land-\d"/g), name).toHaveLength(4);
      expect(svg, name).not.toMatch(/#[0-9a-f]{6}/i);
    }
  });
});

test('every fact names a source that is there', () => {
  const facts = [...CALLS, ...DATES, ...QUESTIONS].filter((fact) => !fact.unknown);
  const loose = facts.filter((fact) => [fact.src].flat().some((key) => !SOURCES[key]?.[1]?.startsWith('https://')));
  expect(loose).toEqual([]);
});

test('a phone number is the same everywhere it is written', () => {
  const written = (item: object) => JSON.stringify(item).match(/\(?\b\d{3}\)?[ -]\d{3}-\d{4}\b/g) ?? [];
  const listed = new Set([...CALLS.flatMap(written), '(925) 314-3333']);   // the town’s inspection line is only in the guide
  expect([...QUESTIONS, ...DATES].flatMap(written).filter((number) => !listed.has(number))).toEqual([]);
});

test('a page says so when its facts were last checked more than 90 days ago', () => {
  expect(stale(add(CHECKED, 90))).toBe('');
  expect(stale(add(CHECKED, 91))).toContain('class="unknown"');
});

test('the first page stays under 150 KB', () => {
  const size = (path: string) => (path.endsWith('.woff2') ? file(path).length : gzipSync(file(path)).length);
  const heaviest = Math.max(...readdirSync(new URL('../skylines', import.meta.url)).map((name) => size(`skylines/${name}`)));
  const rest = ['tokens.css', 'design.css', 'art/tiles.svg', 'art/home.svg', 'fonts/familjen-grotesk.woff2', 'fonts/atkinson-hyperlegible-next.woff2'];
  expect(rest.reduce((sum, path) => sum + size(path), heaviest)).toBeLessThan(150_000);
});
