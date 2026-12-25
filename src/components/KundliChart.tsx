"use client";

import { useDeviceStore } from "@/lib/useDeviceStore";
import { useAnalysis } from "./kundli/AnalysisContext";
import { getDignity } from "@/lib/astrology/dignity";
import { SIGNS, type PlanetName } from "@/lib/astrology/constants";
import { useState, useSyncExternalStore } from "react";

const GLYPH_KEY = "astronum-chart-glyphs";
function readGlyphs(): boolean {
  try {
    return localStorage.getItem(GLYPH_KEY) === "1";
  } catch {
    return false;
  }
}
function setGlyphs(on: boolean) {
  try {
    localStorage.setItem(GLYPH_KEY, on ? "1" : "0");
  } catch {
    /* not persisted */
  }
  window.dispatchEvent(new Event("chart-glyphs"));
}
import NorthIndianChart, {
  type ChartPick,
} from "@/components/NorthIndianChart";

export type { ChartPick };
import ChartGrid from "@/components/ChartGrid";
import ZoomableChart from "@/components/ZoomableChart";
import SegmentedControl from "@/components/SegmentedControl";
import { MARKER_MEANING, type Marker } from "@/lib/astrology/chartMarkers";
import { markerText } from "@/lib/chartGeometry";
import { useLocale, useT } from "@/lib/i18n/LocaleContext";
import { term } from "@/lib/i18n/terms";
import type { Dignity } from "@/lib/astrology/dignity";
import type { ChartRelationships } from "@/lib/astrology/chartInspection";

export type ChartStyle = "north" | "south";

export interface ChartPoint {
  planet: string;
  layer?: "natal" | "transit";
  /** House counted from the chart's reference sign (Lagna, Moon, bhava…) — used by the North Indian chart. */
  house: number;
  /** Sign the planet is drawn in on the South Indian chart. */
  signIndex: number;
  retrograde: boolean;
  markers?: string;
  dignity?: Dignity | null;
  sign?: string;
  degreeInSign?: number;
  nakshatra?: string;
}

/**
 * Any kundli chart in either style. North Indian is house-based and South
 * Indian sign-based, so each point carries both; charts whose houses don't
 * follow signs (Bhava Chalit, Lal Kitab) pass the sign that house represents.
 */
export type ChartOrigin = "birth" | "moon" | "maha";
export default function KundliChart({
  reference,
  onReferenceChange,
  ascendantSignIndex: base,
  planets: raw,
  sourceChart,
  chartKey,
  fixedReference = false,
  style: controlledStyle,
  onStyleChange,
  toggleId,
  showLegend = true,
  onPick: pick,
  selected: selection,
  relationships: links,
  ariaLabel,
}: {
  sourceChart?: import("@/lib/astrology/types").KundaliChart;
  chartKey?: import("@/lib/astrology/constants").VargaKey | "transit";
  reference?: ChartOrigin;
  onReferenceChange?: (value: ChartOrigin) => void;
  fixedReference?: boolean;
  ascendantSignIndex: number;
  planets: ChartPoint[];
  style?: ChartStyle;
  onStyleChange?: (s: ChartStyle) => void;
  /** Unique per chart on the page; shows a North/South toggle above an uncontrolled chart. */
  toggleId?: string;
  showLegend?: boolean;
  onPick?: (pick: ChartPick) => void;
  selected?: ChartPick | null;
  relationships?: ChartRelationships | null;
  ariaLabel?: string;
}) {
  const locale = useLocale();
  const t = useT();
  const analysis = useAnalysis();
  const hi = locale === "hi";
  const [localOrigin, setLocalOrigin] = useState<ChartOrigin>("birth");
  const origin = reference ?? localOrigin;
  const setOrigin = onReferenceChange ?? setLocalOrigin;
  const moon =
    raw.find((p) => p.planet === "Moon" && p.layer !== "transit") ??
    raw.find((p) => p.planet === "Moon");
  const maha =
    raw.find((p) => p.planet === analysis?.mahaLord && p.layer !== "transit") ??
    raw.find((p) => p.planet === analysis?.mahaLord);
  const canRotate = !!analysis && chartKey === "D1" && !fixedReference;
  const anchor = canRotate
    ? origin === "moon"
      ? moon
      : origin === "maha"
        ? maha
        : null
    : null;
  const ascendantSignIndex = anchor?.signIndex ?? base;
  const offset = base - ascendantSignIndex;
  const turn = (house: number, delta = offset) =>
    ((house - 1 + delta + 12) % 12) + 1;
  const [prefs] = useDeviceStore("chart-presentation", {
    marks: true,
    degrees: true,
    sync: true,
  });
  const selected =
    selection?.kind === "house"
      ? { ...selection, house: turn(selection.house) }
      : (selection ??
        (prefs.sync && analysis?.selected?.kind === "planet"
          ? analysis.selected
          : null));
  const onPick = pick
    ? (p: ChartPick) => {
        setDirection(p.kind === "house" ? "incoming" : "outgoing");
        pick(p.kind === "house" ? { ...p, house: turn(p.house, -offset) } : p);
        if (analysis)
          window.dispatchEvent(
            new CustomEvent("inspect-graha", {
              detail:
                p.kind === "planet"
                  ? {
                      planet: p.planet,
                      sourceChart,
                      key: p.layer === "transit" ? "transit" : chartKey,
                    }
                  : null,
            }),
          );
      }
    : undefined;
  const relationships = links
    ? {
        ...links,
        focusHouse: turn(links.focusHouse),
        incoming: links.incoming.map((p) => ({ ...p, house: turn(p.house) })),
        outgoing: links.outgoing.map((h) => turn(h)),
      }
    : null;
  const planets = raw.map((p) => {
    const dignity =
      p.dignity ??
      (!fixedReference
        ? getDignity(p.planet as PlanetName, p.signIndex, p.degreeInSign)
        : null);
    const mark =
      dignity === "Exalted"
        ? "↑"
        : dignity === "Debilitated"
          ? "↓"
          : dignity === "Moolatrikona"
            ? "M"
            : dignity === "Own Sign"
              ? "O"
              : "";
    const existing = p.markers ?? (p.retrograde ? "R" : "");
    return {
      ...p,
      dignity,
      house: turn(p.house),
      degreeInSign: prefs.degrees ? p.degreeInSign : undefined,
      markers: !prefs.marks
        ? ""
        : existing.includes(mark)
          ? existing
          : mark + existing,
    };
  });
  const [ownStyle, setOwnStyle] = useState<ChartStyle>("north");
  const [direction, setDirection] = useState<"both" | "incoming" | "outgoing">(
    "outgoing",
  );
  const canFilter =
    selected?.kind === "planet" && !!relationships?.incoming.length;
  const visibleLinks = !relationships
    ? null
    : selected?.kind === "house"
      ? { ...relationships, outgoing: [] }
      : !canFilter
        ? relationships
        : {
            ...relationships,
            incoming: direction === "outgoing" ? [] : relationships.incoming,
            outgoing: direction === "incoming" ? [] : relationships.outgoing,
          };
  const style = controlledStyle ?? ownStyle;
  const setStyle = onStyleChange ?? setOwnStyle;
  const glyphs = useSyncExternalStore(
    (cb) => {
      window.addEventListener("chart-glyphs", cb);
      return () => window.removeEventListener("chart-glyphs", cb);
    },
    readGlyphs,
    () => false,
  );
  const used = [
    ...new Set(
      planets.flatMap((p) => [...(p.markers ?? (p.retrograde ? "R" : ""))]),
    ),
  ] as Marker[];

  return (
    <div>
      {canRotate && (moon || maha) && (
        <div className="mb-2 flex flex-wrap items-center justify-center gap-2 text-sm">
          <div
            className="lagna-options"
            role="group"
            aria-label={hi ? "लग्न आधार" : "Chart reference"}
          >
            {(["birth", "moon", "maha"] as const).map((id) => {
              const point = id === "moon" ? moon : id === "maha" ? maha : null;
              const label =
                id === "birth"
                  ? hi
                    ? "मूल लग्न"
                    : "Chart Lagna"
                  : id === "moon"
                    ? hi
                      ? "चंद्र लग्न"
                      : "Chandra Lagna"
                    : hi
                      ? "महादशा लग्न"
                      : "Mahadasha Lagna";
              return (
                <button
                  key={id}
                  type="button"
                  data-origin={id}
                  aria-pressed={(anchor ? origin : "birth") === id}
                  disabled={id !== "birth" && !point}
                  onClick={() => setOrigin(id)}
                >
                  {label}
                </button>
              );
            })}
          </div>
          <span className="lagna-current" role="status">
            {hi ? "भाव 1" : "H1"} · {term(locale, SIGNS[ascendantSignIndex])}
            {maha && (
              <>
                {" "}
                · {hi ? "महादशा" : "Mahadasha"} · {term(locale, maha.planet)}
              </>
            )}
          </span>
          {anchor && (
            <small className="w-full text-center text-muted">
              {hi ? "विवरण मूल भावों से है" : "Reading uses original houses"}
              {selected?.kind === "house"
                ? " · H" +
                  selected.house +
                  " → H" +
                  turn(selected.house, -offset)
                : ""}
            </small>
          )}
        </div>
      )}
      {toggleId && (
        <div className="mb-5 flex justify-center">
          <SegmentedControl
            layoutId={toggleId}
            value={style}
            onChange={setStyle}
            options={[
              { value: "north", label: t("North Indian") },
              { value: "south", label: t("South Indian") },
            ]}
          />
        </div>
      )}
      <div className="mx-auto max-w-md">
        <ZoomableChart>
          {style === "north" ? (
            <NorthIndianChart
              ascendantSignIndex={ascendantSignIndex}
              planets={planets}
              onPick={onPick}
              selected={selected}
              relationships={visibleLinks}
              glyphs={glyphs}
              locale={locale}
              ariaLabel={ariaLabel}
            />
          ) : (
            <ChartGrid
              ascendantSignIndex={ascendantSignIndex}
              planets={planets}
              onPick={onPick}
              selected={selected}
              relationships={visibleLinks}
              glyphs={glyphs}
              locale={locale}
              ariaLabel={ariaLabel}
            />
          )}
        </ZoomableChart>
      </div>
      {relationships && (
        <div className="aspect-key" aria-live="polite">
          <div>
            <strong>
              {selected?.kind === "planet"
                ? term(locale, selected.planet) + " · "
                : ""}
              {locale === "hi" ? "भाव" : "House"} {relationships.focusHouse}
            </strong>
            {canFilter && (
              <div
                role="group"
                className="aspect-directions"
                aria-label={locale === "hi" ? "दृष्टि दिशा" : "Aspect direction"}
              >
                {(["outgoing", "incoming", "both"] as const).map((key) => (
                  <button
                    type="button"
                    key={key}
                    aria-pressed={direction === key}
                    onClick={() => setDirection(key)}
                  >
                    {key === "outgoing"
                      ? locale === "hi"
                        ? "दी गई"
                        : "Sent"
                      : key === "incoming"
                        ? locale === "hi"
                          ? "मिली"
                          : "Received"
                        : locale === "hi"
                          ? "दोनों"
                          : "Both"}
                  </button>
                ))}
              </div>
            )}
          </div>
          {!!visibleLinks?.outgoing.length && (
            <div className="aspect-sentence">
              <b>
                {selected?.kind === "planet"
                  ? term(locale, selected.planet)
                  : "H" + relationships.focusHouse}
              </b>
              <span>{locale === "hi" ? "दृष्टि" : "aspects"} →</span>
              <strong>
                {visibleLinks.outgoing
                  .map((h) => (locale === "hi" ? "भाव " : "House ") + h)
                  .join(" · ")}
              </strong>
            </div>
          )}
          {!!visibleLinks?.incoming.length && (
            <div className="aspect-sentence received">
              <b>
                {visibleLinks.incoming
                  .map((p) => term(locale, p.planet))
                  .join(", ")}
              </b>
              <span>
                {locale === "hi"
                  ? "दृष्टि"
                  : visibleLinks.incoming.length === 1
                    ? "aspects"
                    : "aspect"}{" "}
                →
              </span>
              <strong>
                {selected?.kind === "planet"
                  ? term(locale, selected.planet)
                  : (locale === "hi" ? "भाव " : "House ") +
                    relationships.focusHouse}
              </strong>
            </div>
          )}
          {!visibleLinks?.incoming.length && !visibleLinks?.outgoing.length && (
            <span>
              {locale === "hi"
                ? "कोई दृष्टि नहीं"
                : selected?.kind === "planet"
                  ? "No aspects cast"
                  : "No incoming aspects"}
            </span>
          )}
        </div>
      )}
      <div className="mx-auto mt-4 flex max-w-md flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-xs text-muted">
        {(showLegend || !!analysis) && used.length > 0 && (
          <ul
            className="flex flex-wrap justify-center gap-x-4 gap-y-1"
            aria-label={t("Chart symbols")}
          >
            {used.map((m) => (
              <li key={m}>
                <span
                  className={`mr-1 font-semibold ${m === "↓" || m === "C" || m === "R" ? "text-rose" : "text-gold-bright"}`}
                >
                  {markerText(m, locale)}
                </span>
                {m === "O" || m === "M"
                  ? term(locale, MARKER_MEANING[m])
                  : t(MARKER_MEANING[m])}
              </li>
            ))}
          </ul>
        )}
        <button
          type="button"
          onClick={() => setGlyphs(!glyphs)}
          aria-pressed={glyphs}
          className="rounded-full px-2 py-0.5 text-xs text-muted underline decoration-border underline-offset-4 hover:text-cream"
        >
          {glyphs ? t("Show names") : t("Show symbols")}
        </button>
      </div>
    </div>
  );
}
