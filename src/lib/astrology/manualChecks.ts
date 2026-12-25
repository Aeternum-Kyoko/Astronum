import { SIGNS, SIGN_LORDS, type PlanetName } from "./constants";
import { EXALTATION_SIGN, getDignity } from "./dignity";
import type { CurrentTransit } from "./transits";
import type { PlanetPlacement } from "./types";
import type { YogaFinding } from "./yogaAnalysis";

// Jataka Parijata 1.58 table as given by Komilla Sutton, Pushkara part II.
// Zero-based ninths by fire, earth, air and water. Intervals are [start,end).
const ninths = [
  [6, 8],
  [2, 4],
  [5, 7],
  [0, 2],
];
const bhagas = [21, 14, 18, 8, 19, 9, 24, 11, 23, 14, 19, 9];
export function degreeChecks(sign: number, degree: number) {
  const target = bhagas[sign];
  const ninth = Math.min(8, Math.floor((degree * 9 + 1e-10) / 30));
  const edge = Math.min(degree, 30 - degree);
  const gandanta =
    (sign % 4 === 3 && ninth === 8) || (sign % 4 === 0 && ninth === 0);
  return {
    target,
    offset: Math.abs(degree - target),
    pushkara: ninths[sign % 4].includes(ninth),
    ninth: ninth + 1,
    edge,
    sandhi: edge <= 1,
    gandanta,
  };
}
type Spot = Pick<PlanetPlacement, "planet" | "signIndex">;
export function cancellations(planets: readonly Spot[], asc: number) {
  const moon = planets.find((p) => p.planet === "Moon");
  return planets
    .filter((p) => getDignity(p.planet, p.signIndex) === "Debilitated")
    .map((p) => {
      const hits = [p.signIndex, EXALTATION_SIGN[p.planet]!].flatMap(
        (sign, i) => {
          const lord = planets.find((x) => x.planet === SIGN_LORDS[sign]);
          if (!lord) return [];
          const house = (base: number) =>
            ((lord.signIndex - base + 12) % 12) + 1;
          const lagna = house(asc),
            lunar = moon ? house(moon.signIndex) : 0;
          const angular = (h: number) => [1, 4, 7, 10].includes(h);
          return angular(lagna) || angular(lunar)
            ? [
                {
                  lord: lord.planet,
                  exaltation: i === 1,
                  lagna: angular(lagna) ? lagna : null,
                  lunar: angular(lunar) ? lunar : null,
                },
              ]
            : [];
        },
      );
      return { planet: p.planet, hits };
    });
}
export function houseRoles(asc: number) {
  const lord = (h: number) => SIGN_LORDS[(asc + h - 1) % 12] as PlanetName;
  const badhaka = [11, 9, 7][asc % 3];
  const rulers = Array.from({ length: 12 }, (_, i) => ({
    house: i + 1,
    lord: lord(i + 1),
    sign: SIGNS[(asc + i) % 12],
  }));
  return {
    badhaka,
    obstructor: lord(badhaka),
    maraka: [lord(2), lord(7)],
    rulers,
  };
}
type Longitude = Pick<PlanetPlacement, "planet" | "siderealLongitude">;
const distance = (a: number, b: number) =>
  Math.min(Math.abs(a - b), 360 - Math.abs(a - b));
export function wars(planets: readonly Longitude[]) {
  const eligible = planets.filter((p) =>
    ["Mercury", "Venus", "Mars", "Jupiter", "Saturn"].includes(p.planet),
  );
  return eligible.flatMap((p, i) =>
    eligible.slice(i + 1).flatMap((other) => {
      const gap = distance(p.siderealLongitude, other.siderealLongitude);
      return gap < 1 ? [{ first: p.planet, second: other.planet, gap }] : [];
    }),
  );
}

export function timingLinks(
  findings: YogaFinding[],
  lords: readonly string[],
  planets: Longitude[],
  sky: Pick<CurrentTransit, "planet" | "signIndex" | "degree">[],
) {
  return findings
    .map((y) => {
      const running = y.planets.filter((p) => lords.includes(p));
      const contacts = sky
        .filter((t) => t.planet === "Jupiter" || t.planet === "Saturn")
        .flatMap((t) =>
          planets
            .filter((p) => y.planets.includes(p.planet))
            .flatMap((p) => {
              const gap = distance(
                t.signIndex * 30 + t.degree,
                p.siderealLongitude,
              );
              return gap <= 3 ? [{ from: t.planet, to: p.planet, gap }] : [];
            }),
        );
      return { y, running, contacts };
    })
    .filter((r) => r.running.length || r.contacts.length)
    .sort(
      (a, b) =>
        Number(!!b.running.length && !!b.contacts.length) -
        Number(!!a.running.length && !!a.contacts.length),
    );
}

// Whole-sign lordship always uses the natal ascendant, even in Chalit view.
export function marakaEvidence(asc: number, planets: readonly Spot[]) {
  const { rulers } = houseRoles(asc);
  return rulers
    .filter((r) => r.house === 2 || r.house === 7)
    .map((r) => {
      const lordPosition = planets.find((p) => p.planet === r.lord);
      const occupants = planets.filter((p) => SIGNS[p.signIndex] === r.sign);
      const companions = planets.filter(
        (p) => p.planet !== r.lord && p.signIndex === lordPosition?.signIndex,
      );
      return { ...r, occupants, companions };
    });
}
