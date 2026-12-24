import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadContent } from '@danville-hub/content';
import { loadCalendar } from '@danville-hub/schools';
import { search, type Options } from '@danville-hub/search';
import type { Town } from '@danville-hub/design/astro/towns.ts';
import { catalogFor } from '../src/search/catalog.ts';
import { searchData } from '../src/search/data.ts';
import { resultsHtml, type Around } from '../src/search/draw.ts';
import { loadServices } from '../src/today/services.ts';

const folder = join(import.meta.dirname, '../content');
const content = loadContent(folder);
const name = (words: string) => ({ name: words });
const towns = { danville: name('Danville'), 'san-ramon': name('San Ramon'), alamo: name('Alamo'), blackhawk: name('Blackhawk'), diablo: name('Diablo') };
const report = 'https://example.org/report';

/** The real search on a day, at noon: what a reader sees for some words. */
export function searchOn(today: string, town: Town = 'danville') {
  const data = searchData({
    content,
    services: loadServices(folder, content.sources, '2026-12-24'),
    years: loadCalendar(),
    schoolList: readFileSync(join(import.meta.dirname, '../../sites/schools/schools.yaml'), 'utf8'),
    towns,
    today,
  });
  const catalog = catalogFor(data, today, { root: '/', report });
  const around: Around = { data, catalog, today, town, icons: 'icons.svg', tiles: 'tiles.svg', report };
  return (words: string, options: Partial<Options<Town>> = {}) => {
    const found = search(words, catalog, { town, today, hour: 12, ...options });
    const html = resultsHtml(found, around);
    const text = html.replace(/<\/(strong|p|h2|li)>|<br>/g, '\n').replace(/<[^>]+>/g, '').replaceAll('&#38;', '&').replaceAll('&amp;', '&');
    return { found, html, lines: text.split('\n').map((line) => line.trim().replaceAll('\u00a0', ' ')).filter(Boolean) };
  };
}
