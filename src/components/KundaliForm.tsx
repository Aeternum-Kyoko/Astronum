"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import type { KundaliChart } from "@/lib/astrology/types";
import type { HeavySection, KundaliReport } from "@/lib/astrology/report";
import { fromBirthQuery, toBirthQuery, type BirthParams } from "@/lib/birthParams";
import KundaliResult, { TAB_SLUGS } from "@/components/KundaliResult";
import type { PlaceSuggestion } from "@/components/PlaceInput";
import {openChart} from "./OpenChart";
import ProfileChips from "@/components/ProfileChips";
import KundliCalculation from "@/components/kundli/KundliCalculation";
import BirthEntry from "@/components/kundli/BirthEntry";
import "@/components/kundli/studio.css";
import DeviceLibrary from "./DeviceLibrary";
import { libraryEntries, loadChart, saveChart, type ChartSummary } from "@/lib/offlineCharts";
import { haptic } from "@/lib/haptics";
import { useLocale, useT } from "@/lib/i18n/LocaleContext";
import "@/components/kundli/entry.css";
import "@/components/kundli/folio.css";

const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];
import {AYANAMSAS,type Ayanamsa} from "@/lib/astrology/ayanamsa";
function convention(){
  const value=new URLSearchParams(location.search).get("ayanamsa");
  return AYANAMSAS.find(x=>x===value)??"lahiri";
}
import {recover,recordParams} from "@/lib/chartRecord";
type View = "form" | "loading" | "result";
const chartMemory = new Map<string,{at:number;chart:KundaliChart;report:KundaliReport}>();


export default function KundaliForm() {
  const locale = useLocale();
  const t = useT();
  const router = useRouter();
  const searchParams = useSearchParams();
  // Opened from the home page form or a shared link: the URL carries the birth details.
  const [urlParams] = useState(() => fromBirthQuery(new URLSearchParams(searchParams.toString())));
  const [timeAccuracy, setTimeAccuracy] = useState<"recorded" | "approximate">(urlParams?.timeAccuracy ?? "recorded");
  const [name, setName] = useState(urlParams?.name ?? "");
  const [date, setDate] = useState(urlParams?.date ?? "");
  const [time, setTime] = useState(urlParams?.time ?? "");
  const [selectedPlace, setSelectedPlace] = useState<PlaceSuggestion | null>(() =>
    urlParams
      ? {
          displayName: urlParams.place,
          latitude: urlParams.latitude,
          longitude: urlParams.longitude,
          timezone: urlParams.timezone,
        }
      : null
  );
  const [loading, setLoading] = useState(Boolean(urlParams));
  const [calculationInput, setCalculationInput] = useState<BirthParams | null>(urlParams);
  const [error, setError] = useState<string | null>(null);
  const [chart, setChart] = useState<KundaliChart | null>(null);
  const [report, setReport] = useState<KundaliReport | null>(null);
  const pending = useRef(new Set<HeavySection>());
  const generation = useRef(0);
  const failedSections = useRef(new Set<HeavySection>());
  const [sectionError, setSectionError] = useState<string | null>(null);
  const savedGeneration=useRef(-1);
  const [storageError,setStorageError]=useState(false);
  const [offlineFrom, setOfflineFrom] = useState<number | null>(null);

  // Keep the latest version (with any sections loaded since) on this device for offline use.
  useEffect(() => {
    if (chart && report && !offlineFrom) {
      if(localStorageAllowed()){
        const current=generation.current;
        void saveChart(chart.input, chart, report,savedGeneration.current===current).then(()=>{
          if(generation.current===current){savedGeneration.current=current;setStorageError(false)}
        },()=>{if(generation.current===current)setStorageError(true)});
      }
      chartMemory.set(`${locale}:${chart.ayanamsaId??"lahiri"}:${toBirthQuery(chart.input)}`,{at:Date.now(),chart,report});
    }
  }, [chart, report, offlineFrom, locale]);

  /** Fetch the heavy report sections a tab needs, once each, and merge them in. */
  async function loadSections(sections: HeavySection[]) {
    if (!chart) return;
    const epoch = generation.current;
    const missing = sections.filter((s) => !(report && s in report) && !pending.current.has(s) && !failedSections.current.has(s));
    if (!missing.length) return;
    missing.forEach((s) => pending.current.add(s));
    try {
      const res = await fetch("/api/kundali/sections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ birth: chart.input,ayanamsa:chart.ayanamsaId, sections: missing, locale }),
        signal: AbortSignal.timeout(60000),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not load the detailed readings.");
      if (generation.current === epoch) setReport((r) => (r ? { ...r, ...data.sections } : r));
    } catch {
      if (generation.current === epoch) {
        missing.forEach(s => failedSections.current.add(s));
        setSectionError(locale === "hi" ? "कुछ विस्तृत व्याख्याएँ लोड नहीं हो सकीं। पुनः प्रयास करें।" : "Some detailed readings could not load. You can retry them.");
      }
    } finally {
      if (generation.current === epoch) missing.forEach((s) => pending.current.delete(s));
    }
  }
  const anchorRef = useRef<HTMLDivElement>(null);
  const lastBirthQuery = useRef<string | null>(null);
  const request = useRef<AbortController | null>(null);
  // Home-page tool tiles link to e.g. /kundali?tab=dashas; open the result on that section.
  const [initialTab, setInitialTab] = useState(() => searchParams.get("tab"));

  const view: View = loading ? "loading" : chart ? "result" : "form";

  useEffect(() => {
    if (view === "form") return;
    if(view==="result")anchorRef.current?.focus({preventScroll:true});
    anchorRef.current?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth", block: "start" });
  }, [view]);

  async function generate(params: BirthParams, ayanamsa:Ayanamsa=convention()) {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    const epoch = ++generation.current;
    setTimeAccuracy(params.timeAccuracy ?? "recorded");
    setName(params.name); setDate(params.date); setTime(params.time);
    setSelectedPlace({ displayName: params.place, latitude: params.latitude, longitude: params.longitude, timezone: params.timezone });
    pending.current.clear(); failedSections.current.clear(); setSectionError(null);
    setError(null);
    setStorageError(false);
    setCalculationInput(params);
    setLoading(true);
    setChart(null);
    const cacheKey = `${locale}:${ayanamsa}:${toBirthQuery(params)}`;
    try {
      const cached = chartMemory.get(cacheKey);
      const res = cached && Date.now()-cached.at < 300000 ? null : await fetch("/api/kundali", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...params, locale,ayanamsa }),
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(60000)]),
      });
      const data = res ? await res.json() : cached!;
      if (res && !res.ok) throw new Error(data.error ?? t("Something went wrong"));
      if (generation.current !== epoch) return;
      chartMemory.set(cacheKey,{at:Date.now(),chart:data.chart,report:data.report});

      if (generation.current !== epoch) return;
      const nextQuery=recordParams(params);nextQuery.set("ayanamsa",ayanamsa);
      const currentQuery = new URLSearchParams(window.location.search);
      const selectedTab = currentQuery.get("tab");
      for (const key of ["analysisDate", "analysisTime", "chartA", "chartB", "overlay", "compare","drishti","houses","layout"]) {
        const value = currentQuery.get(key);
        if (value !== null) nextQuery.set(key, value);
      }
      if (selectedTab && TAB_SLUGS[selectedTab]) nextQuery.set("tab", selectedTab);
      setInitialTab(selectedTab && TAB_SLUGS[selectedTab] ? selectedTab : null);
      setChart(data.chart);
      setReport(data.report);
      setOfflineFrom(null);
      haptic("success");
      // Keep personal inputs out of the new URL.
      lastBirthQuery.current = ayanamsa+":"+toBirthQuery(params);
      window.history.replaceState(null,"",`${locale === "hi" ? "/hi" : ""}/kundali?${nextQuery.toString()}`);
    } catch (err) {
      if (controller.signal.aborted || generation.current !== epoch) return;
      // No connection: open the copy kept on this device, if there is one.
      const stored = err instanceof TypeError ? await loadChart(params,ayanamsa).catch(() => null) : null;
      if (generation.current !== epoch) return;
      if (stored && (stored.chart.ayanamsaId??"lahiri")===ayanamsa) {
        setChart(stored.chart);
        setReport(stored.report);
        setOfflineFrom(stored.savedAt);
        haptic("warning");
      } else {
        setError(err instanceof TypeError ? t("You're offline, and this kundli isn't saved on this device yet.") : err instanceof Error ? err.message : t("Something went wrong"));
        haptic("error");
      }
    } finally {
      if (generation.current === epoch) setLoading(false);
    }
  }

  // Same-route links and browser history must update the workspace as well.
  const syncLocation = useEffectEvent((query: string) => {
    const q=new URLSearchParams(query);
    const params=recover(q);
    if(q.has("record")&&!params){setError(locale==="hi"?"इस टैब में कुंडली उपलब्ध नहीं है। सहेजी हुई कुंडली खोलें या विवरण फिर भरें।":"This private chart is unavailable in this tab. Reopen a recent chart or enter the details again.");setChart(null);return}
    if(!params && q.has("ayanamsa")&&!q.has("name"))return;
    const key = params ? convention()+":"+toBirthQuery(params) : "";
    if (lastBirthQuery.current === key) return;
    lastBirthQuery.current = key;
    if (params) void generate(params);
    else {
      request.current?.abort();
      generation.current++;
      pending.current.clear(); failedSections.current.clear();
      setLoading(false); setChart(null); setReport(null); setError(null); setSectionError(null); setOfflineFrom(null);
    }
  });
  const locationQuery = searchParams.toString();
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- synchronize this persistent workspace with external URL navigation
    syncLocation(locationQuery);
  }, [locationQuery]);
  useEffect(() => () => {
    request.current?.abort();
    generation.current++;
    lastBirthQuery.current = null;
  }, []);

  function editChart() {
    request.current?.abort();
    generation.current++;
    setLoading(false);
    setChart(null);
    setReport(null); setError(null); setSectionError(null); setOfflineFrom(null);
    lastBirthQuery.current = "";
    router.replace(locale === "hi" ? "/hi/kundali" : "/kundali", { scroll: false });
  }

  return (
    <div ref={anchorRef} tabIndex={-1} className="scroll-mt-24">
      {loading && calculationInput && <div className="kundli-entry-overlay"><KundliCalculation birth={calculationInput} chart={chart}/><button type="button" onClick={editChart} className="mx-auto block rounded-full border border-gold px-6 py-3 text-gold-bright">{locale === "hi" ? "रद्द करें और विवरण बदलें" : "Cancel and edit details"}</button></div>}
      <AnimatePresence mode="wait">
        {view === "form" && (
          <motion.div
            key="form"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.15, ease: EASE_OUT_EXPO }}
            className="kundli-entry-shell"
          >
            <BirthEntry name={name} date={date} time={time} place={selectedPlace} accuracy={timeAccuracy}
              setName={setName} setDate={setDate} setTime={setTime} setPlace={setSelectedPlace}
              setAccuracy={setTimeAccuracy} onGenerate={generate} error={error}>
              <ProfileChips label={locale==="hi"?"सहेजी गई कुंडली खोलें":"Open a saved chart"} onPick={(p) => openChart(p,locale==="hi",p.settings)} />
              <DeviceLibrary hi={locale==="hi"} onPick={entry=>void generate(entry.input,entry.method)}>{locale==="hi"?"सहेजी गई कुंडली खोलें":"Open a saved Kundli"} ↗</DeviceLibrary>
              <RecentCharts onPick={(input,method) => void generate(input,method)} />
            </BirthEntry>
          </motion.div>
        )}

        {chart && (
          <motion.div
            key="result"
            inert={loading || undefined}
            aria-hidden={loading || undefined}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.7, ease: EASE_OUT_EXPO }}
          >
            {storageError && <p role="alert">{locale==="hi"?"इस डिवाइस पर कुंडली सहेज नहीं पाए।":"Could not save on this device. Check browser storage."}</p>}
            {offlineFrom && (
              <p role="status" className="mx-auto mt-6 max-w-2xl rounded-xl border border-gold/40 bg-gold/5 px-4 py-2.5 text-center text-sm text-cream">
                {t("You're offline — showing the copy saved on this device on")} {new Date(offlineFrom).toLocaleString(locale === "hi" ? "hi-IN" : undefined)}.
              </p>
            )}
            {sectionError && <p role="alert" className="mb-5 rounded-xl border border-rose/30 p-4 text-sm text-cream">{sectionError} <button type="button" className="ml-2 font-semibold text-gold-bright underline" onClick={() => { const retry = [...failedSections.current]; failedSections.current.clear(); setSectionError(null); void loadSections(retry); }}>{locale === "hi" ? "पुनः प्रयास" : "Retry readings"}</button></p>}
            <KundaliResult key={`result:${toBirthQuery(chart.input)}`} chart={chart} report={report} initialTab={initialTab} loadSections={loadSections} onEdit={editChart} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Kundlis opened on this device before — they open even offline. */
function RecentCharts({ onPick }: { onPick: (input: BirthParams,method?:Ayanamsa) => void }) {
  const t = useT();
  const [recent, setRecent] = useState<ChartSummary[]>([]);
  useEffect(() => {
    let alive = true;
    const refresh=()=>void libraryEntries().then(list=>alive&&setRecent(list.slice(0,5))).catch(()=>{}); refresh(); window.addEventListener("charts-changed",refresh);
    return () => {
      window.removeEventListener("charts-changed",refresh); alive = false;
    };
  }, []);
  if (!recent.length) return null;
  return (
    <div className="mt-5 text-center">
      <p className="text-xs font-semibold text-muted">{t("Recently opened on this device")}</p>
      <ul className="mt-2 flex flex-wrap justify-center gap-2">
        {recent.map((r) => (
          <li key={r.key}>
            <button type="button" onClick={() => onPick(r.input,r.method)} className="rounded-full border border-border px-4 py-2 text-sm text-cream hover:border-gold">
              {r.input.name} <span className="text-xs text-muted">· {r.input.date} · {r.input.time} · {r.input.place} · {r.input.timeAccuracy==="approximate"?t("Approximate"):t("Recorded")} · {r.method}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function localStorageAllowed(){try{return localStorage.getItem("charts-private")!=="1"}catch{return true}}
