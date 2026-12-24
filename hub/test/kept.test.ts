// A family's own school on the front page, in a browser, and the one file that knows what the site keeps on a device.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium, type Browser, type BrowserContext, type Page } from 'playwright';
import { towns } from '@danville-hub/design/astro/towns.ts';
import { afterAll, beforeAll, expect, inject, onTestFinished, test } from 'vitest';
import { serve } from '../../packages/site-checks/src/serve.ts';

const BASE = '/danville-hub/';
let site: Awaited<ReturnType<typeof serve>>;
let browser: Browser;
beforeAll(async () => {
  site = await serve(inject('built').dir, BASE);
  browser = await chromium.launch();
}, 60_000);
afterAll(async () => {
  await browser?.close();
  site?.close();
});

const ALAMO = 'alamo-elementary';
const STONE = 'stone-valley-middle';
const FRIDAY_AFTERNOON = '2027-02-12T16:00:00-08:00';

/** Someone on a phone at this moment, whose browser already has this in the place for schools. */
async function visitor(moment: string, schools?: string, options: Parameters<Browser['newContext']>[0] = {}): Promise<BrowserContext> {
  const context = await browser.newContext({ viewport: { width: 390, height: 664 }, ...options });
  onTestFinished(() => context.close());
  await context.clock.setFixedTime(new Date(moment));
  if (schools !== undefined) {
    const page = await context.newPage();
    await page.goto(`${site.origin}${BASE}404.html`);
    await page.evaluate((value) => localStorage.setItem('schools', value), schools);
    await page.close();
  }
  return context;
}
async function open(context: BrowserContext, path = ''): Promise<Page> {
  const page = await context.newPage();
  await page.goto(`${site.origin}${BASE}${path}`);
  return page;
}
const line = async (page: Page) => (await page.locator('.kept').allInnerTexts()).join().replace(/\s+/g, ' ').trim();

test('one school, or two in the order they were kept, on the front page of every town', async () => {
  const one = await visitor(FRIDAY_AFTERNOON, JSON.stringify([ALAMO]));
  for (const path of ['', ...Object.keys(towns).map((town) => `${town}/`)]) {
    const page = await open(one, path);
    expect(await line(page), path).toBe('Your school Alamo Elementary');
    expect(await page.locator('#answer + .kept').count(), path).toBe(1);
    await page.close();
  }
  const page = await open(await visitor(FRIDAY_AFTERNOON, JSON.stringify([STONE, ALAMO, STONE])));
  expect(await line(page)).toBe('Your schools Stone Valley Middle Alamo Elementary');
  const link = page.getByRole('link', { name: 'Alamo Elementary: sick days, office, bell times', exact: true });
  await link.click();
  await page.waitForURL(`**/school/${ALAMO}/`);
});

test.each([
  ['a school morning', '2027-01-12T07:00:00-08:00', 'Kid sick?'],
  ['the evening before a school day', '2027-01-10T20:00:00-08:00', 'Kid sick?'],
  ['a day off, with school tomorrow', '2027-01-18T09:00:00-08:00', 'Kid sick?'],
  ['a Friday after school', FRIDAY_AFTERNOON, 'Your school'],
  ['winter break', '2026-12-28T09:00:00-08:00', 'Your school'],
  ['summer', '2027-07-01T09:00:00-07:00', 'Your school'],
  ['a school morning when the big sentence is about the next day off', '2027-02-11T07:00:00-08:00', 'Kid sick?'],
  ['the last school day before a break, after school', '2026-12-18T16:00:00-08:00', 'Your school'],
])('on %s it says if a kid could be missing school', async (_name, moment, words) => {
  const page = await open(await visitor(moment, JSON.stringify([ALAMO])));
  expect(await line(page)).toBe(`${words} Alamo Elementary`);
});

test('it moves on with the day when someone comes back to the page', async () => {
  const context = await visitor(FRIDAY_AFTERNOON, JSON.stringify([ALAMO]));
  const page = await open(context);
  await context.clock.setFixedTime(new Date('2027-02-16T20:00:00-08:00'));
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  expect(await line(page)).toBe('Kid sick? Alamo Elementary');
});

test('the line is there before the page’s own script runs, together with the big sentence', async () => {
  // The day the pages were built, then another one.
  for (const [moment, visible] of [[new Date().toISOString(), true], ['2028-01-12T07:00:00-08:00', false]] as const) {
    const context = await visitor(moment, JSON.stringify([ALAMO]));
    await context.route('**/*.js', () => {}); // it never comes
    const page = await context.newPage();
    await page.goto(`${site.origin}${BASE}`, { waitUntil: 'commit' });
    await page.locator('#towns').waitFor({ state: 'attached' });
    for (const part of ['#answer', '.kept']) expect(await page.locator(part).isVisible(), `${part} ${moment}`).toBe(visible);
    expect(await page.locator('.kept a').count()).toBe(1);
  }
});

test('its first words fit the hour of the day the page was built', async () => {
  for (const [hour, words] of [['07', 'Kid sick?'], ['16', 'Your school']] as const) {
    const context = await visitor(`2027-02-12T${hour}:00:00-08:00`, JSON.stringify([ALAMO]));
    await context.route('**/*.js', () => {}); // it never comes
    // As if it was built that Friday, before a day off.
    await context.route(`${site.origin}${BASE}`, async (route) => {
      const response = await route.fetch();
      const html = (await response.text()).replace(/"built":"[^"]+","soon":\[[^\]]+\]/, '"built":"2027-02-12","soon":[true,false]');
      await route.fulfill({ response, body: html });
    });
    const page = await context.newPage();
    await page.goto(`${site.origin}${BASE}`, { waitUntil: 'commit' });
    await page.locator('.kept a').waitFor({ state: 'attached' });
    expect((await page.locator('.kept').textContent())!.trim(), hour).toMatch(words);
  }
});

test.each(['at once', 'late'])('nothing moves in front of the reader when the font for small words comes %s', async (when) => {
  const context = await visitor(new Date().toISOString(), JSON.stringify([ALAMO, STONE]));
  if (when === 'late')
    await context.route('**/atkinson*.woff2', async (route) => {
      await new Promise((done) => setTimeout(done, 400));
      await route.continue();
    });
  await context.addInitScript(() => {
    Object.assign(window, { moved: [] });
    // Up or down. When the font arrives, words get a little narrower on every page.
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as unknown as { sources: { node: Element | null; previousRect: DOMRect; currentRect: DOMRect }[] }[])
        for (const { node, previousRect, currentRect } of entry.sources)
          if (previousRect.y !== currentRect.y || previousRect.height !== currentRect.height) (window as unknown as { moved: string[] }).moved.push(node?.textContent ?? '');
    }).observe({ type: 'layout-shift', buffered: true });
  });
  const page = await open(context);
  const before = await page.evaluate(() => document.querySelector('.kept')!.outerHTML);
  await page.reload();
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(200);
  expect(await page.evaluate(() => (window as unknown as { moved: string[] }).moved)).toEqual([]);
  expect(await page.evaluate(() => document.querySelector('.kept')!.outerHTML)).toBe(before);
});

test('after going back, a school kept or forgotten in between is right', async () => {
  const page = await open(await visitor(FRIDAY_AFTERNOON, JSON.stringify([ALAMO])));
  for (const [schools, words] of [[[ALAMO, STONE], 'Your schools Alamo Elementary Stone Valley Middle'], [[], '']] as const) {
    await page.goto(`${site.origin}${BASE}school/all/`);
    await page.evaluate((value) => localStorage.setItem('schools', value), JSON.stringify(schools));
    await page.goBack();
    await page.waitForURL(`${site.origin}${BASE}`);
    expect(await line(page)).toBe(words);
    // The same page, as a browser hands it back from memory.
    await page.evaluate(() => localStorage.setItem('schools', '["alamo-elementary"]'));
    await page.evaluate(() => dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
    expect(await line(page)).toBe('Your school Alamo Elementary');
    await page.evaluate((value) => localStorage.setItem('schools', value), JSON.stringify(schools));
  }
});

test('without a kept school there is no line, and what is broken or unknown is skipped', async () => {
  for (const schools of [undefined, '', '[]', 'alamo-elementary', '{"0":"alamo-elementary"}', 'null', '["no-such-school","constructor","<b>"]', '[[1],2,null]']) {
    const page = await open(await visitor(FRIDAY_AFTERNOON, schools));
    expect(await page.locator('.kept').count(), schools).toBe(0);
    expect((await page.innerText('#answer')).length).toBeGreaterThan(20);
    expect(await page.locator('.posters').getByText('Find your school').isVisible()).toBe(true);
  }
  const page = await open(await visitor(FRIDAY_AFTERNOON, `["no-such-school",7,"${ALAMO}"]`));
  expect(await line(page)).toBe('Your school Alamo Elementary');
  expect(await page.locator('.posters').getByText('Find your school').isVisible()).toBe(true);
});

test('a browser that refuses to keep anything still shows the page', async () => {
  const context = await visitor(FRIDAY_AFTERNOON);
  await context.addInitScript(() => Object.defineProperty(window, 'localStorage', { get: () => { throw new DOMException('no', 'SecurityError'); } }));
  const page = await open(context);
  const errors: string[] = [];
  page.on('pageerror', ({ message }) => errors.push(message));
  await page.reload();
  expect(await page.locator('.kept').count()).toBe(0);
  await page.getByRole('button', { name: 'Fri', exact: true }).click();
  expect(await page.innerText('#picked')).toContain('Garbage:');
  expect(errors).toEqual([]);
});

test('it doesn’t print, and nothing about it goes over the network', async () => {
  const context = await visitor(FRIDAY_AFTERNOON, JSON.stringify([ALAMO]));
  const asked: string[] = [];
  context.on('request', (request) => asked.push(`${request.url()} ${request.postData() ?? ''}`));
  const page = await open(context);
  expect(await page.locator('.kept').isVisible()).toBe(true);
  await page.emulateMedia({ media: 'print' });
  expect(await page.locator('.kept').isVisible()).toBe(false);
  expect(asked.length).toBeGreaterThan(1);
  expect(asked.filter((url) => url.includes('alamo') || !url.startsWith(site.origin))).toEqual([]);
});

test('three long names fit on a phone, also with text at 200%, and are easy to tap', async () => {
  for (const width of [390, 320]) {
    const context = await visitor(FRIDAY_AFTERNOON, JSON.stringify(['bollinger-canyon-elementary', STONE, 'dougherty-valley-high']), { viewport: { width, height: 664 } });
    for (const size of ['100%', '200%']) {
      const page = await open(context);
      await page.evaluate((fontSize) => Object.assign(document.documentElement.style, { fontSize }), size);
      expect(await page.locator('.kept a').count()).toBe(3);
      for (const chip of await page.locator('.kept a').all()) {
        const box = (await chip.boundingBox())!;
        expect(box.x, size).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width, size).toBeLessThanOrEqual(width);
        expect(box.height, size).toBeGreaterThanOrEqual(44);
      }
      await page.close();
    }
  }
});

test('only one file touches what the device keeps', () => {
  const folder = join(import.meta.dirname, '../src');
  const files = readdirSync(folder, { recursive: true, encoding: 'utf8' }).filter((name) => /\.(ts|astro)$/.test(name));
  const touching = files.filter((name) => /localStorage|sessionStorage|indexedDB|document\.cookie|cookieStore|\bcaches\b/.test(readFileSync(join(folder, name), 'utf8')));
  expect(touching).toEqual([join('kept', 'device.ts')]);
});
