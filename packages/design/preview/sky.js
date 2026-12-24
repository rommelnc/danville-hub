// Where the sun and moon really are over the valley, to about a degree. Low-precision formulas from Meeus, "Astronomical Algorithms".
const R = Math.PI / 180, TILT = 23.4397 * R, LAT = 37.82 * R, LON = -122 * R;

function toSky(ra, dec, t) {
  const h = R * (280.16 + 360.9856235 * t) + LON - ra;
  const alt = Math.asin(Math.sin(LAT) * Math.sin(dec) + Math.cos(LAT) * Math.cos(dec) * Math.cos(h));
  const az = Math.atan2(Math.sin(h), Math.cos(h) * Math.sin(LAT) - Math.tan(dec) * Math.cos(LAT)) / R + 180;
  return { az: (az + 360) % 360, alt: alt / R };
}
const place = (lon, lat) => [Math.atan2(Math.sin(lon) * Math.cos(TILT) - Math.tan(lat) * Math.sin(TILT), Math.cos(lon)), Math.asin(Math.sin(lat) * Math.cos(TILT) + Math.cos(lat) * Math.sin(TILT) * Math.sin(lon))];

/** date: a real moment. Returns compass direction and height in degrees, how much of the moon is lit (0 to 1), and which way its lit side faces (degrees clockwise from straight up). */
export function sunAndMoon(date) {
  const t = date / 864e5 + 2440587.5 - 2451545;
  const m = R * (357.5291 + 0.98560028 * t);
  const sunLon = m + R * (1.9148 * Math.sin(m) + 0.02 * Math.sin(2 * m)) + R * 282.9372;
  const mm = R * (134.963 + 13.064993 * t), f = R * (93.272 + 13.22935 * t);
  const apart = R * (297.85 + 12.190749 * t);
  const moonLon = R * (218.316 + 13.176396 * t) + R * (6.289 * Math.sin(mm) + 1.274 * Math.sin(2 * apart - mm) + 0.658 * Math.sin(2 * apart)), moonLat = R * 5.128 * Math.sin(f);
  const moon = toSky(...place(moonLon, moonLat), t);
  moon.alt -= 0.95 * Math.cos(moon.alt * R); // it is so near that it stands lower from the ground than from the middle of the Earth
  const sun = toSky(...place(sunLon, 0), t), d = (sun.az - moon.az) * R;
  const turn = Math.atan2(Math.cos(sun.alt * R) * Math.sin(d), Math.sin(sun.alt * R) * Math.cos(moon.alt * R) - Math.cos(sun.alt * R) * Math.sin(moon.alt * R) * Math.cos(d)) / R;
  return { sun, moon: { ...moon, lit: (1 - Math.cos(moonLon - sunLon)) / 2, turn } };
}
