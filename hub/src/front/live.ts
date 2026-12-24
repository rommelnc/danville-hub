// Keeps the front page on today, adds the hour, and marks the reader's garbage day. What they pick stays on this device.
import { pacificToday } from '@danville-hub/schools/days.ts';
import { isGarbageDay, laterHtml, linesHtml, sourcesHtml, staleHtml, weeksHtml, type FrontData, type Moment } from './draw.ts';

const get = (id: string) => document.getElementById(id)!;
const data = JSON.parse(get('front-data').textContent!) as FrontData;

let kept: string | null = null;
/** Private windows can refuse to remember. Then it lasts for this visit. */
function remember(name: string, value: string) {
  try {
    localStorage.setItem(name, value);
  } catch {
    // Only this visit, then.
  }
}
try {
  kept = localStorage.getItem('bin');
} catch {
  // Nothing was kept.
}

const hourFormat = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' });
function moment(): Moment {
  const part = Object.fromEntries(hourFormat.formatToParts(new Date()).map(({ type, value }) => [type, Number(value)]));
  const bin = Number(kept);
  return { day: pacificToday(), hour: part.hour! + part.minute! / 60, garbageDay: isGarbageDay(bin) ? bin : undefined };
}

const shown: Record<string, string> = {};
function put(id: string, html: string) {
  if (shown[id] === html) return; // an open list stays open, and focus stays where it is
  shown[id] = html;
  get(id).innerHTML = html;
}
function draw() {
  const now = moment();
  put('when', new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', weekday: 'long', month: 'long', day: 'numeric' }).format(new Date(`${now.day}T12:00:00Z`)));
  put('answer', linesHtml(data, now));
  put('stale', staleHtml(data, now));
  put('sources', sourcesHtml(data, now));
  put('weeks', weeksHtml(data, now));
  put('later', laterHtml(data, now));
  for (const mine of document.querySelectorAll<HTMLElement>('.mine')) mine.hidden = false;
  for (const over of document.querySelectorAll<HTMLElement>('.serves [data-until]')) if (over.dataset.until! < now.day) over.remove();
  for (const old of document.querySelectorAll<HTMLElement>('.serves [data-from]')) if (old.dataset.from! <= now.day) old.hidden = false;
}

draw();
get('answer').style.visibility = '';
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) draw();
});

get('weeks').addEventListener('click', (event) => {
  const bin = (event.target as Element).closest<HTMLElement>('[data-bin]')?.dataset.bin;
  if (bin === undefined) return;
  kept = bin;
  remember('bin', bin);
  draw();
  document.querySelector<HTMLElement>('#weeks [data-bin]')?.focus({ preventScroll: true });
});

// The town in the top bar opens the list of towns.
const where = get('where') as HTMLDetailsElement;
const openTowns = () => {
  where.hidden = false;
  where.open = true;
};
document.querySelector('.chip[href="#where"]')?.addEventListener('click', openTowns);
if (location.hash === '#where') openTowns();
else {
  try {
    // Someone who picked this town knows it, and the top bar still names it.
    where.hidden = localStorage.getItem('town') === where.dataset.town;
  } catch {
    // Nothing was picked.
  }
}
where.addEventListener('click', (event) => {
  const town = (event.target as Element).closest<HTMLElement>('a[data-town]')?.dataset.town;
  if (town) remember('town', town);
});
