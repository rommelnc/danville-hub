// One office, drawn as HTML, for the pages that draw in the browser too.
import type { Day } from '@danville-hub/schools/days.ts';
import { dial, phoneText } from '../phone.ts';
import type { Row } from './list.ts';

/** Where the shared drawings are. */
export interface Art {
  icons: string;
  tiles: string;
}
export const icon = ({ icons }: Pick<Art, 'icons'>, name: string) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="${icons}#icon-${name}"/></svg>`;
export const tile = ({ tiles }: Pick<Art, 'tiles'>, name: string) => `<svg class="tile" viewBox="0 0 44 44" aria-hidden="true"><use href="${tiles}#tile-${name}"/></svg>`;

/** Safe as HTML, with a phone number kept on one line. */
const safe = (words: string) => words.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;').replace(/(\(\d{3}\)) (?=\d{3}-)/g, '$1\u00a0');

/** With `anchor`, a link can lead to this row. Only for the town's own list, where each row is there once. */
export function officeRow(row: Row, today: Day, art: Art, anchor = false): string {
  const { page, closed, emergency, phone, doubt, meanwhile } = row;
  const [need, who, url] = [row.need, row.who, page.url].map(safe) as [string, string, string];
  const soft = (words = '') => words && `<p class="soft">${safe(words)}</p>`;
  const ask = (words = '', until = '') => words && `<p class="maybe small"${until && ` data-until="${until}"`}>${icon(art, 'ask')}<span>${safe(words)}</span></p>`;
  const reach = phone
    ? `<a class="${phone === '911' ? 'now' : 'num'}" href="${dial(phone)}" aria-label="${need}, ${phoneText(phone)}">${phoneText(phone)}</a>`
    : `<a href="${url}" aria-label="${row.link}: ${need}">${row.link}${icon(art, 'out')}</a>`;
  return `<li${anchor ? ` id="${row.id}"` : ''}>${tile(art, row.tile)}<div class="who"><p class="org">${need}</p><p class="soft"><a href="${url}">${who}</a></p>
    ${closed.filter(({ until }) => until >= today).map(({ text, until }) => `<p class="state shut" data-until="${until}">${safe(text)}</p>`).join('')}
    ${doubt && doubt.until >= today ? ask(doubt.text, doubt.until) : ''}
    ${meanwhile && meanwhile.until >= today ? `<p class="soft" data-until="${meanwhile.until}">${safe(meanwhile.text)}</p>` : ''}
    ${soft(row.where)}${soft(row.hours)}${soft(row.note)}${ask(row.unsure)}</div>
    <p class="reach">${emergency ? '<a class="now" href="tel:911" aria-label="Call 911 first">911</a>' : ''}${reach}</p></li>`;
}
