import { add, weekday, type Day } from '@danville-hub/schools/days.ts';
import { holiday } from './days.ts';
import type { Hauler } from './types.ts';

/** 1 is Monday, 5 is Friday. */
export type GarbageDay = 1 | 2 | 3 | 4 | 5;

export interface Pickup {
  day: Day;
  /** A holiday makes it a day late. */
  moved: boolean;
  /** The holiday that may change it, when the company's page doesn't say. */
  unsure?: string;
  /** That holiday is on the very day, not earlier in the week. */
  same: boolean;
  /** The company's list has ended. */
  lost: boolean;
}

/** The next pickup for someone with this garbage day, on or after a day. A holiday on Monday can move Friday's pickup too. */
export function pickup({ moved, unsure, through }: Hauler, from: Day, mine: GarbageDay): Pickup {
  // From the day before, because yesterday's pickup can be a day late.
  for (let usual = add(from, -1); ; usual = add(usual, 1)) {
    const late = moved.includes(usual);
    const day = late ? add(usual, 1) : usual;
    if (weekday(usual) !== mine || day < from) continue;
    const ended = usual > through;
    const week = Array.from({ length: mine }, (_, back) => add(usual, -back));
    const doubt = week.find((other) => (ended ? holiday(other) : unsure.includes(other)));
    return { day, moved: late, unsure: doubt && holiday(doubt), same: doubt === usual, lost: ended && Boolean(doubt) };
  }
}
