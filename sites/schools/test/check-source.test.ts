import { readFileSync } from 'node:fs';
import { afterEach, expect, test, vi } from 'vitest';
import { SUMMER } from '../src/summer.ts';
import { differences, read } from '../tools/check-source.ts';

const url = 'https://files.example/26-27%20Calendar.pdf';
const dates = '# read by a tool\n## 2027-01, 18 students\n4 Floating Work Day\n';
const ours = [{ year: '2026-27', url, dates }];
const page = `<a href="${url}">2026-27</a>`;

test('nothing to say while the page and the PDF are the same', () => {
  expect(differences(ours, page, new Map([[url, dates.replace('a tool', 'another version of it')]]))).toEqual([]);
});

test('says which dates changed', () => {
  expect(differences(ours, page, new Map([[url, dates.replace('4 Floating', '5 Floating')]]))).toEqual([
    '2026-27: the dates in the PDF changed. Only in ours: 2027-01: 4 Floating Work Day. Only in theirs: 2027-01: 5 Floating Work Day.',
  ]);
});

test('says when the page links to another PDF, even if the old one is still there', () => {
  expect(differences(ours, '<a href="https://files.example/revised.pdf">2026-27</a>', new Map([[url, dates]]))).toEqual([expect.stringContaining('no longer links to the PDF we read')]);
});

test('says when the PDF is gone, or can’t be taken apart any more', () => {
  expect(differences(ours, page, new Map())).toEqual([expect.stringContaining('is gone, or closed to us')]);
  expect(differences(ours, page, new Map([[url, null]]))).toEqual([expect.stringContaining('laid out differently')]);
});

test('says when a date moved to another month', () => {
  const two = '## 2027-01, 18 students\n4 Work Day\n## 2027-02, 18 students\n';
  const moved = '## 2027-01, 18 students\n## 2027-02, 18 students\n4 Work Day\n';
  expect(differences([{ year: '2026-27', url, dates: two }], page, new Map([[url, moved]]))).toEqual([expect.stringContaining('ours: 2027-01: 4 Work Day. Only in theirs: 2027-02: 4 Work Day')]);
});

// What the school year page says about the program: "with school days in June and July".
test('the S.I.T.E.S. program has school in June and July', () => {
  const months = readFileSync(new URL(`district/${SUMMER.year}-sites.txt`, import.meta.url), 'utf8').split('\n## ').slice(1);
  expect(months.reduce((sum, month) => sum + Number(/, (\d+) students/.exec(month)![1]), 0)).toBe(SUMMER.days);
  expect(months.filter((month) => month.includes('S.I.T.E.S. In Session')).map((month) => month.slice(0, 7))).toEqual(['2026-07', '2027-06']);
});

afterEach(() => vi.unstubAllGlobals());

test.each([403, 404, 410])('a PDF that answers %i is gone, and that is worth saying', async (status) => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status })));
  expect(await read(url, 0)).toBeNull();
  expect(fetch).toHaveBeenCalledTimes(1);
});

test('a server in trouble says nothing about the dates', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 503 })));
  await expect(read(url, 0)).rejects.toThrow("Couldn't read");
  expect(fetch).toHaveBeenCalledTimes(3);
});
