import { z } from "zod";
import { AYANAMSAS } from "@/lib/astrology/ayanamsa";
import { ASTROLOGY_SYSTEMS, astrologySettingsSchema, CALCULATION_CONVENTIONS, readAstrologySettings } from "@/lib/astrology/settings";
import { calculateAstrology } from "@/lib/astrology/calculation";
import { birthInputSchema } from "@/lib/birthSchema";
import { getCurrentUser } from "@/lib/currentUser";
import { prisma } from "@/lib/db";

const options = {
  settings: astrologySettingsSchema.optional(),
  at: z.iso.datetime({ offset: true }).optional(),
  locale: z.enum(["en", "hi"]).default("en"),
};

const requestSchema = z.union([
  z.object({ ...options, birth: birthInputSchema }).strict(),
  z.object({ ...options, chartId: z.string().min(1).max(100) }).strict(),
]);

const privateHeaders = { "Cache-Control": "private, no-store" };

export function GET() {
  return Response.json({
    ayanamsas: AYANAMSAS,
    systems: ASTROLOGY_SYSTEMS,
    defaults: astrologySettingsSchema.parse({}),
    conventions: CALCULATION_CONVENTIONS,
  });
}

export async function POST(request: Request) {
  const parsed = requestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Invalid astrology request.", issues: parsed.error.issues.map(({ path, message }) => ({ path, message })) }, { status: 400, headers: privateHeaders });
  }

  const { settings, at, locale } = parsed.data;
  const analysisDate = at ? new Date(at) : new Date();
  if ("birth" in parsed.data) {
    return Response.json(calculateAstrology(parsed.data.birth, settings ?? astrologySettingsSchema.parse({}), analysisDate, locale), { headers: privateHeaders });
  }

  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Please sign in." }, { status: 401, headers: privateHeaders });
  const saved = await prisma.savedChart.findFirst({
    where: { id: parsed.data.chartId, userId: user.id },
    select: { name: true, date: true, time: true, latitude: true, longitude: true, timezone: true, place: true, timeAccuracy: true, astrologySettings: true },
  });
  if (!saved) return Response.json({ error: "Chart not found." }, { status: 404, headers: privateHeaders });
  const birth = birthInputSchema.safeParse({ ...saved, timeAccuracy: saved.timeAccuracy ?? undefined });
  if (!birth.success) return Response.json({ error: "The saved birth details need correction." }, { status: 422, headers: privateHeaders });
  return Response.json(calculateAstrology(birth.data, settings ?? readAstrologySettings(saved.astrologySettings), analysisDate, locale), { headers: privateHeaders });
}
