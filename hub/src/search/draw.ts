// Draws what the search found, as HTML. Our own words go in as they are; anything typed is escaped first.
import type { Town } from '@danville-hub/design/astro/towns.ts';
import { say, type Day } from '@danville-hub/schools/days.ts';
import { long } from '@danville-hub/schools/words.ts';
import type { Page, Results, School } from '@danville-hub/search';
import { dial, phoneText } from '../phone.ts';
import type { Card } from './cards.ts';
import type { Dated, Guide, HubCatalog, OfficeHit } from './catalog.ts';
import type { Found, SearchData } from './data.ts';
import { saysAbout } from './says.ts';

export interface Around {
  data: SearchData;
  catalog: HubCatalog;
  today: Day;
  /** The town the reader is seeing. */
  town: Town;
  /** Where the shared drawings are, and where people report a mistake. */
  icons: string;
  tiles: string;
  report: string;
}

export const escape = (text: string) => text.replace(/[&<>"']/g, (letter) => `&#${letter.charCodeAt(0)};`);
const capitals = (name: string) => name.replace(/\b[a-z]/g, (letter) => letter.toUpperCase());
const icon = ({ icons }: Around, name: string) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><use href="${icons}#icon-${name}"/></svg>`;
const tile = ({ tiles }: Around, name: string) => `<svg class="tile" viewBox="0 0 44 44" aria-hidden="true"><use href="${tiles}#tile-${name}"/></svg>`;
const hit = (first: string, rest: string[], after = '') => `<div class="hit"><strong>${first}</strong>${rest.map((line) => `<p>${line}</p>`).join('')}${after}</div>`;

/** 911 and 988, always under the box. Loud: before a guess, because we may have missed what someone means. */
export const SOS = '<a href="tel:911">Emergency: <b>911</b></a><a href="tel:988">In crisis: <b>988</b></a>';
const LOUD = '<p class="sos loud"><span>In danger? <a href="tel:911">Call <b>911</b></a></span><span>In crisis? <a href="tel:988">Call</a> or <a href="sms:988">text <b>988</b></a></span></p>';

/** The buttons come after the first lines, on the screen of a small phone. What only some people need comes after them. */
export function cardHtml({ title, text, spanish, buttons, care, sources }: Card, around: Around): string {
  const button = ({ says, phone, text: sms }: Card['buttons'][number], i: number) =>
    `<a class="btn${i > 0 ? ' quiet' : ''}" href="${sms ? `sms:${phone}` : dial(phone)}">${sms ? '' : icon(around, 'phone')}<span>${says.replace('&', '&amp;')} <span class="num">${phoneText(phone)}</span></span></a>`;
  const [first, ...rest] = text.map((line) => `<p>${line.replaceAll('&', '&amp;')}</p>`);
  return `<div class="hit ${care ? 'care' : 'urgent'}" role="alert"><strong>${title}</strong>
    ${first ?? ''}
    <p lang="es">${spanish}</p>
    <p class="do">${buttons.map(button).join('')}</p>
    ${rest.join('')}
    ${sources.length > 0 ? `<p class="small">From ${sources.map(({ publisher, title: page, url }) => `<a href="${url}">${`${publisher}: ${page}`.replace('&', '&amp;')}</a>`).join(', ')}</p>` : ''}</div>`;
}

function officeRow(row: Found, around: Around): string {
  const { need, who, page, closed, where, hours, note, unsure, emergency, phone, link } = row;
  const soft = (words: string | undefined) => (words ? `<p class="soft">${words}</p>` : '');
  const reach = phone
    ? `<a class="${phone === '911' ? 'now' : 'num'}" href="${dial(phone)}" aria-label="${need}, ${phoneText(phone)}">${phoneText(phone)}</a>`
    : `<a href="${page.url}" aria-label="${link}: ${need}">${link}${icon(around, 'out')}</a>`;
  return `<li>${tile(around, row.tile)}<div class="who"><p class="org">${need}</p><p class="soft"><a href="${page.url}">${who.replace('&', '&amp;')}</a></p>
    ${closed.filter(({ until }) => until >= around.today).map(({ text }) => `<p class="state shut">${text}</p>`).join('')}
    ${soft(where)}${soft(hours)}${soft(note)}${unsure ? `<p class="maybe small">${icon(around, 'ask')}<span>${unsure}</span></p>` : ''}</div>
    <p class="reach">${emergency ? '<a class="now" href="tel:911" aria-label="Call 911 first">911</a>' : ''}${reach}</p></li>`;
}
const calls = (title: string, hits: readonly OfficeHit[], around: Around) =>
  `<h2>${title}</h2><ul class="calls">${hits.map(({ row }) => officeRow(row, around)).join('')}</ul>`;

const pages = (title: string, list: readonly Guide[], around: Around) =>
  `<h2>${title}</h2><ul class="list">${list
    .map(({ href, title: name, more, tile: pic }) => `<li><a class="row" href="${href}">${pic ? tile(around, pic) : ''}<span class="need">${name}</span><span class="to">${more}</span><span class="act">${icon(around, 'go')}</span></a></li>`)
    .join('')}</ul>`;

const short = (day: Day) => say(day, { month: 'long', day: 'numeric' });
/** Each date with its page. What repeats ("Friday’s garbage…" twice) is said once, with its next three dates. */
function dates(title: string, list: readonly Dated[], { data }: Around): string {
  const line = (name: string) => {
    const same = list.filter((event) => event.title === name);
    const on = same.slice(0, 3).map(({ on: only, from, to }) => (only ? long(only) : to && to !== from ? `${short(from)} to ${short(to)}` : long(from))).join('<br>');
    const page = data.pages[same[0]!.source]!;
    return `<li><div class="row"><span class="need">${name}</span><span class="to">${on}${same.length > 1 ? '<br>' : '. '}<a href="${page.url}">${same.length > 3 ? 'See the rest at ' : ''}${page.publisher}</a></span></div></li>`;
  };
  return `<h2>${title}</h2><ul class="list plain">${[...new Set(list.map(({ title: name }) => name))].map(line).join('')}</ul>`;
}

function placeCard({ name, town, moved }: NonNullable<Results<Town>['place']>, { data }: Around): string {
  const said = capitals(name);
  const county = town !== 'danville' && town !== 'san-ramon';
  const fact = county
    ? `${said} isn’t a town or city, so the county handles permits there.`
    : said === 'Danville'
      ? 'The town handles permits, police and parks inside the town limits. With a Danville address outside them, the county handles permits.'
      : `${said === data.towns[town] ? '' : `${said} is part of ${data.towns[town]}. `}The city handles permits, police and parks there.`;
  const change = moved ? `<p class="do"><button type="button" class="btn" data-town="${town}">Switch to ${data.towns[town]}</button></p>` : '';
  return hit(said, [fact, ...(moved ? [] : ['That’s the town you’re seeing now.'])], change);
}

const schoolCard = ({ name, kind, href }: School) =>
  hit(`${name} ${kind}`, ['Report a sick day, call the office, or find the bell schedule.'], `<p class="do"><a class="btn" href="${href}">Open its page</a></p>`);

function askedCard(asked: NonNullable<Results<Town>['asked']>, town: Town, { data, catalog, today }: Around): string {
  const [first = '', ...rest] = saysAbout(asked, town, today, data);
  const about = asked.about === 'hours' ? data.pages[asked.office === 'library' ? data.services.libraryClosings.source : data.services.offices.closings.source] : undefined;
  const year = asked.about === 'school' ? catalog.schoolDay(asked.day) : asked.about === 'no-such-day' || about ? undefined : catalog.schoolYear;
  const link = about ? `<p class="small">From <a href="${about.url}">${about.publisher}</a></p>` : year ? `<p><a href="${year}">See the whole school year</a></p>` : '';
  return hit(first, rest, link);
}

/** What the page shows before anything is typed. It is also what people without scripts see. */
export const startHtml = (around: Around) => pages('What do you need to do?', [...around.catalog.guides, ...around.catalog.inTown(around.town).answers], around);

/** 911 and 988 come before a guess, a misspelling or a safety office: someone may be in danger and have said it another way. */
const isLoud = ({ found, danger, everyday, groups }: Results<Town>) =>
  !danger && (['closest', 'none', 'spelling'].includes(found) || (!everyday && groups.some(({ kind, items }) => kind === 'offices' && (items as OfficeHit[])[0]?.safety)));

export function resultsHtml(found: Results<Town>, around: Around): string {
  if (found.found === 'empty') return startHtml(around);
  const { data, catalog, report } = around;
  const { danger, place, school, asked, groups, town } = found;
  const forPlace = place && place.moved ? ` for ${capitals(place.name)}` : '';
  const html = [danger ? cardHtml(data.cards[danger], around) : ''];
  if (isLoud(found)) html.push(LOUD);
  if (found.found === 'closest') html.push('<p class="close-by">We don’t have exactly that. This is the closest:</p>');
  if (found.found === 'none') html.push(hit('We don’t have that yet.', [`We won’t guess. <a href="${report}">Tell us what you were looking for</a> on GitHub, a public site, with a free account. Please leave out names and anything private.`]));
  if (place) html.push(placeCard(place, around));
  if (school) html.push(schoolCard(school));
  if (asked) html.push(askedCard(asked, town, around));
  if (found.fixed) html.push(`<p class="close-by">Did you mean <b>${escape(found.fixed)}</b>?</p>`);
  for (const group of groups) {
    // The search hands back the same objects the catalog gave it.
    if (group.kind === 'offices') html.push(calls(found.found === 'none' ? 'You could also try' : `Who to call${forPlace}`, group.items as OfficeHit[], around));
    else if (group.kind === 'dates') html.push(dates(group.on ? (asked ? 'Also that day' : long(group.on)) : 'Dates', group.items as Dated[], around));
    else html.push(pages({ answers: `Guides for ${data.towns[town]}`, guides: 'Guides', site: 'This site' }[group.kind], group.items as (Page & Guide)[], around));
  }
  if (found.found === 'none') html.push(pages('Or look here', catalog.guides.filter(({ href }) => href.endsWith('/who/')), around));
  return html.join('');
}

/** One line for a screen reader, read out as the list changes. A danger card speaks for itself. */
export function statusOf(results: Results<Town>): string {
  const { found, danger, groups, asked, place, school } = results;
  if (danger || found === 'empty') return '';
  const help = isLoud(results) ? ' In danger, call 911. In crisis, call or text 988.' : '';
  if (found === 'none') return `We don’t have that yet.${help}`;
  const count = groups.reduce((sum, { items }) => sum + items.length, 0) + [asked, place, school].filter(Boolean).length;
  return `${found === 'closest' ? 'Nothing fits exactly. ' : ''}${count} ${count === 1 ? 'result' : 'results'}.${help}`;
}
