import Link from "next/link";
import { DateTime } from "luxon";
import PanchangControls from "@/components/PanchangControls";
import { computeDailyPanchang, type ChoghadiyaSlot, type DailyPanchang, type HoraSlot, type PanchangLimb, type TimeSpan } from "@/lib/astrology/panchang";
import { NAKSHATRAS, SIGNS } from "@/lib/astrology/constants";
import { TARAS, CHANDRABALA_GOOD } from "@/lib/astrology/personalDaily";
import { computePanchangExtras, type PanchangExtras } from "@/lib/astrology/panchangExtras";
import RunningNow, { type RunningSlot } from "@/components/RunningNow";
import { panchangHref, parsePanchangParams } from "@/lib/panchangUrl";
import { getDictionary, type Dictionary } from "@/lib/i18n/dictionary";
import type { Locale } from "@/lib/i18n/locale";
import { term } from "@/lib/i18n/terms";

type RawParams = Record<string, string | string[] | undefined>;

export default function PanchangView({ locale, params }: { locale: Locale; params: RawParams }) {
  const t = getDictionary(locale).panchang;
  const basePath = locale === "hi" ? "/hi/panchang" : "/panchang";
  const { date, location } = parsePanchangParams(params);
  const day = DateTime.fromISO(date, { zone: location.timezone }).setLocale(locale);
  const today = DateTime.now().setZone(location.timezone).toISODate()!;

  let panchang: DailyPanchang | null = null;
  let extras: PanchangExtras | null = null;
  let error: string | null = null;
  try {
    panchang = computeDailyPanchang(date, location.latitude, location.longitude, location.timezone);
    extras = computePanchangExtras(panchang, location.latitude, location.longitude);
  } catch (err) {
    error = err instanceof Error ? err.message : "Could not calculate the Panchang for this place and date.";
  }

  const fmt = (d: Date | null) => formatTime(d, location.timezone, date, locale);
  const dayLink = (offset: number) => panchangHref(day.plus({ days: offset }).toISODate()!, location, basePath);

  return (
    <section className="relative">
      <div className="relative mx-auto max-w-6xl px-5 py-14 md:py-20">
        <header className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="text-sm font-semibold text-gold-bright">{date === today ? t.today : t.panchang}</p>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-cream md:text-5xl">{day.toFormat("cccc, d LLLL yyyy")}</h1>
            <p className="mt-2 text-sm text-muted">
              {location.place} · {location.timezone}
            </p>
          </div>
          <nav aria-label="Change day" className="flex gap-2">
            <DayLink href={dayLink(-1)}>{t.previous}</DayLink>
            {date !== today && <DayLink href={panchangHref(today, location, basePath)}>{t.todayButton}</DayLink>}
            <DayLink href={dayLink(1)}>{t.next}</DayLink>
            {locale === "en" && <DayLink href={panchangHref(date, location, "/panchang/month")}>{t.monthView}</DayLink>}
          </nav>
        </header>

        <div className="mt-8">
          <PanchangControls date={date} location={location} basePath={basePath} labels={{ date: t.date, city: t.city }} />
        </div>

        {error || !panchang ? (
          <p role="alert" className="mt-8 rounded-xl border border-rose/30 bg-rose/5 px-5 py-4 text-sm text-rose">
            {error}
          </p>
        ) : (
          <PanchangBody p={panchang} x={extras!} fmt={fmt} isToday={date === today} t={t} locale={locale} />
        )}
      </div>
    </section>
  );
}

function PanchangBody({
  p,
  x,
  fmt,
  isToday,
  t,
  locale,
}: {
  p: DailyPanchang;
  x: PanchangExtras;
  fmt: (d: Date | null) => string;
  isToday: boolean;
  t: Dictionary["panchang"];
  locale: Locale;
}) {
  const now = new Date();
  const span = (s: TimeSpan) => `${fmt(s.start)} – ${fmt(s.end)}`;
  const limb = (l: PanchangLimb, detail?: string) => ({
    name: term(locale, l.name),
    note: [detail, l.endsAt ? t.upto(fmt(l.endsAt), term(locale, l.next)) : t.allDay].filter(Boolean).join(" · "),
  });
  const moonTime = (d: Date | null) => d
    ? DateTime.fromJSDate(d, { zone: p.timezone }).setLocale(locale).toFormat("d LLL · h:mm a")
    : fmt(null);
  const nakLord = p.nakshatra.detail?.replace("Lord ", "") ?? "";

  return (
    <div className="mt-8 space-y-6">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label={t.sunrise} value={fmt(p.sunrise)} />
        <Stat label={t.sunset} value={fmt(p.sunset)} />
        <Stat label={t.moonrise} value={moonTime(p.moonrise)} />
        <Stat label={t.moonset} value={moonTime(p.moonset)} />
      </div>

      <p className="text-sm text-muted">{locale === "hi"
        ? "चंद्रोदय और चंद्रास्त के लिए स्थानीय मध्यरात्रि के बाद की पहली घटना दिखाई गई है।"
        : "Moonrise and moonset each show the first occurrence after local midnight on the selected date."} · {p.timezone}</p>
      <section className="card-edge rounded-2xl p-6">
        <h2 className="text-lg font-bold text-cream">{t.atSunrise}</h2>
        <p className="mt-1 text-xs text-muted">{t.atSunriseNote}</p>
        <dl className="mt-4 grid gap-x-8 md:grid-cols-2">
          <Row label={t.vara} value={locale === "hi" ? term(locale, p.vara.name) : `${p.vara.sanskrit} · ${p.vara.name}`} />
          <Row label={t.tithi} {...limb(p.tithi)} />
          <Row label={t.nakshatra} {...limb(p.nakshatra, t.lord(term(locale, nakLord)))} />
          <Row label={t.yoga} {...limb(p.yoga)} />
          <Row label={t.karana} {...limb(p.karana)} />
          <Row label={t.moonSign} {...limb(p.moonSign)} />
          <Row label={t.sunSign} value={term(locale, p.sunSign)} />
          <Row label={t.paksha} value={t.pakshaValue(p.tithi.paksha)} />
        </dl>
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="card-edge rounded-2xl p-6">
          <h2 className="text-lg font-bold text-cream">{t.auspicious}</h2>
          <dl className="mt-3 text-sm">
            <TimingRow label={t.brahma} value={span(x.brahmaMuhurta)} />
            <TimingRow label={t.abhijit} value={span(p.abhijit)} />
            {x.amritKaal.map((a, i) => (
              <TimingRow key={i} label={t.amritKaal} value={span(a)} />
            ))}
          </dl>
          {p.vara.name === "Wednesday" && <p className="mt-3 text-xs text-muted">{t.noAbhijitWednesday}</p>}
        </section>
        <section className="card-edge rounded-2xl p-6">
          <h2 className="text-lg font-bold text-rose">{t.inauspicious}</h2>
          <dl className="mt-3 divide-y divide-border/50 text-sm">
            <TimingRow label={t.rahuKaal} value={span(p.rahuKaal)} />
            <TimingRow label={t.yamaganda} value={span(p.yamaganda)} />
            <TimingRow label={t.gulika} value={span(p.gulikaKaal)} />
            {x.durmuhurtam.map((d, i) => (
              <TimingRow key={`d${i}`} label={t.durmuhurtam} value={span(d)} />
            ))}
            {x.varjyam.map((v, i) => (
              <TimingRow key={`v${i}`} label={t.varjyam} value={span(v)} />
            ))}
          </dl>
        </section>
      </div>

      {isToday && <RunningNow slots={runningSlots(p, x, locale)} title={t.runningNow} endsIn={t.endsIn("{t}")} />}

      <section className="card-edge rounded-2xl p-6">
        <h2 className="text-lg font-bold text-cream">{t.alertsTitle}</h2>
        <p className="mt-1 text-xs text-muted">{t.alertsNote}</p>
        <ul className="mt-4 space-y-3 text-sm">
          {x.specialYogas.map((y, i) => (
            <li key={`y${i}`} className="rounded-xl border border-gold/40 bg-gold/5 px-4 py-3">
              <span className="font-semibold text-gold-bright">{y.name}</span> <span className="font-tabular text-muted">· {span(y)}</span>
              <span className="block text-muted">{y.meaning}</span>
            </li>
          ))}
          {x.panchaka && (
            <li className="rounded-xl border border-rose/40 bg-rose/5 px-4 py-3">
              <span className="font-semibold text-rose">{x.panchaka.kind === "Panchaka" ? t.panchaka : x.panchaka.kind}</span> <span className="font-tabular text-muted">· {span(x.panchaka)}</span>
              <span className="block text-muted">{t.panchakaNote}</span>
            </li>
          )}
          {x.gandaMoola && (
            <li className="rounded-xl border border-rose/40 bg-rose/5 px-4 py-3">
              <span className="font-semibold text-rose">{t.gandaMoola}</span> <span className="font-tabular text-muted">· {span(x.gandaMoola)} · {x.gandaMoola.nakshatra}</span>
              <span className="block text-muted">{t.gandaMooloNote}</span>
            </li>
          )}
          {x.bhadra.map((b, i) => (
            <li key={`b${i}`} className={`rounded-xl border px-4 py-3 ${b.harmful ? "border-rose/40 bg-rose/5" : "border-border/70"}`}>
              <span className={`font-semibold ${b.harmful ? "text-rose" : "text-cream"}`}>{t.bhadra}</span> <span className="font-tabular text-muted">· {span(b)}</span>
              <span className="block text-muted">{t.bhadraNote(b.residence, b.harmful)}</span>
            </li>
          ))}
          {x.vinchudo && (
            <li className="rounded-xl border border-border/70 px-4 py-3">
              <span className="font-semibold text-cream">{t.vinchudo}</span> <span className="font-tabular text-muted">· {span(x.vinchudo)}</span>
              <span className="block text-muted">{t.vinchudoNote}</span>
            </li>
          )}
          {!x.specialYogas.length && !x.panchaka && !x.gandaMoola && !x.bhadra.length && !x.vinchudo && <li className="text-muted">{t.noAlerts}</li>}
        </ul>
      </section>

      <section className="card-edge rounded-2xl p-6">
        <h2 className="text-lg font-bold text-cream">{t.choghadiya}</h2>
        <p className="mt-1 text-xs text-muted">{t.choghadiyaNote}</p>
        <div className="mt-5 grid gap-6 md:grid-cols-2">
          <ChoghadiyaList title={t.day} slots={p.choghadiya.day} zone={p.timezone} now={isToday ? now : null} locale={locale} nowLabel={t.now} />
          <ChoghadiyaList
            title={t.night(DateTime.fromJSDate(p.nextSunrise, { zone: p.timezone }).setLocale(locale).toFormat("d LLL"))}
            slots={p.choghadiya.night}
            zone={p.timezone}
            now={isToday ? now : null}
            locale={locale}
            nowLabel={t.now}
          />
        </div>
      </section>

      <section className="card-edge rounded-2xl p-6">
        <h2 className="text-lg font-bold text-cream">{t.hora}</h2>
        <p className="mt-1 text-xs text-muted">{t.horaNote}</p>
        <div className="mt-5 grid gap-6 md:grid-cols-2">
          <HoraList title={t.day} slots={p.hora.day} zone={p.timezone} now={isToday ? now : null} locale={locale} nowLabel={t.now} uses={t.horaUse} />
          <HoraList
            title={t.night(DateTime.fromJSDate(p.nextSunrise, { zone: p.timezone }).setLocale(locale).toFormat("d LLL"))}
            slots={p.hora.night}
            zone={p.timezone}
            now={isToday ? now : null}
            locale={locale}
            nowLabel={t.now}
            uses={t.horaUse}
          />
        </div>
      </section>

      <section className="card-edge rounded-2xl p-6">
        <h2 className="text-lg font-bold text-cream">{t.gowriTitle}</h2>
        <p className="mt-1 text-xs text-muted">{t.gowriNote}</p>
        <div className="mt-5 grid gap-6 md:grid-cols-2">
          {([
            [t.day, x.gowri.day],
            [t.night(DateTime.fromJSDate(p.nextSunrise, { zone: p.timezone }).setLocale(locale).toFormat("d LLL")), x.gowri.night],
          ] as const).map(([title, slots]) => (
            <div key={title}>
              <h3 className="text-xs font-semibold text-muted">{title}</h3>
              <ol className="mt-2 divide-y divide-border/50">
                {slots.map((g) => (
                  <li key={g.start.toISOString()} className="flex items-center justify-between gap-3 px-2 py-2 text-sm">
                    <span className={`font-semibold ${g.good ? "text-gold-bright" : "text-rose"}`}>{g.name}</span>
                    <span className="font-tabular text-muted">{span(g)}</span>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      </section>

      <section className="card-edge rounded-2xl p-6">
        <h2 className="text-lg font-bold text-cream">{t.udayaLagna}</h2>
        <p className="mt-1 text-xs text-muted">{t.udayaNote}</p>
        <ol className="mt-4 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
          {x.udayaLagna.map((u) => (
            <li key={u.start.toISOString()} className="flex justify-between gap-3 border-b border-border/50 py-2 text-sm">
              <span className="font-semibold text-cream">{term(locale, u.value)}</span>
              <span className="font-tabular text-muted">{span(u)}</span>
            </li>
          ))}
        </ol>
      </section>

      <StrengthToday p={p} t={t} locale={locale} />

      <p className="text-center text-xs text-muted">
        {t.footer}{" "}
        <Link href="/kundali" className="text-gold-bright hover:text-gold">
          {t.generate}
        </Link>
        .
      </p>
    </div>
  );
}

function formatTime(d: Date | null, zone: string, pageDate: string, locale: Locale): string {
  if (!d) return "—";
  const t = DateTime.fromJSDate(d, { zone }).setLocale(locale);
  // Times that spill past midnight get their date, so "upto 2:10 AM" isn't ambiguous.
  return t.toISODate() === pageDate ? t.toFormat("h:mm a") : t.toFormat("h:mm a, d LLL");
}

function DayLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      scroll={false}
      className="rounded-full border border-border px-4 py-2 text-xs font-semibold text-cream transition-colors hover:border-gold hover:text-gold-bright"
    >
      {children}
    </Link>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="card-edge rounded-2xl p-4">
      <p className="text-xs font-semibold text-muted">{label}</p>
      <p className="mt-1.5 font-tabular text-lg font-semibold text-cream">{value}</p>
    </div>
  );
}

function Row({ label, name, note, value }: { label: string; name?: string; note?: string; value?: string }) {
  return (
    <div className="flex justify-between gap-4 border-b border-border/50 py-3">
      <dt className="shrink-0 text-sm text-muted">{label}</dt>
      <dd className="text-right text-sm">
        <span className="font-semibold text-cream">{name ?? value}</span>
        {note && <span className="block text-xs text-muted">{note}</span>}
      </dd>
    </div>
  );
}

function TimingRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 py-2.5">
      <dt className="text-muted">{label}</dt>
      <dd className="text-right font-tabular font-medium text-cream">{value}</dd>
    </div>
  );
}

const QUALITY_CLASS: Record<ChoghadiyaSlot["quality"], string> = {
  Good: "text-gold-bright",
  Neutral: "text-cream",
  Inauspicious: "text-rose",
};

function ChoghadiyaList({
  title,
  slots,
  zone,
  now,
  locale,
  nowLabel,
}: {
  title: string;
  slots: ChoghadiyaSlot[];
  zone: string;
  now: Date | null;
  locale: Locale;
  nowLabel: string;
}) {
  // Slots run back to back, so plain clock times read clearly; the heading carries the date.
  const t = (d: Date) => DateTime.fromJSDate(d, { zone }).setLocale(locale).toFormat("h:mm a");
  return (
    <div>
      <h3 className="text-xs font-semibold text-muted">{title}</h3>
      <ol className="mt-2 divide-y divide-border/50">
        {slots.map((s) => {
          const current = now !== null && now >= s.start && now < s.end;
          return (
            <li
              key={s.start.toISOString()}
              aria-current={current ? "time" : undefined}
              className={`flex items-center justify-between gap-3 px-2 py-2 text-sm ${current ? "rounded-lg bg-gold/10" : ""}`}
            >
              <span className={`font-semibold ${QUALITY_CLASS[s.quality]}`}>
                {term(locale, s.name)}
                {current && <span className="ml-2 text-[10px] font-semibold text-muted">{nowLabel}</span>}
              </span>
              <span className="font-tabular text-muted">
                {t(s.start)} – {t(s.end)}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function HoraList({
  title,
  slots,
  zone,
  now,
  locale,
  nowLabel,
  uses,
}: {
  title: string;
  slots: HoraSlot[];
  zone: string;
  now: Date | null;
  locale: Locale;
  nowLabel: string;
  uses: Record<string, string>;
}) {
  const t = (d: Date) => DateTime.fromJSDate(d, { zone }).setLocale(locale).toFormat("h:mm a");
  return (
    <div>
      <h3 className="text-xs font-semibold text-muted">{title}</h3>
      <ol className="mt-2 divide-y divide-border/50">
        {slots.map((s) => {
          const current = now !== null && now >= s.start && now < s.end;
          return (
            <li key={s.start.toISOString()} aria-current={current ? "time" : undefined} className={`px-2 py-2 text-sm ${current ? "rounded-lg bg-gold/10" : ""}`}>
              <div className="flex items-center justify-between gap-3">
                <span className={`font-semibold ${s.lord === "Jupiter" || s.lord === "Venus" ? "text-gold-bright" : s.lord === "Saturn" || s.lord === "Mars" ? "text-rose" : "text-cream"}`}>
                  {term(locale, s.lord)}
                  {current && <span className="ml-2 text-[10px] font-semibold text-muted">{nowLabel}</span>}
                </span>
                <span className="font-tabular text-muted">
                  {t(s.start)} – {t(s.end)}
                </span>
              </div>
              <p className="text-xs text-muted">{uses[s.lord]}</p>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** Which birth stars and Moon signs the day's Moon favours — the classical Tarabalam and Chandrabalam tables printed in almanacs. */
function StrengthToday({ p, t, locale }: { p: DailyPanchang; t: Dictionary["panchang"]; locale: Locale }) {
  const today = NAKSHATRAS.indexOf(p.nakshatra.name as (typeof NAKSHATRAS)[number]);
  const moonSign = SIGNS.indexOf(p.moonSign.name as (typeof SIGNS)[number]);
  if (today < 0 || moonSign < 0) return null;
  const goodStars = NAKSHATRAS.filter((_, b) => TARAS[(((today - b + 27) % 27) + 1 - 1) % 9].good);
  const goodSigns = SIGNS.filter((_, m) => CHANDRABALA_GOOD.includes(((moonSign - m + 12) % 12) + 1));
  return (
    <section className="card-edge rounded-2xl p-6">
      <h2 className="text-lg font-bold text-cream">{t.strengthTitle}</h2>
      <p className="mt-3 text-sm text-muted">{t.tarabalamNote(term(locale, p.nakshatra.name))}</p>
      <ul className="mt-2 flex flex-wrap gap-1.5">
        {goodStars.map((n) => (
          <li key={n} className="rounded-full border border-gold/30 bg-gold/5 px-2.5 py-1 text-xs text-cream">
            {term(locale, n)}
          </li>
        ))}
      </ul>
      <p className="mt-5 text-sm text-muted">{t.chandrabalamNote(term(locale, p.moonSign.name))}</p>
      <ul className="mt-2 flex flex-wrap gap-1.5">
        {goodSigns.map((sg) => (
          <li key={sg} className="rounded-full border border-gold/30 bg-gold/5 px-2.5 py-1 text-xs text-cream">
            {term(locale, sg)}
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-muted">
        <Link href="/horoscope/personal" className="font-semibold text-gold-bright hover:underline">
          {t.personalLink}
        </Link>
      </p>
    </section>
  );
}

/** The muhurta running now in each system, for the live countdown. */
function runningSlots(p: DailyPanchang, x: PanchangExtras, locale: Locale): RunningSlot[] {
  const iso = (d: Date) => d.toISOString();
  return [
    ...[...p.choghadiya.day, ...p.choghadiya.night].map((c) => ({ system: "Choghadiya", name: term(locale, c.name), start: iso(c.start), end: iso(c.end), tone: (c.quality === "Good" ? "good" : c.quality === "Inauspicious" ? "bad" : "neutral") as RunningSlot["tone"] })),
    ...[...p.hora.day, ...p.hora.night].map((h) => ({ system: "Hora", name: term(locale, h.lord), start: iso(h.start), end: iso(h.end), tone: (["Jupiter", "Venus", "Mercury", "Moon"].includes(h.lord) ? "good" : "neutral") as RunningSlot["tone"] })),
    ...[...x.gowri.day, ...x.gowri.night].map((g) => ({ system: "Gowri", name: g.name, start: iso(g.start), end: iso(g.end), tone: (g.good ? "good" : "bad") as RunningSlot["tone"] })),
    ...[p.rahuKaal, p.yamaganda, p.gulikaKaal].map((r, i) => ({ system: "Kaal", name: ["Rahu Kaal", "Yamaganda", "Gulika Kaal"][i], start: iso(r.start), end: iso(r.end), tone: "bad" as const })),
  ];
}
