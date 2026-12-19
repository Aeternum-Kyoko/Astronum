import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { AYANAMSAS } from "@/lib/astrology/ayanamsa";
import { calculateKundali } from "@/lib/astrology/kundali";
import { computePorutham } from "@/lib/astrology/porutham";
import { compareManglik, computeGunaMilan, type CompatibilityResponse, type MatchPartner, type MatchResponse } from "@/lib/astrology/matching";
import { birthInputSchema } from "@/lib/birthSchema";
import { computeCompatibility } from "@/lib/astrology/compatibility";
import { deepMatch } from "@/lib/astrology/marriageMatch";
import type { KundaliChart } from "@/lib/astrology/types";

// "boy"/"girl" are the classical Guna Milan roles; other relationship types treat them as first and second person.
const bodySchema = z.object({
  ayanamsa: z.enum(AYANAMSAS).default("lahiri"),
  boy: birthInputSchema,
  girl: birthInputSchema,
  type: z.enum(["marriage", "romance", "business", "friendship"]).default("marriage"),
});

function partner(chart: KundaliChart): MatchPartner {
  const moon = chart.planets.find((p) => p.planet === "Moon")!;
  return {
    name: chart.input.name,
    date: chart.input.date,
    time: chart.input.time,
    place: chart.input.place,
    ascendant: chart.ascendant.sign,
    moonSign: moon.sign,
    nakshatra: moon.nakshatra,
    pada: moon.pada,
    mangalDosha: chart.mangalDosha,
  };
}

export async function POST(req: NextRequest) {
  const json = await req.json().catch(() => null);
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const who = issue?.path[0] === "girl" ? "Second person" : "First person";
    return NextResponse.json({ error: issue ? `${who}: ${issue.message}` : "Invalid input" }, { status: 400 });
  }

  try {
    const ayanamsa = parsed.data.ayanamsa;
    const options = { ayanamsa, at: new Date() };
    const boy = calculateKundali(parsed.data.boy, "en", options);
    const girl = calculateKundali(parsed.data.girl, "en", options);
    if (parsed.data.type !== "marriage") {
      const body: CompatibilityResponse = {
        type: parsed.data.type,
        a: partner(boy),
        b: partner(girl),
        compatibility: computeCompatibility(parsed.data.type, boy, girl),
      };
      return NextResponse.json({ ...body, ayanamsa });
    }
    const boyMoon = boy.planets.find((p) => p.planet === "Moon")!;
    const girlMoon = girl.planets.find((p) => p.planet === "Moon")!;
    const body: MatchResponse = {
      boy: partner(boy),
      girl: partner(girl),
      match: computeGunaMilan(boyMoon, girlMoon),
      manglik: compareManglik(boy.mangalDosha, girl.mangalDosha),
      porutham: computePorutham(boyMoon, girlMoon),
      deep: deepMatch(boy, girl),
    };
    return NextResponse.json({ ...body, ayanamsa });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not calculate the match" },
      { status: 400 }
    );
  }
}
