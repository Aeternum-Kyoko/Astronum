import { it, expect } from "vitest";
import {
  cancellations,
  degreeChecks,
  houseRoles,
  timingLinks,
  wars,
} from "../manualChecks";
import type { YogaFinding } from "../yogaAnalysis";

it("uses exactly two Pushkara ninths in each sign and the selected Bhaga table", () => {
  const bhagas = [21, 14, 18, 8, 19, 9, 24, 11, 23, 14, 19, 9];
  for (let i = 0; i < 12; i++) {
    expect(degreeChecks(i, bhagas[i]).offset).toBe(0);
    const positions = Array.from({ length: 9 }, (_, k) =>
      degreeChecks(i, (k * 10) / 3),
    ).filter((p) => p.pushkara);
    expect(positions.map((p) => p.ninth)).toEqual(
      [
        [7, 9],
        [3, 5],
        [6, 8],
        [1, 3],
      ][i % 4],
    );
  }
  expect(degreeChecks(0, 20 - 1e-7).pushkara).toBe(false);
  expect(degreeChecks(0, 20).pushkara).toBe(true);
});
it("distinguishes sandhi and the three water to fire junctions", () => {
  for (let i = 0; i < 12; i++) {
    expect(degreeChecks(i, 0).gandanta).toBe([0, 4, 8].includes(i));
    expect(degreeChecks(i, 80 / 3).gandanta).toBe([3, 7, 11].includes(i));
    expect(degreeChecks(i, 10 / 3).gandanta).toBe(false);
    expect(degreeChecks(i, 29).sandhi).toBe(true);
    expect(degreeChecks(i, 1.01).sandhi).toBe(false);
  }
});
it("war crosses zero, excludes luminaries and nodes, and excludes one degree", () => {
  expect(
    wars([
      { planet: "Sun", siderealLongitude: 0 },
      { planet: "Rahu", siderealLongitude: 0 },
      { planet: "Mars", siderealLongitude: 359.5 },
      { planet: "Mercury", siderealLongitude: 0 },
      { planet: "Venus", siderealLongitude: 1 },
    ]),
  ).toEqual([{ first: "Mars", second: "Mercury", gap: 0.5 }]);
});
it("checks exaltation lord separately and supports a Moon-only kendra", () => {
  const result = cancellations(
    [
      { planet: "Sun", signIndex: 6 },
      { planet: "Venus", signIndex: 2 },
      { planet: "Mars", signIndex: 4 },
      { planet: "Moon", signIndex: 1 },
    ],
    0,
  );
  expect(result[0].hits).toEqual([
    { lord: "Mars", exaltation: true, lunar: 4, lagna: null },
  ]);
  expect(
    cancellations(
      [
        { planet: "Sun", signIndex: 6 },
        { planet: "Venus", signIndex: 2 },
        { planet: "Mars", signIndex: 4 },
      ],
      0,
    )[0].hits,
  ).toEqual([]);
});
it("counts whole sign houses from each ascendant", () => {
  for (let i = 0; i < 12; i++)
    expect(houseRoles(i).badhaka).toBe([11, 9, 7][i % 3]);
  expect(houseRoles(0).maraka).toEqual(["Venus", "Venus"]);
  expect(houseRoles(11).obstructor).toBe("Mercury");
});
it("limits transit contacts to yoga members and sorts simultaneous links first", () => {
  const findings: YogaFinding[] = (["Moon", "Venus", "Mars"] as const).map(
    (p) => ({
      id: p,
      name: p,
      category: "raja",
      strength: "Strong",
      planets: [p],
      houses: [],
      formation: "",
      reasons: [],
      effect: "",
      activation: [],
    }),
  );
  const links = timingLinks(
    findings,
    ["Venus", "Moon"],
    [
      { planet: "Moon", siderealLongitude: 4 },
      { planet: "Mars", siderealLongitude: 18 },
      { planet: "Venus", siderealLongitude: 357 },
    ],
    [
      { planet: "Saturn", signIndex: 0, degree: 0 },
      { planet: "Sun", signIndex: 0, degree: 18 },
    ],
  );
  expect(links.map((r) => r.y.id)).toEqual(["Venus", "Moon"]);
  expect(links[0].contacts[0].gap).toBe(3);
  expect(links[1].contacts).toHaveLength(0);
});
