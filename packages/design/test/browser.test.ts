// The shared styles on a real screen. The other tests read them as text, so they can't see a rule stop working.
import { readdirSync } from 'node:fs';
import { chromium, type Browser, type Page } from 'playwright';
import { afterAll, beforeAll, describe, expect, onTestFinished, test } from 'vitest';
import { serve } from '../../site-checks/src/serve.ts';

const root = new URL('..', import.meta.url).pathname;
const examples = readdirSync(`${root}examples`).filter((name) => name.endsWith('.html')).map((name) => `examples/${name}`);
const screens = [
  { name: 'a phone', width: 390, height: 664 },
  { name: 'a small window', width: 640, height: 400 },
];

let site: Awaited<ReturnType<typeof serve>>;
let browser: Browser;
beforeAll(async () => {
  site = await serve(root, '/');
  browser = await chromium.launch();
}, 60_000);
afterAll(async () => {
  await browser?.close();
  site?.close();
});

async function visit(path: string, { width, height } = screens[0]!): Promise<Page> {
  const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' });
  onTestFinished(() => page.close());
  await page.goto(`${site.origin}/${path}`);
  await page.waitForSelector('main, #page h1');
  return page;
}

/** What has focus, and what is wrong with where it is. */
const focused = (page: Page) =>
  page.evaluate(() => {
    const at = document.activeElement;
    if (!at || at === document.body) return undefined;
    const dock = document.querySelector('.dock')!;
    const { top, bottom, left, right } = at.getBoundingClientRect();
    const bar = dock.getBoundingClientRect();
    const covered = !dock.contains(at) && bar.height > 0 && bottom > bar.top && top < bar.bottom && right > bar.left && left < bar.right;
    const off = top < 0 || left < 0 || bottom > innerHeight || right > innerWidth;
    const name = `${at.tagName} "${(at.getAttribute('aria-label') ?? at.textContent ?? '').trim().slice(0, 50)}"`;
    return { name, wrong: off ? 'is off the screen' : covered ? 'is behind the bar' : undefined };
  });

describe.each(screens)('with the Tab key, on $name', (screen) => {
  test.each([...examples, 'index.html#today', 'index.html#kitchen'])('%s keeps what has focus in sight', async (path) => {
    const page = await visit(path, screen);
    const wrong: string[] = [];
    let stops = 0;
    for (; stops < 300; stops++) {
      await page.keyboard.press('Tab');
      const now = await focused(page);
      if (!now) break; // past the last one
      if (now.wrong) wrong.push(`${now.name} ${now.wrong}`);
    }
    expect(wrong).toEqual([]);
    expect(stops).toBeGreaterThan(10);
    expect(stops).toBeLessThan(300);
  });
});

test('the search and menu bar comes back when it gets focus while it is hidden', async () => {
  const page = await visit('examples/topic.html');
  const bar = page.locator('.dock');
  const inSight = () => bar.evaluate((dock) => dock.getBoundingClientRect().bottom <= innerHeight);
  await bar.evaluate((dock) => dock.classList.add('down'));
  await expect.poll(inSight).toBe(false);
  for (const name of ['Search or ask', 'Menu']) {
    await bar.getByText(name).focus();
    await expect.poll(inSight, name).toBe(true);
    await page.evaluate(() => (document.activeElement as HTMLElement).blur());
    await expect.poll(inSight, name).toBe(false);
  }
});

test('a finished step folds to its title, and opens again', async () => {
  const page = await visit('index.html#kitchen');
  const step = page.locator('#step-call');
  const height = async () => (await step.boundingBox())!.height;
  const open = await height();
  await step.locator('.stop').click();
  expect(await step.locator('h3').isVisible()).toBe(true);
  expect(await step.locator(':scope > div > :not(h3, .org)').filter({ visible: true }).count()).toBe(0);
  expect(await height()).toBeLessThan(open / 2);
  await step.locator('.stop').click();
  expect(await height()).toBe(open);
});

test('when the search isn’t sure, 911 and 988 come first and stand out', async () => {
  const page = await visit('index.html#today');
  await page.locator('.dock [data-open="search"]').click();
  await page.locator('#search input').fill('zebra parade');
  const box = page.locator('#search .sos.loud');
  await expect.poll(() => box.isVisible()).toBe(true);
  expect(await box.locator('a[href="tel:911"]').isVisible()).toBe(true);
  expect(await box.locator('a[href="tel:988"]').isVisible()).toBe(true);
  // The quiet line steps back, so the numbers stand there once.
  expect(await page.locator('#search .sos').filter({ visible: true }).count()).toBe(1);
  const look = await box.evaluate((element) => {
    const [, color, width] = getComputedStyle(element).boxShadow.match(/^(rgba?\(.*?\)) 0px 0px 0px (\d)px inset$/) ?? [];
    const channels = (text = '') => text.match(/[\d.]+/g)!.map(Number);
    /** The background is the first one with a color, going up from the box. */
    let back: Element = element;
    while (channels(getComputedStyle(back).backgroundColor)[3] === 0) back = back.parentElement!;
    const light = (text?: string) => {
      const [r, g, b] = channels(text).map((value) => (value / 255 <= 0.04045 ? value / 255 / 12.92 : ((value / 255 + 0.055) / 1.055) ** 2.4)) as [number, number, number];
      return 0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05;
    };
    const paper = light(getComputedStyle(back).backgroundColor);
    const ring = color ? light(color) : paper;
    let opacity = 1;
    for (let at: Element | null = element; at; at = at.parentElement) opacity *= Number(getComputedStyle(at).opacity);
    const above = [...element.parentElement!.children].indexOf(element);
    return { width, contrast: Math.max(ring, paper) / Math.min(ring, paper), opacity, above, bottom: element.getBoundingClientRect().bottom <= innerHeight };
  });
  expect(look).toMatchObject({ width: '2', opacity: 1, above: 0, bottom: true });
  expect(look.contrast, 'the ring against the page').toBeGreaterThan(3);
});
