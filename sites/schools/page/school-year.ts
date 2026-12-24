// What a tap changes on the school year page. Without scripts the page still answers for the day it was built.
import type { SchoolYear } from '../src/calendar.ts';
import { add, isWeekend, opensOn, pacificToday, type Day } from '../src/days.ts';
import { answerHtml, checkedOn, datesHtml, keyHtml, noteFor, pdfHtml, staleHtml, titleFor, yearsHtml, type View } from '../src/page.ts';
import type { Level } from '../src/school-day.ts';
import { answerFor } from '../src/words.ts';

const get = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const data = get('school-years');
const [year, dates, live, when] = [get('year'), get('dates'), get('live'), get<HTMLInputElement>('when')];

/** A real date between 2000 and 2099, or nothing. While someone types a year, the box passes through dates like 0002-01-05. */
const realDay = (text: string | null): Day | undefined => (text && /^20\d\d-\d\d-\d\d$/.test(text) && !Number.isNaN(Date.parse(text)) && add(text, 0) === text ? text : undefined);

// A link can carry the day and the grades: ?day=2027-02-15&grades=high. Without grades, a family that keeps a high school starts there.
const link = new URLSearchParams(location.search);
const usual: Level = document.documentElement.dataset.grades === 'high' ? 'high' : 'tk8';
const asked = link.get('grades');
const today = pacificToday();
let opens = opensOn();
const view: View = {
  years: JSON.parse(data.textContent!) as SchoolYear[],
  today,
  asked: realDay(link.get('day')) ?? opens,
  level: asked === 'high' || asked === 'tk8' ? asked : usual,
  icons: data.dataset.icons!,
  live: true,
};

const sentence = get('answer');
function answer() {
  sentence.innerHTML = answerHtml(view);
  sentence.style.visibility = ''; // hidden in SchoolAnswer.astro when the page was built on another day
  when.value = view.asked;
  const [first, second = ''] = answerFor(view.years, view.asked, view.level, view.today, view.live);
  live.innerHTML = `<button type="button"><span>${first}</span> <span>${second}</span></button>`;
}

function remember() {
  const url = new URL(location.href);
  const keep = (name: string, value: string | null) => (value ? url.searchParams.set(name, value) : url.searchParams.delete(name));
  keep('day', view.asked === opens ? null : view.asked);
  keep('grades', view.level === 'high' || usual === 'high' ? view.level : null);
  history.replaceState(history.state, '', url);
}

// The year is one stop for the Tab key. Arrows move between its days.
const cellFor = (day: Day) => year.querySelector<HTMLButtonElement>(`[data-day="${day}"]`);
const visible = () => [...year.querySelectorAll<HTMLButtonElement>('[data-day]')].find((cell) => !cell.closest('details:not([open])'));
function stopAt(cell: HTMLButtonElement | null | undefined) {
  for (const old of year.querySelectorAll<HTMLButtonElement>('[tabindex="0"]')) old.tabIndex = -1;
  if (cell) cell.tabIndex = 0;
}
// Folding away the day Tab stops at would leave the year without a stop.
year.addEventListener('toggle', () => {
  if (year.querySelector('[tabindex="0"]')?.closest('details:not([open])')) stopAt(visible());
}, true);

/** Everything that depends on the grades or on what day it is. */
function everything() {
  const folds = () => [...document.querySelectorAll<HTMLDetailsElement>('#year details, #dates details')];
  const opened = folds().filter((fold) => fold.open).map((fold) => fold.innerText.split('\n')[0]);
  answer();
  get('year-title').textContent = titleFor(view.level);
  get('key').innerHTML = keyHtml(view);
  get('note').textContent = noteFor(view.level);
  get('pdf').innerHTML = pdfHtml(view);
  get('stale').innerHTML = staleHtml(view);
  get('checked').textContent = checkedOn(view);
  year.innerHTML = yearsHtml(view);
  dates.innerHTML = datesHtml(view);
  for (const fold of folds()) if (opened.includes(fold.querySelector('summary')!.innerText)) fold.open = true;
  document.querySelector<HTMLInputElement>(`[name="level"][value="${view.level}"]`)!.checked = true;
  stopAt(cellFor(view.asked) ?? visible());
}

/** Changes the day without drawing the year again, so nothing jumps and the keyboard stays where it was. */
function ask(day: Day) {
  view.asked = day;
  answer();
  remember();
  for (const old of year.querySelectorAll('[aria-pressed="true"]')) old.setAttribute('aria-pressed', 'false');
  const cell = cellFor(day);
  cell?.setAttribute('aria-pressed', 'true');
  const fold = cell?.closest('details');
  if (fold) fold.open = true;
  stopAt(cell ?? visible());
}

/** The arrows are below the sentence. Its length changes, and they have to stay under the thumb that taps them. */
function step(arrow: HTMLElement, days: number) {
  const top = () => arrow.getBoundingClientRect().top;
  const before = top();
  sentence.style.minHeight = `${sentence.offsetHeight}px`;
  ask(add(view.asked, days));
  // Up to where the sentence would leave the screen.
  const room = Math.max(0, sentence.getBoundingClientRect().top - 12);
  scrollBy({ top: Math.min(top() - before, room), behavior: 'instant' });
}
addEventListener('resize', () => (sentence.style.minHeight = ''));

everything();
// Only now, so that the first answer isn't read out twice.
sentence.setAttribute('aria-live', 'polite');

document.addEventListener('click', (event) => {
  const button = (event.target as Element).closest<HTMLElement>('[data-day], [data-move], #live button');
  if (!button) return;
  if (button.dataset.day) {
    if (button instanceof HTMLAnchorElement) {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return; // to a new tab or window
      event.preventDefault();
    }
    const top = () => button.getBoundingClientRect().top;
    const before = top();
    ask(button.dataset.day);
    if (button.isConnected) scrollBy({ top: top() - before, behavior: 'instant' }); // a fold that opens above must not move what was tapped
    else sentence.focus({ preventScroll: true }); // "Did you mean" went away with the old answer
  } else if (button.dataset.move) step(button, Number(button.dataset.move));
  else {
    sentence.scrollIntoView({ block: 'center' });
    sentence.focus({ preventScroll: true });
  }
});
when.addEventListener('change', () => {
  const day = realDay(when.value);
  if (day) ask(day);
});
get('pick').addEventListener('change', (event) => {
  const { name, value } = event.target as HTMLInputElement;
  if (name !== 'level') return;
  view.level = value as Level;
  everything();
  remember();
});
year.addEventListener('keydown', (event) => {
  const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 7, ArrowUp: -7 }[event.key];
  const from = (event.target as HTMLElement).dataset.day;
  if (!step || !from) return;
  event.preventDefault();
  let day = add(from, step);
  while (isWeekend(day)) day = add(day, Math.sign(step));
  const cell = cellFor(day);
  if (!cell || cell.closest('details:not([open])')) return;
  stopAt(cell);
  cell.focus();
});

// An old tab that comes back to the front works out the day again.
document.addEventListener('visibilitychange', () => {
  const [now, next] = [pacificToday(), opensOn()];
  if (document.hidden || (now === view.today && next === opens)) return;
  if (view.asked === opens) view.asked = next;
  view.today = now;
  opens = next;
  everything();
});

// While anything you can tap below is on screen and the answer isn't, the answer follows at the bottom.
const dock = document.querySelector('.dock');
const seen = new Map<Element, boolean>();
const [zone, top] = [get('whole-year'), sentence];
const watcher = new IntersectionObserver(
  (entries) => {
    for (const { target, isIntersecting } of entries) seen.set(target, isIntersecting);
    live.hidden = !seen.get(zone) || seen.get(top)!;
    dock?.classList.toggle('away', !live.hidden);
  },
  { rootMargin: '0px 0px -72px 0px' },
);
for (const part of [zone, top]) watcher.observe(part);
