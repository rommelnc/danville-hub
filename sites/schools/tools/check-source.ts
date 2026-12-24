#!/usr/bin/env node
// Has the district changed a calendar since we read it? Reads its calendar page and the PDFs behind calendar.yaml.
// Prints what is different and exits with 3. Any other exit code but 0 means it couldn't look, which says nothing about
// the dates. It never changes a date: a person or an agent reads the new PDF first. Needs pdftotext (poppler).
//   node sites/schools/tools/check-source.ts
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { loadCalendar } from '../src/calendar.ts';
import { SUMMER } from '../src/summer.ts';
import { readPdf } from './read-pdf.ts';

/**
 * What the district publishes now, compared with what we read. `now` holds each PDF's dates: null when they can't be taken
 * out any more, nothing when the PDF is gone.
 */
export function differences(ours: { year: string; url: string; dates: string }[], pageHtml: string, now: Map<string, string | null>): string[] {
  const page = pageHtml.replaceAll('&amp;', '&');
  return ours.flatMap(({ year, url, dates }) => {
    const found: string[] = [];
    if (!page.includes(url)) found.push(`${year}: the district's page no longer links to the PDF we read (${url}). It may have posted a new one.`);
    if (!now.has(url)) return [...found, ...(found.length ? [] : [`${year}: the PDF we read is gone, or closed to us (${url}).`])];
    const today = now.get(url);
    if (today === null) return [...found, `${year}: the PDF is laid out differently, so its dates can't be compared (${url}).`];
    // Each date with its month, "2027-01: 4 Floating Work Day", so that one that moves to another month shows.
    const lines = (text: string) => {
      let month = '';
      return text.split('\n').flatMap((line) => {
        if (!line || line.startsWith('# ')) return [];
        const heading = /^## ([\d-]+), (.*)$/.exec(line);
        if (heading) month = heading[1]!;
        return [`${month}: ${heading ? heading[2] : line}`];
      });
    };
    const [before, after] = [lines(dates), lines(today!)];
    const only = (a: string[], b: string[]) => a.filter((line) => !b.includes(line)).join('; ') || 'nothing';
    if (before.join('\n') !== after.join('\n')) found.push(`${year}: the dates in the PDF changed. Only in ours: ${only(before, after)}. Only in theirs: ${only(after, before)}.`);
    return found;
  });
}

/** One read every 5 seconds, and it says who we are: docs/sources.md. Null when the file is gone. */
export async function read(url: string, pause = 5000): Promise<Uint8Array | null> {
  for (let attempt = 1; ; attempt++) {
    await wait(pause);
    const response = await fetch(url, { headers: { 'User-Agent': 'danville-hub-reader/0.1 (+https://github.com/rommelnc/danville-hub)' }, signal: AbortSignal.timeout(60_000) }).catch(() => undefined);
    if (response?.ok) return new Uint8Array(await response.arrayBuffer());
    // Where the district keeps its PDFs, one that isn't there answers 403.
    if (response && [403, 404, 410].includes(response.status)) return null;
    if (attempt === 3) throw new Error(`Couldn't read ${url}: ${response?.status ?? 'no answer'}`);
  }
}

async function main(): Promise<number> {
  const years = loadCalendar();
  const ours = [
    ...years.map(({ year, source }) => ({ year, url: source.url, days: 180, file: `${year}.txt` })),
    { ...SUMMER, year: `${SUMMER.year} S.I.T.E.S.`, file: `${SUMMER.year}-sites.txt` },
  ].map((calendar) => ({ ...calendar, dates: readFileSync(new URL(`../test/district/${calendar.file}`, import.meta.url), 'utf8') }));
  const page = await read(years[0]!.source.page);
  if (!page) throw new Error("The district's calendar page is gone, has moved or is closed to us");
  const now = new Map<string, string | null>();
  const folder = mkdtempSync(join(tmpdir(), 'calendar-'));
  try {
    for (const { year, url, days } of ours) {
      const pdf = await read(url);
      if (!pdf) continue;
      const file = join(folder, `${year}.pdf`);
      writeFileSync(file, pdf);
      try {
        now.set(url, readPdf(file, days));
      } catch {
        now.set(url, null);
      }
    }
  } finally {
    rmSync(folder, { recursive: true });
  }
  const found = differences(ours, new TextDecoder().decode(page), now);
  console.log(found.length ? found.map((line) => `- ${line}`).join('\n') : `The district's calendars for ${ours.map(({ year }) => year).join(', ')} haven't changed.`);
  return found.length ? 3 : 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.exitCode = await main().catch((problem: Error) => {
    console.error(problem.message);
    return 2;
  });
}
