// Keeps the front page on today, adds the hour, and marks the reader's garbage day. What they pick stays on this device.
import { pacificToday } from '@danville-hub/schools/days.ts';
import { isGarbageDay, laterHtml, linesHtml, rowWords, sourcesHtml, staleHtml, weeksHtml, type FrontData, type Moment } from './draw.ts';
import { drawSky } from './sky.ts';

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
  drawSky();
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
  // The button they pressed is gone, so say what it did.
  get('picked').textContent = isGarbageDay(Number(bin)) ? `Garbage: ${rowWords(data, moment(), 'Garbage')}` : 'Pick your garbage day';
  document.querySelector<HTMLElement>('#weeks [data-bin]')?.focus({ preventScroll: true });
});

// "Where's home?" has its own place in the history, so Back closes it.
const towns = get('towns') as HTMLDialogElement;
let pushed = false;
const open = () => location.hash === '#towns';
document.addEventListener('click', (event) => {
  if (!(event.target as Element).closest('a[href="#towns"]')) return;
  event.preventDefault();
  history.pushState(null, '', '#towns');
  pushed = true;
  towns.showModal();
});
addEventListener('popstate', () => {
  if (!open()) towns.close();
  else if (!towns.open) towns.showModal();
});
towns.addEventListener('close', () => {
  if (!open()) return;
  if (pushed) history.back();
  else history.replaceState(null, '', location.pathname);
  pushed = false;
});
towns.addEventListener('click', (event) => {
  const target = event.target as Element;
  const link = target.closest<HTMLAnchorElement>('a[data-town]');
  if (link) {
    remember('town', link.dataset.town!);
    // In place of this list, so that Back skips it. A new tab opens as usual.
    if (!(event.metaKey || event.ctrlKey || event.shiftKey)) {
      event.preventDefault();
      location.replace(link.href);
    }
  }
  if (target === towns || target.closest('.close')) {
    event.preventDefault();
    towns.close();
  }
});
if (open()) towns.showModal();

// Someone who picked this town knows it, and the top bar still names it.
try {
  const elsewhere = get('elsewhere');
  elsewhere.hidden = localStorage.getItem('town') === elsewhere.dataset.town;
} catch {
  // Nothing was picked.
}
