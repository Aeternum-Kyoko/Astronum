import { DateTime } from "luxon";
import { z } from "zod";
import { AYANAMSAS } from "@/lib/astrology/ayanamsa";
import { computeDailyPanchang } from "@/lib/astrology/panchang";
import { CALCULATION_CONVENTIONS } from "@/lib/astrology/settings";

const querySchema = z.object({
  date: z.iso.date(),
  latitude: z.string().trim().min(1).pipe(z.coerce.number<string>().min(-90).max(90)),
  longitude: z.string().trim().min(1).pipe(z.coerce.number<string>().min(-180).max(180)),
  timezone: z.string().trim().min(1).max(100),
  ayanamsa: z.enum(AYANAMSAS).default("lahiri"),
});

export function GET(request: Request) {
  const query = querySchema.safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!query.success) return Response.json({ error: "Enter a valid date, coordinates, timezone and ayanamsa." }, { status: 400 });

  const { date, latitude, longitude, timezone, ayanamsa } = query.data;
  const localDate = DateTime.fromISO(date, { zone: timezone });
  if (!localDate.isValid || localDate.toISODate() !== date) {
    return Response.json({ error: "The date is invalid or does not exist in this timezone." }, { status: 400 });
  }

  try {
    return Response.json({
      ayanamsa,
      conventions: CALCULATION_CONVENTIONS,
      panchang: computeDailyPanchang(date, latitude, longitude, timezone, ayanamsa),
    });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Unable to calculate Panchang." }, { status: 422 });
  }
}
