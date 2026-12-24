// The finished front page in a browser, on days other than the one it was built on.
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build } from 'astro';
import { chromium, type Browser, type Page } from 'playwright';
import { afterAll, beforeAll, expect, onTestFinished, test } from 'vitest';
import { serve } from '../../packages/site-checks/src/serve.ts';

const BASE = '/danville-hub/';
const outDir = mkdtempSync(join(tmpdir(), 'hub-front-'));
let site: Awaited<ReturnType<typeof serve>>;
let browser: Browser;

beforeAll(async () => {
  // The test runner sets this to "/", and the build would believe it.
  delete process.env.BASE_URL;
  await build({ root: join(import.meta.dirname, '..'), outDir, logLevel: 'error' });
  site = await serve(outDir, BASE);
  browser = await chromium.launch();
}, 60_000);
afterAll(async () => {
  await browser?.close();
  site?.close();
  rmSync(outDir, { recursive: true });
});

/** A new visitor, on a phone, at this moment. */
async function visit(moment: string, path = ''): Promise<Page> {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  onTestFinished(() => page.close());
  await page.clock.setFixedTime(new Date(moment));
  await page.goto(`${site.origin}${BASE}${path}`);
  return page;
}
const answer = async (page: Page) => (await page.innerText('#answer')).replaceAll('\u00a0', ' ');

test('the page is on the reader’s day and hour, and moves on when they come back to it', async () => {
  const page = await visit('2027-01-18T10:00:00-08:00');
  expect(await page.innerText('#when')).toBe('Monday, January 18');
  expect(await answer(page)).toContain('No school today.');
  await page.clock.setFixedTime(new Date('2027-01-18T17:00:00-08:00'));
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  expect(await answer(page)).toContain('School is back tomorrow.');
});

test('late in the evening here, it is not tomorrow yet', async () => {
  const page = await visit('2027-01-18T23:30:00-08:00');
  expect(await page.innerText('#when')).toBe('Monday, January 18');
});

test('a garbage day is marked, kept for the next visit, and can be changed', async () => {
  const page = await visit('2026-12-24T09:00:00-08:00');
  await page.getByRole('button', { name: 'Fri', exact: true }).click();
  expect((await page.innerText('#weeks')).replaceAll('\u00a0', ' ')).toContain('Sat, Dec 26 and Sat, Jan 2');
  await page.reload();
  await page.getByRole('button', { name: 'Change my day' }).click();
  expect(await page.getByRole('button', { name: 'Fri', exact: true }).isVisible()).toBe(true);
});

test('the town someone picks opens the next time, and they can go back to Danville', async () => {
  const page = await visit('2026-12-24T09:00:00-08:00');
  await page.click('.chip[href="#where"]');
  await page.click('#where a[data-town="san-ramon"]');
  await page.waitForURL('**/san-ramon/');
  expect(await answer(page)).not.toContain('Town offices');
  await page.goto(`${site.origin}${BASE}`);
  await page.waitForURL('**/san-ramon/');
  expect(await page.isVisible('#where')).toBe(false);
  await page.click('.chip[href="#where"]');
  await page.click('#where a[data-town="danville"]');
  await page.waitForURL(`**${BASE}`);
  expect(await page.innerText('.serves h2')).toContain('Danville');
});

test('without scripts it still answers, and offers nothing that can’t work', async () => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  onTestFinished(() => page.close());
  await page.goto(`${site.origin}${BASE}`);
  expect((await answer(page)).length).toBeGreaterThan(20);
  expect(await page.locator('[data-bin]:visible').count()).toBe(0);
});
