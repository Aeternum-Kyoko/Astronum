import { it, expect } from "vitest";
import { houseRoles, marakaEvidence } from "../manualChecks";
import { bhavaOf, sripatiBhavas } from "../bhavaChalit";

it("checks second and seventh lords from Aries through Pisces", () => {
  const pairs = [
    ["Venus", "Venus"],
    ["Mercury", "Mars"],
    ["Moon", "Jupiter"],
    ["Sun", "Saturn"],
    ["Mercury", "Saturn"],
    ["Venus", "Jupiter"],
    ["Mars", "Mars"],
    ["Jupiter", "Venus"],
    ["Saturn", "Mercury"],
    ["Saturn", "Moon"],
    ["Jupiter", "Sun"],
    ["Mars", "Mercury"],
  ];
  const lords = [
    "Mars",
    "Venus",
    "Mercury",
    "Moon",
    "Sun",
    "Mercury",
    "Venus",
    "Mars",
    "Jupiter",
    "Saturn",
    "Saturn",
    "Jupiter",
  ];
  for (let i = 0; i < 12; i++) {
    const roles = houseRoles(i);
    expect(roles.maraka).toEqual(pairs[i]);
    expect(roles.rulers.map((r) => r.lord)).toEqual([
      ...lords.slice(i),
      ...lords.slice(0, i),
    ]);
    expect(roles.obstructor).toBe(lords[(i + [10, 8, 6][i % 3]) % 12]);
  }
});
it("distinguishes sign companions from occupants and excludes self", () => {
  const [second, seventh] = marakaEvidence(0, [
    { planet: "Venus", signIndex: 1 },
    { planet: "Moon", signIndex: 1 },
    { planet: "Mars", signIndex: 6 },
  ]);
  expect(second.occupants.map((p) => p.planet)).toEqual(["Venus", "Moon"]);
  expect(seventh.occupants.map((p) => p.planet)).toEqual(["Mars"]);
  expect(second.companions.map((p) => p.planet)).toEqual(["Moon"]);
  expect(second.lord).toBe(seventh.lord);
});
it("includes each Sripati start and excludes its end through zodiac wrap", () => {
  const cusps = sripatiBhavas(352.2, 267.1);
  for (const b of cusps) {
    expect(bhavaOf(b.start, cusps)).toBe(b.house);
    expect(bhavaOf(b.madhya, cusps)).toBe(b.house);
    expect(bhavaOf(b.start - 0.00001, cusps)).toBe(
      b.house === 1 ? 12 : b.house - 1,
    );
  }
});
