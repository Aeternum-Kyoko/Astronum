import { DateTime } from "luxon";
import { PLANETS, SIGNS } from "./constants";
import { signPeriods } from "./transits";
import { periodsAt, LEVEL_NAMES } from "./dashaTree";
import type { KundaliChart } from "./types";

export type SkyEvent = {
  type: "transit" | "dasha";
  time: number;
  title: string;
  detail: string;
};
export function dashaChanges(
  chart: KundaliChart,
  from: number,
  until: number,
  depth = 3,
) {
  const result: SkyEvent[] = [];
  let cursor = Math.max(from - 1, +new Date(chart.utcDate));
  while (cursor < until) {
    const chain = periodsAt(chart.dashas, new Date(cursor), depth);
    const time = chain.at(-1)?.end.getTime();
    if (!time || time <= cursor || time >= until) break;
    const next = periodsAt(chart.dashas, new Date(time), depth);
    const index = next.findIndex(
      (p, i) => p.start.getTime() !== chain[i]?.start.getTime(),
    );
    if (index >= 0 && time >= from)
      result.push({
        type: "dasha",
        time,
        title: next[index].lord + " · " + LEVEL_NAMES[index],
        detail: next.map((p) => p.lord).join(" › "),
      });
    cursor = time;
  }
  return result;
}
export function personalMonth(chart: KundaliChart, month: string) {
  const start = DateTime.fromISO(month + "-01", { zone: chart.input.timezone });
  if (!start.isValid) throw Error("Invalid month");
  const from = start.toMillis(),
    until = start.plus({ months: 1 }).toMillis();
  const events = dashaChanges(chart, from, until);
  for (const body of PLANETS) {
    const periods = signPeriods(
      body,
      new Date(from - 86400000),
      new Date(until),
      chart.ayanamsaId,
    );
    for (const p of periods.slice(1)) {
      const time = p.start.getTime();
      if (time < from || time >= until) continue;
      const house = ((p.signIndex - chart.ascendant.signIndex + 12) % 12) + 1;
      events.push({
        type: "transit",
        time,
        title: body + " enters " + SIGNS[p.signIndex],
        detail:
          "House " +
          house +
          " from birth Lagna · " +
          chart.houseLords.find((l) => l.house === house)?.lord +
          " rules this house",
      });
    }
  }
  return events.sort((x, y) => x.time - y.time);
}
