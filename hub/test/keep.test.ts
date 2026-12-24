// The row on a school's page that keeps the school on the reader's own device, in a browser.
import { chromium, type Browser, type BrowserContext, type BrowserContextOptions, type Page } from 'playwright';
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

const ALAMO = 'school/alamo-elementary/';
const STONE = 'school/stone-valley-middle/';

/** A phone, unless `options` say otherwise. What is different about Safari is added to the browser we test in. */
async function reader({ like, ...options }: BrowserContextOptions & { like?: 'iPhone' | 'Mac Safari' | 'Home Screen' | 'refuses' } = {}): Promise<BrowserContext> {
  const context = await browser.newContext({ viewport: { width: 390, height: 664 }, reducedMotion: 'reduce', ...options });
  onTestFinished(() => context.close());
  await context.addInitScript((like) => {
    if (like === 'refuses') Object.defineProperty(window, 'localStorage', { get: () => { throw new DOMException('no', 'SecurityError'); } });
    if (like === 'iPhone' || like === 'Mac Safari' || like === 'Home Screen') Object.assign(window, { GestureEvent: class {} });
    if (like) Object.defineProperty(navigator, 'maxTouchPoints', { get: () => (like === 'Mac Safari' ? 0 : 5) });
    if (like === 'Home Screen') Object.assign(navigator, { standalone: true });
  }, like);
  return context;
}
async function open(context: BrowserContext, path = ALAMO): Promise<Page> {
  const page = await context.newPage();
  await page.goto(`${site.origin}${BASE}${path}`);
  return page;
}
const kept = (page: Page) => page.evaluate(() => localStorage.getItem('schools'));
const title = (page: Page) => page.innerText('#keep summary');
/** Everything the open row says, and what people can tap in it. */
const inside = async (page: Page) => (await page.innerText('#keep > div')).replace(/\s+/g, ' ').trim();
const focused = (page: Page) => page.evaluate(() => (document.activeElement as HTMLElement).innerText);
const put = (page: Page) => page.getByRole('button', { name: 'Put it on your front page: Alamo Elementary' });
const remove = (page: Page) => page.getByRole('button', { name: 'Remove Alamo Elementary' });
/** The text size people set in their browser, in percent. */
async function enlarge(page: Page, text: number) {
  const devtools = await page.context().newCDPSession(page);
  await devtools.send('Page.enable');
  await devtools.send('Page.setFontSizes', { fontSizes: { standard: (16 * text) / 100 } });
}
const wait = (page: Page) => page.waitForTimeout(550);

const OTHER = 'Your school shows at the top of this site, but only to people who use this browser on this device.';
test('people keep a school, see it on the front page, and take it away again', async () => {
  const page = await open(await reader());
  expect(await title(page)).toBe('Your school? Keep it one tap away');
  expect(await page.locator('#keep summary > .icon.full').count()).toBe(0);
  await page.click('#keep summary');
  expect(await inside(page)).toBe(`Put it on your front page ${OTHER}`);

  await put(page).click();
  expect(await kept(page)).toBe('["alamo-elementary"]');
  expect(await title(page)).toBe('On your front page');
  expect(await focused(page)).toBe('On your front page');
  expect(await page.locator('#keep summary > .icon.full').count()).toBe(1);
  expect(await inside(page)).toBe(`See your front page ${OTHER} Remove`);

  await wait(page);
  await page.getByRole('link', { name: 'See your front page' }).click();
  await page.waitForURL(`${site.origin}${BASE}`);
  await page.locator('.kept').getByText('Alamo Elementary').click();
  await page.waitForURL(`**/${ALAMO}`);
  expect(await title(page)).toBe('On your front page');

  await page.click('#keep summary');
  await remove(page).click();
  expect(await kept(page)).toBeNull();
  expect(await focused(page)).toBe('Your school? Keep it one tap away');
  expect(await put(page).isVisible()).toBe(true);
});

test('the page of a second school says “too”, and going back shows what is true now', async () => {
  const context = await reader();
  const page = await open(context);
  await page.click('#keep summary');
  await put(page).click();
  const other = await open(context, STONE);
  expect(await title(other)).toBe('Your school too? Keep it one tap away');
  await other.click('#keep summary');
  await other.getByRole('button', { name: /^Put it/ }).click();
  expect(await kept(other)).toBe('["alamo-elementary","stone-valley-middle"]');

  await other.evaluate(() => localStorage.clear());
  await other.evaluate(() => dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
  expect(await title(other)).toBe('Your school? Keep it one tap away');
  await expect.poll(() => title(page)).toBe('Your school? Keep it one tap away'); // the other tab
});

test('a second tap within half a second does nothing', async () => {
  const page = await open(await reader());
  await page.click('#keep summary');
  await page.evaluate(() => {
    const tap = (part: string) => document.querySelector<HTMLElement>(`#keep ${part}`)!.click();
    tap('button[data-kept="no"]');
    tap('a[data-kept="yes"]');
    tap('button[data-kept="yes"]');
    tap('summary');
  });
  await page.waitForTimeout(100);
  expect(page.url()).toBe(`${site.origin}${BASE}${ALAMO}`);
  expect(await kept(page)).toBe('["alamo-elementary"]');
  expect(await page.locator('#keep').getAttribute('open')).not.toBeNull();
  await wait(page);
  await remove(page).click();
  expect(await kept(page)).toBeNull();
});

const WHO = 'Your school shows at the top, but only to people who use this browser on this device. The browser may forget it after a week without a';
test.each([
  ['iPhone', 'For an icon that stays, find Share in your browser, then tap Add to Home Screen. It opens this page.', 'tap on this site.'],
  ['Mac Safari', 'For a shortcut that stays, bookmark this page.', 'click on this site.'],
] as const)('on %s, what stays comes first, and the week is there', async (like, stays, week) => {
  const page = await open(await reader({ like }));
  await page.click('#keep summary');
  expect(await inside(page)).toBe(`${stays} Or on this site: Put it on your front page ${WHO} ${week}`);
  await put(page).click();
  expect(await inside(page)).toBe(`${stays} On this site: See your front page ${WHO} ${week} Remove`);
});

test('when the browser won’t keep the school after all, the row says so, and people can try again', async () => {
  const page = await open(await reader());
  await page.click('#keep summary');
  // Full, but not closed: the row is there, and only the school doesn't fit.
  await page.evaluate(() => {
    const store = Storage.prototype.setItem;
    Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); };
    Object.assign(window, { makeRoom: () => (Storage.prototype.setItem = store) });
  });
  await put(page).click();
  expect(await inside(page)).toBe('Put it on your front page This browser didn’t let us keep it.');
  expect(await title(page)).toBe('Your school? Keep it one tap away');
  await page.evaluate('makeRoom()');
  await put(page).click();
  expect(await kept(page)).toBe('["alamo-elementary"]');
  expect(await inside(page)).toBe(`See your front page ${OTHER} Remove`);
});

test('in large text too, the words of a refused save are on the screen, above the bar', async () => {
  for (const [width, height] of [[320, 568], [390, 664]] as const) {
    const context = await reader({ like: 'iPhone', viewport: { width, height } });
    const page = await open(context);
    await enlarge(page, 200);
    await page.click('#keep summary');
    await page.evaluate(() => (Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); }));
    await put(page).click();
    await page.waitForTimeout(100);
    const words = (await page.locator('[data-refused]').boundingBox())!;
    expect(words.y, `${width} wide`).toBeGreaterThanOrEqual(0);
    expect(words.y + words.height, `${width} wide`).toBeLessThanOrEqual((await page.locator('.dock').boundingBox())!.y);
  }
});

test('a kept school that we don’t know doesn’t count as one', async () => {
  const context = await reader();
  await context.addInitScript(() => localStorage.setItem('schools', '["no-such-school"]'));
  expect(await title(await open(context))).toBe('Your school? Keep it one tap away');
});

test('the row starts hidden, for a browser too old for its script', async () => {
  const html = await (await fetch(`${site.origin}${BASE}${ALAMO}`)).text();
  expect(html).toMatch(/<details[^>]* id="keep"[^>]* hidden/);
});

test('there is no row where it would be of no use', async () => {
  for (const [name, options] of [['no scripts', { javaScriptEnabled: false }], ['nothing is kept', { like: 'refuses' }], ['from an icon', { like: 'Home Screen' }]] as const) {
    const page = await open(await reader(options));
    expect(await page.locator('#keep').count(), name).toBe(1);
    expect(await page.locator('#keep').isVisible(), name).toBe(false);
  }
});

test('the row is right before the page’s own script runs', async () => {
  const context = await reader();
  const page = await open(context);
  await page.evaluate(() => localStorage.setItem('schools', '["alamo-elementary"]'));
  await context.route('**/*.js', (route) => route.abort());
  await page.reload();
  expect(await title(page)).toBe('On your front page');
});

test('all of the open row stands above the bar, or its title at the top when it is too tall', async () => {
  for (const [text, width] of [[100, 390], [200, 390], [200, 320]] as const) {
    const page = await open(await reader({ like: 'iPhone', viewport: { width, height: 664 } }));
    await enlarge(page, text);
    const where = () => page.evaluate(() => {
      const row = document.getElementById('keep')!.getBoundingClientRect();
      const parts = [...document.querySelectorAll<HTMLElement>('#keep :is(summary, button, a)')].filter((part) => part.offsetHeight > 0);
      return {
        top: row.top,
        bottom: row.bottom,
        bar: document.querySelector('.dock')!.getBoundingClientRect().top,
        sideways: document.documentElement.scrollWidth - innerWidth,
        low: parts.filter((part) => part.offsetHeight < 44).length,
      };
    });
    const check = async (when: string) => {
      const { top, bottom, bar, sideways, low } = await where();
      const name = `${when}, ${width} wide, text at ${text}%`;
      expect(top, name).toBeGreaterThanOrEqual(0);
      if (text === 100) expect(bottom, name).toBeLessThanOrEqual(bar);
      else expect(bottom <= bar || top < 40, name).toBe(true);
      expect(sideways, name).toBeLessThanOrEqual(0);
      expect(low, name).toBe(0);
    };
    await page.click('#keep summary');
    await page.waitForTimeout(100);
    await check('open');
    await put(page).click();
    await page.waitForTimeout(100);
    await check('kept');
  }
});

test('it doesn’t print, and nothing about it goes over the network', async () => {
  const context = await reader();
  const page = await open(context);
  await page.click('#keep summary');
  const asked: string[] = [];
  context.on('request', (request) => asked.push(request.url()));
  await put(page).click();
  await wait(page);
  await remove(page).click();
  await page.waitForTimeout(100);
  expect(asked).toEqual([]);
  await page.emulateMedia({ media: 'print' });
  expect(await page.locator('#keep').isVisible()).toBe(false);
});
