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

const PHONE = String.raw`\(\d{3}\) \d{3}-\d{4}|\b1-\d{3}-\d{3}-\d{4}\b`;

/** What stands on two lines and shouldn't. `whole` says what has to stay in one piece. */
const broken = (page: Page, whole: string) => page.evaluate((pattern) => {
  const found: string[] = [], texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = texts.nextNode(); node; node = texts.nextNode()) {
    if (!node.parentElement?.checkVisibility()) continue;
    for (const { 0: words, index } of (node.nodeValue ?? '').matchAll(new RegExp(pattern, 'g'))) {
      const range = document.createRange();
      range.setStart(node, index);
      range.setEnd(node, index + words.length);
      if (new Set([...range.getClientRects()].map(({ top }) => Math.round(top))).size > 1) found.push(words);
    }
  }
  return found;
}, whole);

describe('with text at 200%', () => {
  test.each(pages)('%s fits a phone, and no phone number breaks in the middle', async (name) => {
    const page = await open(name, { width: 360, text: 200 });
    expect(await broken(page, PHONE)).toEqual([]);
    for (const width of [360, 320]) {   // at 320 a number may break, but nothing runs past the edge
      await page.setViewportSize({ width, height: 800 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `at ${width}`).toBeLessThanOrEqual(0);
    }
  });

  test('the words of a step get the whole line, and so does the name of a row, with no arrow alone under it', async () => {
    const steps = await open('topic.html', { text: 200 });
    expect(await steps.$$eval('.route > li', (all) => all.filter((step) => step.lastElementChild!.clientWidth < step.clientWidth).length)).toBe(0);
    const rows = await open('place.html', { text: 200 });
    expect(await rows.$$eval('.list .row', (all) => all.filter((row) => row.querySelector('.need')!.clientWidth < row.clientWidth - 1).length)).toBe(0);
    expect(await rows.$$eval('.list .act .icon', (all) => all.filter((arrow) => arrow.checkVisibility()).length)).toBe(0);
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

test.each(pages)('%s: the name of every row with an answer is a heading, so people who listen can jump to it', async (name) => {
  const page = await open(name);
  expect(await page.$$eval('.answers .row', (all) => all.filter((row) => !row.querySelector('h3.need, h4.need')).map((row) => row.textContent))).toEqual([]);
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

test('offices and names in one group read as one list, one under the other', async () => {
  const page = await open('lookup.html', { width: 1280 });
  const { fonts, gaps, columns } = await page.evaluate(() => {
    const names = '<ul class="list"><li><a class="row" href="#x"><span class="need">Lunch menus</span></a></li></ul>';
    const offices = `<ul class="calls">${'<li><div class="who"><p class="org">Bus passes</p></div></li>'.repeat(2)}</ul>`;
    document.querySelector('.area')!.insertAdjacentHTML('beforeend', `<div>${names}${offices}${names}</div>`);
    const lists = [...document.querySelectorAll<HTMLElement>('.area > div:last-child > ul')], box = (element: Element) => element.getBoundingClientRect();
    return {
      fonts: lists.map((list) => getComputedStyle(list.querySelector('.need, .org')!).font),
      gaps: lists.slice(1).map((list, i) => Math.round(box(list).top - box(lists[i]!).bottom)),
      columns: [...lists[1]!.children].map((office) => box(office).left),
    };
  });
  expect(new Set(fonts).size).toBe(1);
  expect(gaps.filter((gap) => gap > 0)).toEqual([]);
  expect(new Set(columns).size).toBe(1);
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

test('a full stop stays on the line of the phone number before it', async () => {
  const page = await open('topic.html');
  const alone = await page.evaluate(() => {
    // The number moves one pixel to the right from line to line, so in one of them it ends right at the edge.
    const lines = Array.from({ length: 160 }, (_, more) => `<p><span style="display: inline-block; width: ${120 + more}px">Call</span> <a class="num" href="tel:+1">(925) 555-0100</a>.</p>`);
    document.querySelector('.band .wrap')!.insertAdjacentHTML('beforeend', `<div id="lines">${lines.join('')}</div>`);
    return [...document.querySelectorAll('#lines p')].filter((line) => {
      const range = document.createRange();
      range.selectNodeContents(line.lastChild!);
      return range.getBoundingClientRect().top > line.querySelector('a')!.getBoundingClientRect().bottom - 4;
    }).length;
  });
  expect(alone).toBe(0);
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

test('in high contrast, which drops shadows and fills, boxes and today keep an edge, and lists their dots', async () => {
  const page = await open('front.html', { forcedColors: 'active' });
  const bare = await page.evaluate(() => {
    const boxes = ['sos loud', 'hit', 'notice', 'call', 'speech', 'elsewhere'].map((name) => `<div class="${name}">In danger? Call 911</div>`);
    document.body.insertAdjacentHTML('beforeend', `<div id="boxes">${boxes.join('')}<dialog class="places" open>Where’s home?</dialog></div><ul class="bullets"><li>Your name</li></ul>`);
    return [...document.querySelectorAll('#boxes > *, .is-today')].filter((box) => {
      const { borderTopStyle, outlineStyle } = getComputedStyle(box);
      return borderTopStyle !== 'solid' && outlineStyle !== 'solid';
    }).map((box) => box.className);
  });
  expect(bare).toEqual([]);
  // What a page says about its colors leaves out what high contrast does to them. So the dot needs a picture, with it and without.
  await page.locator('.bullets li').scrollIntoViewIfNeeded();
  const beside = (await page.locator('.bullets li').boundingBox())!;
  const picture = () => page.screenshot({ clip: { ...beside, width: 16 } });
  const dotted = await picture();
  await page.addStyleTag({ content: '.bullets li::before { display: none; }' });
  expect(dotted.equals(await picture())).toBe(false);
});

describe('on paper', () => {
  const sheets = async (page: Page) => (await page.pdf({ format: 'Letter' })).toString('latin1').match(/\/Type\s*\/Page\b/g)?.length;

  test.each([['front.html', 2], ['place.html', 1], ['lookup.html', 6], ['topic.html', 6]] as const)('%s takes %i', async (name, most) => {
    expect(await sheets(await open(name, { width: 1280 }))).toBeLessThanOrEqual(most);
  });

  test('the shaded box fills its two columns, also with a doubt in place of its list', async () => {
    const page = await open('place.html', { width: 1280 });
    await page.$$eval('.call > :not(h2, .unknown, .hours, .receipt)', (parts) => parts.forEach((part) => part.remove()));
    expect(await sheets(page)).toBe(1);
  });

  test('the shaded box stays on the first sheet when there is room, wherever that sheet ends in the part below', async () => {
    const page = await open('place.html', { width: 1280 });
    await page.evaluate(() => {
      document.querySelector('.bells')!.insertAdjacentHTML('beforebegin', '<div id="lower"></div>');
      document.querySelector('.flow .receipt')!.insertAdjacentHTML('beforebegin', '<div class="unknown"><p>We don’t know the times of short days.</p></div>');
      // Enough to need a third sheet when the box and all below it move to the second
      document.querySelector('main')!.insertAdjacentHTML('beforeend', `<section class="band"><div class="wrap">${'<p>More to read</p>'.repeat(12)}</div></section>`);
    });
    const taken = [];
    for (const height of [0, 10, 20, 30, 40, 50]) {
      await page.$eval('#lower', (gap, height) => { (gap as HTMLElement).style.height = `${height}px`; }, height);
      taken.push(await sheets(page));
    }
    expect(taken).toEqual([2, 2, 2, 2, 2, 2]);
  });

  test('on a sheet turned sideways, the poster is whole and stands on no words', async () => {
    const page = await open('place.html', { width: 1056 });
    await page.emulateMedia({ media: 'print' });
    const { poster, header, words } = await page.evaluate(() => {
      const box = (part: Element) => part.getBoundingClientRect().toJSON() as DOMRect;
      return { poster: box(document.querySelector('.poster')!), header: box(document.querySelector('header')!), words: [...document.querySelectorAll('.say > *, .under > *')].map(box) };
    });
    expect(poster.bottom).toBeLessThanOrEqual(header.bottom);
    expect(words.filter(({ right, top, bottom }) => right > poster.left && top < poster.bottom && bottom > poster.top)).toEqual([]);
  });

  test.each(pages)('%s keeps every day, phone number and email address in one piece, also when it’s printed larger', async (name) => {
    for (const scale of [1, 1.1, 1.25, 1.5]) {
      const page = await open(name, { width: Math.floor(816 / scale) });   // a Letter sheet, less its margins below
      await page.addStyleTag({ content: `body { margin-inline: ${48 / scale}px; }` });
      await page.evaluate(() => {
        const lines = Array.from({ length: 40 }, (_, more) => `<p>${'n'.repeat(more)} <a href="mailto:front-desk@example.org">front-desk@example.org</a></p>`);
        document.querySelector('.call')?.insertAdjacentHTML('beforeend', lines.join(''));
      });
      await page.emulateMedia({ media: 'print' });
      expect(await broken(page, `${PHONE}|[\\w.-]+@[\\w.-]+\\w|^\\d\\d$`), `at ${scale * 100}%`).toEqual([]);
    }
  });

  test.each(pages)('%s leaves off what only works on a screen, and keeps every number', async (name) => {
    const page = await open(name, { width: 1280 });
    await page.evaluate(() => {
      document.querySelectorAll('details').forEach((row) => (row.open = true));
      document.querySelector('main')!.insertAdjacentHTML('beforeend', '<p class="do"><a class="btn" href="sms:988">Text 988</a></p><div class="weeks"><button type="button">Change my day</button></div>');
    });
    const numbers = () => page.$$eval('main a:is([href^="tel:"], [href^="sms:"])', (all) => all.filter((link) => link.checkVisibility()).map((link) => link.getAttribute('href')));
    const onScreen = await numbers();
    await page.emulateMedia({ media: 'print' });
    expect(await numbers()).toEqual(onScreen);
    const useless = await page.$$eval('.btn, .big, .weeks button, .no-print, .crumb, .jumps, .posters, .dock', (all) => all.filter((part) => part.checkVisibility() && !/^(tel|sms|mailto):/.test(part.getAttribute('href') ?? '')).map((part) => part.textContent.trim()));
    expect(useless).toEqual([]);
  });
});
