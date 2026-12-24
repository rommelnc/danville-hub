import calendar from '../calendar.yaml?raw';
import icons from '@danville-hub/design/art/icons.svg?url&no-inline';
import { readCalendar } from '../src/calendar.ts';
import { pacificToday } from '../src/days.ts';
import type { View } from '../src/page.ts';
import { summaryFor } from '../src/words.ts';

const today = pacificToday();
/** What the page shows before anyone picks anything, on the day the site is built. */
export const view: View = { years: readCalendar(calendar), today, asked: today, level: 'tk8', icons };

/** "Serving Alamo, Blackhawk, Danville, Diablo, San Ramon", read 2026-12-23. */
export const AREA = 'https://www.srvusd.net/About-Us/Superintendents-Office/Facts-and-Figures/';

export const description = summaryFor(view.years, today);
