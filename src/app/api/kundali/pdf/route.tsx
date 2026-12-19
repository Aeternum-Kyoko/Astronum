import {chapters,type ReportOptions} from "@/lib/pdf/chapters";
import { z } from "zod";
import { AYANAMSAS, type Ayanamsa } from "@/lib/astrology/ayanamsa";
import { birthInputSchema } from "@/lib/birthSchema";
import { inspectBirthMoment } from "@/lib/birthMoment";
import type { BirthInput } from "@/lib/astrology/types";
import { NextRequest, NextResponse } from "next/server";
import { renderToBuffer } from "@react-pdf/renderer";
import KundaliPdf from "@/lib/pdf/KundaliPdf";
import { calculateKundali } from "@/lib/astrology/kundali";
import { buildReport } from "@/lib/astrology/report";
import { computeRemedies } from "@/lib/astrology/remedies";
import { fromBirthQuery } from "@/lib/birthParams";
import type { KundaliChart } from "@/lib/astrology/types";

function reportDocument(chart: KundaliChart, at: Date,options:ReportOptions) {
  return <KundaliPdf {...options} chart={chart} report={buildReport(chart, at)} remedies={computeRemedies(chart)} />;
}

/** GET /api/kundali/pdf?name=…&date=…&time=…&place=…&lat=…&lon=…&tz=… → a downloadable PDF report. */
export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  const birth = birthInputSchema.safeParse(fromBirthQuery(params));
  const ayanamsa = z.enum(AYANAMSAS).default("lahiri").safeParse(params.get("ayanamsa") ?? undefined);
  if (!birth.success || !ayanamsa.success) return NextResponse.json({ error: "Invalid birth details or ayanamsa" }, { status: 400 });
  const date = params.get("analysisDate");
  const time = params.get("analysisTime") ?? "12:00";
  const moment = date === null ? null : inspectBirthMoment(date, time, birth.data.timezone);
  if (moment && !moment.valid) return NextResponse.json({ error: moment.error }, { status: 400 });
  return renderReport(birth.data, ayanamsa.data, moment ? new Date(moment.utc) : new Date());
}

const pdfRequest = z.object({
  birth: birthInputSchema,
  sections:z.array(z.enum(chapters)).min(1).max(chapters.length).optional(),
  style:z.enum(["north","south"]).optional(),
  houses:z.enum(["whole","sripati"]).optional(),
  ayanamsa: z.enum(AYANAMSAS).default("lahiri"),
  at: z.iso.datetime({ offset: true }).optional(),
});

export async function POST(req: NextRequest) {
  const parsed = pdfRequest.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid PDF request." }, { status: 400 });
  const { birth, ayanamsa, at,...options } = parsed.data;
  return renderReport(birth, ayanamsa, at ? new Date(at) : new Date(),options);
}

async function renderReport(birth: BirthInput, ayanamsa: Ayanamsa, at: Date,options:ReportOptions={}) {
  try {
    const chart = calculateKundali(birth, "en", { at, ayanamsa });
    const pdf = await renderToBuffer(reportDocument(chart, at,options));
    const filename = `kundli-${birth.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "report"}.pdf`;
    return new NextResponse(new Uint8Array(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Could not generate the PDF" }, { status: 500 });
  }
}
