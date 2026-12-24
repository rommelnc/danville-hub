// The row on a school's page that keeps the school on the reader's own device. The look and the words are in "A school that a
// family keeps" in docs/design/look-and-feel.md. _KeepRow.astro has the row.
import { canKeep, forgetSchool, keepSchool, schoolsKept } from '../../kept/device.ts';

/** Which words fit. Every browser on an iPhone or iPad works like Safari, and may forget after a week. No row: "none". */
export type Kind = 'phone' | 'mac' | 'other' | 'none';

/** Copied into the page as text, so it can't use anything outside itself. */
export function kindOfBrowser(keeps: boolean): Kind {
  const fromIcon = matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
  if (!keeps || fromIcon) return 'none';
  if (!('GestureEvent' in window)) return 'other';
  return navigator.maxTouchPoints > 1 ? 'phone' : 'mac'; // no Mac has a touch screen, and an iPad can say that it is a Mac
}

/** Shows the row as it is now. Copied into the page as text too. */
export function drawKeep(row: HTMLElement, kept: readonly string[], kind: Kind): void {
  const known = row.dataset.known!.split(' ');
  const ours = kept.includes(row.dataset.school!);
  row.hidden = kind === 'none';
  row.querySelector('summary > .icon')!.classList.toggle('full', ours);
  row.querySelector('summary > span')!.textContent = ours ? 'On your front page' : `Your school${kept.some((id) => known.includes(id)) ? ' too' : ''}? Keep it one tap away`;
  for (const part of row.querySelectorAll<HTMLElement>('[data-kept]')) part.hidden = (part.dataset.kept === 'yes') !== ours;
  for (const part of row.querySelectorAll<HTMLElement>('[data-in]')) part.hidden = !part.dataset.in!.split(' ').includes(kind);
  row.querySelector<HTMLElement>('[data-refused]')!.hidden = true;
}

export function startKeep(row: HTMLDetailsElement): void {
  const title = row.querySelector('summary')!;
  const kind = kindOfBrowser(canKeep());
  const draw = () => drawKeep(row, schoolsKept(), kind);

  /** Moves the page just enough to show the whole row. If it is taller than the screen, its title stops at the top. */
  const reveal = () => {
    const { scrollPaddingTop, scrollPaddingBottom } = getComputedStyle(document.documentElement);
    const room = innerHeight - (parseFloat(scrollPaddingTop) || 0) - (parseFloat(scrollPaddingBottom) || 0);
    row.scrollIntoView({ block: row.offsetHeight > room ? 'start' : 'nearest' });
  };
  row.addEventListener('toggle', () => row.open && reveal());

  /** In place of the words under the button, which stays: they can try again. */
  const refused = () => {
    for (const part of row.querySelectorAll<HTMLElement>('#who-sees > *')) part.hidden = !('refused' in part.dataset);
    row.querySelector('[data-refused]')!.scrollIntoView({ block: 'nearest' }); // not the whole row: in large text these words are below the screen
  };

  let changed = -Infinity;
  row.addEventListener('click', (event) => {
    // The second tap of a double tap would land on whatever took the button's place.
    if (event.timeStamp - changed < 500) return event.preventDefault();
    const button = (event.target as Element).closest('button');
    if (!button) return;
    const id = row.dataset.school!;
    if (button.dataset.kept === 'yes' ? !forgetSchool(id) : !keepSchool(id)) {
      if (button.dataset.kept === 'no') refused();
      return;
    }
    changed = event.timeStamp;
    draw();
    title.focus({ preventScroll: true }); // it says what happened, also aloud
    reveal();
  });

  // Another tab, or a page that comes back with Back, as it was.
  addEventListener('storage', draw);
  addEventListener('pageshow', (event) => event.persisted && draw());
}
