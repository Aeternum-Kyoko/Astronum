import { useState } from "react";
import type { KundaliChart } from "@/lib/astrology/types";
import { houseRoles } from "@/lib/astrology/manualChecks";
import { SIGNS } from "@/lib/astrology/constants";
import { term } from "@/lib/i18n/terms";
import { useLocale } from "@/lib/i18n/LocaleContext";
import NorthIndianChart, { type ChartPick } from "../NorthIndianChart";
import { useAnalysis } from "./AnalysisContext";
import "./house-shift.css";

export default function HouseShift({ chart }: { chart: KundaliChart }) {
  const a = useAnalysis()!,
    locale = useLocale(),
    hi = locale === "hi",
    n = (s: string) => term(locale, s);
  const [pick, select] = useState<ChartPick>({ kind: "house", house: 1 });
  const open = a.houseView === "sripati";
  const rows = chart.planets.map((p) => ({
    ...p,
    natal: p.house,
    house: chart.chalitHouses.find((h) => h.planet === p.planet)!.house,
  }));
  const count = rows.filter((p) => p.house !== p.natal).length;
  const house =
    pick.kind === "house"
      ? pick.house
      : rows.find((p) => p.planet === pick.planet)!.house;
  const cusp = chart.bhavas[house - 1];
  const ruler = houseRoles(chart.ascendant.signIndex).rulers[house - 1];
  const position = (deg: number) => {
    const minutes = Math.round(deg * 60) % 21600;
    return (
      n(SIGNS[Math.floor(minutes / 1800)]) +
      " " +
      Math.floor((minutes % 1800) / 60) +
      "°" +
      String(minutes % 60).padStart(2, "0") +
      "′"
    );
  };
  return (
    <section className="chalit-panel">
      <button
        type="button"
        className="chalit-open"
        aria-expanded={open}
        onClick={() => a.update({ houseView: open ? "whole" : "sripati" })}
      >
        <strong>{hi ? "भाव चलित" : "Bhava Chalit"}</strong>
        <span>
          {hi ? "श्रीपति" : "Sripati"} · {count}{" "}
          {hi ? "भाव परिवर्तन" : "house shifts"}
        </span>
        <b aria-hidden="true">{open ? "−" : "+"}</b>
      </button>
      {open && (
        <div className="chalit-body">
          <div>
            <NorthIndianChart
              houseLabels
              ascendantSignIndex={chart.ascendant.signIndex}
              planets={rows}
              locale={locale}
              selected={pick}
              onPick={select}
              ariaLabel={hi ? "श्रीपति भाव चलित" : "Sripati Bhava Chalit"}
            />
            <p>
              {hi
                ? "अंक भाव दर्शाते हैं। राशि और भावेश D1 से ही लिए गए हैं। भाव या ग्रह चुनें।"
                : "Numbers are houses. Signs and lordships stay as in D1. Select a house or planet."}
            </p>
          </div>
          <div>
            <div className="chalit-focus" aria-live="polite">
              <strong>
                H{house} · {hi ? "D1 भावेश" : "D1 lord"} · {n(ruler.lord)} (
                {n(ruler.sign)})
              </strong>
              <p>
                {hi ? "आरंभ" : "Start"} · {position(cusp.start)}
                <br />
                {hi ? "भाव मध्य" : "Centre"} · {position(cusp.madhya)}
                <br />
                {hi ? "अंत" : "End"} · {position(chart.bhavas[house % 12].start)}
              </p>
              <span>
                {hi ? "स्थित ग्रह" : "Occupants"} ·{" "}
                {rows
                  .filter((p) => p.house === house)
                  .map((p) => n(p.planet))
                  .join(", ") || (hi ? "कोई नहीं" : "None")}
              </span>
            </div>
            <p>
              {hi
                ? "ग्रह और राशि · जन्म भाव → चलित भाव"
                : "Planet and sign · D1 → Chalit"}
            </p>
            {rows.map((p) => (
              <button
                type="button"
                key={p.planet}
                className="chalit-row"
                data-moved={p.natal !== p.house}
                aria-pressed={
                  pick.kind === "planet"
                    ? pick.planet === p.planet
                    : p.house === house
                }
                onClick={() => select({ kind: "planet", planet: p.planet })}
              >
                <span>
                  {n(p.planet)} · {n(p.sign)}
                </span>
                <b>
                  H{p.natal} → H{p.house}
                </b>
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
