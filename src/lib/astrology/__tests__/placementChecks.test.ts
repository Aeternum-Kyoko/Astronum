import { expect, it } from "vitest";
import { calculateKundali } from "../kundali";
import { placementChecks, traceLords } from "../placementChecks";
it("distinguishes an exchange from a planet leading into one", () => {
  const path = traceLords("Sun", [
    { planet: "Sun", signIndex: 0 },
    { planet: "Mars", signIndex: 1 },
    { planet: "Venus", signIndex: 7 },
  ]);
  expect(path.cycle).toEqual(["Mars", "Venus"]);
  expect(path.path).toEqual(["Sun", "Mars", "Venus", "Mars"]);
  expect(traceLords("Moon", [{ planet: "Moon", signIndex: 3 }]).path).toEqual([
    "Moon",
  ]);
});
it("checks sign rather than house and keeps D1 out of repeats", () => {
  const chart = calculateKundali({
    name: "Test",
    date: "1990-04-12",
    time: "06:45:32",
    latitude: 26.9124,
    longitude: 75.7873,
    timezone: "Asia/Kolkata",
    place: "Jaipur",
  });
  const d9 = chart.divisionalCharts.D9;
  d9.ascendant.signIndex = chart.ascendant.signIndex;
  const result = placementChecks(chart);
  expect(result.lagna).toBe(true);
  for (const row of result.rows) {
    expect(row.same).toBe(row.p.signIndex === row.nav?.signIndex);
    expect(row.repeats.includes("D9")).toBe(row.same);
    expect(row.repeats).not.toContain("D1");
  }
});
