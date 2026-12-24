import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { expect, inject, onTestFinished, test } from 'vitest';
import { serve } from '../../packages/site-checks/src/serve.ts';

const read = (page: string) => readFileSync(join(inject('built').dir, 'school', page, 'index.html'), 'utf8').replace(/ (data-astro-[\w-]+|class="")(="[^"]*")?/g, '');

test('the row about bullying or a threat has 911 inside, after its own button', () => {
  const [row] = /<li id="report-bullying-or-a-threat">[^]*?<\/li>/.exec(read('find'))!;
  expect(row).toMatch(/<p class="do no-print"><a class="btn" href="https:\/\/mobile\.catapultems[^]*<a class="btn quiet" href="tel:911">[^]*Call 911<\/a>/);
});

test('the time limit is bold, and what another page says is a doubt', () => {
  const page = read('windemere-ranch-middle');
  expect(page).toContain('Tell the school <b>within 48 hours</b>, or the absence is changed to a “cut.”</p>');
  expect(page).toMatch(/<p class="maybe small"><svg[^]*?<\/svg><span>Another of the school’s pages says within two school days of your kid’s return\.<\/span><\/p>/);
  expect(read('stone-valley-middle')).toContain('<b>within two school days</b>');
});

test('people who listen can jump from row to row', () => {
  expect(read('find').match(/<h3 class="need">/g)!.length).toBeGreaterThan(15);
  expect(read('all').match(/<h3 class="need">/g)).toHaveLength(36);
  expect(read('alamo-elementary')).toContain('<h3 class="need">Lunch menus</h3>');
});

test('what is only links stays off the paper, and a long address goes on after the @', () => {
  const page = read('alamo-elementary');
  expect(page).toMatch(/<section class="band no-print">[^]*Where do I look for/);
  expect(page).toMatch(/<p class="small soft no-print">Which days are short/);
  expect(page).toMatch(/<a href="mailto:([^@"]+)@srvusd\.net" aria-label="\1@srvusd\.net"><span class="num">\1@<\/span><wbr><span class="num">srvusd\.net<\/span><\/a>/);
});

test('an email address fits its card, also on the smallest phone with text at 200%', async () => {
  const site = await serve(inject('built').dir, '/danville-hub/');
  const browser = await chromium.launch();
  onTestFinished(async () => {
    await browser.close();
    site.close();
  });
  const page = await browser.newPage();
  const devtools = await page.context().newCDPSession(page);
  await devtools.send('Page.enable');
  for (const [width, text] of [[390, 100], [390, 200], [320, 200]] as const) {
    await page.setViewportSize({ width, height: 800 });
    await devtools.send('Page.setFontSizes', { fontSizes: { standard: (16 * text) / 100 } });
    for (const school of ['alamo-elementary', 'montevideo-elementary', 'rancho-romero-elementary']) {
      await page.goto(`${site.origin}/danville-hub/school/${school}/`);
      await page.evaluate(() => document.fonts.ready); // until then, letters are wider
      const { sideways, over, wrapped, underlined } = await page.evaluate(() => {
        const halves = [...document.querySelectorAll('#ready a[href^="mailto:"] .num')];
        return {
          sideways: document.documentElement.scrollWidth - innerWidth,
          over: Math.max(...halves.map((half) => half.getBoundingClientRect().right - half.closest('p')!.getBoundingClientRect().right)),
          wrapped: halves.filter((half) => half.getBoundingClientRect().height > 1.9 * parseFloat(getComputedStyle(half).fontSize)).length,
          underlined: halves.every((half) => getComputedStyle(half).textDecorationLine === 'underline'),
        };
      });
      expect(sideways, `${school}, ${width} wide, text at ${text}%`).toBeLessThanOrEqual(0);
      expect(over, `${school}, ${width} wide, text at ${text}%`).toBeLessThanOrEqual(1);
      // On the smallest phone, only the first half of Alamo's is wider than the line. "mo-" is never left alone.
      expect(wrapped, `${school}, ${width} wide, text at ${text}%`).toBe(width === 320 && school === 'alamo-elementary' ? 1 : 0);
      expect(underlined, school).toBe(true);
    }
  }
});
