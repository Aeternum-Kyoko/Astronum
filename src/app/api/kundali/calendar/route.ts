import { z } from "zod";
import { birthInputSchema } from "@/lib/birthSchema";
import { AYANAMSAS } from "@/lib/astrology/ayanamsa";
import { calculateKundali } from "@/lib/astrology/kundali";
import { personalMonth } from "@/lib/astrology/personalCalendar";
const requestSchema = z.object({
  birth: birthInputSchema,
  ayanamsa: z.enum(AYANAMSAS).default("lahiri"),
  yearly:z.boolean().default(false),
  month: z.string().regex(/^(19\d\d|20\d\d|2100)-(0[1-9]|1[0-2])$/),
});
export async function POST(request: Request) {
  const parsed = requestSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success)
    return Response.json(
      { error: "Enter a valid month and birth details." },
      { status: 400 },
    );
  const { birth, ayanamsa, month } = parsed.data;
  try {
    const chart = calculateKundali(birth, "en", { ayanamsa });
    return Response.json(
      { events: parsed.data.yearly?Array.from({length:12},(_,i)=>personalMonth(chart,month.slice(0,5)+String(i+1).padStart(2,"0"))).flat():personalMonth(chart, month) },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch {
    return Response.json(
      { error: "Could not calculate this month." },
      { status: 400 },
    );
  }
}
