import { STALE_AFTER_DAYS, type Content } from '@danville-hub/content';
import type { Town } from '@danville-hub/design/astro/towns.ts';
import type { SchoolYear } from '@danville-hub/schools';
import { haulerOf, libraryOf } from '../today/lines.ts';
import type { Services } from '../today/types.ts';
import { find, rowId } from '../who/list.ts';
import { offices, type Office } from '../who/offices.ts';
import type { Art } from '../who/row.ts';
import type { FrontData } from './draw.ts';

interface From extends Art {
  content: Content;
  services: Services;
  years: SchoolYear[];
  town: Town;
  to: (path: `/${string}`) => string;
}

/** Everything the front page needs to work out any day by itself in the browser. */
export function frontData({ content, services, years, town, to, icons, tiles }: From): FrontData {
  const read = [services.offices, services.offices.closings, services.cityClosings, libraryOf(services, town), services.libraryClosings, haulerOf(services, town)];
  const row = (wanted: (office: Office) => boolean) => {
    const office = offices.find(wanted);
    if (!office) throw new Error('hub/src/who/offices.ts has no row for a line on the front page');
    return `${to(`/who/${town}/`)}#${rowId(office)}`;
  };
  return {
    town,
    years,
    services,
    icons,
    tiles,
    staleAfter: STALE_AFTER_DAYS,
    pages: Object.fromEntries(
      read.map(({ source, checked }) => {
        const { publisher, title, url } = find(content.sources, source);
        return [source, { title: `${publisher}: ${title}`, url, checked }];
      }),
    ),
    school: to('/school/'),
    // Straight to the row with the number.
    offices: row(({ phone }) => phone === 'danville-office-phone'),
    library: row(({ need }) => need === libraryOf(services, town).name),
  };
}
