// Runs the search on the reader's own device. What they type is never sent, saved or put in the address.
import type { Town } from '@danville-hub/design/astro/towns.ts';
import { pacificToday } from '@danville-hub/schools/days.ts';
import { search } from '@danville-hub/search';
import { catalogFor } from './catalog.ts';
import type { SearchData } from './data.ts';
import { resultsHtml, statusOf, type Around } from './draw.ts';

const get = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const [box, hits, status, picker, old] = [get<HTMLInputElement>('q'), get('hits'), get('status'), get<HTMLSelectElement>('town'), get('old')];
const store = get('search-data');
const data = JSON.parse(store.textContent!) as SearchData;
const { root, report, icons, tiles } = store.dataset as { root: string; report: string; icons: string; tiles: string };

const isTown = (name: string | null): name is Town => name !== null && name in data.towns;
/** Private windows can refuse to remember. The search works all the same. */
function remembered(): string | null {
  try {
    return localStorage.getItem('town');
  } catch {
    return null;
  }
}
function remember(town: Town) {
  try {
    localStorage.setItem('town', town);
  } catch {
    // Only this visit, then.
  }
}

let around: Around;
/** A tab left open overnight wakes up on another day. */
function setDay() {
  const today = pacificToday();
  if (around?.today === today) return;
  around = { data, today, icons, tiles, report, town: picker.value as Town, catalog: catalogFor(data, today, { root, report }) };
  old.hidden = today < data.oldFrom;
}
const hourHere = () => Number(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', hour: 'numeric', hourCycle: 'h23' }).format(new Date()));

let shown = '';
/** Searches for what is in the box, and says where the Enter key leads. */
function look(typing = false): string | undefined {
  setDay();
  const found = search(box.value, around.catalog, { town: around.town, today: around.today, hour: hourHere(), typing });
  const html = resultsHtml(found, around);
  if (html !== shown) hits.innerHTML = shown = html; // drawing the same card twice would read it out twice
  status.textContent = statusOf(found);
  return found.go;
}

function setTown(town: Town) {
  picker.value = town;
  around.town = town;
  remember(town);
  look();
}

const town = remembered();
if (isTown(town)) picker.value = town;
look(); // Back can bring the page and its words back
box.addEventListener('input', () => look(/[\p{L}\p{N}]$/u.test(box.value)));
box.addEventListener('keydown', (event) => {
  if (event.key !== 'Enter' || event.isComposing || !box.value.trim()) return;
  event.preventDefault();
  const go = look();
  // Anywhere else, Enter puts the keyboard away, so the results can be seen.
  if (go) location.href = go;
  else hits.focus();
});
picker.addEventListener('change', () => setTown(picker.value as Town));
hits.addEventListener('click', (event) => {
  const next = (event.target as Element).closest<HTMLElement>('[data-town]')?.dataset.town;
  if (!next || !isTown(next)) return;
  setTown(next);
  hits.focus();
});
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) look();
});
