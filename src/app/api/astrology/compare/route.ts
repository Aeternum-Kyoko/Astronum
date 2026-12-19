import { z } from "zod";
import { AYANAMSAS } from "@/lib/astrology/ayanamsa";
import { calculateKundali } from "@/lib/astrology/kundali";
import { CALCULATION_CONVENTIONS } from "@/lib/astrology/settings";
import { birthInputSchema } from "@/lib/birthSchema";

const schema = z.object({ birth: birthInputSchema, at: z.iso.datetime({ offset: true }).optional() }).strict();
const headers = { "Cache-Control": "private, no-store" };

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Enter valid birth details and analysis time." }, { status: 400, headers });

  const { birth, at } = parsed.data;
  const date = at ? new Date(at) : new Date();
  const charts = AYANAMSAS.map((ayanamsa) => calculateKundali(birth, "en", { ayanamsa, at: date }));
  const differs = (values: unknown[]) => new Set(values.map((value) => JSON.stringify(value))).size > 1;
  const rows = charts[0].planets.map(({ planet }, index) => {
    const positions = charts.map((chart) => {
      const { sign, nakshatra, pada, siderealLongitude } = chart.planets[index];
      const divisionalSigns = Object.fromEntries(Object.entries(chart.divisionalCharts).map(([key, varga]) => [
        key, varga.planets.find((placement) => placement.planet === planet)?.sign,
      ]));
      return { ayanamsa: chart.ayanamsaId, longitude: siderealLongitude, sign, nakshatra, pada, divisionalSigns };
    });
    return {
      planet,
      positions,
      changes: {
        sign: differs(positions.map((position) => position.sign)),
        nakshatra: differs(positions.map((position) => position.nakshatra)),
        pada: differs(positions.map(({ nakshatra, pada }) => [nakshatra, pada])),
        divisionalCharts: Object.keys(positions[0].divisionalSigns).filter((key) =>
          differs(positions.map((position) => position.divisionalSigns[key]))),
      },
    };
  });
  return Response.json({
    conventions: CALCULATION_CONVENTIONS,
    at: date.toISOString(),
    charts: charts.map((chart) => ({
      ayanamsa: chart.ayanamsaId,
      degrees: chart.ayanamsa,
      ascendant: chart.ascendant,
      dashas: chart.dashas.map(({ lord, start, end }) => ({ lord, start, end })),
    })),
    planets: rows,
  }, { headers });
}
