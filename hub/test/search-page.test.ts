// The finished page in a browser: help stays in view, and nothing typed leaves the device.
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build } from 'astro';
import { chromium, type Browser, type Page } from 'playwright';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { serve } from '../../packages/site-checks/src/serve.ts';

const BASE = '/danville-hub/';
const outDir = mkdtempSync(join(tmpdir(), 'hub-search-'));
let site: Awaited<ReturnType<typeof serve>>;
let browser: Browser;
let page: Page;
const sent: string[] = [];

beforeAll(async () => {
  await build({ root: join(import.meta.dirname, '..'), outDir, logLevel: 'error' });
  site = await serve(outDir, BASE);
  browser = await chromium.launch();
  // A small phone with its keyboard up.
  page = await browser.newPage({ viewport: { width: 360, height: 400 } });
  await page.goto(`${site.origin}${BASE}search/`, { waitUntil: 'networkidle' });
  page.on('request', (request) => sent.push(request.url()));
}, 60_000);
afterAll(async () => {
  await browser?.close();
  site?.close();
  rmSync(outDir, { recursive: true });
});

test('911 and 988 stay in view above a phone’s keyboard, whatever is typed', async () => {
  for (const words of ['', 'trash', 'asdfgh', 'jan 15', 'me duele mucho', 'gas smell', 'i want to die', 'san ramon']) {
    await page.fill('#q', words);
    for (const number of ['911', '988']) {
      const box = await page.locator(`#sos a[href="tel:${number}"]`).boundingBox();
      expect(box && box.y >= 0 && box.y + box.height <= 400, `${number} for "${words}"`).toBe(true);
    }
  }
});

test('the first words of a danger card fit above the keyboard too', async () => {
  for (const words of ['gas smell', 'i want to die', 'no respira']) {
    await page.fill('#q', words);
    const box = await page.locator('#hits [role=alert] strong').boundingBox();
    expect(box && box.y + box.height <= 400, words).toBe(true);
  }
});

test('a danger card stays put while the rest of the words come, and the menu leaves its buttons free', async () => {
  await page.fill('#q', 'fire dep');
  const card = await page.locator('#hits [role=alert]').elementHandle();
  await page.fill('#q', 'fire department phone number');
  expect(await card!.evaluate((node) => node.isConnected)).toBe(true);
  expect(await page.locator('#hits [role=alert]').count()).toBe(1);
  expect(await page.innerText('#hits')).toContain('Fire district');
  expect(await page.locator('.dock').isVisible()).toBe(false);
  await page.fill('#q', 'trash');
  expect(await page.locator('#hits [role=alert]').count()).toBe(0);
});

test('the menu makes room for 988, and a "no" waits until the typing stops', async () => {
  await page.fill('#q', 'trash');
  const { found, waited } = await page.evaluate(async () => {
    const box = document.querySelector<HTMLInputElement>('#q')!;
    const hits = document.querySelector<HTMLElement>('#hits')!;
    box.value = 'asdfgh';
    box.dispatchEvent(new Event('input'));
    return { found: hits.innerText.includes('Garbage pickup'), waited: hits.innerText.includes('We don’t have that yet') };
  });
  expect([found, waited]).toEqual([true, false]);
  await page.waitForSelector('#hits > .loud');
  expect(await page.locator('.dock').isVisible()).toBe(false);
  for (const words of ['jan', 'gas smell']) await page.fill('#q', words);
  expect(await page.locator('#hits [role=alert]').count()).toBe(1); // a danger never waits
  await page.waitForTimeout(700);
  expect(await page.locator('#hits [role=alert]').count()).toBe(1);
});

test('nothing typed leaves the device, or stays in the address or on it', async () => {
  await page.fill('#q', 'my secret words');
  await page.press('#q', 'Enter');
  expect(await page.evaluate(() => document.activeElement?.id)).toBe('hits');
  expect(sent.filter((url) => !/\.(svg|woff2)$/.test(url))).toEqual([]);
  expect(page.url()).toBe(`${site.origin}${BASE}search/`);
  expect(await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }))).not.toContain('secret');
});

test('switching towns changes the offices, and is remembered', async () => {
  await page.fill('#q', 'garbage san ramon');
  await page.click('[data-town="san-ramon"]');
  await page.fill('#q', 'garbage');
  expect(await page.innerText('#hits')).toContain('ACI of San Ramon');
  await page.reload();
  expect(await page.inputValue('#town')).toBe('san-ramon');
});

test('Enter opens a page only when one result is clearly right', async () => {
  await page.fill('#q', 'school calendar');
  await page.press('#q', 'Enter');
  await page.waitForURL(/\/school\/$/);
});
