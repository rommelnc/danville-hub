// The shape of services.yaml. Apart from services.ts, which reads the file, so that a page can send these rules to a browser.
import type { Day } from '@danville-hub/schools/days.ts';

/** In the order of `weekday`: 0 is Sunday. */
export const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'] as const;

export interface Range {
  from: Day;
  through: Day;
}
interface Read {
  /** A name in sources.yaml. */
  source: string;
  checked: Day;
}
/** On a 24-hour clock. A day that isn't there is closed. */
export type Hours = Partial<Record<(typeof WEEKDAYS)[number], [opens: number, closes: number]>>;

/** An office's own list of closings, and the days that list speaks for. */
export interface Closings extends Read {
  covers: Range;
  closed: Range[];
  early: { on: Day; closes: number }[];
}
export interface Hauler extends Read {
  /** The company, as people know it. */
  name: string;
  /** Pickups that come a day late. */
  moved: Day[];
  /** Holidays its page says nothing about. */
  unsure: Day[];
  /** The last day all this was worked out for. */
  through: Day;
  /** The week holiday trees go out. */
  trees: Range;
}
export interface Library extends Read {
  name: string;
  hours: Hours;
}
export interface Services {
  offices: Read & { name: string; hours: Hours; closings: Closings };
  /** The City of San Ramon's own list. */
  cityClosings: Closings;
  libraries: Record<'danville' | 'san-ramon', Library>;
  libraryClosings: Closings;
  garbage: Record<'republic' | 'aci', Hauler>;
}
