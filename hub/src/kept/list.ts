// What /device/ shows. Look and words: "What this device remembers" in docs/design/look-and-feel.md.
import type { Kept } from './device.ts';

/** The facts the page rests on, in hub/content/facts.yaml. */
export const deviceFacts = ['device-week', 'device-week-iphone', 'device-visits'] as const;

/** What the page needs to know to name things. */
export interface Names {
  towns: Record<string, string>;
  /** The garbage days, by how they are kept: { '1': 'Monday' }. */
  days: Record<string, string>;
  schools: Record<string, string>;
  tiles: string;
}
export interface Item {
  kind: Kept;
  /** The school's id. The others have only one. */
  id: string;
  name: string;
}

/** What is kept, without anything we don't know. This and the two below are copied into the page as text, so they can't use anything outside themselves. */
export function itemsFrom(town: string | undefined, bin: string | undefined, schools: readonly string[], names: Names): Item[] {
  const known = (kind: Kept, list: Record<string, string>, id = '') => (Object.hasOwn(list, id) ? [{ kind, id, name: list[id]! }] : []);
  return [...known('town', names.towns, town), ...known('bin', names.days, bin), ...schools.flatMap((id) => known('schools', names.schools, id))];
}

/** The sentence at the top. */
export function sentence(items: readonly Item[]): string {
  const schools = items.filter(({ kind }) => kind === 'schools').length;
  const parts = [
    ...(items.some(({ kind }) => kind === 'town') ? ['your town'] : []),
    ...(items.some(({ kind }) => kind === 'bin') ? ['your garbage day'] : []),
    ...(schools > 0 ? [schools === 1 ? 'your school' : `${schools} schools`] : []),
  ];
  const last = parts.pop();
  if (!last) return 'This device remembers <b>nothing you picked</b> in this browser.';
  return `This device remembers <b>${parts.length > 0 ? `${parts.join(', ')} and ${last}` : last}</b>.`;
}

export function rowsHtml(items: readonly Item[], { tiles }: Names): string {
  const title = '<h2>What you picked</h2>';
  if (items.length === 0) return `${title}<p>When you keep a school, or pick your garbage day on the front page, it shows here.</p>`;
  const says: Record<Kept, [tile: string, to: string]> = { town: ['house', 'Your town'], bin: ['bin', 'Your garbage day'], schools: ['school', 'Your school'] };
  const rows = items.map(({ kind, id, name }) => {
    const [tile, to] = says[kind];
    return `<li><div class="row"><svg class="tile" viewBox="0 0 44 44" aria-hidden="true"><use href="${tiles}#tile-${tile}"/></svg><span class="need">${name}</span><span class="to">${to}</span><button type="button" class="act textlink" data-kind="${kind}" data-id="${id}" aria-label="Forget ${name}, ${to.replace('Your', 'your')}">Forget</button></div></li>`;
  });
  return `${title}<ul class="list">${rows.join('')}</ul><p class="do"><button type="button" class="btn quiet" id="forget-all">Forget all of it</button></p>`;
}
