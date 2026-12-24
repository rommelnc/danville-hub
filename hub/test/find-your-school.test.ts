// From the school year page to one school's page, in a browser, on a phone.
import { chromium, type Browser, type BrowserContextOptions, type Page } from 'playwright';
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

async function visit(path: string, options: BrowserContextOptions & { on?: string } = {}): Promise<Page> {
  const { on, ...rest } = options;
  const page = await browser.newPage({ viewport: { width: 390, height: 664 }, hasTouch: true, ...rest });
  onTestFinished(() => page.close());
  if (on) await page.clock.setFixedTime(new Date(`${on}T12:00:00-08:00`));
  await page.goto(`${site.origin}${BASE}${path}`);
  return page;
}
const listed = (page: Page) => page.locator('li[data-name]:visible .need').allInnerTexts();

// An ordinary day, a break, and the two longest answers.
for (const on of ['2027-01-05', '2026-12-24', '2027-03-17', '2027-06-03'])
  for (const viewport of [{ width: 390, height: 664 }, { width: 360, height: 640 }])
    test(`on ${on} the school year page offers "Find your school" before the first scroll, ${viewport.width} wide`, async () => {
      const page = await visit('school/', { on, viewport });
      const link = page.getByRole('link', { name: 'Find your school' }).first();
      const { y, height } = (await link.boundingBox())!;
      const bar = (await page.locator('.dock').boundingBox())!;
      expect(y + height).toBeLessThan(bar.y);
      await link.click();
      expect(await page.innerText('h1')).toBe('Find your school.');
    });

test('typing narrows the list in the half of the screen above the keyboard, and Enter keeps it', async () => {
  const page = await visit('school/all/');
  expect(await listed(page)).toHaveLength(36);
  await page.getByRole('searchbox').click();
  await page.keyboard.type('danville mid');
  expect(await listed(page)).toEqual(['Charlotte Wood', 'Diablo Vista', 'Los Cerros']);
  expect(await page.locator('[data-group] h2:visible').allInnerTexts()).toEqual(['Middle schools']);
  expect(await page.getByRole('status').innerText()).toBe('3 schools');
  const { y, height } = (await page.locator('li[data-name]:visible').first().boundingBox())!;
  expect(y + height).toBeLessThan(664 / 2);
  const title = (await page.locator('#answer').boundingBox())!;
  expect(title.y + title.height).toBeLessThan(-2); // no cut line of it above the box, nor the tail of its last letter
  await page.keyboard.press('Enter');
  expect(await page.getByRole('searchbox').evaluate((box) => box === document.activeElement)).toBe(false);
  expect(await listed(page)).toHaveLength(3);
  await page.locator('li[data-name]:visible a').first().click();
  await page.waitForURL('**/school/charlotte-wood-middle/');
});

test('a name we don’t have says what the list covers and where to look up an address', async () => {
  const page = await visit('school/all/');
  await page.getByRole('searchbox').fill('lincoln');
  expect(await listed(page)).toEqual([]);
  expect(await page.getByRole('status').innerText()).toBe('No school fits. You can look up your address.');
  const none = page.locator('#none');
  expect(await none.innerText()).toContain('This list has the district’s 36 public schools.');
  expect(await none.getByRole('link', { name: 'Look up your address' }).isVisible()).toBe(true);
  await page.getByRole('searchbox').fill('');
  expect(await listed(page)).toHaveLength(36);
  expect(await none.isVisible()).toBe(false);
});

for (const [device, viewport, keyboard] of [
  ['phone', { width: 844, height: 390 }, 390],
  ['tablet', { width: 1180, height: 745 }, 745 / 2],
] as const)
  test(`on a ${device} held sideways, the first school’s name shows`, async () => {
    const page = await visit('school/all/', { viewport });
    await page.getByRole('searchbox').click();
    await page.keyboard.type('danville mid');
    const { y, height } = (await page.locator('li[data-name]:visible .need').first().boundingBox())!;
    expect(y + height).toBeLessThan(keyboard);
  });

test('with a keyboard on a desk, Enter leaves you in the box', async () => {
  const page = await visit('school/all/', { hasTouch: false });
  await page.getByRole('searchbox').fill('mid');
  await page.keyboard.press('Enter');
  expect(await page.getByRole('searchbox').evaluate((box) => box === document.activeElement)).toBe(true);
});

test('a link to a group brings back the whole list', async () => {
  const page = await visit('school/all/');
  await page.getByRole('searchbox').fill('lincoln');
  await page.getByRole('link', { name: 'Middle', exact: true }).click();
  expect(await listed(page)).toHaveLength(36);
});

test('the note about extra short days leads to the list', async () => {
  const page = await visit('school/');
  await page.locator('.unknown').getByRole('link', { name: 'Find your school' }).click();
  await page.waitForURL('**/school/all/');
});

test('with scripts off, the whole list is there and there is no box to type in', async () => {
  const page = await visit('school/all/', { javaScriptEnabled: false });
  expect(await listed(page)).toHaveLength(36);
  expect(await page.locator('#find').isVisible()).toBe(false);
});
