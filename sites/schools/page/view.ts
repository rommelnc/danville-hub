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

/** "S.I.T.E.S. In Session" July 1-13 and June 14-30, read 2026-12-23. */
export const SITES =
  'https://d16k74nzx9emoe.cloudfront.net/2dd4c854-18a5-4472-922d-e4c1eda0623c/26-27%20SITES%20Instructional%20Calendar%20Board%20Approved%2011-19-24.pdf';

export const description = summaryFor(view.years, today);
