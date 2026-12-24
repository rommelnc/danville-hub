// Forgets what the reader taps on /device/. A script in the page itself has already drawn what is kept.
import { forget, forgetAll, forgetSchool, forgetUnknownSchools, garbageDayKept, schoolsKept, townKept } from './device.ts';
import { itemsFrom, rowsHtml, sentence, type Names } from './list.ts';

const get = (id: string) => document.getElementById(id)!;
const names = JSON.parse(get('names').textContent!) as Names;
forgetUnknownSchools(names.schools);
const items = () => itemsFrom(townKept(), garbageDayKept(), schoolsKept(), names);
/** What the page says is kept. */
let shown = JSON.stringify(items());
function title() {
  shown = JSON.stringify(items());
  get('answer').querySelector('h1')!.innerHTML = sentence(items());
}

/** Words in the place of a button, which can take the focus. That says them aloud, too. */
function say(button: Element, tag: string, className: string, words: string): HTMLElement {
  const done = Object.assign(document.createElement(tag), { className, tabIndex: -1, textContent: words });
  button.replaceWith(done);
  return done;
}
/** The row stays where it is, so that a second tap can't forget the next one. */
function mark(button: Element): HTMLElement {
  const row = button.closest('li')!;
  row.classList.add('forgotten');
  const done = say(button, 'span', 'act soft', 'Forgotten');
  done.append(Object.assign(document.createElement('span'), { className: 'sr', textContent: `: ${row.querySelector('.need')!.textContent}` }));
  return done;
}

get('kept').addEventListener('click', (event) => {
  const button = (event.target as Element).closest('button');
  if (!button) return;
  const { kind, id } = button.dataset;
  let done: HTMLElement | undefined;
  if (kind) {
    if (kind === 'schools') forgetSchool(id!);
    else forget(kind as 'town' | 'bin');
    done = mark(button);
  }
  const left = get('kept').querySelectorAll('[data-kind]');
  if (!kind || left.length === 0) {
    forgetAll(); // also what we couldn't name
    left.forEach(mark);
    const all = say(get('forget-all'), 'b', 'soft', 'All forgotten');
    done ??= all;
  }
  done!.focus({ preventScroll: true });
  title();
});

/** The page as if it opened now. */
function anew() {
  const inside = get('kept').contains(document.activeElement);
  get('kept').innerHTML = rowsHtml(items(), names);
  title();
  if (inside) get('answer').focus({ preventScroll: true }); // what had the focus is gone
}
// A page that comes back with Back is as it was.
addEventListener('pageshow', (event) => {
  if (event.persisted) anew();
});
// And in another tab or window, something may have been picked or forgotten. If not, what someone just did here stays on the page.
const follow = () => JSON.stringify(items()) !== shown && anew();
addEventListener('storage', follow);
document.addEventListener('visibilitychange', () => document.hidden || follow());
