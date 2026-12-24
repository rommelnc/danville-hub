import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, inject, test } from 'vitest';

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
  expect(page).toMatch(/<a href="mailto:([^@"]+)@srvusd\.net"><span class="num">\1@<\/span><wbr><span class="num">srvusd\.net<\/span><\/a>/);
});
