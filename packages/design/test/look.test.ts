// The look keeps its promises: words stand out in every light, every picture and source is there, and it stays light to load.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { beforeEach, describe, expect, test } from 'vitest';
import { pageAbout } from '../preview/about.js';
import { CALLS, CHECKED, DATES, FINALS, QUESTIONS, SOURCES, TOWNS } from '../preview/data.js';
import { pageHome } from '../preview/home.js';
import { pageKitchen } from '../preview/kitchen.js';
import { pageOneSchool, pageSchool } from '../preview/school.js';
import { state } from '../preview/state.js';
import { add, weekday } from '../preview/today.js';
import { pageWho } from '../preview/who.js';

const file = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url));
const css = file('tokens.css').toString();
const tiles = file('art/tiles.svg').toString();

beforeEach(() => {
  Object.assign(state, { day: '2026-12-24', hour: 9, town: 'danville', bin: 0, picked: false, level: 'tk8' });
});

const PHONE = /\(\d{3}\) \d{3}-\d{4}|\b1-\d{3}-\d{3}-\d{4}\b/g;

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

  test('dark is for screens, so a page printed from a dark phone has dark words on white', () => {
    const dark = css.replace(/\/\*[\s\S]*?\*\//g, '').split(/^(?=\S.*\{)/m).filter((block) => block.includes('color-scheme: dark'));
    expect(dark).toHaveLength(2);
    for (const block of dark) expect(block).toMatch(/^@media screen\b/);
  });
});

describe('pictures', () => {
  test('every office in the phone list has its poster', () => {
    const missing = CALLS.filter((call) => !tiles.includes(`id="tile-${call.tile}"`)).map((call) => call.need);
    expect(missing).toEqual([]);
  });

  test('the police poster means police, and gas and poison have their own', () => {
    for (const { need, who, tile } of CALLS) if (tile === 'beacon') expect(`${need}, ${who}`).toMatch(/police|sheriff/i);
    for (const name of ['gas', 'poison']) expect(tiles).toContain(`id="tile-${name}"`);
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

describe('the finished pages in examples/', () => {
  const pages = readdirSync(new URL('../examples', import.meta.url));
  const page = (name: string) => file(`examples/${name}`).toString().replace(/<!--[\s\S]*?-->/g, '');
  const each = (text: string, pattern: RegExp) => [...text.matchAll(pattern)].map((match) => match[1] ?? '');

  test('there is one of each kind', () => {
    expect(pages).toEqual(['device.html', 'front.html', 'list.html', 'lookup.html', 'place.html', 'topic.html']);
  });

  test('lookup.html answers in every row before it opens, and names a source in every row that does', () => {
    const rows = page('lookup.html').split('class="row"').slice(1).map((row) => row.split('</details>')[0] ?? '');
    expect(rows.length).toBeGreaterThan(8);   // fewer don't need a page to look them up in
    for (const row of rows) {
      const name = /class="need">([^<]+)/.exec(row)?.[1];
      expect(row, name).toMatch(/<span class="fact(?: unsure)?">[^<]{2,20}<\/span>/);
      if (row.includes('class="more"')) expect(row, name).toContain('class="receipt"');
    }
  });

  test.each(pages)('%s says "Ask first" in a dashed frame, and frames nothing else that way beside a row', (name) => {
    const beside = each(page(name), /class="row">(.*?)<\/(?:summary|a|div)>/gs);
    for (const row of beside) expect(row.includes('fact unsure'), row).toBe(row.includes('>Ask first<'));
  });

  test.each(pages)('%s has a number to call beside every doubt, and says whose it is', (name) => {
    const html = page(name);
    const offices = [[/permit desk/i, '(925) 314-3330'], [/ask planning/i, '(925) 314-3310']] as const;
    // A doubt stands in a row that opens, a step or a section. The number has to be in the same one.
    const parts = html.split(/(?=<details>|<li id="step-|<section)/).filter((part) => part.includes('class="unknown"'));
    for (const part of parts) {
      expect(part, 'a doubt with nobody to ask').toContain('href="tel:');
      for (const [office, number] of offices) if (office.test(part)) expect(part, 'another office’s number').toContain(number);
    }
    // In a row it comes right after the doubt, not after more to read.
    for (const row of each(html, /class="more">(.*?)<\/details>/gs)) {
      for (const next of row.split('class="unknown"').slice(1)) expect(next.replace(/^.*?<\/div>\s*/s, ''), row).toMatch(/^<p class="do"><a class="btn" href="tel:/);
    }
    for (const button of each(html, /<a class="btn[^"]*" href="tel:[^>]*>(.*?)<\/a>/gs)) expect(button.replace(/<[^>]+>/g, '').replace(PHONE, '')).toMatch(/^[A-Z][a-z]+/);
  });

  test('topic.html tells people about an extra paper in the step where they hand it in', () => {
    const [steps = '', after = ''] = page('topic.html').split(/<\/ol>\s*<\/div><\/section>/);
    const extra = each(after, /<li id="([^"]+)"><details>\s*<summary class="row"><h3 class="need">[^<]+<\/h3><span class="fact">An extra/g);
    expect(extra.length).toBeGreaterThan(0);
    for (const id of extra) expect(steps).toContain(`<a href="#${id}">`);
  });

  test.each(pages)('%s gives every row that opens an address of its own', (name) => {
    const html = page(name), ids = each(html, / id="([^"]+)"/g);
    expect(new Set(ids).size).toBe(ids.length);
    expect(html).not.toMatch(/<li>\s*<details>/);
  });

  test.each(pages)('%s has a title, an answer for people who search, one big heading and no scripts', (name) => {
    const html = page(name);
    expect(html).toMatch(/<title>[^<]{10,60}<\/title>/);
    expect(html).toMatch(/<meta name="description" content="[^"]{50,170}">/);
    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(html).not.toMatch(/<script|<style| on\w+="/);
  });

  test.each(pages)('%s points only to files, pictures and places that are there', (name) => {
    const html = page(name);
    const missing = each(html, /(?:href|content|src)="(#[^"]+|\.\.?\/[^"]+|\w+\.html)"/g).filter((link) => {
      const [path = '', id] = link.split('#');
      if (path === '../index.html') return false;   // the preview draws its pages with scripts
      const target = new URL(path || name, new URL('../examples/', import.meta.url));
      return !existsSync(target) || (id && !readFileSync(target, 'utf8').includes(`id="${id}"`));
    });
    expect(missing).toEqual([]);
  });

  test.each(pages)('%s calls the number it shows, and only numbers from data.js', (name) => {
    const calls = [...page(name).matchAll(/href="tel:\+1(\d{10})"[^>]*>(.*?)<\/a>/gs)].map(([, dialed, words = '']) => [dialed, words.replace(/<[^>]+>/g, '').trim()] as const);
    expect(calls.length > 0, 'only the page about this device has nobody to call').toBe(name !== 'device.html');
    for (const [dialed, shown] of calls) expect(shown.replace(/\D/g, '').slice(-10)).toBe(dialed);
    expect((page(name).match(PHONE) ?? []).filter((number) => !file('preview/data.js').toString().includes(number))).toEqual([]);
  });

  test.each(pages)('%s names every source of the page in the folded list, and counts them right', (name) => {
    const html = page(name), links = (part: string) => each(part, /<a href="([^"]+)"/g);
    const folded = /<details class="sources">.*?<\/details>/s.exec(html)?.[0];
    if (!folded) return expect(html, 'only a list may leave them out: every row there has its own').toContain('scene low short');
    const under = [...html.matchAll(/<p class="receipt">.*?<\/p>/gs)].flatMap(([receipt]) => links(receipt));
    expect(under.filter((link) => !links(folded).includes(link))).toEqual([]);
    expect(folded).toContain(`<span>${links(folded).length} official sources, checked `);
  });

  test.each(pages)('%s says nothing to a search engine that isn’t on the page', (name) => {
    const [description = ''] = each(page(name), /<meta name="description" content="([^"]+)">/g);
    const body = page(name).split('<main>')[1]?.replace(/<[^>]+>/g, '') ?? '';
    expect((description.match(/\$?\d[\d:,.()-]*\d|\$?\d/g) ?? []).filter((number) => !body.includes(number))).toEqual([]);
  });

  // The preview works these two out from the facts in data.js. So a wrong date, time or number in the finished page shows up here.
  /** What stands between the tags, piece by piece. */
  const pieces = (html: string) => html.replace(/<!--.*?-->/gs, '').replaceAll('&amp;', '&').split(/<[^>]+>/).map((text) => text.replace(/[\s\u00a0]+/g, ' ').trim()).filter(Boolean);
  const differ = (name: string, preview: string) => {
    const made = pieces(page(name).split('<main>')[1]?.split('</main>')[0] ?? ''), worked = pieces(preview);
    return { onlyHere: made.filter((text) => !worked.includes(text)), onlyInPreview: worked.filter((text) => !made.includes(text)) };
  };

  test('front.html says what the preview works out for that day', () => {
    expect(differ('front.html', pageHome().body)).toEqual({
      onlyHere: [
        'Your school', 'Alamo Elementary',   // the preview doesn't keep a school
        'Find your school', 'Sick days, office, bell times', 'Who serves a home in Danville', 'The town handles permits and police. Almost everything else is someone else.',
        'We read each number on an official page. The oldest check was on December 23, 2026.',
      ],
      onlyInPreview: [
        'My kid is sick', 'Sample: Alamo Elementary', 'Tell us your day and we’ll mark it:', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri',   // the days need a script
        'Nine offices serve one home in Danville', 'The town handles permits, police and parks. Almost everything else is someone else.',
      ],
    });
  });

  test('place.html says what the preview works out for that day', () => {
    expect(differ('place.html', pageOneSchool().body)).toEqual({
      onlyHere: [
        'All schools',
        // the preview doesn't keep a school
        'Your school? Keep it one tap away', 'For an icon that stays,', 'find', 'Share', 'in your browser, then tap Add to Home Screen. It opens this page.', 'Or on this site:', 'Put it on your front page',
        'Your school shows at the top, but only to people who use this browser on this device. The browser may forget it after a week without a tap on this site.',
        'Weekdays 7:30 to 4', 'Another school?', 'See all 36', 'This page is new. Something wrong or missing?', 'Tell us',
      ],
      onlyInPreview: [
        'Danville',   // the town in the top bar: a school's page doesn't change with it
        ', weekdays 7:30 to 4',   // on the site, and here, the hours have a line of their own
        'Another school? This preview has one sample page. The plan is a page like this for each of the district’s 36 schools.',
      ],
    });
  });

  test('place.html writes to the address the preview writes to', () => {
    const mail = (html: string) => each(html, /href="mailto:([^"]+)"/g);
    expect(mail(page('place.html')).length).toBeGreaterThan(0);
    expect(mail(page('place.html'))).toEqual(mail(pageOneSchool().body));
  });

  test('list.html says an office is closed for as long as the preview does', () => {
    const until = (html: string, phone: string) => html.split('<li').filter((row) => row.includes(phone)).flatMap((row) => each(row, /class="state shut">([^<]+)</g));
    const [closed] = until(page('list.html'), '(925) 552-5500');
    expect(closed).toMatch(/^Closed until /);
    expect(until(pageWho().body, '(925) 552-5500').map((text) => text.replaceAll('\u00a0', ' '))).toContain(closed);
  });
});

test('the icon for the Home Screen is as large as a phone shows it, and nothing in it is see-through, which a phone would paint black', () => {
  const png = file('art/touch-icon.png');
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([180, 180]);
  expect(png[25], 'plain colors, without transparency').toBe(2);
});

test('every class a page uses has its rule', () => {
  const rules = ['tokens.css', 'design.css', 'preview/preview.css'].map((path) => file(path).toString()).join('\n');
  const inFolder = (folder: string) => readdirSync(new URL(`../${folder}`, import.meta.url)).map((name) => file(`${folder}/${name}`).toString());
  const used = [file('index.html').toString(), ...inFolder('examples'), ...inFolder('preview')]
    .flatMap((text) => [...text.matchAll(/class="([\w -]+)"/g)]).flatMap((match) => match[1]?.split(' ') ?? []);
  expect([...new Set(used)].filter((name) => name && !new RegExp(`\\.${name}(?![\\w-])`).test(rules))).toEqual([]);
});

test('every fact names a source that is there', () => {
  const facts = [...CALLS, ...DATES, ...QUESTIONS].filter((fact) => !fact.unknown);
  const loose = facts.filter((fact) => [fact.src].flat().some((key) => !SOURCES[key]?.[1]?.startsWith('https://')));
  expect(loose).toEqual([]);
});

test('a phone number is written once, in data.js, and nowhere else in the preview', () => {
  const written = Object.fromEntries(readdirSync(new URL('../preview', import.meta.url)).map((name) => [name, file(`preview/${name}`).toString().match(PHONE) ?? []]));
  const { 'data.js': listed = [], ...others } = written;
  expect(listed).toHaveLength(new Set(listed).size);
  expect(listed.length).toBeGreaterThan(20);
  expect(Object.values(others).flat()).toEqual([]);
});

test('the folded list at the top of a page holds every source named further down', () => {
  const links = (html: string) => [...html.matchAll(/<a href="([^"]+)"/g)].map(([, link]) => link);
  for (const page of [pageHome, pageOneSchool]) {
    for (const town of Object.keys(TOWNS)) {
      for (const day of ['2026-12-24', '2027-01-21', '2027-02-14', '2027-07-14']) {
        Object.assign(state, { town, day });
        const { body } = page(), [folded = ''] = /<details class="sources">.*?<\/details>/s.exec(body) ?? [];
        const under = [...body.matchAll(/<p class="receipt">.*?<\/p>/gs)].flatMap(([receipt]) => links(receipt));
        expect(under.length).toBeGreaterThan(0);
        expect(under.filter((link) => !links(folded).includes(link)), `${town}, ${day}`).toEqual([]);
      }
    }
  }
});

describe('facts that get old', () => {
  const pages = { pageHome, pageWho, pageKitchen, pageOneSchool }, OLD = 'We last checked this on';
  const read = (page: (rest: string) => { body: string }, day: string) => {
    state.day = day;
    return page('').body.replaceAll('\u00a0', ' ');
  };

  test.each(Object.entries(pages))('%s says so when nobody has checked them for more than 90 days', (_name, page) => {
    expect(read(page, add(CHECKED, 90))).not.toContain(OLD);
    expect(read(page, add(CHECKED, 91))).toContain(`${OLD} December 23, 2026, so it may have changed.`);
  });

  test('the page about the site has no facts to check', () => {
    expect(read(pageAbout, add(CHECKED, 91))).not.toContain(OLD);
  });

  test('a day from another year is written with its year, so an old one never looks new', () => {
    const noYear = /(checked|page, on|this on) Dec(ember)? 23(?!, 2026)/i;
    for (const page of Object.values(pages)) {
      expect(read(page, '2026-12-24')).toMatch(noYear);
      expect(read(page, '2027-12-24')).not.toMatch(noYear);
    }
  });
});

test('every day of finals has its bar in the calendar, also when it is a short day', () => {
  state.level = 'high';
  const barred = [...pageSchool('2026-12-24').body.matchAll(/class="([^"]*)" data-day="([^"]+)"/g)].filter(([, names = '']) => names.split(' ').includes('test'));
  const days = FINALS.flatMap(([from = '', to = '']) => {
    const list = [];
    for (let day = from; day <= to; day = add(day, 1)) if (![0, 6].includes(weekday(day))) list.push(day);
    return list;
  });
  expect(barred.map(([, , day]) => day)).toEqual(days);
  expect(barred.find(([, , day]) => day === '2027-06-03')?.[1]).toContain('half');
});

test('the first page stays under 150 KB', () => {
  const size = (path: string) => (path.endsWith('.woff2') ? file(path).length : gzipSync(file(path)).length);
  const heaviest = Math.max(...readdirSync(new URL('../skylines', import.meta.url)).map((name) => size(`skylines/${name}`)));
  const rest = ['tokens.css', 'design.css', 'art/tiles.svg', 'art/icons.svg', 'art/home.svg', 'examples/front.html', 'fonts/familjen-grotesk.woff2', 'fonts/atkinson-hyperlegible-next.woff2'];
  expect(rest.reduce((sum, path) => sum + size(path), heaviest)).toBeLessThan(150_000);
});
