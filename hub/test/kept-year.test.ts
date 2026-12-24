// A family's own school on the school calendar, in a browser.
import { chromium, type Browser, type BrowserContext, type Page } from 'playwright';
import { afterAll, beforeAll, expect, inject, onTestFinished, test } from 'vitest';
import { serve } from '../../packages/site-checks/src/serve.ts';

const BASE = '/danville-hub/';
let site: Awaited<ReturnType<typeof serve>>;
let conferences: typeof site;
let browser: Browser;
beforeAll(async () => {
  site = await serve(inject('built').dir, BASE);
  conferences = await serve(inject('builtOnConferences'), BASE);
  browser = await chromium.launch();
}, 60_000);
afterAll(async () => {
  await browser?.close();
  site?.close();
  conferences?.close();
});

const ALAMO = 'alamo-elementary';
const STONE = 'stone-valley-middle';
const HIGH = 'san-ramon-valley-high';
const SCHOOL_MORNING = '2027-01-12T07:00:00-08:00';
const FRIDAY_AFTERNOON = '2027-02-12T16:00:00-08:00';

/** Someone on a phone at this moment, who kept these schools. `from` is the hub of another day. */
async function family(moment: string, schools: string[], from = site): Promise<BrowserContext> {
  const context = await browser.newContext({ viewport: { width: 390, height: 664 } });
  onTestFinished(() => context.close());
  await context.clock.setFixedTime(new Date(moment));
  const page = await context.newPage();
  await page.goto(`${from.origin}${BASE}404.html`);
  await page.evaluate((value) => localStorage.setItem('schools', value), JSON.stringify(schools));
  await page.close();
  return context;
}
async function open(context: BrowserContext, search = ''): Promise<Page> {
  const page = await context.newPage();
  await page.goto(`${site.origin}${BASE}school/${search}`);
  return page;
}
const line = async (page: Page) => (await page.locator('.kept').allInnerTexts()).join().replace(/\s+/g, ' ').trim();
const grades = (page: Page) => page.locator('[name="level"]:checked').getAttribute('value');
const box = (page: Page) => page.locator('#find');

test('the kept school stands under the answer, in place of “Find your school”, and the day and the grades stay above the bar', async () => {
  // An ordinary day, a break and a short day. On the three days of conferences the answer is so long that no line fits, with or without a school.
  for (const [moment, words] of [[SCHOOL_MORNING, 'Kid sick?'], ['2027-02-15T07:00:00-08:00', 'Your school'], ['2027-06-03T07:00:00-07:00', 'Kid sick?']] as const) {
    const page = await open(await family(moment, [ALAMO]));
    expect(await line(page)).toBe(`${words} Alamo Elementary Another school`);
    expect(await page.locator('#answer + .kept').count()).toBe(1);
    expect(await box(page).isVisible()).toBe(false);
    const { y, height } = (await page.locator('#pick').boundingBox())!;
    expect(y + height, moment).toBeLessThanOrEqual((await page.locator('.dock').boundingBox())!.y);
    await page.close();
  }
  const page = await open(await family(SCHOOL_MORNING, [ALAMO]));
  await page.getByRole('link', { name: 'Another school' }).click();
  await page.waitForURL('**/school/all/');
  await page.goBack();
  await page.locator('.kept').getByText('Alamo Elementary').click();
  await page.waitForURL(`**/school/${ALAMO}/`);
});

test('without a kept school the page is as it was', async () => {
  const page = await open(await family(SCHOOL_MORNING, ['no-such-school']));
  expect(await page.locator('.kept').count()).toBe(0);
  expect(await box(page).isVisible()).toBe(true);
  expect(await grades(page)).toBe('tk8');
});

test('the words follow today, not the day someone picks', async () => {
  const page = await open(await family(FRIDAY_AFTERNOON, [ALAMO, STONE]), '?day=2027-01-12');
  expect(await line(page)).toBe('Your schools Alamo Elementary Stone Valley Middle Another school');
  await page.click('[data-move="1"]');
  expect(await line(page)).toMatch(/^Your schools/);
  expect(await page.locator('.kept').isVisible()).toBe(true);
});

test('a family with only high schools starts with their days, and a link that names the grades wins', async () => {
  const high = await family(SCHOOL_MORNING, [HIGH]);
  const page = await open(high);
  expect(await grades(page)).toBe('high');
  expect(await page.innerText('#note')).not.toBe(await (await open(await family(SCHOOL_MORNING, [ALAMO]))).innerText('#note'));
  expect(await grades(await open(high, '?grades=tk8'))).toBe('tk8');
  expect(await grades(await open(await family(SCHOOL_MORNING, [HIGH, STONE])))).toBe('tk8');
  expect(await grades(await open(await family(SCHOOL_MORNING, [STONE]), '?grades=high'))).toBe('high');

  // Someone who picks the other grades still has them after going to another page and back.
  await page.locator('label', { hasText: 'TK to 8th grade' }).click();
  expect(new URL(page.url()).search).toBe('?grades=tk8');
  await page.reload();
  expect(await grades(page)).toBe('tk8');
});

test('on the day of the build, the line, the grades and their sentence are there before the page’s own scripts run, and nothing moves after', async () => {
  // Before 3 p.m. and after, and with an address that says more. That day the sentence for TK to 8th grade is longer than the one for high school.
  const [before, after] = ['2027-03-17T07:00:00-07:00', '2027-03-17T16:00:00-07:00'];
  for (const [moment, search, level] of [[before, ''], [after, ''], [before, '?from=x'], [before, '?grades=high', 'high'], [before, '?grades=tk8', 'tk8']] as const) {
    const sentences = [];
    for (const school of [HIGH, ALAMO]) {
      const context = await family(moment, [school], conferences);
      const early = await context.newPage();
      await early.route('**/*.js', () => {}); // they never come
      await early.goto(`${conferences.origin}${BASE}school/${search}`, { waitUntil: 'commit' });
      await early.locator('footer').waitFor({ state: 'attached' });
      const page = await context.newPage();
      await page.goto(`${conferences.origin}${BASE}school/${search}`);
      const look = async (page: Page) => {
        await page.evaluate(() => document.fonts.ready);
        return {
          sentence: await page.locator('#answer').innerText(), // empty while it is hidden
          line: await line(page),
          box: await box(page).isVisible(),
          grades: await grades(page),
          tops: await page.evaluate(() => ['.kept', '#pick'].map((part) => Math.round(document.querySelector(part)!.getBoundingClientRect().top))),
        };
      };
      const seen = await look(early);
      expect(seen, `${school}, ${moment}, ${search}`).toEqual(await look(page));
      expect(seen).toMatchObject({ grades: level ?? (school === HIGH ? 'high' : 'tk8'), box: false });
      expect(seen.sentence).toContain(moment.includes('T07') ? 'today' : 'tomorrow');
      sentences.push(seen);
    }
    if (!level) expect(sentences[0]!.tops).not.toEqual(sentences[1]!.tops);
  }
});

test('a page built on another day hides its sentence and the line until the page’s own script comes', async () => {
  const page = await (await family('2027-03-18T07:00:00-07:00', [HIGH], conferences)).newPage();
  await page.route('**/*.js', () => {});
  await page.goto(`${conferences.origin}${BASE}school/`, { waitUntil: 'commit' });
  await page.locator('#pick').waitFor({ state: 'attached' });
  for (const part of ['#answer', '.kept']) expect(await page.locator(part).isVisible(), part).toBe(false);
});

test('after going back, a school kept or forgotten in between is right', async () => {
  const page = await open(await family(SCHOOL_MORNING, []));
  expect(await box(page).isVisible()).toBe(true);
  // The same page, as a browser hands it back from memory.
  const back = (schools: string[]) => page.evaluate((value) => {
    localStorage.setItem('schools', value);
    dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
  }, JSON.stringify(schools));
  await back([ALAMO]);
  expect(await line(page)).toBe('Kid sick? Alamo Elementary Another school');
  expect(await box(page).isVisible()).toBe(false);
  await back([]);
  expect(await page.locator('.kept').count()).toBe(0);
  expect(await box(page).isVisible()).toBe(true);
});

test('it doesn’t print', async () => {
  const page = await open(await family(SCHOOL_MORNING, [ALAMO]));
  expect(await page.locator('.kept').isVisible()).toBe(true);
  await page.emulateMedia({ media: 'print' });
  expect(await page.locator('.kept').isVisible()).toBe(false);
  expect(await box(page).isVisible()).toBe(false);
});
