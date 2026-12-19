import { buildSections } from "../report";
import { lalKitab, HOUSE_HINTS_HI } from "../lalKitab";
import { describe, it, expect } from "vitest";
import { calculateKundali } from "../kundali";
import { computeDailyPanchang } from "../panchang";
import { monthlyForecast } from "../monthlyForecast";
import { hindiMonth, diagnosisHindi } from "../../i18n/monthlyHindi";
import { inspectBirthMoment } from "../../birthMoment";
import { readAstrologySettings } from "../settings";
const birth = {
  name: "Test",
  date: "1990-04-12",
  time: "06:45:32",
  latitude: 26.9124,
  longitude: 75.7873,
  timezone: "Asia/Kolkata",
  place: "Jaipur",
};
describe("Kundli audit cases", () => {
  it("restores a saved method and chart layout and accepts older records", () => {
    const settings = {
      ayanamsa: "raman",
      systems: ["jaimini"],
      style: "south",
      houses: "sripati",
    };
    expect(readAstrologySettings(JSON.stringify(settings))).toEqual(settings);
    expect(readAstrologySettings(null)).toEqual({
      ayanamsa: "lahiri",
      systems: ["parashari"],
    });
  });
  it("matches the New Delhi audit sample at local sunrise", () => {
    const p = computeDailyPanchang(
      "2026-12-19",
      28.6139,
      77.209,
      "Asia/Kolkata",
    );
    expect(p.tithi.name).toContain("Dashami");
    expect(p.karana.name).toMatch(/Taitil/i);
    for (const t of [p.moonrise, p.moonset])
      expect(t!.getTime()).toBeGreaterThan(
        Date.parse("2026-12-19T00:00:00+05:30"),
      );
  });
  it("keeps seconds and rejects missing and duplicated local times", () => {
    expect(
      inspectBirthMoment(birth.date, birth.time, birth.timezone).utc,
    ).toEqual("1990-04-12T01:15:32.000Z");
    for (const [d, t] of [
      ["2026-03-08", "02:30"],
      ["2026-11-01", "01:30"],
    ])
      expect(inspectBirthMoment(d, t, "America/New_York").valid).toBe(false);
  });
  it("keeps scores, dates and factors across twelve Hindi months", () => {
    const forecast = monthlyForecast(
      calculateKundali(birth),
      new Date("2026-12-19T12:00:00Z"),
    );
    for (const m of forecast.months) {
      const h = hindiMonth(m);
      expect(h.score).toBe(m.score);
      expect(h.keyDates.map((d) => d.date)).toEqual(
        m.keyDates.map((d) => d.date),
      );
      expect(h.areas.map((x) => x.reasons.map((r) => r.points))).toEqual(
        m.areas.map((x) => x.reasons.map((r) => r.points)),
      );
      const visible = [
        h.verdict,
        h.headline,
        h.dasha.text,
        ...h.keyDates.map((d) => d.text),
        ...h.areas.flatMap((x) => x.reasons.map((r) => r.text)),
        ...h.gochara.map((x) => x.text),
      ];
      for (const text of visible)
        expect(text).not.toMatch(/[a-z]{3}|undefined/i);
    }
    for (const planet of forecast.diagnosis)
      for (const factor of planet.factors)
        expect(diagnosisHindi(factor.label)).not.toMatch(/[a-z]{3}/i);
  });
});

it("localizes chara, sectors and Lal Kitab without changing a chart's calculation", () => {
  const chart = calculateKundali(birth),
    at = new Date("2026-12-19T12:00:00Z");
  const hi = buildSections(chart, ["chara", "sectors"], at, "hi");
  const en = buildSections(chart, ["chara", "sectors"], at, "en");
  expect(hi.chara!.periods.map((p) => [p.start, p.end, p.house])).toEqual(
    en.chara!.periods.map((p) => [p.start, p.end, p.house]),
  );
  expect(
    hi.sectors!.map((s) => [s.key, s.score, s.stages.map((t) => t.tone)]),
  ).toEqual(
    en.sectors!.map((s) => [s.key, s.score, s.stages.map((t) => t.tone)]),
  );
  for (const p of hi.chara!.periods)
    expect(p.reading.join(" ")).not.toMatch(/[a-z]{3}|undefined/i);
  for (const s of hi.sectors!) {
    expect(
      [
        s.title,
        s.promise,
        ...s.stages.map((x) => x.dashas + " " + x.text),
      ].join(" "),
    ).not.toMatch(/[a-z]{3}|undefined/i);
  }
  for (const hints of Object.values(HOUSE_HINTS_HI))
    expect(hints).toHaveLength(12);
  for (const p of lalKitab(chart, "hi").planets)
    expect(p.reading).not.toMatch(/[a-z]{3}|undefined/i);
});
