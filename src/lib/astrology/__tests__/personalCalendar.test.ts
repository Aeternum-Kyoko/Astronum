import { describe, expect, it } from "vitest";
import { calculateKundali } from "../kundali";
import { periodsAt } from "../dashaTree";
import { personalMonth, dashaChanges } from "../personalCalendar";
import { SIGNS, type PlanetName } from "../constants";
import { siderealLongitude } from "../ephemeris";

const chart = calculateKundali(
  {
    name: "Test",
    date: "1990-04-12",
    time: "06:45:32",
    latitude: 26.9124,
    longitude: 75.7873,
    timezone: "Asia/Kolkata",
    place: "Jaipur",
  },
  "en",
  { ayanamsa: "raman" },
);
describe("personal calendar", () => {
  it("uses the local month and selected ayanamsa for ordered sign changes", () => {
    const events = personalMonth(chart, "2027-02");
    expect(events.map((e) => e.time)).toEqual(
      events.map((e) => e.time).sort((a, b) => a - b),
    );
    expect(events.filter((e) => e.type === "transit").length).toBeGreaterThan(
      10,
    );
    for (const { time, title, type } of events) {
      expect(time).toBeGreaterThanOrEqual(
        Date.parse("2027-02-01T00:00:00+05:30"),
      );
      expect(time).toBeLessThan(Date.parse("2027-03-01T00:00:00+05:30"));
      if (type === "transit") {
        const [body, sign] = title.split(" enters ");
        const at = (delta: number) =>
          SIGNS[
            Math.floor(
              siderealLongitude(
                body as PlanetName,
                new Date(time + delta),
                "raman",
              ) / 30,
            )
          ];
        expect(at(-2000)).not.toBe(sign);
        expect(at(2000)).toBe(sign);
      }
    }
  });
  it("opens the new dasha chain once at a period boundary", () => {
    const events = dashaChanges(chart, Date.UTC(2027, 0), Date.UTC(2028, 0));
    expect(events.length).toBeGreaterThan(0);
    for (const event of events) {
      expect(event.detail).toBe(
        periodsAt(chart.dashas, new Date(event.time), 3)
          .map((p) => p.lord)
          .join(" › "),
      );
      expect(dashaChanges(chart, event.time, event.time + 1)).toEqual([event]);
      expect(dashaChanges(chart, event.time - 1, event.time)).toEqual([]);
    }
  });
});
