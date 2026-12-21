"use client";
import {DateTime} from "luxon"
import { useState, useEffect, useRef } from "react";
import {
  childPeriods,
  periodsAt,
  LEVEL_NAMES,
  type TreePeriod,
} from "@/lib/astrology/dashaTree";
import type { KundaliChart } from "@/lib/astrology/types";
import { useLocale } from "@/lib/i18n/LocaleContext";
import { term } from "@/lib/i18n/terms";
import { useAnalysis } from "./AnalysisContext";

export default function DashaDesk({ chart }: { chart: KundaliChart }) {
  const { at, zone, live, resetNow,update,date } = useAnalysis()!;
  const locale = useLocale(),
    hi = locale === "hi";
  const current = periodsAt(chart.dashas, at);
  const anchor = live
    ? "live" + current.map((p) => +p.start).join("/")
    : String(+at);
  const [browse, setBrowse] = useState<{ anchor: string; path: TreePeriod[] }>({
    anchor,
    path: [],
  });
  const path =
    browse.anchor === anchor
      ? browse.path
      : current.slice(
          0,
          Math.min(browse.path.length, Math.max(0, current.length - 1)),
        );
  if (browse.anchor !== anchor) setBrowse({ anchor, path });
  const setPath = (items: TreePeriod[]) => setBrowse({ anchor, path: items });
  const following = path.every(
    (p, i) => +p.start === current[i]?.start.getTime(),
  );
  const branch = path.map((p) => +p.start).join("/");
  const activeStart = current[path.length]?.start.getTime();
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = list.current;
    if (!root) return;
    const active = root.querySelector<HTMLElement>('[aria-current="time"]');
    function reveal() {
      if (!root || !root.clientHeight) return;
      if (!active) {
        root.style.removeProperty("--period-tail");
        root.scrollTop = 0;
        return;
      }
      let first = active;
      const available = (root.clientHeight - active.offsetHeight) / 2;
      while (
        first.previousElementSibling instanceof HTMLElement &&
        active.offsetTop - first.previousElementSibling.offsetTop <= available
      ) {
        first = first.previousElementSibling;
      }
      // At the end of the list reserve only the space needed for whole rows.
      const last = root.lastElementChild as HTMLElement;
      const end = last.offsetTop + last.offsetHeight;
      while (
        first.previousElementSibling instanceof HTMLElement &&
        end - first.previousElementSibling.offsetTop <= root.clientHeight
      ) {
        first = first.previousElementSibling;
      }
      const tail = Math.max(0, root.clientHeight - (end - first.offsetTop));
      root.style.setProperty("--period-tail", first.offsetTop ? tail + "px" : "0px");
      root.scrollTop = first.offsetTop;
    }
    reveal();
    const observer = new ResizeObserver(reveal);
    observer.observe(root);
    return () => observer.disconnect();
  }, [branch, activeStart]);
  const levels = hi
    ? ["महादशा", "अंतर्दशा", "प्रत्यंतर दशा", "सूक्ष्म दशा", "प्राण दशा"]
    : LEVEL_NAMES;
  const fmt = new Intl.DateTimeFormat(hi ? "hi-IN" : "en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: zone,
  });
  const rows: TreePeriod[] = path.length
    ? childPeriods(path[path.length - 1])
    : chart.dashas.map(({ lord, start, end }) => ({
        lord,
        start: new Date(start),
        end: new Date(end),
        chain: [lord],
      }));
  return (
    <div className="period-desk">
      <div className="dasha-stamp">
        <p>
          <b data-live={live}>
            {live ? (hi ? "अभी" : "Live") : hi ? "चयनित" : "Selected"}
          </b>{" "}
          {fmt.format(at)} · {zone}
        </p>
        {(!live || !following) && (
          <button
            type="button"
            onClick={() => {
              resetNow();
              setPath(current.slice(0, path.length));
            }}
          >
            {hi ? "अभी पर लौटें" : "Back to now"}
          </button>
        )}
      </div>
      <input className="desk-extra" aria-label={hi?"दशा तिथि":"Dasha date"} type="date" value={date} onChange={e=>{if(e.target.value)update({date:e.target.value})}}/>
      <div className="dasha-track">{rows.map((p,i)=><button key={i} title={term(locale,p.lord)+" · "+fmt.format(p.start)+" – "+fmt.format(p.end)} aria-current={p.start<=at&&at<p.end?"time":undefined} style={{flexGrow:+p.end-+p.start}} onClick={()=>{const t=DateTime.fromMillis(Math.ceil(+p.start/1000)*1000,{zone});update({date:t.toISODate()!,time:t.toFormat("HH:mm:ss")})}}>{term(locale,p.lord).slice(0,2)}</button>)}</div>
      {current.length ? (
        <div className="period-now">
          {current.map((p, i) => (
            <button
              key={i}
              type="button"
              aria-label={levels[i] + " · " + term(locale, p.lord)}
              aria-pressed={
                path.length === i &&
                path.every(
                  (item, j) =>
                    item.start.getTime() === current[j].start.getTime(),
                )
              }
              onClick={() => setPath(current.slice(0, i))}
            >
              <small>
                <span>{levels[i]}</span>
                <abbr title={levels[i]}>
                  {
                    (hi
                      ? ["महा", "अंतर", "प्रत्यंतर", "सूक्ष्म", "प्राण"]
                      : ["Maha", "Antar", "Praty.", "Sook.", "Prana"])[i]
                  }
                </abbr>
              </small>
              {term(locale, p.lord)}
            </button>
          ))}
        </div>
      ) : (
        <p>
          {hi
            ? "चुना समय गणना अवधि से बाहर है।"
            : "Selected time outside calculated periods."}
        </p>
      )}
      {path.length > 0 && (
        <nav aria-label={hi ? "दशा क्रम" : "Period path"}>
          <button type="button" onClick={() => setPath([])}>
            {hi ? "सभी" : "All periods"}
          </button>
          {path.map((p, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setPath(path.slice(0, i))}
            >
              › {term(locale, p.lord)}
            </button>
          ))}
        </nav>
      )}
      <h4 aria-live="polite">
        {levels[path.length]}
        {!following && (
          <small> · {hi ? "अन्य अवधि" : "Browsing another period"}</small>
        )}
      </h4>
      <div
        className="period-list"
        ref={list}
        role="region"
        aria-label={levels[path.length]}
        tabIndex={0}
        key={path.map((p) => p.start.getTime()).join("/")}
      >
        {rows.map((p) => {
          const active = p.start <= at && at < p.end;
          const content = (
            <>
              <b>
                {term(locale, p.lord)}{" "}
                {active && <small>{hi ? "सक्रिय" : "Active"}</small>}
              </b>
              <span>
                {fmt.format(p.start)} – {fmt.format(p.end)}
              </span>
            </>
          );
          return path.length === 4 ? (
            <div
              className="period-row"
              key={+p.start}
              aria-current={active ? "time" : undefined}
            >
              {content}
            </div>
          ) : (
            <button
              className="period-row"
              type="button"
              key={+p.start}
              aria-current={active ? "time" : undefined}
              onClick={() => setPath([...path, p])}
            >
              {content}
              <i aria-hidden>›</i>
            </button>
          );
        })}
      </div>
    </div>
  );
}
