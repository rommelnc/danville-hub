// The finished pages in a browser. Large text, high contrast and paper break in ways that reading the styles doesn't show.
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium, type Browser, type BrowserContextOptions, type Page } from 'playwright';
import { afterAll, beforeAll, describe, expect, onTestFinished, test } from 'vitest';
import { serve } from '../../site-checks/src/serve.ts';

const pages = readdirSync(new URL('../examples', import.meta.url));
let site: Awaited<ReturnType<typeof serve>>;
let browser: Browser;

beforeAll(async () => {
  site = await serve(fileURLToPath(new URL('..', import.meta.url)), '/');
  browser = await chromium.launch();
});
afterAll(async () => {
  await browser?.close();
  site?.close();
});

/** A finished page, on a phone unless `width` says otherwise. `text: 200` is someone whose browser shows everything twice as large. */
async function open(name: string, { width = 390, text = 100, ...device }: { width?: number; text?: number } & BrowserContextOptions = {}): Promise<Page> {
  const context = await browser.newContext({ viewport: { width, height: 800 }, reducedMotion: 'reduce', ...device });
  onTestFinished(() => context.close());
  const page = await context.newPage();
  if (text !== 100) {
    const devtools = await context.newCDPSession(page);
    await devtools.send('Page.enable');
    await devtools.send('Page.setFontSizes', { fontSizes: { standard: (16 * text) / 100, fixed: (13 * text) / 100 } });
  }
  await page.goto(`${site.origin}/examples/${name}`);
  await page.evaluate(() => document.fonts.ready);
  return page;
}

describe('with text at 200%', () => {
  test.each(pages)('%s fits a phone, and no phone number breaks in the middle', async (name) => {
    const page = await open(name, { width: 360, text: 200 });
    const { wide, broken } = await page.evaluate(() => {
      const broken: string[] = [], texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let node = texts.nextNode(); node; node = texts.nextNode()) {
        const number = /\(\d{3}\) \d{3}-\d{4}|\b1-\d{3}-\d{3}-\d{4}\b/.exec(node.nodeValue ?? '');
        if (!number || !node.parentElement?.checkVisibility()) continue;
        const range = document.createRange();
        range.setStart(node, number.index);
        range.setEnd(node, number.index + number[0].length);
        if (new Set([...range.getClientRects()].map(({ top }) => Math.round(top))).size > 1) broken.push(number[0]);
      }
      return { wide: document.documentElement.scrollWidth - innerWidth, broken };
    });
    expect(broken).toEqual([]);
    expect(wide).toBeLessThanOrEqual(0);
  });

  test('the words of a step get the whole line, and so does the name of a row', async () => {
    const steps = await open('topic.html', { text: 200 });
    expect(await steps.$$eval('.route > li', (all) => all.filter((step) => step.lastElementChild!.clientWidth < step.clientWidth).length)).toBe(0);
    const rows = await open('place.html', { text: 200 });
    expect(await rows.$$eval('.list .row', (all) => all.filter((row) => row.querySelector('.need')!.clientWidth < row.clientWidth - 1).length)).toBe(0);
  });

  test('the buttons to pick a day, and the title of the town sheet, never break inside a word', async () => {
    const page = await open('front.html', { width: 320, text: 200 });
    const lines = await page.evaluate(() => {
      const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map((day) => `<button type="button">${day}</button>`).join('');
      document.querySelector('.weeks h3')!.insertAdjacentHTML('afterend', `<p class="mine"><span>${days}</span></p>`);
      document.body.insertAdjacentHTML('beforeend', '<dialog class="places"><div class="inner"><div class="bar"><h2>Where’s home?</h2><a class="close" href="#x">x</a></div></div></dialog>');
      document.querySelector('dialog')!.showModal();
      const words = (element: Element) => [...element.childNodes].flatMap((text) => [...(text.nodeValue ?? '').matchAll(/\S+/g)].map(({ 0: word, index }) => {
        const range = document.createRange();
        range.setStart(text, index);
        range.setEnd(text, index + word.length);
        return [word, range.getClientRects().length] as const;
      }));
      return [...document.querySelectorAll('.mine button, .places h2')].flatMap(words);
    });
    expect(lines).toHaveLength(7);
    expect(lines.filter(([, count]) => count > 1)).toEqual([]);
  });
});

test('on the smallest phone, a group’s title stays beside its poster, also when it takes two lines', async () => {
  const page = await open('lookup.html', { width: 320 });
  const below = await page.$$eval('.titled', (groups) => {
    groups[0]!.querySelector('h2')!.textContent = 'Food, money and forms';
    return groups.filter((group) => group.querySelector('h2')!.getBoundingClientRect().top >= group.querySelector('.tile')!.getBoundingClientRect().bottom).map((group) => group.textContent);
  });
  expect(below).toEqual([]);
});

test('every row’s name looks the same, whatever level of heading it is', async () => {
  const page = await open('topic.html');
  const looks = await page.$$eval('.need', (all) => all.map((name) => {
    const { font, letterSpacing, margin, padding } = getComputedStyle(name);
    return `${font} ${letterSpacing} ${margin} ${padding}`;
  }));
  expect(new Set(looks).size).toBe(1);
  expect(await page.locator('h3.need').count()).toBeGreaterThan(0);
  expect(await page.locator('h4.need').count()).toBeGreaterThan(0);
});

test('offices and names in one group read as one list', async () => {
  const page = await open('lookup.html');
  const [name, office] = await page.evaluate(() => {
    document.querySelector('.area')!.insertAdjacentHTML('beforeend', '<ul class="list"><li><a class="row" href="#x"><span class="need">Lunch menus</span></a></li></ul><ul class="calls"><li><div class="who"><p class="org">Bus passes</p></div></li></ul>');
    return ['.area .list:has(+ .calls) .need', '.area .list + .calls .org'].map((which) => getComputedStyle(document.querySelector(which)!).font);
  });
  expect(office).toBe(name);
});

test('a step has one main button, and the number beside a doubt is the quiet one', async () => {
  const page = await open('topic.html');
  const main = await page.evaluate(() => {
    const [own, doubt] = ['<p class="do"><a class="btn" href="#x">Apply online</a></p>', '<div class="unknown">Which form?</div><p class="do"><a class="btn" href="tel:+1">Permit desk</a></p>'];
    document.querySelector('.route')!.insertAdjacentHTML('beforeend', [own + doubt, doubt + own, doubt].map((parts) => `<li><span class="stop">9</span><div>${parts}</div></li>`).join(''));
    return [...document.querySelectorAll('.route > li')].map((step) => [...step.querySelectorAll('.btn')].filter((button) => getComputedStyle(button).backgroundColor !== 'rgba(0, 0, 0, 0)').map((button) => button.textContent));
  });
  expect(main.filter((buttons) => buttons.length > 1)).toEqual([]);
  expect(main.slice(-3)).toEqual([['Apply online'], ['Apply online'], ['Permit desk']]);
});

test('opening the sources moves nothing beside them', async () => {
  const page = await open('front.html', { width: 1280 });
  const top = () => page.$eval('.under > p', (line) => line.getBoundingClientRect().top);
  const before = await top();
  await page.click('.sources summary');
  expect(await top()).toBe(before);
});

test('the focus ring of a link in the big sentence doesn’t cover the words above it', async () => {
  const page = await open('place.html');
  await page.evaluate(() => document.querySelector('.say')!.insertAdjacentHTML('beforeend', '<p>Did you mean <a href="#answer">Tuesday, January 5, 2027</a>?</p>'));
  await page.focus('.say a');
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  const { boxShadow, outlineStyle } = await page.$eval('.say a', (link) => ({ ...getComputedStyle(link) }));
  expect({ boxShadow, outlineStyle }).toEqual({ boxShadow: 'none', outlineStyle: 'solid' });
});

test('in high contrast, which drops shadows and fills, boxes, sheets and today keep an edge', async () => {
  const page = await open('front.html', { forcedColors: 'active' });
  const edges = await page.evaluate(() => {
    document.body.insertAdjacentHTML('beforeend', '<p class="sos loud">In danger? Call 911</p><dialog class="places" open>Where’s home?</dialog>');
    return ['.sos.loud', 'dialog', '.is-today'].map((which) => {
      const { borderTopStyle, outlineStyle } = getComputedStyle(document.querySelector(which)!);
      return [which, borderTopStyle === 'solid' || outlineStyle === 'solid'];
    });
  });
  expect(edges).toEqual([['.sos.loud', true], ['dialog', true], ['.is-today', true]]);
});

describe('on paper', () => {
  const sheets = async (page: Page) => (await page.pdf({ format: 'Letter' })).toString('latin1').match(/\/Type\s*\/Page\b/g)?.length;

  test.each([['front.html', 2], ['place.html', 1]] as const)('%s takes %i', async (name, most) => {
    expect(await sheets(await open(name, { width: 1280 }))).toBeLessThanOrEqual(most);
  });

  test.each(pages)('%s leaves off what only leads to another page, and keeps every phone number', async (name) => {
    const page = await open(name, { width: 1280 });
    const numbers = () => page.$$eval('main a[href^="tel:"]', (all) => all.filter((link) => link.checkVisibility()).map((link) => link.getAttribute('href')));
    await page.$$eval('details', (all) => all.forEach((row) => (row.open = true)));
    const onScreen = await numbers();
    await page.emulateMedia({ media: 'print' });
    expect(await numbers()).toEqual(onScreen);
    const useless = await page.$$eval('.btn, .big, .no-print, .crumb, .jumps, .posters, .dock', (all) => all.filter((part) => part.checkVisibility() && !/^(tel|mailto):/.test(part.getAttribute('href') ?? '')).map((part) => part.textContent.trim()));
    expect(useless).toEqual([]);
  });
});
