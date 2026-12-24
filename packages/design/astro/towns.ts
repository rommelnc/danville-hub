import alamo from '../skylines/alamo.svg?url&no-inline';
import blackhawk from '../skylines/blackhawk.svg?url&no-inline';
import danville from '../skylines/danville.svg?url&no-inline';
import diablo from '../skylines/diablo.svg?url&no-inline';
import sanRamon from '../skylines/san-ramon.svg?url&no-inline';
import type { View } from './orbs.ts';

/** Each town's name and its view. `px` and `py` say where the summit is in the drawing, and `view` which part of the sky it shows, from tools/skyline.py. */
export const towns = {
  danville: { name: 'Danville', drawing: `${danville}#skyline-danville`, px: 0.655, py: 0.233, view: [-11.8, 92, 318, 39.1] },
  'san-ramon': { name: 'San Ramon', drawing: `${sanRamon}#skyline-san-ramon`, px: 0.6, py: 0.288, view: [-35.4, 84, 306, 45.7] },
  alamo: { name: 'Alamo', drawing: `${alamo}#skyline-alamo`, px: 0.47, py: 0.379, view: [28, 92, 330, 32.2] },
  blackhawk: { name: 'Blackhawk', drawing: `${blackhawk}#skyline-blackhawk`, px: 0.4, py: 0.352, view: [-31.1, 86, 330, 31.6] },
  diablo: { name: 'Diablo', drawing: `${diablo}#skyline-diablo`, px: 0.45, py: 0.298, view: [-3.9, 92, 338, 26.1] },
} satisfies Record<string, { name: string; drawing: string; px: number; py: number; view: View }>;

export type Town = keyof typeof towns;
