import { SIGN_LORDS, VARGA_KEYS, type PlanetName } from "./constants";
import { natalMarkers } from "./chartMarkers";
import type { KundaliChart } from "./types";

type Position = { planet: PlanetName; signIndex: number };

export function traceLords(start: PlanetName, positions: readonly Position[]) {
  const path: PlanetName[] = [start];
  while (true) {
    const p = positions.find((x) => x.planet === path[path.length - 1]);
    if (!p) return { path, cycle: [] };
    const lord = SIGN_LORDS[p.signIndex] as PlanetName;
    const at = path.indexOf(lord);
    if (at >= 0)
      return {
        path: lord === p.planet ? path : [...path, lord],
        cycle: path.slice(at),
      };
    path.push(lord);
  }
}

export function placementChecks(chart: KundaliChart) {
  const marks = natalMarkers(chart);
  const d9 = chart.divisionalCharts.D9;
  const exchanges: PlanetName[][] = [];
  const rows = chart.planets.map((p) => {
    const nav = d9?.planets.find((x) => x.planet === p.planet);
    const repeats = VARGA_KEYS.filter(
      (k) =>
        k !== "D1" &&
        chart.divisionalCharts[k]?.planets.some(
          (x) => x.planet === p.planet && x.signIndex === p.signIndex,
        ),
    );
    const chain = traceLords(p.planet, chart.planets);
    if (
      chain.cycle.length === 2 &&
      chain.cycle[0] === p.planet &&
      !exchanges.some((pair) => pair.includes(p.planet))
    )
      exchanges.push(chain.cycle);
    return {
      p,
      nav,
      repeats,
      chain,
      marks: marks[p.planet],
      same: marks[p.planet].includes("V"),
    };
  });
  return {
    rows,
    exchanges,
    lagna: d9?.ascendant.signIndex === chart.ascendant.signIndex,
  };
}
