import { describe, expect, it } from "vitest";
import { ayanamsaDegrees } from "../ayanamsa";
import { calculateAstrology } from "../calculation";
import { astrologySettingsSchema } from "../settings";

const birth = {
  name: "Example", date: "1990-04-12", time: "06:45",
  place: "Delhi", latitude: 28.61, longitude: 77.21, timezone: "Asia/Kolkata",
  timeAccuracy: "approximate" as const,
};
const at = new Date("2026-12-09T00:00:00Z");

describe("configurable astrology", () => {
  it("matches the published Julian-date reference anchors", () => {
    const epoch = new Date("1899-12-31T12:00:00Z");
    expect(ayanamsaDegrees(epoch, "raman")).toBeCloseTo(21.01444, 6);
    expect(ayanamsaDegrees(epoch, "krishnamurti")).toBeCloseTo(22.363889, 6);
    expect(ayanamsaDegrees(new Date("2000-01-01T12:00:00Z"), "lahiri")).toBeCloseTo(23.853222, 6);
  });

  it("uses the chosen ayanamsa for natal and transit longitudes", () => {
    const lahiri = calculateAstrology(birth, astrologySettingsSchema.parse({ systems: [] }), at, "en");
    const raman = calculateAstrology(birth, astrologySettingsSchema.parse({ ayanamsa: "raman", systems: [] }), at, "en");
    expect(lahiri.natal.utcDate).toBe("1990-04-12T01:15:00.000Z");
    expect(lahiri.natal.timeAccuracy).toBe("approximate");
    expect(raman.natal.planets[0].siderealLongitude - lahiri.natal.planets[0].siderealLongitude)
      .toBeCloseTo(lahiri.natal.ayanamsaDegrees - raman.natal.ayanamsaDegrees, 8);
    expect(raman.transits[0].longitude - lahiri.transits[0].longitude)
      .toBeCloseTo(ayanamsaDegrees(at, "lahiri") - ayanamsaDegrees(at, "raman"), 8);
    expect(raman.natal.panchang.tithi).toBe(lahiri.natal.panchang.tithi);
    expect(raman.systems).toEqual({});
  });

  it("includes only selected systems and produces reproducible Parashari results", () => {
    const settings = astrologySettingsSchema.parse({ systems: ["parashari", "jaimini", "yogini"] });
    const result = calculateAstrology(birth, settings, at, "en");
    expect(Object.keys(result.systems)).toEqual(["parashari", "jaimini", "yogini"]);
    expect(result.systems.parashari?.vimshottari.currentMaha?.start.getTime()).toBeLessThan(at.getTime());
    expect(result).toEqual(calculateAstrology(birth, settings, at, "en"));
  });

  it("keeps KP on its own zodiac when the natal ayanamsa changes", () => {
    const options = { systems: ["kp"] };
    const lahiri = calculateAstrology(birth, astrologySettingsSchema.parse(options), at, "en");
    const raman = calculateAstrology(birth, astrologySettingsSchema.parse({ ...options, ayanamsa: "raman" }), at, "en");
    const first = lahiri.systems.kp;
    const second = raman.systems.kp;
    if (!first || !second || "unavailable" in first || "unavailable" in second) throw new Error("Expected KP results");
    expect(second.planets.map(({ subLord }) => subLord)).toEqual(first.planets.map(({ subLord }) => subLord));
    expect(second.cusps).toEqual(first.cusps);
  });
});
