import * as Astronomy from "astronomy-engine";
import { ayanamsaDegrees, normalizeDegrees, type Ayanamsa } from "./ayanamsa";

const TROPICAL_BODIES = {
  Sun: Astronomy.Body.Sun,
  Moon: Astronomy.Body.Moon,
  Mercury: Astronomy.Body.Mercury,
  Venus: Astronomy.Body.Venus,
  Mars: Astronomy.Body.Mars,
  Jupiter: Astronomy.Body.Jupiter,
  Saturn: Astronomy.Body.Saturn,
} as const;

/** Tropical geocentric ecliptic longitude (true equinox of date), in degrees. */
function tropicalLongitude(body: Astronomy.Body, date: Date): number {
  const vec = Astronomy.GeoVector(body, date, true);
  const ecl = Astronomy.Ecliptic(vec);
  return normalizeDegrees(ecl.elon);
}

/**
 * Mean lunar ascending node longitude (Meeus, Astronomical Algorithms ch. 47),
 * tropical, degrees. Used as Rahu; Ketu is always exactly opposite.
 */
function meanLunarNodeLongitude(date: Date): number {
  const J2000 = Date.UTC(2000, 0, 1, 12, 0, 0);
  const T = (date.getTime() - J2000) / 86400000 / 36525;
  const omega =
    125.0445479 -
    1934.1362891 * T +
    0.0020754 * T * T +
    (T * T * T) / 467441 -
    (T * T * T * T) / 60616000;
  return normalizeDegrees(omega);
}

export interface RawPositions {
  tropicalLongitudes: Record<string, number>;
  trueObliquity: number;
  greenwichSiderealHours: number;
}

function obliquityAndSiderealTime(date: Date): { trueObliquity: number; greenwichSiderealHours: number } {
  const tilt = Astronomy.e_tilt(Astronomy.MakeTime(date));
  const gst = Astronomy.SiderealTime(date);
  return { trueObliquity: tilt.tobl, greenwichSiderealHours: gst };
}

export function computeRawPositions(date: Date): RawPositions {
  const tropicalLongitudes: Record<string, number> = {};
  for (const [name, body] of Object.entries(TROPICAL_BODIES)) {
    tropicalLongitudes[name] = tropicalLongitude(body, date);
  }
  const rahu = meanLunarNodeLongitude(date);
  tropicalLongitudes.Rahu = rahu;
  tropicalLongitudes.Ketu = normalizeDegrees(rahu + 180);

  return { tropicalLongitudes, ...obliquityAndSiderealTime(date) };
}

/** Is the body moving backward in ecliptic longitude at this moment? */
export function isRetrograde(bodyName: keyof typeof TROPICAL_BODIES, date: Date): boolean {
  const body = TROPICAL_BODIES[bodyName];
  const dayMs = 86400000;
  const before = tropicalLongitude(body, new Date(date.getTime() - dayMs));
  const after = tropicalLongitude(body, new Date(date.getTime() + dayMs));
  let delta = after - before;
  if (delta > 180) delta -= 360;
  if (delta < -180) delta += 360;
  return delta < 0;
}

/** Signed daily motion in degrees/day (negative when retrograde), via a symmetric 1-day finite difference. */
export function dailyMotion(bodyName: keyof typeof TROPICAL_BODIES, date: Date): number {
  const body = TROPICAL_BODIES[bodyName];
  const dayMs = 86400000;
  const before = tropicalLongitude(body, new Date(date.getTime() - dayMs));
  const after = tropicalLongitude(body, new Date(date.getTime() + dayMs));
  let delta = after - before;
  if (delta > 180) delta -= 360;
  if (delta < -180) delta += 360;
  return delta / 2;
}

/** True (not house-based) day/night determination — is the Sun above the horizon at this moment and place? Used for Kaala Bala's Nathonnata component. */
export function isDaytimeBirth(date: Date, latitude: number, longitude: number): boolean {
  const observer = new Astronomy.Observer(latitude, longitude, 0);
  const equator = Astronomy.Equator(Astronomy.Body.Sun, date, observer, true, true);
  const horizon = Astronomy.Horizon(date, observer, equator.ra, equator.dec, "normal");
  return horizon.altitude > 0;
}

/**
 * Tropical ecliptic longitude of the Ascendant (Lagna) and Midheaven, in degrees.
 * Standard spherical-astronomy formulas from the local sidereal time, geographic
 * latitude, and true obliquity of the ecliptic.
 */
export function computeAscendantAndMidheaven(
  date: Date,
  latitude: number,
  longitude: number
): { ascendant: number; midheaven: number } {
  const { trueObliquity, greenwichSiderealHours } = obliquityAndSiderealTime(date);

  const lstHours = normalizeDegrees((greenwichSiderealHours + longitude / 15) * 15) / 15;
  const ramc = lstHours * 15; // right ascension of the meridian, in degrees

  const rad = Math.PI / 180;
  const eps = trueObliquity * rad;
  const phi = latitude * rad;
  const ramcRad = ramc * rad;

  const ascY = Math.cos(ramcRad);
  const ascX = -(Math.sin(ramcRad) * Math.cos(eps) + Math.tan(phi) * Math.sin(eps));
  const ascendant = normalizeDegrees(Math.atan2(ascY, ascX) / rad);

  const mcY = Math.sin(ramcRad);
  const mcX = Math.cos(ramcRad) * Math.cos(eps);
  const midheaven = normalizeDegrees(Math.atan2(mcY, mcX) / rad);

  return { ascendant, midheaven };
}

/** Right ascension of the meridian and the true obliquity, in degrees — what house systems such as Placidus start from. */
export function meridianAndObliquity(date: Date, longitude: number): { ramc: number; obliquity: number } {
  const { trueObliquity, greenwichSiderealHours } = obliquityAndSiderealTime(date);
  return { ramc: normalizeDegrees((greenwichSiderealHours + longitude / 15) * 15), obliquity: trueObliquity };
}

/** Sidereal longitudes of just the Sun and Moon — the cheap subset Panchang calculations need, often many times over. */
export function siderealSunMoon(date: Date, convention: Ayanamsa = "lahiri"): { sun: number; moon: number } {
  const ayanamsa = ayanamsaDegrees(date, convention);
  return {
    sun: normalizeDegrees(tropicalLongitude(Astronomy.Body.Sun, date) - ayanamsa),
    moon: normalizeDegrees(tropicalLongitude(Astronomy.Body.Moon, date) - ayanamsa),
  };
}

/**
 * Next rise (direction +1) or set (−1) of the Sun or Moon after `after`, within
 * `limitDays`, or null if none (polar day/night, or the Moon skipping a day).
 */
export function nextRiseSet(
  body: "Sun" | "Moon",
  direction: 1 | -1,
  after: Date,
  latitude: number,
  longitude: number,
  limitDays = 1
): Date | null {
  const observer = new Astronomy.Observer(latitude, longitude, 0);
  const t = Astronomy.SearchRiseSet(Astronomy.Body[body], observer, direction, after, limitDays);
  return t ? t.date : null;
}

export type TransitBody = keyof typeof TROPICAL_BODIES | "Rahu" | "Ketu";

/** Sidereal longitude of one body — much cheaper than computeRawPositions when scanning dates. */
export function siderealLongitude(body: TransitBody, date: Date, convention: Ayanamsa = "lahiri"): number {
  const tropical =
    body === "Rahu"
      ? meanLunarNodeLongitude(date)
      : body === "Ketu"
        ? normalizeDegrees(meanLunarNodeLongitude(date) + 180)
        : tropicalLongitude(TROPICAL_BODIES[body], date);
  return normalizeDegrees(tropical - ayanamsaDegrees(date, convention));
}
