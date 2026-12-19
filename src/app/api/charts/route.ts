import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { birthInputSchema } from "@/lib/birthSchema";
import { getCurrentUser } from "@/lib/currentUser";
import { astrologySettingsSchema, readAstrologySettings } from "@/lib/astrology/settings";
import { RELATIONS } from "@/lib/relations";

const MAX_CHARTS_PER_USER = 50;

const chartFields = {
  id: true,
  name: true,
  date: true,
  time: true,
  place: true,
  latitude: true,
  longitude: true,
  timezone: true,
  timeAccuracy: true,
  astrologySettings: true,
  relation: true,
  isDefault: true,
  createdAt: true,
} as const;

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  const charts = await prisma.savedChart.findMany({
    where: { userId: user.id },
    orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
    select: chartFields,
  });
  return NextResponse.json({ charts: charts.map(({ astrologySettings, ...chart }) => ({ ...chart, settings: readAstrologySettings(astrologySettings) })) });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Please sign in to save charts." }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = birthInputSchema.safeParse(body);
  const relation = (RELATIONS as readonly string[]).includes(body?.relation) ? (body.relation as string) : "Self";
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  }
  const settings = astrologySettingsSchema.optional().safeParse(body?.settings);
  if (!settings.success) {
    return NextResponse.json({ error: "Invalid astrology settings." }, { status: 400 });
  }
  const birth = parsed.data;
  const astrologySettings = settings.data ? JSON.stringify(settings.data) : null;

  const result = await prisma.$transaction(async (db) => {
    const userId = user.id;
    const existing = await db.savedChart.findFirst({
      where: {
        userId, name: birth.name, date: birth.date, time: birth.time,
        latitude: birth.latitude, longitude: birth.longitude, timezone: birth.timezone,
        timeAccuracy: birth.timeAccuracy ?? null, astrologySettings,
      },
      select: chartFields,
    });
    if (existing) return { chart: existing, alreadySaved: true };

    if ((await db.savedChart.count({ where: { userId } })) >= MAX_CHARTS_PER_USER) return null;
    const isDefault = (await db.savedChart.count({ where: { userId, isDefault: true } })) === 0;
    const chart = await db.savedChart.create({
      data: { ...birth, astrologySettings, relation, isDefault, userId },
      select: chartFields,
    });
    return { chart, alreadySaved: false };
  });

  if (!result) {
    return NextResponse.json({ error: `You can save up to ${MAX_CHARTS_PER_USER} charts. Delete one to make room.` }, { status: 409 });
  }
  const { astrologySettings: persistedSettings, ...chart } = result.chart;
  return NextResponse.json({
    chart: { ...chart, settings: readAstrologySettings(persistedSettings) },
    ...(result.alreadySaved && { alreadySaved: true }),
  }, { status: result.alreadySaved ? 200 : 201 });
}
