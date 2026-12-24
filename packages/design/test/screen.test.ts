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

/** A finished page, on a phone unless `width` says otherwise. `text: 200` is someone whose browser shows everything twice as large. `letters: false`: ours haven't arrived. */
async function open(name: string, { width = 390, text = 100, letters = true, ...device }: { width?: number; text?: number; letters?: boolean } & BrowserContextOptions = {}): Promise<Page> {
  const context = await browser.newContext({ viewport: { width, height: 800 }, reducedMotion: 'reduce', ...device });
  onTestFinished(() => context.close());
  if (!letters) await context.route('**/*.woff2', (route) => route.abort());
  const page = await context.newPage();
  if (text !== 100) {
    const devtools = await context.newCDPSession(page);
    await devtools.send('Page.enable');
    await devtools.send('Page.setFontSizes', { fontSizes: { standard: Math.round((16 * text) / 100), fixed: Math.round((13 * text) / 100) } });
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

test('until our letters arrive, what stands in for them is as wide and as high, so no line breaks anew', async () => {
  /** By typeface and weight: how wide all words of the finished pages are together, each text on one line, and how high the letters are together. */
  const measure = async (letters: boolean) => {
    const sums: Record<string, { wide: number; high: number }> = {};
    for (const name of pages) {
      const page = await open(name, { letters });
      await page.addStyleTag({ content: 'main * { white-space: nowrap !important }' });
      // The height is read at the size people see, where it is a whole number of pixels. The width is read eight times as large:
      // some browsers, GitHub's among them, round every letter to whole pixels, and in a few small words that adds up to over 1%.
      for (const [what, zoom] of [['high', 1], ['wide', 8]] as const)
        for (const [key, size] of await page.evaluate(([side, zoom]) => {
          const main = document.querySelector('main')!, texts = document.createTreeWalker(main, NodeFilter.SHOW_TEXT), found: [key: string, size: number][] = [];
          main.style.zoom = String(zoom);
          for (let node = texts.nextNode(); node; node = texts.nextNode()) {
            if (!node.nodeValue!.trim() || !node.parentElement!.checkVisibility()) continue;
            const { fontFamily, fontWeight } = getComputedStyle(node.parentElement!), range = document.createRange();
            range.selectNodeContents(node);
            found.push([`${fontFamily.match(/\w+/)![0]} ${fontWeight}`, range.getBoundingClientRect()[side]]);
          }
          return found;
        }, [what === 'wide' ? 'width' : 'height', zoom] as const)) (sums[key] ??= { wide: 0, high: 0 })[what] += size;
    }
    return sums;
  };
  const [ours, standIns] = [await measure(true), await measure(false)];
  for (const [key, sizes] of Object.entries(ours))
    for (const what of ['wide', 'high'] as const) {
      const percent = (100 * standIns[key]![what]) / sizes[what];
      expect(Math.abs(percent - 100), `${key} is ${percent.toFixed(1)}% as ${what}: change its numbers in tokens.css`).toBeLessThan(1);
    }
  // Each has a line of its own in tokens.css. A new weight needs one too.
  expect(Object.keys(ours).sort()).toEqual(['Atkinson 400', 'Atkinson 500', 'Atkinson 600', 'Atkinson 700', 'Familjen 600', 'Familjen 700']);
});

describe('with text at 200%', () => {
  test.each(pages)('%s fits a phone, and no phone number breaks in the middle', async (name) => {
    const page = await open(name, { width: 360, text: 200 });
    await page.evaluate(() => document.querySelector('main .wrap')!.insertAdjacentHTML('beforeend', '<div class="hit care"><p class="do"><a class="btn quiet" href="tel:+18883737888"><span>Trafficking <span class="num">1-888-373-7888</span></span></a></p></div>'));
    expect(await broken(page, PHONE)).toEqual([]);
    for (const width of [360, 320]) {   // at 320 a number may break, but nothing runs past the edge
      await page.setViewportSize({ width, height: 800 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `at ${width}`).toBeLessThanOrEqual(0);
    }
  });

  test('the arrow at the end of a folded line stays in the line', async () => {
    const page = await open('front.html', { width: 360, text: 200 });
    const over = await page.$eval('.sources summary', (line) => line.querySelector('.turn .icon')!.getBoundingClientRect().right - line.getBoundingClientRect().right);
    expect(over).toBeLessThanOrEqual(0);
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

test('with text at 200%, the mountain’s name stays on one line, under the words and inside the screen', async () => {
  for (const width of [320, 360]) {
    const page = await open('front.html', { width, text: 200 });
    const [words, name] = [await page.locator('.hello > :last-child').boundingBox(), await page.locator('.view .peak').boundingBox()];
    expect(name!.y, `at ${width}`).toBeGreaterThan(words!.y + words!.height);
    expect(name!.x + name!.width, `at ${width}`).toBeLessThan(width);
  }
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

test('in the box for homes outside the town, only the first button is dark', async () => {
  const page = await open('topic.html');
  const dark = () => page.$$eval('.elsewhere .btn', (all) => all.map((button) => [button.textContent.trim(), getComputedStyle(button).backgroundColor !== 'rgba(0, 0, 0, 0)']));
  expect(await dark()).toEqual([['Permit desk (925) 314-3330', true], ['County permit center', false], ['San Ramon permits (925) 973-2580', false]]);
});

describe('a page where people type', () => {
  /** The list page, with a real box in place of the link that looks like one. */
  const typing = async (device: BrowserContextOptions, text = 100) => {
    const page = await open('list.html', { ...device, text });
    await page.evaluate(() => {
      const box = '<label class="field"><span class="sr">School</span><input type="search" placeholder="Type its name or town" /></label>';
      document.querySelector('.field')!.outerHTML = box;
    });
    return page;
  };

  test.each([[390, 664, false], [844, 390, false], [1280, 800, true]])('at %d by %d, the hills step aside when a keyboard would hide the list', async (width, height, hills) => {
    const page = await typing({ viewport: { width, height } });
    expect(await page.locator('.scene .view').isVisible()).toBe(hills);
    // Its own words end where it starts, so no cut line stands above it
    const top = await page.evaluate(() => {
      const box = document.querySelector('.field')!;
      box.scrollIntoView({ block: 'start' });
      return box.getBoundingClientRect().top;
    });
    if (hills) return;
    expect(top).toBeCloseTo(8, 0);
    // The box inside, which people type in, doesn't move the page back
    await page.locator('.field input').evaluate((input) => input.focus());
    await page.keyboard.type('san');
    expect((await page.locator('.field').boundingBox())!.y).toBeCloseTo(top, 0);
  });

  test('an example that is too long for the box ends in “…”', async () => {
    const page = await typing({ viewport: { width: 320, height: 640 } }, 200);
    const box = page.locator('.field input');
    const tooLong = await box.evaluate((input: HTMLInputElement) => {
      const words = document.createElement('span');
      words.style.cssText = `position: absolute; white-space: nowrap; font: ${getComputedStyle(input).font}`;
      words.textContent = input.placeholder;
      document.body.append(words);
      return words.offsetWidth > input.clientWidth;
    });
    expect(tooLong).toBe(true);
    expect(await box.evaluate((input) => getComputedStyle(input).textOverflow)).toBe('ellipsis');
    await box.fill('san ramon');
    expect(await box.evaluate((input) => getComputedStyle(input).textOverflow)).toBe('clip');
  });
});

describe('a school that a family keeps, and what this device remembers', () => {
  /** What people tap there: its name, how tall it is, and whether all of it, with its words, is on the screen. */
  const taps = (page: Page, picked: string) => page.$$eval(picked, (all) => all.map((part) => {
    const { left, right, height } = part.getBoundingClientRect();
    return { says: part.textContent.trim(), height: Math.round(height), inside: left >= 0 && right <= innerWidth && part.scrollWidth <= part.clientWidth };
  }));

  test.each([[390, 100], [320, 100], [360, 130], [320, 200]])('at %d pixels, with text at %d%, everything is tall enough to tap and inside the screen', async (width, text) => {
    const front = await open('front.html', { width, text });
    await front.$eval('.kept', (line) => {   // with a second school, and as the calendar ends it
      const first = line.querySelector('.chip')!;
      line.append(first.cloneNode(true), Object.assign(document.createElement('a'), { className: 'textlink', href: 'list.html', textContent: 'Another school' }));
      line.querySelectorAll('.chip')[1]!.firstChild!.nodeValue = 'San Ramon Valley High';
    });
    const place = await open('place.html', { width, text });
    await place.click('.keep summary');
    await place.$eval('.keep > div', (inside) => inside.insertAdjacentHTML('beforeend', '<button type="button" class="textlink">Remove</button>'));
    const device = await open('device.html', { width, text });
    const all = [...await taps(front, '.kept a'), ...await taps(place, '.keep summary, .keep button'), ...await taps(device, '.list button')];
    expect(all).toHaveLength(10);
    expect(all.filter(({ height, inside }) => height < 44 || !inside)).toEqual([]);
  });

  test.each([[390, 100], [320, 100], [320, 200]])('at %d pixels, with text at %d%, the sign for Share stands right after its word', async (width, text) => {
    const page = await open('place.html', { width, text });
    await page.click('.keep summary');
    const { word, sign } = await page.$eval('.keep p .icon', (icon) => {
      const range = document.createRange();
      range.selectNode(icon.previousSibling!);
      return { word: range.getBoundingClientRect().toJSON(), sign: icon.getBoundingClientRect().toJSON() };
    });
    expect(sign.top).toBeLessThan(word.bottom);
    expect(sign.bottom).toBeGreaterThan(word.top);
    expect(sign.left - word.right).toBeLessThan(2);
  });

  test('on the smallest phone, where the sources and the row under them take two lines each, there is space between the two', async () => {
    const page = await open('place.html', { width: 320 });
    const lines = await page.$$eval('.sources summary span:not(.turn)', (all) => all.map((words) => {
      const { top, bottom } = words.getBoundingClientRect();
      return { top, bottom, lines: Math.round((bottom - top) / parseFloat(getComputedStyle(words).lineHeight)) };
    }));
    expect(lines.map(({ lines }) => lines)).toEqual([2, 2]);
    expect(lines[1]!.top - lines[0]!.bottom).toBeGreaterThanOrEqual(8);
  });

  test('once a school is kept, its star is full, and the edge of “See your front page” shows on the sky', async () => {
    const page = await open('place.html');
    const color = (part: string, of: 'color' | 'borderTopColor' | 'fill') => page.$eval(part, (element, of) => getComputedStyle(element)[of], of);
    expect(await color('.keep summary > .icon', 'fill')).toBe('none');
    await page.evaluate(() => {
      document.querySelector('.keep summary > .icon')!.classList.add('full');
      document.querySelector('.keep .do')!.innerHTML = '<a class="btn quiet" href="front.html">See your front page</a>';
    });
    expect(await color('.keep summary > .icon', 'fill')).not.toBe('none');
    expect(await color('.keep .btn', 'borderTopColor')).toBe(await color('.say', 'color'));   // the usual gray is too weak there
  });

  test.each([['front.html', '.kept'], ['place.html', '.keep'], ['device.html', '.list button']])('%s doesn’t print %s', async (name, part) => {
    const page = await open(name);
    const shown = page.locator(part).filter({ visible: true });
    expect(await shown.count()).toBeGreaterThan(0);
    await page.emulateMedia({ media: 'print' });
    expect(await shown.count()).toBe(0);
  });
});

test('opening the sources moves nothing beside them', async () => {
  const page = await open('front.html', { width: 1280 });
  const top = () => page.$eval('.under > p', (line) => line.getBoundingClientRect().top);
  const before = await top();
  await page.click('.sources summary');
  expect(await top()).toBe(before);
});

test('the office’s number is tall enough to tap', async () => {
  const page = await open('place.html');
  const height = await page.$eval('.hours a.num', (number) => {
    number.scrollIntoView({ block: 'center' });
    const { left, width, top } = number.getBoundingClientRect();
    return Array.from({ length: 100 }, (_, i) => document.elementFromPoint(left + width / 2, top - 40 + i)).filter((part) => part && number.contains(part)).length;
  });
  expect(height).toBeGreaterThanOrEqual(44);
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

test.each([390, 360, 320])('where only the text is enlarged, no word in the bar touches the line between its parts, at %i', async (width) => {
  const page = await open('front.html', { width });
  await page.addStyleTag({ content: 'html { font-size: 200%; }' });
  const room = await page.$$eval('.dock > *', (parts) => parts.map((part) => {
    const words = document.createRange();
    words.selectNodeContents(part);
    return part.getBoundingClientRect().right - words.getBoundingClientRect().right;
  }));
  expect(Math.min(...room)).toBeGreaterThan(7);
});

test.each([390, 360, 320])('in large text, the words in the bar stay clear of its round ends, at %i', async (width) => {
  const page = await open('front.html', { width, text: 200 });
  const room = await page.$eval('.dock', (bar) => {
    const [first, last] = [bar.firstElementChild!, bar.lastElementChild!].map((part) => {
      const words = document.createRange();
      words.selectNodeContents(part);
      return words.getBoundingClientRect();
    });
    const { left, right } = bar.getBoundingClientRect();
    return Math.min(first!.left - left, right - last!.right);
  });
  expect(room).toBeGreaterThanOrEqual(12);
});

test('a pill stands out from the sky in every light, and so do its words', async () => {
  const page = await open('front.html');
  const weak = await page.evaluate(() => {
    const dot = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true })!;
    const light = (color: string) => {
      dot.fillStyle = color;
      dot.fillRect(0, 0, 1, 1);
      const [r = 0, g = 0, b = 0] = [...dot.getImageData(0, 0, 1, 1).data].map((c) => (c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const lights = [['light', 'day'], ['light', 'morning'], ['light', 'evening'], ['dark', 'night'], ['dark', 'dusk']] as const;
    const needs = [['pill', 'sky', 1.2], ['pill-on', 'pill', 1.05], ['on-sky', 'pill', 4.5], ['on-sky', 'pill-on', 4.5]] as const;
    return lights.flatMap(([theme, sky]) => {
      Object.assign(document.documentElement.dataset, { theme, sky });
      const colors = getComputedStyle(document.documentElement);
      return needs.filter(([one, other, least]) => {
        const [low = 0, high = 0] = [one, other].map((name) => light(colors.getPropertyValue(`--${name}`))).sort((x, y) => x - y);
        return (high + 0.05) / (low + 0.05) < least;
      }).map(([one, other]) => `${one} on ${other}, ${sky}`);
    });
  });
  expect(weak).toEqual([]);
});

test('in high contrast with text at 200%, the edge around 911 is whole', async () => {
  // This mode paints a plain panel behind every word, as tall as its line. One that reaches the edge wipes it out.
  const page = await open('front.html', { width: 360, text: 200, forcedColors: 'active' });
  const room = await page.evaluate(() => {
    const numbers = '<a class="num now" href="tel:911">911</a><a class="num" href="tel:+1">1-800-555-0100</a>';
    document.querySelector('.band .wrap')!.insertAdjacentHTML('beforeend', `<ul class="calls" id="two"><li><p class="reach">${numbers}</p></li></ul>`);
    const [now, next] = [...document.querySelectorAll('#two a')];
    const panel = (link: Element) => {
      const range = document.createRange();
      range.selectNodeContents(link);
      return range.getBoundingClientRect();
    };
    const [{ top, bottom }, inside, below] = [now!.getBoundingClientRect(), panel(now!), panel(next!)];
    return { above: inside.top - top, under: bottom - inside.bottom, next: below.top - bottom };
  });
  expect(room.above).toBeGreaterThan(2); // the edge itself
  expect(room.under).toBeGreaterThan(2);
  expect(room.next).toBeGreaterThanOrEqual(0);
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
    document.body.insertAdjacentHTML('beforeend', `<div id="boxes">${boxes.join('')}<dialog class="places" open>Where’s home?</dialog></div><ul class="bullets"><li>Your name</li></ul>
      <ul class="calls"><li><p class="reach"><a class="num now" href="tel:911">911</a></p></li></ul>`);
    return [...document.querySelectorAll('#boxes > *, .is-today, .now')].filter((box) => {
      const { borderTopStyle, outlineStyle } = getComputedStyle(box);
      return borderTopStyle !== 'solid' && outlineStyle !== 'solid';
    }).map((box) => box.className);
  });
  expect(bare).toEqual([]);
  // Nothing is filled, so the main button gets a stronger edge than the one beside it.
  const [main = 0, other = 0] = await page.evaluate(() => {
    document.body.insertAdjacentHTML('beforeend', '<p class="do" id="two"><button class="btn">Yes, in town</button><button class="btn quiet">No, or not sure</button></p>');
    return [...document.querySelectorAll('#two .btn')].map((button) => parseFloat(getComputedStyle(button).borderTopWidth));
  });
  expect(main).toBeGreaterThan(other);
  // What a page says about its colors leaves out what high contrast does to them. So the dot needs a picture, with it and without.
  await page.locator('.bullets li').scrollIntoViewIfNeeded();
  const beside = (await page.locator('.bullets li').boundingBox())!;
  const picture = () => page.screenshot({ clip: { ...beside, width: 16 } });
  const dotted = await picture();
  await page.addStyleTag({ content: '.bullets li::before { display: none; }' });
  expect(dotted.equals(await picture())).toBe(false);
});

describe('on paper', () => {
  type Paper = Parameters<Page['pdf']>[0];
  const print = async (page: Page, paper: Paper = {}) => {
    const pdf = (await page.pdf({ format: 'Letter', ...paper })).toString('latin1');
    return { pdf, sheets: [...pdf.matchAll(/(\d+) 0 obj\s*<<\/Type\s*\/Page\b/g)].map(([, id]) => Number(id)).sort((one, other) => one - other) };
  };
  const sheets = async (page: Page) => (await print(page)).sheets.length;

  /**
   * On which sheet the first and the last words of each part land, and how far up from its lower edge, in points.
   * The PDF says so for every place that a link leads to, so this pins a place to each.
   */
  const landed = async (page: Page, parts: string | string[], paper?: Paper) => {
    await page.emulateMedia({ media: 'print' });
    const printed = await page.evaluate((parts) => {
      document.querySelectorAll('.pin').forEach((pin) => pin.remove());
      const found = parts.flatMap((picked) => [...document.querySelectorAll(picked)].map((part) => ({ part, picked }))).flatMap(({ part, picked }) => {
        const words: Text[] = [], texts = document.createTreeWalker(part, NodeFilter.SHOW_TEXT);
        for (let node = texts.nextNode(); node; node = texts.nextNode()) {
          if (node.nodeValue?.trim() && node.parentElement?.checkVisibility()) words.push(node as Text);
        }
        return words.length > 0 ? [{ part, picked, first: words[0]!, last: words.at(-1)! }] : [];
      });
      // Without a size of its own a pin stands on the line. Otherwise it can reach over the edge, to the sheet before
      const pin = (id: string, style = '') => Object.assign(document.createElement('i'), { id, className: 'pin', style: `font-size: 0; ${style}` });
      found.forEach(({ first, last }, i) => {
        for (const words of new Set([first, last])) {   // in one box with its pin, so a row of boxes doesn't get one more
          const box = document.createElement('pinned-words');
          words.replaceWith(box);
          box.append(words);
        }
        first.before(pin(`first-${i}`));
        last.after(pin(`last-${i}`, 'position: relative; left: -1px'));   // the PDF leaves out a place on the very edge of the paper
      });
      const links = found.map((_, i) => `<a href="#first-${i}">.</a><a href="#last-${i}">.</a>`);
      document.body.insertAdjacentHTML('beforeend', `<p class="pin" style="position: absolute; top: 0; font-size: 1px">${links.join('')}</p>`);
      return found.map(({ part, picked }) => {
        const { top, bottom } = part.getBoundingClientRect();
        return { picked, top, bottom, says: part.textContent.trim().replace(/\s+/g, ' ').slice(0, 40) };
      });
    }, [parts].flat());
    const { pdf, sheets } = await print(page, paper);
    const pins = new Map([...pdf.matchAll(/\/((?:first|last)-\d+) \[(\d+) 0 R \/XYZ \S+ (\S+)/g)].map(([, id, sheet, up]) => [id, { sheet: sheets.indexOf(Number(sheet)) + 1, up: Number(up) }]));
    return printed.map((part, i) => ({ ...part, first: pins.get(`first-${i}`)!, last: pins.get(`last-${i}`)! }));
  };
  const papers = [{}, { format: 'A4' }, { scale: 1.25 }];

  test.each([['front.html', 2], ['place.html', 1], ['lookup.html', 5], ['topic.html', 6], ['list.html', 2], ['device.html', 1]] as const)('%s takes %i', async (name, most) => {
    expect(await sheets(await open(name, { width: 1280 }))).toBeLessThanOrEqual(most);
  });

  test.each(['lookup.html', 'topic.html'])('%s keeps a short answer on one sheet, and turns inside a long one only with two pieces or more on each side', async (name) => {
    const page = await open(name, { width: 1280 });
    const answers = await page.$$eval('.answers > li', (answers) => answers.map((answer, i) => {
      const pieces = [...answer.querySelectorAll('.more > :not(.bullets), .bullets > li')];
      [answer.querySelector('.row')!, ...pieces].forEach((piece) => piece.classList.add(`piece-${i}`));
      return { says: answer.querySelector('.need')!.textContent, long: pieces.length > 3 };
    }));
    expect(answers.length).toBeGreaterThan(5);
    expect(answers.filter(({ long }) => long).length).toBeGreaterThan(3);
    for (const paper of papers) {
      const landings = await landed(page, answers.map((_, i) => `.piece-${i}`), paper);
      const torn = answers.filter(({ long }, i) => {
        const pieces = landings.filter(({ picked }) => picked === `.piece-${i}`), on = new Map<number, number>();
        pieces.forEach(({ first }, n) => on.set(first.sheet, (on.get(first.sheet) ?? 0) + (n > 0 ? 1 : 0)));   // the name is no piece
        return pieces.some(({ first, last }) => first.sheet !== last.sheet) || (on.size > 1 && (!long || [...on.values()].some((count) => count < 2)));
      });
      expect(torn, JSON.stringify(paper)).toEqual([]);
    }
  });

  /**
   * Prints copies of a block, each on a sheet of its own and 8 pixels higher than the one before, so that a sheet ends at every
   * place in it. Or with a part that gets 8 pixels `taller` each time, so that it ends at every place after that part.
   * Then finds the copies in which some parts that belong `together` would fit on one sheet but are on more, and says on which.
   */
  const parted = async (page: Page, block: string, together: string | string[], { scale = 1, taller = '' } = {}) => {
    const sheet = { width: Math.floor(720 / scale), height: Math.floor(960 / scale) };   // Letter, less half an inch on every side
    await page.setViewportSize(sheet);
    await page.emulateMedia({ media: 'print' });
    const copies = await page.$eval(block, (block, { height, taller }) => {
      const places = Math.ceil(Math.min(block.clientHeight + 40, height) / 8);   // a copy can stand a little lower than its block
      block.after(...Array.from({ length: places }, (_, place) => {
        const above = document.createElement('div'), copy = block.cloneNode(true) as Element;
        above.style.cssText = `break-before: page; margin: 0; height: ${taller ? 0 : height - 8 * place}px`;
        if (taller) copy.querySelector<HTMLElement>(taller)!.style.paddingTop = `${8 * place}px`;
        copy.classList.add('copy');
        return [above, copy];
      }).flat());
      return places;
    }, { height: sheet.height, taller });
    expect(copies).toBeGreaterThan(3);
    const all = await landed(page, together, { scale });
    return [together].flat().flatMap((parts) => {
      const found = all.filter(({ picked }) => picked === parts), each = found.length / copies;
      expect(each, `parts of each copy that match ${parts}`).toSatisfy((count: number) => count > 0 && Number.isInteger(count));
      return Array.from({ length: copies }, (_, copy) => found.slice(copy * each, (copy + 1) * each)).filter((parts) => parts.at(-1)!.bottom - parts[0]!.top < sheet.height - 40)   // the space above them needs room too
        .map((fits) => ({ parts, sheets: fits.map(({ first, last }) => [first.sheet, last.sheet]) }));
    }).filter(({ sheets }) => new Set(sheets.flat()).size > 1);
  };

  test.each([
    ['front.html', '.weeks'], ['place.html', '.hours'], ['place.html', '.bells'], ['place.html', '.flow:has(.bells)'], ['place.html', '.bullets'],
    ['lookup.html', '#retaining-wall .unknown'], ['topic.html', '.notice'], ['topic.html', '.speech'], ['topic.html', '.elsewhere'],
    ['lookup.html', '#pool'], ['lookup.html', '#street'], ['topic.html', '.answers > .total'],
  ])('%s: %s stands on one sheet, wherever that sheet ends', async (name, block) => {
    expect(await parted(await open(name), block, '.copy')).toEqual([]);
  });

  test.each([
    ['lookup.html', '#retaining-wall', '.copy .row, .copy .more > :nth-child(-n + 2)', '.copy .more > :nth-last-child(-n + 3)'],
    ['topic.html', '#ten-things', '.copy .row, .copy .bullets > :nth-child(-n + 2)', '.copy .bullets > :nth-last-child(-n + 2)'],
  ])('%s: %s goes on on the next sheet, with two of its pieces or more on each', async (name, answer, start, end) => {
    expect(await parted(await open(name), answer, [start, end])).toEqual([]);
    expect((await parted(await open(name), answer, '.copy')).length).toBeGreaterThan(3);
  });

  test.each([
    ['.bullets', '<ul class="bullets"><li>A straight wall</li><li>A solid floor</li></ul>', 'li:first-child'],
    ['.calls', '<ul class="calls"><li><div class="who"><p class="org">The office</p></div></li><li><div class="who"><p class="org">The desk</p></div></li></ul>', 'li:first-child'],
    ['.list', '<ul class="list"><li><a class="row" href="#"><span class="need">A row</span></a></li><li><a class="row" href="#"><span class="need">Another</span></a></li></ul>', 'li:first-child'],
    ['.speech', '<ul class="speech"><li><p>How long does it take?</p></li></ul>', 'li:first-child'],
  ])('a line that leads into %s stays with it', async (_, list, first) => {
    const page = await open('topic.html');
    await page.$eval('main', (main, list) => main.insertAdjacentHTML('beforeend', `<div class="leads"><p>Before.</p><p>Call before you buy anything, and ask:</p>${list}</div>`), list);
    expect(await parted(page, '.leads', `.copy > p:nth-of-type(2), .copy ${first}`)).toEqual([]);
  });

  test('a step that is longer than a sheet keeps its number and “Do this first” with its first words', async () => {
    const page = await open('topic.html');
    await page.$eval('.first ~ .receipt', (source) => source.insertAdjacentHTML('beforebegin', '<p>More to read</p>'.repeat(30)));
    expect(await parted(page, '.route > li:has(.first)', '.copy > .stop, .copy .first, .copy h3, .copy .org')).toEqual([]);
  });

  test.each(['receipt', 'small soft from'])('a long line of sources (%s) is not cut in two', async (look) => {
    const page = await open('topic.html');
    await page.$eval('main', (main, { look, links }) => main.insertAdjacentHTML('beforeend', `<div class="said"><p>What the town says.</p><p class="${look}"><span>${links}Checked Dec 23</span></p></div>`), { look, links: '<a href="#">The town’s list of other agencies</a>, '.repeat(12) });
    expect(await parted(page, '.said', '.copy > :last-child')).toEqual([]);
  });

  test('the list of days off stands on one sheet, wherever that sheet ends', async () => {
    const page = await open('place.html');
    const row = '<li><button type="button"><b>Winter break</b><span class="num">Dec 21 to Jan 1</span></button></li>';
    await page.$eval('main', (main, rows) => main.insertAdjacentHTML('beforeend', `<ul class="offs">${rows}</ul>`), row.repeat(6));
    expect(await parted(page, '.offs', '.copy')).toEqual([]);
  });

  test('two offices side by side each stand on one sheet, wherever that sheet ends', async () => {
    expect(await parted(await open('list.html'), '.calls', ['.copy > li:first-child', '.copy > li:last-child'])).toEqual([]);
  });

  test.each(['h2', 'h3', 'h4'])('an %s stays with the words after it', async (title) => {
    const page = await open('topic.html');
    await page.$eval('main', (main, title) => main.insertAdjacentHTML('beforeend', `<div class="pair"><${title}>A title</${title}><p>Its words</p></div>`), title);
    expect(await parted(page, '.pair', '.copy > *')).toEqual([]);
  });

  /** The prices in `topic.html`, made like those in the guides: some have a source of their own, before the total and at the end. */
  const guidePrices = async () => {
    const page = await open('topic.html');
    await page.$eval('.answers:has(> .total)', (list) => {
      const fees = list.children[1]!, source = list.nextElementSibling!;
      fees.querySelector('.more')!.append(source.cloneNode(true));
      list.append(fees.cloneNode(true));
      list.lastElementChild!.querySelector('.more')!.insertAdjacentHTML('afterbegin', '<p>Both at once.</p><p>The town doesn’t say so.</p>');
    });
    return page;
  };
  const priceList = 'section:has(.total)', source = '.copy .answers + .receipt';

  test.each([
    ['topic.html', { scale: 1.5 }],
    ['a guide', {}],
    ['a guide', { scale: 1.5 }],
    ['a guide', { taller: '.answers > li:nth-child(2)' }],
  ])('prices stay with their total, and with the source they share: %s, %j', async (name, how) => {
    const parts = name === 'topic.html' ? `.copy .answers > li, ${source}` : ['.copy h2, .copy .answers > li:nth-child(-n + 3)', `.copy .answers > li:nth-child(n + 4), ${source}`];
    expect(await parted(name === 'topic.html' ? await open(name) : await guidePrices(), priceList, parts, how)).toEqual([]);
  });

  test('under a list that is longer than a sheet, the source is not left alone', async () => {
    const page = await guidePrices();
    await page.$eval('.answers:has(> .total)', (list) => {   // like the kitchen guide: no total, and two short rows at the end
      list.id = 'many-prices';
      list.querySelector('.total')!.remove();
      list.insertBefore(list.lastElementChild!, list.children[2]!);
      list.insertBefore(list.children[1]!.cloneNode(true), list.children[2]!);
    });
    expect(await parted(page, 'section:has(#many-prices)', `.copy .answers > li:last-child, ${source}`, { scale: 1.5, taller: '.answers > li:nth-child(4)' })).toEqual([]);
  });

  test('a list with a source under it keeps its distance from the words above it', async () => {
    const page = await open('topic.html');
    await page.emulateMedia({ media: 'print' });
    const gap = await page.$eval('.answers:has(> .total)', (list) => {
      list.insertAdjacentHTML('beforebegin', '<p>What the town asks</p>');
      return list.firstElementChild!.getBoundingClientRect().top - list.previousElementSibling!.getBoundingClientRect().bottom;
    });
    expect(gap).toBeGreaterThanOrEqual(14);
  });

  test.each([
    ['a name', '<div class="row"><h3 class="need">A row</h3><span class="fact">Yes</span></div>'],
    ['an answer of one line', '<details><summary class="row"><h3 class="need">A row</h3></summary><div class="more"><p>Yes.</p></div></details>'],
    ['an answer with a button that doesn’t print', '<details><summary class="row"><h3 class="need">A row</h3></summary><div class="more"><p>Yes.</p><p class="do"><a class="btn quiet" href="#">Open the form</a></p></div></details>'],
    ['an answer that ends with a doubt, and a line that doesn’t print', '<details><summary class="row"><h3 class="need">A row</h3></summary><div class="more"><div class="unknown"><p>We don’t know.</p></div><p class="no-print">Tap to see more.</p></div></details>'],
  ])('%s doesn’t hold a whole list together', async (_, row) => {
    const page = await open('topic.html');
    await page.$eval('main', (main, rows) => main.insertAdjacentHTML('beforeend', `<ul class="list answers rows">${rows}</ul>`), `<li>${row}</li>`.repeat(8));
    // Only a sheet with less room than one row starts with the first of them
    expect((await parted(page, '.rows', '.copy > li')).length).toBeGreaterThan(30);
  });

  test('the last line of a part stays, also when the space under that part no longer fits', async () => {
    const page = await open('topic.html');
    await page.$eval('main', (main) => main.insertAdjacentHTML('beforeend', '<section class="band ask"><div class="wrap split"><h2>Who to ask</h2><div><p>The permit desk.</p><p class="do"><a class="btn" href="tel:+1"><span>Call them</span></a></p><p class="receipt"><span>Their page</span></p></div></div></section>'));
    expect(await parted(page, '.ask', '.copy')).toEqual([]);
  });

  test.each([
    ['a doubt, then the number', '<div class="unknown"><p>We don’t know.</p></div><p>They can tell.</p><p class="do"><a class="btn" href="tel:+1"><span>Call them</span></a></p><p class="receipt"><span>Their page</span></p>', ['.copy > *']],
    ['the number, then a doubt', '<p>They can tell.</p><p class="do"><a class="btn" href="tel:+1"><span>Call them</span></a></p><div class="unknown"><p>We don’t know.</p></div><p class="receipt"><span>Their page</span></p>', ['.copy > :nth-child(-n + 2)', '.copy > :nth-child(n + 3)']],
    ['a doubt and a button that doesn’t print, then more', '<div class="unknown"><p>We don’t know.</p></div><p class="do"><a class="btn" href="#">Open the list</a></p><p>The office can tell.</p>', ['.copy > *']],
  ])('in a step with %s, no sheet starts with the number or the source, and none ends with the doubt', async (_, words, together) => {
    const page = await open('topic.html', { width: 1280 });
    await page.$eval('.route > li:last-child > div', (step, words) => step.insertAdjacentHTML('beforeend', `<div class="tied">${words}</div>`), words);
    expect(await parted(page, '.tied', together)).toEqual([]);
  });

  test('the end of the page never splits', async () => {
    const page = await open('place.html', { width: 1280 });
    expect(await parted(page, '.foot', '.copy', { scale: 1.25 })).toEqual([]);
  });

  const more = '<p>More to read</p>', ask = '<h2>Who to ask</h2><p>The office.</p>';
  test.each([
    ['the part before it', `<section class="band"><div class="wrap">${more.repeat(8)}</div></section><section class="band last"><div class="wrap">${ask}</div></section>`],
    ['the last group of a part longer than a sheet', `<section class="band"><div class="wrap"><div class="area">${more.repeat(40)}</div><div class="area last">${ask}</div></div></section>`],
  ])('the end of the page takes %s along, so it has no sheet of its own', async (_, main) => {
    const page = await open('place.html', { width: 1280 });
    await page.evaluate((main) => {
      const end = document.createElement('div'), foot = document.querySelector('.foot')!;
      end.className = 'end';
      foot.before(end);
      end.innerHTML = `<main>${main}</main>`;
      end.append(foot);
    }, main);
    expect(await parted(page, '.end', '.copy .last, .copy .foot')).toEqual([]);
  });

  test('who serves a home stands on one sheet, and printed larger, its title stays with the first office', async () => {
    expect(await parted(await open('front.html'), '.serves', '.copy')).toEqual([]);
    expect(await parted(await open('front.html'), '.serves', '.copy h2, .copy .lead, .copy li:first-child', { scale: 1.25 })).toEqual([]);
  });

  test('printed from a phone, after scrolling, the row of dates stays above the weeks', async () => {
    const page = await open('front.html');
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
    const [dates, first] = await landed(page, '.weeks .days, .weeks li:first-child');
    expect(dates!.first.sheet).toBe(first!.first.sheet);
    expect(dates!.last.up).toBeGreaterThan(first!.first.up);
  });

  test.each([1, 1.25])('the shaded box stands on one sheet at a scale of %d, wherever that sheet ends', async (scale) => {
    expect(await parted(await open('place.html'), '.call', '.copy', { scale })).toEqual([]);
  });

  test('in a shaded box that is longer than a sheet, the doubt, the office’s number and the source stay with their words', async () => {
    const page = await open('place.html');
    await page.$eval('.call .unknown', (doubt) => doubt.insertAdjacentHTML('afterend', '<p>If it’s late in the day, call the office.</p>'));
    expect(await parted(page, '.call', '.copy > .unknown, .copy > .unknown ~ *', { scale: 1.5, taller: 'h2' })).toEqual([]);
  });

  test.each([[1056, 2], [816, 1]])('groups of rows stand side by side on a sheet turned sideways, and one under the other on one that isn’t (%i wide)', async (width, columns) => {
    const page = await open('lookup.html', { width });
    await page.emulateMedia({ media: 'print' });
    expect(new Set(await page.$$eval('.areas .area', (groups) => groups.map((group) => group.getBoundingClientRect().left))).size).toBe(columns);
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

  test.each(['place.html', 'list.html', 'lookup.html', 'topic.html', 'device.html'])('%s: the poster is whole and stands on no words, also on a sheet turned sideways', async (name) => {
    for (const width of [720, 1056]) {
      const page = await open(name, { width });
      await page.emulateMedia({ media: 'print' });
      const { poster, header, words } = await page.evaluate(() => {
        const box = (part: Element) => part.getBoundingClientRect().toJSON() as DOMRect;
        return { poster: box(document.querySelector('.poster')!), header: box(document.querySelector('header')!), words: [...document.querySelectorAll('.say > *, .under > *')].map(box) };
      });
      expect(poster.bottom).toBeLessThanOrEqual(header.bottom);
      expect(words.filter(({ right, top, bottom }) => right > poster.left && top < poster.bottom && bottom > poster.top)).toEqual([]);
    }
  });

  test.each([['lookup.html', 1], ['topic.html', 2]] as const)('%s: the box for people outside the town takes %i columns, so one short paragraph isn’t cut in two', async (name, count) => {
    const page = await open(name, { width: 720 });
    await page.emulateMedia({ media: 'print' });
    expect(await page.$eval('.elsewhere', (box) => new Set([...box.children].flatMap((part) => [...part.getClientRects()].map(({ left }) => Math.round(left)))).size)).toBe(count);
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
    const useless = await page.$$eval('.btn, .big, .weeks button, .no-print, .crumb, .jumps, .field, .posters, .dock, .list a .act, .list a > .icon', (all) => all.filter((part) => part.checkVisibility() && !/^(tel|sms|mailto):/.test(part.getAttribute('href') ?? '')).map((part) => part.textContent.trim()));
    expect(useless).toEqual([]);
  });

  test('a short answer stands at the very end of its row, where the screen has the arrow', async () => {
    const page = await open('topic.html', { width: 1280 });
    await page.emulateMedia({ media: 'print' });
    const gaps = await page.$$eval('.answers .row > :is(.fact, .sum)', (ends) => ends.map((end) => Math.round(end.closest('li')!.getBoundingClientRect().right - end.getBoundingClientRect().right)));
    expect(gaps.length).toBeGreaterThan(5);
    expect(gaps.filter((gap) => gap !== 0)).toEqual([]);
  });

  test('a button with a number prints without the frame of a button', async () => {
    const page = await open('topic.html', { width: 1280 });
    await page.emulateMedia({ media: 'print' });
    expect(await page.$$eval('.btn', (all) => all.filter((button) => button.checkVisibility()).map((button) => getComputedStyle(button).borderTopWidth))).toContain('0px');
    expect(await page.$$eval('.btn', (all) => all.filter((button) => button.checkVisibility() && getComputedStyle(button).borderTopWidth !== '0px').length)).toBe(0);
  });

  test.each(pages)('%s prints the words, numbers and times people need in 12 points or more, and only its small print smaller', async (name) => {
    const page = await open(name, { width: 720 });
    await page.$eval('main', (main) => main.insertAdjacentHTML('beforeend', '<div class="month"><p class="d"><span>24</span></p></div>'));
    await page.emulateMedia({ media: 'print' });
    const sizes = await page.$$eval('header *, main *', (all) => {
      // Labels, names of offices, closings, doubts, sources and notes. A link without a number prints its address instead
      const small = '.brand, .first, .fact, .asks, .days, .day, .bells dt, .need small, .org + .soft, .state, .unknown, .receipt, .from, .under, .small, .reach a[href^="http"]';
      return all.filter((part) => part.checkVisibility() && [...part.childNodes].some((node) => node instanceof Text && node.nodeValue!.trim()))
        .filter((part) => !part.closest(small)).map((part) => ({ says: part.textContent.trim().slice(0, 40), size: parseFloat(getComputedStyle(part).fontSize) }));
    });
    expect(sizes.length).toBeGreaterThan(5);
    expect(sizes.filter(({ size }) => size < 16)).toEqual([]);
  });

  test.each([720, 576])('an office without a number prints its web address, inside its own column, at %i', async (width) => {
    const page = await open('list.html', { width });
    const link = await page.$('.calls .reach a[href^="http"]');
    expect(await link!.textContent()).toBe('Look it up');
    await page.emulateMedia({ media: 'print' });
    const address = 'https://www.example.org/Departments/Facilities/Find-Your-School/index.html';
    expect(await link!.evaluate((link, address) => {
      link.setAttribute('href', address);
      const words = document.createRange(), office = link.closest('li')!.getBoundingClientRect();
      words.selectNodeContents(link);
      const { left, right } = link.getBoundingClientRect();
      return { words: words.getBoundingClientRect().width, prints: getComputedStyle(link, '::after').content, inside: left >= office.left && right <= office.right && link.scrollWidth <= link.clientWidth };
    }, address)).toEqual({ words: 0, prints: `"${address}"`, inside: true });
  });

  test('the folded list of sources prints only when nothing else says where the words are from', async () => {
    const page = await open('front.html');
    await page.emulateMedia({ media: 'print' });
    const prints = () => page.$eval('main .sources:not(.keep) summary', (line) => line.checkVisibility());
    expect(await prints()).toBe(false);
    await page.$eval('main .sources:not(.keep)', (list) => { (list as HTMLDetailsElement).open = true; });
    expect(await prints()).toBe(true);
    await page.evaluate(() => {
      document.querySelectorAll('.receipt').forEach((source) => source.remove());
      document.querySelector<HTMLDetailsElement>('main .sources:not(.keep)')!.open = false;
    });
    expect(await prints()).toBe(true);
  });
});
