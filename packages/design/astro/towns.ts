import alamo from '../skylines/alamo.svg?url&no-inline';
import blackhawk from '../skylines/blackhawk.svg?url&no-inline';
import danville from '../skylines/danville.svg?url&no-inline';
import diablo from '../skylines/diablo.svg?url&no-inline';
import sanRamon from '../skylines/san-ramon.svg?url&no-inline';

/** Each town's name and its view. `px` and `py` say where the summit is in the drawing, from tools/skyline.py. */
export const towns = {
  danville: { name: 'Danville', drawing: `${danville}#skyline-danville`, px: 0.655, py: 0.233 },
  'san-ramon': { name: 'San Ramon', drawing: `${sanRamon}#skyline-san-ramon`, px: 0.6, py: 0.288 },
  alamo: { name: 'Alamo', drawing: `${alamo}#skyline-alamo`, px: 0.47, py: 0.379 },
  blackhawk: { name: 'Blackhawk', drawing: `${blackhawk}#skyline-blackhawk`, px: 0.4, py: 0.352 },
  diablo: { name: 'Diablo', drawing: `${diablo}#skyline-diablo`, px: 0.45, py: 0.298 },
};

export type Town = keyof typeof towns;
