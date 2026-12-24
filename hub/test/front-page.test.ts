// The finished front page in a browser, on days other than the one it was built on.
import { chromium, type Browser, type Page } from 'playwright';
import { afterAll, beforeAll, describe, expect, inject, onTestFinished, test } from 'vitest';
import { towns } from '@danville-hub/design/astro/towns.ts';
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
  expect(await page.innerText('#when')).toBe('Monday, January\u00a018');
  expect(await answer(page)).toContain('No school today.');
  await page.clock.setFixedTime(new Date('2027-01-18T17:00:00-08:00'));
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  expect(await answer(page)).toContain('School is back tomorrow.');
});

test('late in the evening here, it is not tomorrow yet', async () => {
  const page = await visit('2027-01-18T23:30:00-08:00');
  expect(await page.innerText('#when')).toBe('Monday, January\u00a018');
});

test('a garbage day is marked, kept for the next visit, and can be changed', async () => {
  const page = await visit('2026-12-24T09:00:00-08:00');
  await page.getByRole('button', { name: 'Fri', exact: true }).click();
  expect((await page.innerText('#weeks')).replaceAll('\u00a0', ' ')).toContain('Sat, Dec 26 and Sat, Jan 2');
  expect((await page.innerText('#picked')).replaceAll('\u00a0', ' ')).toBe('Garbage: Sat, Dec 26 and Sat, Jan 2');
  await page.reload();
  await page.getByRole('button', { name: 'Change my day' }).click();
  expect(await page.getByRole('button', { name: 'Fri', exact: true }).isVisible()).toBe(true);
});

test('on paper, the page takes two sheets in every town, also with the notes for holidays', async () => {
  for (const town of Object.keys(towns)) {
    const page = await visit('2027-11-19T09:00:00-08:00', `${town}/`);
    const sheets = (await page.pdf({ format: 'Letter' })).toString('latin1').match(/\/Type\s*\/Page\b/g);
    expect(sheets, town).toHaveLength(2);
  }
});

test('the town someone picks opens the next time, and each town keeps its own address', async () => {
  const page = await visit('2026-12-24T09:00:00-08:00');
  await page.click('.chip[href="#towns"]');
  await page.click('#towns a[data-town="san-ramon"]');
  await page.waitForURL('**/san-ramon/');
  expect(await answer(page)).not.toContain('Town offices');
  await page.goto(`${site.origin}${BASE}`);
  await page.waitForURL('**/san-ramon/');
  expect(await page.isVisible('#elsewhere')).toBe(false);
  await page.goto(`${site.origin}${BASE}danville/`);
  expect(await page.isVisible('#elsewhere')).toBe(true);
  await page.click('.chip[href="#towns"]');
  await page.click('#towns a[data-town="danville"]');
  await page.waitForURL(`**${BASE}danville/`);
  await page.goto(`${site.origin}${BASE}`);
  expect(await page.innerText('.serves h2')).toContain('Danville');
  expect(page.url()).toBe(`${site.origin}${BASE}`);
});

test('Back after picking a town goes to the page before, not to the list', async () => {
  const page = await visit('2026-12-24T09:00:00-08:00', 'danville/');
  await page.click('.chip[href="#towns"]');
  await page.click('#towns a[data-town="alamo"]');
  await page.waitForURL('**/alamo/');
  await page.goBack();
  await page.waitForURL(`${site.origin}${BASE}danville/`);
  expect(await page.isVisible('#towns')).toBe(false);
});

test('Back, Escape and the close button all close "Where’s home?", and stay on the page', async () => {
  const page = await visit('2026-12-24T09:00:00-08:00');
  const isOpen = () => page.locator('#towns').isVisible();
  for (const close of [() => page.goBack(), () => page.keyboard.press('Escape'), () => page.click('#towns .close')]) {
    await page.click('#elsewhere a');
    expect(await isOpen()).toBe(true);
    await close();
    await page.waitForURL(`${site.origin}${BASE}`);
    expect(await isOpen()).toBe(false);
  }
});

test('a line about an office leads to its number', async () => {
  const page = await visit('2027-01-18T09:00:00-08:00');
  await page.setViewportSize({ width: 390, height: 664 });
  for (const [words, number] of [['town offices', '(925) 314-3388'], ['Libraries', '(925) 314-3750']] as const) {
    await page.goto(`${site.origin}${BASE}danville/`);
    await page.locator('#answer a', { hasText: words }).click();
    await page.waitForURL('**/who/danville/#*');
    await expect.poll(() => page.locator(`.num:text-is("${number}")`).first().evaluate((node) => node.getBoundingClientRect().top > 0 && node.getBoundingClientRect().bottom < innerHeight - 90)).toBe(true);
  }
});

test('the search’s link to one row of the school page finds it', async () => {
  const page = await visit('2026-12-24T09:00:00-08:00', 'school/find/');
  expect(await page.locator('#report-bullying-or-a-threat').count()).toBe(1);
});

test('without scripts it still answers, and offers nothing that can’t work', async () => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  onTestFinished(() => page.close());
  await page.goto(`${site.origin}${BASE}`);
  expect((await answer(page)).length).toBeGreaterThan(20);
  expect(await page.locator('[data-bin]:visible').count()).toBe(0);
  await page.click('.chip[href="#towns"]');
  expect(await page.isVisible('#towns a[data-town="alamo"]')).toBe(true);
});

describe('when the nightly build has stopped', () => {
  const note = (page: Page) => page.getByText('so a closing may be missing. Call an office before you visit.').filter({ visible: true }).count();
  const [built, late] = [0, 4].map((days) => new Date(Date.now() + days * 864e5).toISOString()) as [string, string];

  test('pages with closings say so', async () => {
    for (const path of ['danville/', 'who/', 'who/danville/']) {
      expect(await note(await visit(built, path)), path).toBe(0);
      expect(await note(await visit(late, path)), path).toBe(1);
    }
  });

  test('the search says so under offices and closings, and never under a danger card', async () => {
    const page = await visit(late, 'search/');
    expect(await note(page)).toBe(0);
    expect(await page.locator('#hits ~ .receipt').evaluate((line) => line.getBoundingClientRect().top - document.getElementById('hits')!.getBoundingClientRect().bottom)).toBeGreaterThan(20);
    for (const words of ['library', 'is the library open tomorrow', 'holiday', 'trash']) {
      await page.fill('#q', words);
      expect(await note(page), words).toBe(1);
    }
    // The last one also lists the police.
    for (const words of ['i smell gas', 'i want to die', 'harassment']) {
      await page.fill('#q', words);
      await page.waitForSelector('#hits [role="alert"]');
      expect(await note(page), words).toBe(0);
    }
    expect(await page.isVisible('#hits .calls')).toBe(true);
  });
});

test('the moon rises behind the hills on Christmas Eve, and nothing is drawn when nothing is there', async () => {
  const page = await visit('2026-12-24T12:00:00-08:00', 'danville/');
  const orbs = page.locator('.orb:visible');
  expect(await orbs.count()).toBe(0);
  await page.clock.setFixedTime(new Date('2026-12-24T18:00:00-08:00'));
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  expect(await orbs.count()).toBe(1);
  expect(await orbs.getAttribute('class')).toBe('orb moon');
});

test('the sun steps out of the picture when words or the edge of the screen would cut it', async () => {
  const page = await visit('2027-06-30T06:20:00-07:00', 'danville/');
  const sun = page.locator('.orb.sun');
  expect(await sun.count()).toBe(1);
  expect(await sun.isVisible()).toBe(false); // past the edge of a phone
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect.poll(() => sun.isVisible()).toBe(true);
  await page.evaluate(() => {
    const { left, top } = document.querySelector('.orb.sun')!.getBoundingClientRect();
    const words = Object.assign(document.createElement('p'), { textContent: 'Words' });
    words.style.cssText = `position: absolute; left: ${left}px; top: ${top}px`;
    document.querySelector('.scene')!.append(words);
  });
  await page.setViewportSize({ width: 1281, height: 800 });
  await expect.poll(() => sun.isVisible()).toBe(false);
});

test('the moon steps out when the top of the page would cut it', async () => {
  // Cut through the middle, so words that move a little don't let it in.
  const page = await visit('2027-09-23T01:15:00-07:00', 'danville/');
  await page.setViewportSize({ width: 1920, height: 1080 });
  const moon = page.locator('.orb.moon');
  expect(await moon.count()).toBe(1);
  await expect.poll(() => moon.isVisible()).toBe(false);
});

test('a device set to dark has a moon and no sun', async () => {
  const page = await visit('2027-06-19T07:00:00-07:00', 'diablo/');
  await page.setViewportSize({ width: 1280, height: 800 });
  const sun = page.locator('.orb.sun');
  await expect.poll(() => sun.isVisible()).toBe(true);
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect.poll(() => sun.isVisible()).toBe(false);
  await page.clock.setFixedTime(new Date('2026-12-24T18:00:00-08:00'));
  await page.goto(`${site.origin}${BASE}danville/`);
  await expect.poll(() => page.locator('.orb.moon').isVisible()).toBe(true);
});

test('a page left open overnight gets the sky of the morning', async () => {
  const page = await visit('2027-06-18T21:00:00-07:00', 'diablo/');
  const sky = () => page.evaluate(() => document.documentElement.dataset.sky);
  expect(await sky()).toBe('evening');
  await page.clock.setFixedTime(new Date('2027-06-19T07:00:00-07:00'));
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  expect(await sky()).toBe('morning');
});

test('a device that turns from dark to light has no sun behind words', async () => {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, colorScheme: 'dark' });
  onTestFinished(() => page.close());
  await page.clock.setFixedTime(new Date('2027-06-18T06:40:00-07:00'));
  await page.goto(`${site.origin}${BASE}alamo/`);
  const sun = page.locator('.orb.sun');
  expect(await sun.count()).toBe(1);
  await page.emulateMedia({ colorScheme: 'light' });
  await expect.poll(() => page.evaluate(() => document.documentElement.dataset.sky)).toBe('morning');
  await expect.poll(() => sun.isVisible()).toBe(false);
});

test('"Find your school" is a job of its own in every town, and leads to the list', async () => {
  for (const town of ['danville', 'san-ramon', 'alamo', 'blackhawk', 'diablo']) {
    const page = await visit('2027-01-05T08:00:00-08:00', `${town}/`);
    const job = page.locator('a', { has: page.locator('b', { hasText: /^Find your school$/ }) });
    expect(await job.getAttribute('href'), town).toBe(`${BASE}school/all/`);
  }
});
