#!/usr/bin/env node
// Takes the printed dates out of one of the district's calendar PDFs, for test/district/. Needs pdftotext (poppler).
//   node sites/schools/tools/read-pdf.ts calendar.pdf > sites/schools/test/district/2026-27.txt
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const MONTHS = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'];

/** Every printed date in one of the district's calendars, in the form test/district/ keeps. Throws when it can't be sure: `days` is how many days of school they must add up to. */
export function readPdf(file: string, days = 180): string {
  const out: string[] = [];
  const xml = execFileSync('pdftotext', ['-bbox', file, '-'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  const plain = (text: string) =>
    text.replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code))).replaceAll('&apos;', "'").replaceAll('&quot;', '"').replaceAll('&amp;', '&');
  const words = [...xml.matchAll(/<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="[\d.]+" yMax="([\d.]+)">(.*?)<\/word>/g)].map(
    ([, x, top, bottom, text]) => ({ x: Number(x), y: (Number(top) + Number(bottom)) / 2, text: plain(text!) }),
  );

  const firstYear = words.flatMap(({ text }) => /^(20\d\d)-\d\d$/.exec(text)?.[1] ?? [])[0];
  if (!firstYear) throw new Error('No school year, such as "2026-27", in the title');

  // The page has two halves, July to December and January to June. In each, the dates stand to the right of the small
  // calendars, under the name of the month.
  const headings = words.filter(({ text }) => MONTHS.includes(text));
  if (headings.length !== 12) throw new Error(`Found ${headings.length} months instead of 12`);
  const rightHalf = Math.min(...words.filter(({ text, y }) => text === 'S' && Math.abs(y - headings[0]!.y) < 6).map(({ x }) => x).filter((x) => x > headings[0]!.x));

  out.push(`# The dates printed in the district's ${firstYear}-${String(Number(firstYear) + 1).slice(2)} calendar, taken out of the PDF by tools/read-pdf.ts.`);
  out.push('# Leaves out what has no date ("TBD AP Exam Window") and the counts of teachers. A month with no count has 0 students.');
  let total = 0;
  for (const month of [...MONTHS.slice(6), ...MONTHS.slice(0, 6)]) {
    const heading = headings.find(({ text }) => text === month)!;
    const left = heading.x < rightHalf;
    const mine = words.filter(({ x }) => x >= heading.x - 8 && (left ? x < rightHalf - 4 : true));
    const below = headings.filter(({ x, y }) => x < rightHalf === left && y > heading.y).map(({ y }) => y);
    const end = below.length ? Math.min(...below) - 10 : Math.min(...words.filter(({ text }) => text === 'Quarter').map(({ y }) => y).filter((y) => y > heading.y + 60));

    // Usually two words, "16 Students", but sometimes one, "16Students".
    const count = mine.find(({ text, y }) => /^\d*Students$/.test(text) && Math.abs(y - heading.y) < 10);
    const beside = count && mine.filter(({ x, y }) => Math.abs(y - count.y) < 2 && x < count.x).at(-1)?.text;
    const students = count ? parseInt(count.text) || Number(beside) : 0;
    total += students;
    const year = MONTHS.indexOf(month) >= 6 ? firstYear : String(Number(firstYear) + 1);
    out.push(`## ${year}-${String(MONTHS.indexOf(month) + 1).padStart(2, '0')}, ${students} students`);

    const lines: (typeof words)[] = [];
    for (const word of mine.filter(({ y }) => y > heading.y + 6 && y < end - 2).sort((a, b) => a.y - b.y)) {
      const line = lines.at(-1);
      if (line && Math.abs(line[0]!.y - word.y) < 4) line.push(word);
      else lines.push([word]);
    }
    for (const line of lines) {
      const text = line.sort((a, b) => a.x - b.x).map((word) => word.text).join(' ');
      if (/^\d/.test(text)) out.push(text);
    }
  }
  if (total !== days) throw new Error(`The months add up to ${total} school days instead of ${days}, so something was read wrong`);
  return `${out.join('\n')}\n`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const file = process.argv[2];
  if (!file) throw new Error('Which PDF? node read-pdf.ts calendar.pdf, and its days of school if they are not 180');
  process.stdout.write(readPdf(file, Number(process.argv[3] ?? 180)));
}
