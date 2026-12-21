"use client";
import { hindiTerm } from "@/lib/i18n/monthlyHindi";
import { DateTime } from "luxon";
import { useState } from "react";
import { periodsAt, LEVEL_NAMES } from "@/lib/astrology/dashaTree";
import type { SkyEvent } from "@/lib/astrology/personalCalendar";
import type { KundaliChart } from "@/lib/astrology/types";
import { useCalculation } from "./useCalculation";
import { useAnalysis } from "./AnalysisContext";
import { useLocale } from "@/lib/i18n/LocaleContext";
type Props = { chart: KundaliChart; go: (slug: string) => void };
function countdown(ms: number) {
  const mins = Math.ceil(ms / 60000);
  return mins >= 1440
    ? Math.floor(mins / 1440) + "d " + Math.floor((mins % 1440) / 60) + "h"
    : Math.floor(mins / 60) + "h " + (mins % 60) + "m";
}
export function Upcoming({ chart, go }: Props) {
  const a = useAnalysis()!,
    hi = useLocale() === "hi";
  const [expanded, setExpanded] = useState(false);
  const chain = periodsAt(chart.dashas, a.at);
  const sky = a.transits
    .flatMap((p) =>
      p.next
        ? [
            {
              time: +new Date(p.next.date),
              title: p.planet + " → " + p.next.sign,
              slug: "transits",
            },
          ]
        : [],
    )
    .sort((x, y) => x.time - y.time);
  const periods = chain
    .flatMap((p, i) => {
      const next = periodsAt(chart.dashas, p.end)[i];
      return next
        ? [
            {
              time: +p.end,
              title: LEVEL_NAMES[i] + " → " + next.lord,
              slug: "dashas",
            },
          ]
        : [];
    })
    .reverse();
  const changes = expanded
    ? [...sky, ...periods].sort((x, y) => x.time - y.time)
    : [sky[0], periods[0]].filter(Boolean);
  return (
    <section className="sky-agenda">
      <button
        className="agenda-head"
        type="button"
        aria-expanded={expanded}
        onClick={() => setExpanded(!expanded)}
      >
        {a.live
          ? hi
            ? "अगले बदलाव"
            : "Coming up"
          : hi
            ? "चुने समय के बाद"
            : "After selected time"}{" "}
        {expanded ? "−" : "+"}
      </button>
      <div>
        {changes.map((c) => (
          <button
            type="button"
            key={hi ? c.title.split(" → ").map(hindiTerm).join(" → ") : c.title}
            data-kind={c.slug}
            onClick={() => {
              const t = DateTime.fromMillis(c.time + 1000, { zone: a.zone });
              a.update({ date: t.toISODate()!, time: t.toFormat("HH:mm:ss") });
              go(c.slug);
            }}
            title={"Inspect at " + a.zone + " time"}
          >
            <span>
              {hi ? c.title.split(" → ").map(hindiTerm).join(" → ") : c.title}
              <small>
                {DateTime.fromMillis(c.time, { zone: a.zone })
                  .setLocale(hi ? "hi" : "en")
                  .toFormat("dd MMM yyyy · HH:mm")}
              </small>
            </span>
            <b>
              {hi
                ? countdown(c.time - a.at.getTime())
                    .replace("d", " दिन")
                    .replace("h", " घंटे")
                    .replace("m", " मिनट")
                : countdown(c.time - a.at.getTime())}
            </b>
          </button>
        ))}
      </div>
      <button
        type="button"
        className="agenda-open"
        onClick={() => go("calendar")}
      >
        {hi ? "मेरा कैलेंडर" : "My calendar"} ↗
      </button>
    </section>
  );
}

export function PersonalCalendar({ chart, go }: Props) {
  const a = useAnalysis()!,
    hi = useLocale() === "hi";
  const [yearly,setYearly]=useState(false)
  const [month, setMonth] = useState(a.date.slice(0, 7));
  const [anchor, setAnchor] = useState(a.date);
  const [day, setDay] = useState(0);
  const [filter, setFilter] = useState("all");
  if (anchor !== a.date) {
    setMonth(a.date.slice(0, 7));
    setAnchor(a.date);
    setDay(0);
  }
  const first = DateTime.fromISO(month + "-01", { zone: a.zone }).setLocale(
    hi ? "hi" : "en",
  );
  const req = useCalculation<{ events: SkyEvent[] }>("/api/kundali/calendar", {
    birth: chart.input,
    month,yearly,
    ayanamsa: a.ayanamsa,
  });
  const events = (req.data?.events ?? []).filter(
    (e) => filter === "all" || e.type === filter,
  );
  const local = (e: SkyEvent) =>
    DateTime.fromMillis(e.time, { zone: a.zone }).setLocale(hi ? "hi" : "en");
  const monthly=events.filter(e=>local(e).month===first.month)
  const visible = monthly.filter((e) => !day || local(e).day === day);
  function change(next: string) {
    setMonth(next);
    setDay(0);
  }
  return (
    <section className="personal-calendar">
      <header>
        <div>
          <h3>{hi ? "मेरा ज्योतिष कैलेंडर" : "My astrology calendar"}</h3>
          <small>
            {a.zone} · {hi?hindiTerm(a.ayanamsa):a.ayanamsa} ·{" "}
            {hi ? "प्रथम तीन दशा स्तर" : "First three dasha levels"}
          </small>
        </div>
        <div>
          <button
            type="button"
            aria-label="Previous month"
            disabled={month <= "1900-01"}
            onClick={() =>
              change(first.minus({ months: 1 }).toFormat("yyyy-MM"))
            }
          >
            ‹
          </button>
          <input
            aria-label="Calendar month"
            type="month"
            min="1900-01"
            max="2100-12"
            value={month}
            onChange={(e) => {
              if (e.target.value && e.target.validity.valid)
                change(e.target.value);
            }}
          />
          <button
            type="button"
            aria-label="Next month"
            disabled={month >= "2100-12"}
            onClick={() =>
              change(first.plus({ months: 1 }).toFormat("yyyy-MM"))
            }
          >
            ›
          </button>
          <button
            type="button"
            onClick={() => {
              change(a.today.slice(0, 7));
              setDay(Number(a.today.slice(8)));
            }}
          >
            {hi ? "आज" : "Today"}
          </button>
        </div>
      </header>
      <button className="desk-extra" aria-expanded={yearly} onClick={()=>setYearly(!yearly)}>{hi?"वार्षिक कैलेंडर":"Year calendar"} · {first.year} {yearly?"−":"+"}</button>
      {yearly&&req.data&&<div className="year-cells">{Array.from({length:12},(_,i)=>{
      const m=first.set({month:i+1}),group=events.filter(e=>local(e).month===i+1)
      const chain=periodsAt(chart.dashas,m.toJSDate(),2).map(p=>hi?hindiTerm(p.lord):p.lord)
      return <button key={i} aria-pressed={first.month===i+1} onClick={()=>change(m.toFormat("yyyy-MM"))}><b>{m.toFormat("LLLL")}</b><span>{chain.join(" / ")||"—"}</span><small>{group.filter(e=>e.type==="dasha").length} {hi?"दशा परिवर्तन":"period changes"} · {group.filter(e=>e.type==="transit").length} {hi?"गोचर":"ingresses"}</small></button>
      })}</div>}
      <div className="calendar-filters">
        {["all", "transit", "dasha"].map((v, i) => (
          <button
            type="button"
            key={v}
            aria-pressed={filter === v}
            onClick={() => {
              setFilter(v);
              setDay(0);
            }}
          >
            {
              (hi
                ? ["सभी", "गोचर", "दशाएँ"]
                : ["All changes", "Transits", "Dashas"])[i]
            }
          </button>
        ))}
      </div>
      {req.loading ? (
        <p role="status">
          {hi ? "महीने की गणना जारी है…" : "Calculating this month…"}
        </p>
      ) : req.error ? (
        <p role="alert">
          {req.error}{" "}
          <button type="button" onClick={req.retry}>
            {hi ? "पुनः प्रयास" : "Retry"}
          </button>
        </p>
      ) : (
        <div className="agenda-month">
          <div className="agenda-grid">
            {(hi
              ? ["सो", "मं", "बु", "गु", "शु", "श", "र"]
              : ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"]
            ).map((n) => (
              <small key={n}>{n}</small>
            ))}
            {Array.from({ length: first.daysInMonth ?? 0 }, (_, i) => {
              const date = first.plus({ days: i }),
                onDay = monthly.filter((e) => local(e).day === i + 1);
              return (
                <button
                  key={i}
                  type="button"
                  aria-label={
                    date.toFormat("dd LLL yyyy") +
                    ", " +
                    onDay.length +
                    " events"
                  }
                  aria-pressed={day === i + 1}
                  aria-current={
                    date.toISODate() === a.today ? "date" : undefined
                  }
                  style={i ? undefined : { gridColumnStart: first.weekday }}
                  onClick={() => setDay(day === i + 1 ? 0 : i + 1)}
                >
                  {i + 1}
                  <span>
                    {onDay.map((e) => (
                      <i key={e.title + e.time} data-kind={e.type} />
                    ))}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="agenda-details" key={month + day + filter}>
            <button type="button" onClick={() => setDay(0)}>
              {day
                ? first.set({ day }).toFormat("dd MMM") +
                  (hi ? " · पूरा महीना दिखाएँ" : " · Show full month")
                : first.toFormat("LLLL yyyy")}{" "}
              · {visible.length}
            </button>
            {!visible.length && (
              <p>
                {hi
                  ? "इस चयन में बदलाव नहीं हैं। कोई अन्य दिन या श्रेणी चुनें।"
                  : "No changes for this selection. Select another day or filter."}
              </p>
            )}
            {visible.map((e) => (
              <button
                type="button"
                key={e.title + e.time}
                data-kind={e.type}
                onClick={() => {
                  const t = local(e).plus({ seconds: 1 });
                  a.update({
                    date: t.toISODate()!,
                    time: t.toFormat("HH:mm:ss"),
                  });
                  go(e.type === "dasha" ? "dashas" : "transits");
                }}
              >
                <small>
                  {local(e).toFormat("dd MMM · HH:mm")} ·{" "}
                  {hi ? (e.type === "dasha" ? "दशा" : "गोचर") : e.type}
                </small>
                <strong>
                  {hi
                    ? e.type === "transit"
                      ? e.title.split(" enters ").map(hindiTerm).join(" → ")
                      : e.title.split(" · ").map(hindiTerm).join(" · ")
                    : e.title}{" "}
                  ↗
                </strong>
                <span>
                  {hi
                    ? e.type === "dasha"
                      ? e.detail.split(" › ").map(hindiTerm).join(" › ")
                      : "जन्म लग्न से भाव " +
                        e.detail.split(" ")[1] +
                        " · भावेश " +
                        hindiTerm(e.detail.split(" · ")[1].split(" ")[0])
                    : e.detail}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
