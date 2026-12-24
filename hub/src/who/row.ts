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

/** With `anchor`, a link can lead to this row. Only for the town's own list, where each row is there once. */
export function officeRow(row: Row, today: Day, art: Art, anchor = false): string {
  const { need, who, page, closed, where, hours, note, unsure, emergency, phone, link } = row;
  const soft = (words: string | undefined) => (words ? `<p class="soft">${words}</p>` : '');
  const reach = phone
    ? `<a class="${phone === '911' ? 'now' : 'num'}" href="${dial(phone)}" aria-label="${need}, ${phoneText(phone)}">${phoneText(phone)}</a>`
    : `<a href="${page.url}" aria-label="${link}: ${need}">${link}${icon(art, 'out')}</a>`;
  return `<li${anchor ? ` id="${row.id}"` : ''}>${tile(art, row.tile)}<div class="who"><p class="org">${need}</p><p class="soft"><a href="${page.url}">${who.replace('&', '&amp;')}</a></p>
    ${closed.filter(({ until }) => until >= today).map(({ text, until }) => `<p class="state shut" data-until="${until}">${text}</p>`).join('')}
    ${soft(where)}${soft(hours)}${soft(note)}${unsure ? `<p class="maybe small">${icon(art, 'ask')}<span>${unsure}</span></p>` : ''}</div>
    <p class="reach">${emergency ? '<a class="now" href="tel:911" aria-label="Call 911 first">911</a>' : ''}${reach}</p></li>`;
}
