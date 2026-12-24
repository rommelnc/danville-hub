// From the school year page to one school's page, in a browser, on a phone.
import { chromium, type Browser, type Page } from 'playwright';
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

async function visit(path: string, javaScriptEnabled = true): Promise<Page> {
  const page = await browser.newPage({ viewport: { width: 390, height: 664 }, javaScriptEnabled });
  onTestFinished(() => page.close());
  await page.goto(`${site.origin}${BASE}${path}`);
  return page;
}
const listed = (page: Page) => page.locator('li[data-name]:visible .need').allInnerTexts();

test('the school year page offers "Find your school" before the first scroll', async () => {
  const page = await visit('school/');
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
  const none = page.locator('#none');
  expect(await none.innerText()).toContain('This list has the district’s 36 public schools.');
  expect(await none.getByRole('link', { name: 'Look up your address' }).isVisible()).toBe(true);
  await page.getByRole('searchbox').fill('');
  expect(await listed(page)).toHaveLength(36);
  expect(await none.isVisible()).toBe(false);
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
  const page = await visit('school/all/', false);
  expect(await listed(page)).toHaveLength(36);
  expect(await page.locator('#find').isVisible()).toBe(false);
});
