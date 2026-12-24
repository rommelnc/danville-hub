import { expect, test } from 'vitest';
import { differences } from '../tools/check-source.ts';

const url = 'https://files.example/26-27%20Calendar.pdf';
const dates = '# read by a tool\n## 2027-01, 18 students\n4 Floating Work Day\n';
const ours = [{ year: '2026-27', url, dates }];
const page = `<a href="${url}">2026-27</a>`;

test('nothing to say while the page and the PDF are the same', () => {
  expect(differences(ours, page, new Map([[url, dates.replace('a tool', 'another version of it')]]))).toEqual([]);
});

test('says which dates changed', () => {
  expect(differences(ours, page, new Map([[url, dates.replace('4 Floating', '5 Floating')]]))).toEqual([
    '2026-27: the dates in the PDF changed. Only in ours: 4 Floating Work Day. Only in theirs: 5 Floating Work Day.',
  ]);
});

test('says when the page links to another PDF, even if the old one is still there', () => {
  expect(differences(ours, '<a href="https://files.example/revised.pdf">2026-27</a>', new Map([[url, dates]]))).toEqual([expect.stringContaining('no longer links to the PDF we read')]);
});

test('says when the PDF is gone, or can’t be taken apart any more', () => {
  expect(differences(ours, page, new Map())).toEqual([expect.stringContaining('is gone')]);
  expect(differences(ours, page, new Map([[url, null]]))).toEqual([expect.stringContaining('laid out differently')]);
});
