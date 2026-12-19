import { describe, expect, it } from "vitest";
import { POST as compare } from "./compare/route";
import { GET as panchang } from "../panchang/route";
import { POST as match } from "../matching/route";
import { POST as annual } from "../kundali/annual/route";
import { NextRequest } from "next/server";
import { calculateKundali } from "@/lib/astrology/kundali";
import { siderealLongitude } from "@/lib/astrology/ephemeris";
import { computeVarshphal } from "@/lib/astrology/varshphal";

const birth = {
  name: "Example", date: "1990-04-12", time: "06:45",
  place: "Delhi", latitude: 28.61, longitude: 77.21, timezone: "Asia/Kolkata",
};
const at = "2026-12-09T00:00:00Z";
const request = (path: string, body: unknown) => new NextRequest(`http://localhost/api/${path}`, {
  method: "POST", body: JSON.stringify(body),
});

describe("shared ayanamsa across astrology tools", () => {
  it("reports changed placements across all three conventions", async () => {
    const response = await compare(request("astrology/compare", { birth, at }));
    const data = await response.json();
    expect(response.status).toBe(200);
    expect(data.charts.map((chart: { ayanamsa: string }) => chart.ayanamsa)).toEqual(["lahiri", "raman", "krishnamurti"]);
    expect(data.planets).toHaveLength(9);
    expect(data.planets.some((planet: { changes: { divisionalCharts: string[] } }) => planet.changes.divisionalCharts.length > 0)).toBe(true);
  });

  it("keeps the same astronomical sunrise and tithi when the zodiac offset changes", async () => {
    const url = "http://localhost/api/panchang?date=2026-12-09&latitude=28.61&longitude=77.21&timezone=Asia%2FKolkata";
    const lahiri = await panchang(new Request(url)).json();
    const raman = await panchang(new Request(`${url}&ayanamsa=raman`)).json();
    expect(raman.ayanamsa).toBe("raman");
    expect(raman.panchang.sunrise).toBe(lahiri.panchang.sunrise);
    expect(raman.panchang.tithi).toEqual(lahiri.panchang.tithi);
    expect(panchang(new Request(`${url}&ayanamsa=unknown`)).status).toBe(400);
  });

  it("uses the selected chart convention for both matching partners", async () => {
    const girl = { ...birth, date: "1991-07-20" };
    const response = await match(request("matching", { boy: birth, girl, ayanamsa: "raman" }));
    const lunar = (input: typeof birth) => calculateKundali(input, "en", { ayanamsa: "raman" }).planets.find((planet) => planet.planet === "Moon");
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      ayanamsa: "raman",
      boy: { nakshatra: lunar(birth)?.nakshatra, pada: lunar(birth)?.pada },
      girl: { nakshatra: lunar(girl)?.nakshatra, pada: lunar(girl)?.pada },
    });
  });

  it("reaches the natal solar longitude in the chosen zodiac for Varshphal", async () => {
    const chart = calculateKundali(birth, "en", { ayanamsa: "raman" });
    const result = computeVarshphal(birth, chart, 2026);
    const natalSun = chart.planets.find((planet) => planet.planet === "Sun")!.siderealLongitude;
    expect(siderealLongitude("Sun", result.returnMoment, "raman")).toBeCloseTo(natalSun, 4);
    expect(result.chart.utcDate).toBe(result.returnMoment.toISOString());
    const response = await annual(request("kundali/annual", { birth, ayanamsa: "raman", year: 2026 }));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ ayanamsa: "raman" });
  });
});
