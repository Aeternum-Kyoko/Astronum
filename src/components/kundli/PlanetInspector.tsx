"use client";
import { aspectDistances } from "@/lib/astrology/aspectMethod";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useAnalysis } from "./AnalysisContext";
import { useLocale } from "@/lib/i18n/LocaleContext";
import { term } from "@/lib/i18n/terms";
import {
  VARGA_KEYS,
  type PlanetName,
  type VargaKey,
} from "@/lib/astrology/constants";
import { inspectChart } from "@/lib/astrology/chartInspection";
import { periodsAt } from "@/lib/astrology/dashaTree";
import { nakshatraLord } from "@/lib/astrology/dasha";
import type { KundaliChart } from "@/lib/astrology/types";
import { DateTime } from "luxon";
export type InspectTarget = {
  sourceChart?: KundaliChart;
  planet: PlanetName;
  key?: VargaKey | "transit";
};
export default function PlanetInspector({
  chart: base,
}: {
  chart: KundaliChart;
}) {
  const a = useAnalysis()!,
    locale = useLocale(),
    hi = locale === "hi";
  const [target, set] = useState<InspectTarget | null>(null);
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    const receive = (e: Event) =>
      set((e as CustomEvent<InspectTarget | null>).detail);
    const close = (e: KeyboardEvent) => {
      if (e.key === "Escape") set(null);
    };
    window.addEventListener("inspect-graha", receive);
    window.addEventListener("keydown", close);
    return () => {
      window.removeEventListener("inspect-graha", receive);
      window.removeEventListener("keydown", close);
    };
  }, []);
  useEffect(() => {
    if (panel.current) panel.current.scrollTop = 0;
  }, [target]);
  if (!target) return null;
  const { planet, key } = target;
  const chart = target.sourceChart ?? base;
  const natal = chart.planets.find((p) => p.planet === planet);
  if (!natal) return null;
  const d = inspectChart(
    chart,
    key && key !== "transit" ? key : "D1",
    { kind: "planet", planet },
    a.at,
    a.aspectMethod,
  );
  const n = (s: string) => term(locale, s),
    L = (en: string, h: string) => (hi ? h : en);
  const power = chart.shadbala.find((p) => p.planet === planet);
  const sky = a.transits.find((p) => p.planet === planet);
  const t = sky
    ? {
        ...sky,
        houseFromLagna:
          ((sky.signIndex - chart.ascendant.signIndex + 12) % 12) + 1,
      }
    : null;
  const moving = key === "transit" && t;
  const outgoing = moving
    ? aspectDistances(planet, moving.signIndex, a.aspectMethod).map(
        (step) => ((moving.houseFromLagna + step - 2) % 12) + 1,
      )
    : d.outgoing;
  const incoming = moving
    ? a.transits.filter(
        (p) =>
          p.planet !== planet &&
          aspectDistances(p.planet, p.signIndex, a.aspectMethod).includes(
            ((moving.signIndex - p.signIndex + 12) % 12) + 1,
          ),
      )
    : d.incoming;
  const companions = moving
    ? a.transits.filter(
        (p) => p.planet !== planet && p.signIndex === moving.signIndex,
      )
    : d.conjunctPlanets;
  const chain = periodsAt(chart.dashas, a.at);
  const houses = chart.houseLords
    .filter((h) => h.lord === planet)
    .map((h) => "H" + h.house);
  const nav = chart.divisionalCharts.D9?.planets.find(p=>p.planet===planet);
  const rows = [
    [
      "D1",
      n(natal.sign) +
        " " +
        natal.degreeInSign.toFixed(2) +
        "° · H" +
        natal.house +
        " · " +
        n(natal.dignity ?? "—"),
    ],
    [
      L("Nakshatra · Pada · Lord", "नक्षत्र · पद · स्वामी"),
      n(natal.nakshatra) +
        " · " +
        natal.pada +
        " · " +
        n(nakshatraLord(natal.nakshatraIndex)),
    ],
    [L("Vargottama · D1 / D9","वर्गोत्तम · D1 / D9"), nav ? (nav.signIndex===natal.signIndex?L("Yes","हाँ"):L("No","नहीं"))+" · "+n(natal.sign)+" → "+n(nav.sign) : "—"],
    [L("Rules in D1", "जन्म भाव स्वामित्व"), houses.join(", ")],
    [
      (moving ? L("Transit", "गोचर") : d.key) + " · " + L("Position", "स्थिति"),
      moving
        ? n(moving.sign) + " · H" + moving.houseFromLagna
        : n(d.sign) + " · H" + d.house + " · " + n(d.planet?.dignity ?? "—"),
    ],
    [L("Conjunctions", "युति"), companions.map((p) => n(p.planet)).join(", ")],
    [L("Aspects cast", "दृष्टि देता है"), outgoing.map((h) => "H" + h).join(", ")],
    [
      L("Aspected by", "दृष्टि प्राप्त"),
      incoming.map((p) => n(p.planet)).join(", "),
    ],
    [
      L("Shadbala · required", "षड्बल · आवश्यक"),
      power
        ? power.rupas.toFixed(2) +
          " / " +
          power.requiredRupas +
          L(" rupas", " रूप")
        : "—",
    ],
    [
      L("Transit · birth houses", "गोचर · जन्म भाव"),
      t
        ? n(t.sign) +
          " " +
          t.degree.toFixed(2) +
          "° · H" +
          t.houseFromLagna +
          (t.retrograde ? " ℞" : "")
        : "",
    ],
    [
      L("Next ingress", "अगला प्रवेश"),
      t?.next
        ? n(t.next.sign) +
          " · " +
          DateTime.fromJSDate(new Date(t.next.date), {
            zone: a.zone,
          }).toISODate()
        : "",
    ],
  ];
  return createPortal(
    <aside
      ref={panel}
      className="graha-float"
      role="region"
      aria-label={L("Planet inspector", "ग्रह निरीक्षण")}
    >
      <header>
        <strong>
          {n(planet)} · {key === "transit" ? L("Transit", "गोचर") : d.key}
        </strong>
        <button
          onClick={() => set(null)}
          aria-label={L("Close inspector", "निरीक्षण बंद करें")}
        >
          ×
        </button>
      </header>
      <small>
        {chart.input.name} · {a.date} · {a.zone} ·{" "}
        {L("Original chart houses", "मूल भाव")}
      </small>
      <dl>
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value || "—"}</dd>
          </div>
        ))}
      </dl>
      <b>{L("Active Vimshottari periods", "सक्रिय विंशोत्तरी दशाएँ")}</b>
      <p>
        {chain.length
          ? chain.map((p, i) => (
              <span key={i}>
                {i ? " › " : ""}
                {p.lord === planet ? <mark>{n(p.lord)}</mark> : n(p.lord)}
              </span>
            ))
          : "—"}
      </p>
      <div className="graha-cells">
        {VARGA_KEYS.map((k) => {
          const p = chart.divisionalCharts[k]?.planets.find(
            (p) => p.planet === planet,
          );
          return (
            p && (
              <button
                key={k}
                aria-pressed={d.key === k}
                onClick={() => set({ ...target, key: k })}
              >
                {k} · H{p.house}
                <br />
                {n(p.sign)}
              </button>
            )
          );
        })}
      </div>
    </aside>,
    document.body,
  );
}
