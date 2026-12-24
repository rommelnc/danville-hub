/** The sun and the moon, where they really are over the valley. Rebuilt from preview/sky.js and preview/parts.js. */

/** Which part of the sky a drawing shows: compass direction of its left edge, degrees across, row of eye level, rows per degree up. */
export type View = readonly [left: number, across: number, eye: number, up: number];
interface Place {
  /** Compass direction and height, in degrees. */
  az: number;
  alt: number;
}

const R = Math.PI / 180;
const TILT = 23.4397 * R;
const LAT = 37.82 * R;
const LON = -122 * R;
/** How many rows a drawing has. */
const ROWS = 420;

/** The sun to a tenth of a degree or so, the moon to about one. Low-precision formulas from Meeus, "Astronomical Algorithms". */
export function sunAndMoon(now: Date): { sun: Place; moon: Place & { /** 0 to 1 */ lit: number; /** Which way the sun is, in degrees clockwise from straight up. */ turn: number } } {
  const days = now.getTime() / 864e5 + 2440587.5 - 2451545;
  /** From a place among the stars to a place over the valley. */
  const over = (lon: number, lat: number): Place => {
    const ascension = Math.atan2(Math.sin(lon) * Math.cos(TILT) - Math.tan(lat) * Math.sin(TILT), Math.cos(lon));
    const declination = Math.asin(Math.sin(lat) * Math.cos(TILT) + Math.cos(lat) * Math.sin(TILT) * Math.sin(lon));
    const hour = R * (280.16 + 360.9856235 * days) + LON - ascension;
    const alt = Math.asin(Math.sin(LAT) * Math.sin(declination) + Math.cos(LAT) * Math.cos(declination) * Math.cos(hour));
    const az = Math.atan2(Math.sin(hour), Math.cos(hour) * Math.sin(LAT) - Math.tan(declination) * Math.cos(LAT)) / R + 180;
    return { az: (az + 360) % 360, alt: alt / R };
  };
  const sunAt = R * (357.5291 + 0.98560028 * days);
  const sunLon = sunAt + R * (1.9148 * Math.sin(sunAt) + 0.02 * Math.sin(2 * sunAt)) + R * 282.9372;
  const moonAt = R * (134.963 + 13.064993 * days);
  /** How far the moon has moved from the sun, on average. */
  const apart = R * (297.85 + 12.190749 * days);
  const moonLon = R * (218.316 + 13.176396 * days) + R * (6.289 * Math.sin(moonAt) + 1.274 * Math.sin(2 * apart - moonAt) + 0.658 * Math.sin(2 * apart));
  const moonLat = R * 5.128 * Math.sin(R * (93.272 + 13.22935 * days));
  const moon = over(moonLon, moonLat);
  moon.alt -= 0.95 * Math.cos(moon.alt * R); // it is so near that it stands lower from the ground than from the middle of the Earth
  const sun = over(sunLon, 0);
  const between = (sun.az - moon.az) * R;
  const turn = Math.atan2(
    Math.cos(sun.alt * R) * Math.sin(between),
    Math.sin(sun.alt * R) * Math.cos(moon.alt * R) - Math.cos(sun.alt * R) * Math.sin(moon.alt * R) * Math.cos(between),
  ) / R;
  return { sun, moon: { ...moon, lit: (1 - Math.cos(moonLon - sunLon)) / 2, turn } };
}

/** Drawn only when they are really in this view. High ones show on wide screens, beside the words. */
export function orbsHtml(now: Date, [left, across, eye, up]: View): string {
  const { sun, moon } = sunAndMoon(now);
  const draw = (name: string, { az, alt }: Place, shape: string) => {
    const x = (az - left) / across;
    const y = (ROWS - eye + alt * up) / ROWS;
    if (alt < -1 || x < 0.02 || x > 0.97 || y > 2.3 || (y > 1 && x < 0.8)) return '';
    return `<svg class="orb ${name}${y > 1 ? ' high' : ''}" viewBox="-10 -10 20 20" style="--x:${x.toFixed(3)};--y:${y.toFixed(3)}">${shape}</svg>`;
  };
  // The lit half is a half circle, turned to face the sun. The other edge is half an ellipse, bulging out past half moon.
  const edge = `${(Math.abs(1 - 2 * moon.lit) * 10).toFixed(2)} 10 0 0 ${moon.lit > 0.5 ? 1 : 0}`;
  const lit = `<path d="M0-10A10 10 0 0 1 0 10A${edge} 0-10z" transform="rotate(${(moon.turn - 90).toFixed()})"/>`;
  return draw('sun', sun, '<circle r="10"/>') + (moon.lit > 0.03 ? draw('moon', moon, lit) : '');
}
