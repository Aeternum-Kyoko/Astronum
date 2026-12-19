"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useLocale } from "@/lib/i18n/LocaleContext";
import DashaDesk from "./kundli/DashaDesk";
import { periodsAt } from "@/lib/astrology/dashaTree";
import { useAnalysis } from "./kundli/AnalysisContext";
import { pick } from "@/lib/i18n/ui";
import { term } from "@/lib/i18n/terms";
import SaveChartButton from "@/components/SaveChartButton";
import {DeskActions} from "./kundli/DeskActions";
import type { KundaliChart } from "@/lib/astrology/types";

const dmsText = (deg: number) => `${Math.floor(deg)}°${String(Math.floor((deg % 1) * 60)).padStart(2, "0")}′`;

function formatDate(iso: string, locale: "en" | "hi") {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(locale === "hi" ? "hi-IN" : "en-IN", { day: "numeric", month: "long", year: "numeric" });
}
function formatTime(hhmm: string) {
  const [h, m, seconds] = hhmm.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")}${seconds === undefined ? "" : `:${String(seconds).padStart(2,"0")}`} ${h >= 12 ? "PM" : "AM"}`;
}

/**
 * The kundli's title block: the person's name as the page title, the facts
 * that define the chart beneath it, one primary action and a menu for the rest.
 */
export default function KundliHeader({ chart, onEdit }: { chart: KundaliChart; onEdit: () => void }) {
  const locale = useLocale(); const L = pick(locale);
  const a=useAnalysis()!;
  const { name, date, time, place } = chart.input;
  const moon = chart.planets.find((p) => p.planet === "Moon")!;
  return <div className="obs-profile-bar print:hidden"><details><summary>{L("Birth details", "जन्म विवरण")}<span>{formatDate(date,locale)} · {formatTime(time)} · {place.split(",")[0]}</span></summary><div><strong>{name}</strong><p>{formatDate(date,locale)} · {formatTime(time)} · {place}</p><p>{L("Lagna", "लग्न")}: {term(locale,chart.ascendant.sign)} {dmsText(chart.ascendant.degreeInSign)} · {L("Moon", "चंद्र")}: {term(locale,moon.sign)} · {a.ayanamsa} {chart.ayanamsa.toFixed(2)}°</p><button type="button" onClick={onEdit}>{L("Edit birth details", "जन्म विवरण बदलें")}</button></div></details><DeskActions chart={chart}/><HeaderDasha chart={chart} /><div className="obs-profile-actions"><button type="button" onClick={onEdit} className="rounded-full border border-border px-3 py-2 text-xs text-gold-bright">{L("Edit / New Kundli", "बदलें / नई कुंडली")}</button><SaveChartButton key={[a.ayanamsa,a.aspectMethod,a.style,a.houseView??"whole"].join(":")} input={chart.input} settings={{ayanamsa:a.ayanamsa,systems:[a.aspectMethod],style:a.style,houses:a.houseView??"whole"}}/><DeskActions chart={chart} pdf/><ActionsMenu onEdit={onEdit}/></div></div>;

}

function HeaderDasha({ chart }: { chart: KundaliChart }) {
  const locale = useLocale();
  const L = pick(locale);
  const analysis = useAnalysis()!;
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const chain = periodsAt(chart.dashas, analysis.at);
  return <div className="obs-profile-dasha">
    <button type="button" className="dasha-trigger" aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>
      <span>{L("Vimshottari dasha", "विंशोत्तरी दशा")}</span>
      <strong>{chain.length ? chain.map((period,i) => <span key={i}>{i>0 && <i aria-hidden> › </i>}{term(locale,period.lord)}</span>) : L("Outside chart coverage", "गणना अवधि से बाहर")}</strong>
      <span className="dasha-trigger-arrow" aria-hidden="true">↗</span>
    </button>
    <dialog ref={dialog} className="header-dasha-dialog" aria-labelledby={titleId}
      onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
      <div className="header-dasha-panel">
        <header>
          <div>
            <h2 id={titleId}>{L("Vimshottari dasha", "विंशोत्तरी दशा")}</h2>
          </div>
          <button type="button" autoFocus aria-label={L("Close dasha details","बंद करें")} onClick={()=>dialog.current?.close()}>×</button>
        </header>
        <DashaDesk chart={chart}/>
      </div>
    </dialog>
  </div>;
}

function ActionsMenu({ onEdit }: { onEdit: () => void }) {
  const L = pick(useLocale());
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  async function copy() {
    setCopyError(false);
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false); setCopyError(true);
    }
  }
  const item = "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-cream hover:bg-surface-raised";
  return (
    <div ref={root} className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-haspopup="true"
        aria-label={L("More actions","अन्य विकल्प")}
        className="flex h-9 w-9 items-center justify-center rounded-full border border-border text-cream transition-colors hover:border-gold"
      >
        <svg width="16" height="4" viewBox="0 0 16 4" aria-hidden="true">
          <circle cx="2" cy="2" r="1.6" fill="currentColor" />
          <circle cx="8" cy="2" r="1.6" fill="currentColor" />
          <circle cx="14" cy="2" r="1.6" fill="currentColor" />
        </svg>
      </button>
      {open && (
        <div className="card-glass shadow-floating absolute right-0 z-30 mt-2 w-52 rounded-2xl p-1.5">
          <button type="button" className={item} onClick={copy}>
            {copyError ? L("Copy failed — try again", "कॉपी नहीं हुआ — पुनः प्रयास करें") : copied ? L("Link copied","लिंक कॉपी हुआ") : L("Copy tab-only link","इसी टैब का लिंक कॉपी करें")}
          </button>
          <button
            type="button"
            className={item}
            onClick={() => {
              setOpen(false);
              onEdit();
            }}
          >
            {L("Edit birth details","जन्म विवरण बदलें")}
          </button>
          <button
            type="button"
            className={item}
            onClick={() => {
              setOpen(false);
              window.print();
            }}
          >
            {L("Print","प्रिंट करें")}
          </button>
        </div>
      )}
    </div>
  );
}

