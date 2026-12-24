// The line with a family's own schools, under the big sentence. Look and words: "A school that a family keeps" in
// docs/design/look-and-feel.md. A page gets it from KeptLine.astro, and keeps it right with showKept().
import { forgetUnknownSchools, schoolsKept } from './device.ts';

export interface KeptLine {
  /** The name of every school, by id. */
  names: Record<string, string>;
  /** The address of the schools' pages: "/danville-hub/school/". */
  root: string;
  icons: string;
  /** The day the page was built, and whether there is school that day or the next: before 3 p.m., and after. */
  built: string;
  soon: [before: boolean, after: boolean];
  /** Where "Another school" leads, on a page that has it at the end. */
  another?: string | undefined;
}

/**
 * The line, or nothing when no school we know is kept. `soon`: there is school today or tomorrow, from schoolSoon().
 * KeptLine.astro copies it into the page as text, so it can't use anything outside itself.
 */
export function keptHtml(kept: readonly string[], { names, root, icons, another }: KeptLine, soon: boolean): string {
  const ours = kept.filter((id) => Object.hasOwn(names, id));
  if (ours.length === 0) return '';
  const words = soon ? 'Kid sick?' : ours.length > 1 ? 'Your schools' : 'Your school';
  const go = `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="${icons}#icon-go"/></svg>`;
  const chips = ours.map((id) => `<a class="chip" href="${root}${id}/" aria-label="${names[id]}: sick days, office, bell times">${names[id]}${go}</a>`);
  return `<p class="kept">${words} ${chips.join(' ')}${another ? ` <a class="textlink" href="${another}">Another school</a>` : ''}</p>`;
}

/** Draws the line again, after the big sentence, for what is kept and what is true now. */
export function showKept(answer: HTMLElement, soon: boolean): void {
  const data = JSON.parse(document.getElementById('kept-data')!.textContent!) as KeptLine;
  forgetUnknownSchools(data.names);
  const html = keptHtml(schoolsKept(), data, soon);
  const old = answer.parentElement!.querySelector('.kept');
  if (old?.outerHTML === tidy(html)) return; // focus stays where it is
  old?.remove();
  answer.insertAdjacentHTML('afterend', html);
}
/** The same HTML the way the browser writes it. */
function tidy(html: string): string {
  const box = document.createElement('template');
  box.innerHTML = html;
  return box.innerHTML;
}
