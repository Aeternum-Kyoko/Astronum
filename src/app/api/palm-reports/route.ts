import { getCurrentUser } from "@/lib/currentUser";
import { prisma } from "@/lib/db";
import { reportSchema } from "@/lib/palmistry/archive";
const reply = (data: unknown, status = 200) =>
  Response.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return reply(null, 401);
  const reports = await prisma.palmReport.findMany({
    where: { userId: user.id },
    select: { id: true, createdAt: true, data: true },
    orderBy: { createdAt: "desc" },
    take: 30,
  });
  return reply(reports.map((r) => ({ ...r, data: JSON.parse(r.data) })));
}
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return reply(null, 401);
  if (!req.headers.get("content-type")?.startsWith("application/json"))
    return reply(null, 415);
  const body = await req.text();
  if (body.length > 60000) return reply(null, 413);
  const parsed = reportSchema.safeParse(
    await Promise.resolve()
      .then(() => JSON.parse(body))
      .catch(() => null),
  );
  if (!parsed.success) return reply(null, 400);
  const userId = user.id;
  const saved = await prisma.$transaction(async (db) => {
    if ((await db.palmReport.count({ where: { userId } })) >= 30) return null;
    return db.palmReport.create({
      data: { userId, data: JSON.stringify(parsed.data) },
      select: { id: true, createdAt: true },
    });
  });
  return saved ? reply(saved, 201) : reply(null, 409);
}
export async function DELETE(req: Request) {
  const user = await getCurrentUser();
  if (!user) return reply(null, 401);
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return reply(null, 400);
  const { count } = await prisma.palmReport.deleteMany({
    where: { id, userId: user.id },
  });
  return reply(null, count ? 200 : 404);
}
