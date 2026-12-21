"use client";
import { useRef, useState } from "react";
import { AYANAMSAS, type Ayanamsa } from "@/lib/astrology/ayanamsa";
import type { KundaliChart } from "@/lib/astrology/types";
import { chapters, titles, type Chapter } from "@/lib/pdf/chapters";
import { hindiTerm } from "@/lib/i18n/monthlyHindi";
import { useLocale } from "@/lib/i18n/LocaleContext";
import { useAnalysis } from "./AnalysisContext";
import "./desk-actions.css";
import {useDeviceStore} from "@/lib/useDeviceStore"
import {printReading} from "./printReading"

export function DeskActions({
  chart,
  pdf = false,
}: {
  chart: KundaliChart;
  pdf?: boolean;
}) {
  const a = useAnalysis()!,
    hi = useLocale() === "hi";
  const L = (en: string, h: string) => (hi ? h : en);
  const dialog = useRef<HTMLDialogElement>(null);
  const [ayan, setAyan] = useState<Ayanamsa>(chart.ayanamsaId ?? "lahiri");
  const [method, setMethod] = useState(a.aspectMethod);
  const [houses, setHouses] = useState(a.houseView ?? "whole");
  const [style, setStyle] = useState(a.style);
  const [selected, setSelected] = useState<Chapter[]>([...chapters]);
  const [prefs,savePrefs]=useDeviceStore("chart-presentation",{marks:true,degrees:true,sync:true})
  const [language,setLanguage]=useState<"en"|"hi"|"both">(hi?"hi":"both")
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const title = pdf
    ? hi
      ? "रिपोर्ट चुनें"
      : "Build your PDF"
    : hi
      ? "गणना सेटिंग्स"
      : "Calculation settings";
  function apply() {
    if (ayan !== a.ayanamsa) {
      const url = new URL(location.href);
      if (!url.searchParams.has("record")) {
        setError(
          hi?"इस टैब में संग्रहण की अनुमति दें और कुंडली दोबारा बनाएँ।":"This tab needs session storage to reopen the chart. Enable storage and generate the chart again.",
        );
        return;
      }
      url.searchParams.set("ayanamsa", ayan);
      url.searchParams.set("layout", style);
      url.searchParams.set("houses", houses);
      url.searchParams.set("drishti", method);
      a.update({ style, aspectMethod: method, houseView: houses });
      location.replace(url.href);
      return;
    }
    a.update({ style, aspectMethod: method, houseView: houses });
    dialog.current?.close();
  }
  async function download() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/kundali/pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          birth: chart.input,
          at: a.at.toISOString(),
          ayanamsa: a.ayanamsa,
          style: a.style,
          houses: a.houseView ?? "whole",
          sections: selected,
        }),
      });
      if (
        !res.ok ||
        !res.headers.get("content-type")?.includes("application/pdf")
      )
        throw new Error();
      const url = URL.createObjectURL(await res.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = "Astronum-Kundli.pdf";
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      dialog.current?.close();
    } catch {
      setError(
        hi
          ? "रिपोर्ट नहीं बनी। पुनः प्रयास करें।"
          : "Could not generate the PDF. Check the connection and retry.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <button
        className={pdf ? "pdf-launch" : "settings-launch"}
        type="button"
        aria-haspopup="dialog"
        aria-label={pdf ? "PDF" : title}
        onClick={() => {
          setAyan(chart.ayanamsaId ?? "lahiri");
          setMethod(a.aspectMethod);
          setHouses(a.houseView ?? "whole");
          setStyle(a.style);
          setError("");
          dialog.current?.showModal();
        }}
      >
        {pdf ? (
          "PDF"
        ) : (
          <>
            <span>⚙ {hi ? "गणना" : "Settings"}</span>
            <small>
              {hi ? hindiTerm(a.ayanamsa) : a.ayanamsa} ·{" "}
              {hi ? hindiTerm(a.aspectMethod) : a.aspectMethod}
            </small>
          </>
        )}
      </button>
      <dialog
        className="desk-dialog"
        ref={dialog}
        aria-label={title}
        onClick={(e) => {
          if (e.target === e.currentTarget) dialog.current?.close();
        }}
      >
        <div>
          <header>
            <h2>{title}</h2>
            <button
              type="button"
              aria-label={L("Close", "बंद करें")}
              onClick={() => dialog.current?.close()}
            >
              ×
            </button>
          </header>
          {pdf ? (
            <>
              <p>
                {hi
                  ? "अंग्रेज़ी पीडीएफ · " +
                    (a.style === "south" ? "दक्षिण भारतीय" : "उत्तर भारतीय")
                  : a.style === "south"
                    ? "English · South Indian"
                    : "English · North Indian"}{" "}
                · {hi?hindiTerm(a.ayanamsa):a.ayanamsa} · {a.date} {a.time.slice(0, 5)} · {a.zone}
              </p>
              <p>
                {L(
                  "Reports use whole-sign readings.",
                  "फलादेश पूर्ण राशि पद्धति पर आधारित हैं।",
                )}{" "}
                {a.houseView === "sripati"
                  ? L(
                      "The birth chapter includes the Sripati table.",
                      "जन्म अध्याय में श्रीपति तालिका भी है।",
                    )
                  : ""}
              </p>
              <div className="chapter-tools">
                <button
                  type="button"
                  onClick={() => setSelected([...chapters])}
                >
                  {L("All chapters", "सभी अध्याय")}
                </button>
                <button
                  type="button"
                  onClick={() => setSelected(["birth", "dashas", "guidance"])}
                >
                  {L("Essentials", "मुख्य अध्याय")}
                </button>
                <button type="button" onClick={() => setSelected([])}>
                  {L("Clear", "चयन हटाएँ")}
                </button>
              </div>
              <div className="chapter-options">
                {chapters.map((k) => (
                  <label key={k}>
                    <input
                      type="checkbox"
                      checked={selected.includes(k)}
                      onChange={(e) =>
                        setSelected(
                          e.target.checked
                            ? [...selected, k]
                            : selected.filter((v) => v !== k),
                        )
                      }
                    />
                    {hi
                      ? [
                          "जन्म कुंडली और ग्रह",
                          "जीवन सार",
                          "बारह भाव",
                          "करियर और भावेश",
                          "समयरेखा",
                          "जीवन क्षेत्र",
                          "योगिनी, चर और केपी",
                          "विंशोत्तरी और ग्रह",
                          "योग, उपाय और गोचर",
                        ][chapters.indexOf(k)]
                      : titles[k]}
                  </label>
                ))}
              </div>
              <div className="desk-extra"><select value={language} aria-label="Report language" onChange={e=>setLanguage(e.target.value as typeof language)}><option value="both">English + हिन्दी</option><option value="hi">हिन्दी</option><option value="en">English</option></select>
              <button disabled={!selected.length} onClick={()=>printReading(chart,a.at,selected,language)}>{L("Print chapter summaries / Save PDF","अध्याय सार प्रिंट / पीडीएफ")}</button></div>
              <button
                className="desk-submit"
                type="button"
                disabled={busy || !selected.length}
                onClick={download}
              >
                {busy
                  ? L("Preparing PDF…", "पीडीएफ बन रही है…")
                  : L("Download PDF · ", "पीडीएफ डाउनलोड करें · ") +
                    selected.length +
                    " / 9"}
              </button>
            </>
          ) : (
            <>
              <p>
                {hi
                  ? "जन्म विवरण वही रहेंगे।"
                  : "Changing the ayanamsa recalculates the chart from the same birth details."}
              </p>
              <div className="calc-fields">
                <label>
                  {L("Ayanamsa", "अयनांश")}
                  <select
                    value={ayan}
                    onChange={(e) => setAyan(e.target.value as Ayanamsa)}
                  >
                    {AYANAMSAS.map((v) => (
                      <option key={v} value={v}>
                        {hi ? hindiTerm(v) : v[0].toUpperCase() + v.slice(1)}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  {L("House view", "भाव पद्धति")}
                  <select
                    value={houses}
                    onChange={(e) => setHouses(e.target.value as typeof houses)}
                  >
                    <option value="whole">
                      {L("Whole sign", "पूर्ण राशि")}
                    </option>
                    <option value="sripati">
                      {L("Sripati · Bhava Chalit", "श्रीपति · भाव चलित")}
                    </option>
                  </select>
                </label>
                <label>
                  {L("Jyotish aspects", "दृष्टि पद्धति")}
                  <select
                    value={method}
                    onChange={(e) => setMethod(e.target.value as typeof method)}
                  >
                    <option value="parashari">
                      {L("Parashari · planets", "पाराशरी · ग्रह दृष्टि")}
                    </option>
                    <option value="jaimini">
                      {L("Jaimini · signs", "जैमिनी · राशि दृष्टि")}
                    </option>
                  </select>
                </label>
                <label>
                  {L("Chart layout", "कुंडली शैली")}
                  <select
                    value={style}
                    onChange={(e) => setStyle(e.target.value as typeof style)}
                  >
                    <option value="north">
                      {L("North Indian", "उत्तर भारतीय")}
                    </option>
                    <option value="south">
                      {L("South Indian", "दक्षिण भारतीय")}
                    </option>
                  </select>
                </label>
              </div>
              <p>
                {hi ? (
                  "श्रीपति में राशि कुंडली के साथ भाव तुलना जुड़ती है। फलादेश पूर्ण राशि पर आधारित है। दृष्टि का विकल्प कुंडली की रेखाएँ बदलता है। केपी की अपनी भाव संधियाँ हैं।"
                ) : (
                  <>
                    Sripati adds a house comparison to D1. Rasi charts and
                    readings retain whole signs. The aspect choice controls
                    interactive chart lines. KP uses its own cusps.
                  </>
                )}
              </p>
              <fieldset className="desk-extra"><legend>{L("Chart display · saved immediately","चार्ट दृश्य · तुरंत सहेजा")}</legend>{(["marks","degrees","sync"] as const).map((k,i)=><label key={k}><input type="checkbox" checked={prefs[k]} onChange={()=>savePrefs({...prefs,[k]:!prefs[k]})}/>{(hi?["ग्रह संकेत","अंश","ग्रह चयन साथ रखें"]:["Planet markers","Degrees","Sync planet selection"])[i]}</label>)}</fieldset>
              <button className="desk-submit" type="button" onClick={apply}>
                {ayan === a.ayanamsa
                  ? L("Apply settings", "सेटिंग लागू करें")
                  : L("Recalculate Kundli", "कुंडली की पुनर्गणना करें")}
              </button>
            </>
          )}
          {error && <p role="alert">{error}</p>}
        </div>
      </dialog>
    </>
  );
}
export function HouseShift({ chart }: { chart: KundaliChart }) {
  const a = useAnalysis()!;
  const hi = useLocale() === "hi";
  if (a.houseView !== "sripati") return null;
  const rows = chart.planets.map((p) => ({
    ...p,
    bhava: chart.chalitHouses.find((h) => h.planet === p.planet)?.house,
  }));
  return (
    <section className="house-shift">
      <strong>{hi ? "श्रीपति · भाव चलित" : "Sripati · Bhava Chalit"}</strong>
      <p>
        {hi
          ? "पूर्ण राशि → श्रीपति · राशि वही रहती है। बदले हुए भावों की संख्या"
          : "Whole sign → Sripati house"}{" "}
        · {rows.filter((p) => p.bhava !== p.house).length}{" "}
        {hi ? "" : "placements change. Zodiac signs stay fixed."}
      </p>
      <div>
        {rows.map((p) => (
          <span key={p.planet} data-moved={p.house !== p.bhava}>
            {hi ? hindiTerm(p.planet) : p.planet}
            <b>
              H{p.house} → H{p.bhava}
            </b>
          </span>
        ))}
      </div>
    </section>
  );
}
