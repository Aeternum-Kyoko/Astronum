import AspectLines from "./AspectLines";
import { SIGN_SANSKRIT } from "@/lib/astrology/constants";
import type { Dignity } from "@/lib/astrology/dignity";
import type { ChartPick } from "@/components/NorthIndianChart";
import { PLANET_GLYPH, markerText, planetAbbr } from "@/lib/chartGeometry";
import { SIGNS } from "@/lib/astrology/constants";
import type { Locale } from "@/lib/i18n/locale";
import { term } from "@/lib/i18n/terms";
import type { ChartRelationships } from "@/lib/astrology/chartInspection";


const DIGNITY_COLOR: Record<Dignity, string> = {
  Exalted: "text-gold-bright",
  Debilitated: "text-rose",
  Moolatrikona: "text-gold-bright",
  "Own Sign": "text-gold",
  "Friend's Sign": "text-cream",
  "Enemy's Sign": "text-muted",
  "Neutral Sign": "text-cream",
};

// Fixed South Indian layout: (row, col) -> sign index, starting Pisces top-left,
// Aries fixed at (0,1), running clockwise around the border. Center 2x2 is empty.
const GRID_SIGNS: (number | null)[][] = [
  [11, 0, 1, 2],
  [10, null, null, 3],
  [9, null, null, 4],
  [8, 7, 6, 5],
];

interface GridPlanet {
  planet: string;
  layer?: "natal" | "transit";
  signIndex: number;
  retrograde: boolean;
  /** Status marks (↑ ↓ R C V); defaults to "R" for retrograde planets. */
  markers?: string;
  dignity?: Dignity | null;
  house?: number;
  degreeInSign?: number;
  nakshatra?: string;
}

export default function ChartGrid({
  ascendantSignIndex,
  planets,
  onPick,
  selected,
  relationships,
  glyphs = false,
  locale = "en",
  ariaLabel,
}: {
  ascendantSignIndex: number;
  planets: GridPlanet[];
  onPick?: (pick: ChartPick) => void;
  selected?: ChartPick | null;
  relationships?: ChartRelationships | null;
  /** Planet symbols (☉ ☽ ♂…) instead of two-letter names. */
  glyphs?: boolean;
  locale?: Locale;
  ariaLabel?: string;
}) {
  const hi = locale === "hi";
  const tr = (s: string) => (hi ? term("hi", s) : s);
  const bySign = new Map<number, GridPlanet[]>();
  for (const p of planets) {
    const list = bySign.get(p.signIndex) ?? [];
    list.push(p);
    bySign.set(p.signIndex, list);
  }

  return (
    <div className="chart-draw relative mx-auto grid aspect-square w-full max-w-md grid-cols-4 grid-rows-4 gap-1 rounded-[14px] border border-gold/60 bg-[radial-gradient(circle_at_50%_45%,var(--chart-top),var(--chart-bottom))] p-1.5 shadow-[inset_0_0_0_5px_var(--chart-bottom),inset_0_0_0_6px_color-mix(in_oklab,var(--color-border),transparent_20%)]" role={onPick?"group":"img"} aria-label={ariaLabel ?? (hi ? "जन्म कुंडली, दक्षिण भारतीय शैली" : "Birth chart, South Indian style")}>
      {relationships&&<svg aria-hidden="true" viewBox="0 0 400 400" className="south-aspect-overlay">
        <AspectLines links={relationships} center={house=>{
          const cell=GRID_SIGNS.flat().indexOf((ascendantSignIndex+house-1)%12);
          return [50+(cell%4)*100,50+Math.floor(cell/4)*100];
        }}/>
      </svg>}
      {GRID_SIGNS.map((row, r) =>
        row.map((signIndex, c) => {
          if (signIndex === null) {
            if (r === 1 && c === 1) {
              return (
                <div key="center" className="col-span-2 row-span-2 flex items-center justify-center">
                  <span className="font-display text-4xl text-gold/30" aria-hidden="true">
                    ॐ
                  </span>
                </div>
              );
            }
            return null;
          }

          const occupants = bySign.get(signIndex) ?? [];
          // Four or more planets (counting the Lagna label) get smaller labels without degrees, so the cell never overflows.
          const crowded = occupants.length + (signIndex === ascendantSignIndex ? 1 : 0) >= 4;
          const isAscendant = signIndex === ascendantSignIndex;
          const house = ((signIndex - ascendantSignIndex + 12) % 12) + 1;
          const relatedFocus = relationships?.focusHouse === house;
          const relatedOutgoing = relationships?.outgoing.includes(house);
          return (
            // Clicking a cell picks its house with the mouse; keyboard users pick houses from the detail panel's house list.
            <div
              key={`${r}-${c}`}
              onClick={onPick ? () => onPick({ kind: "house", house }) : undefined}
              data-haptic={onPick ? "selection" : undefined}
              className={`relative flex min-w-0 flex-col items-center justify-center overflow-hidden rounded-lg border p-1 text-center transition-colors ${
                isAscendant ? "border-gold/70 bg-[radial-gradient(circle_at_50%_30%,color-mix(in_oklab,var(--color-gold)_16%,transparent),transparent_70%)]" : "border-border/40 bg-ink-deep/25"
              } ${onPick ? "cursor-pointer hover:border-gold/70" : ""} ${relatedFocus ? "ring-2 ring-gold-bright bg-gold/10" : relatedOutgoing ? "ring-1 ring-gold/70" : selected?.kind === "house" && selected.house === house ? "ring-1 ring-gold" : ""}`}
            >
              <span className="chart-fade text-[12px] text-muted">{hi ? term("hi", SIGNS[signIndex]) : SIGN_SANSKRIT[signIndex]}</span>
              <div className={`mt-1 flex flex-wrap items-center justify-center ${crowded ? "gap-x-1 gap-y-0 leading-tight" : "gap-x-1.5 gap-y-0.5"}`}>
                {isAscendant && <span className="chart-fade text-[12px] font-semibold text-gold-bright">{hi ? "लग्न" : "Lagna"}</span>}
                {occupants.map((p) => (
                  <span
                    key={`${p.layer ?? "natal"}-${p.planet}`}
                    data-planet-focus={selected?.kind!=="planet"?undefined:
                      selected.planet===p.planet&&(!selected.layer||selected.layer===p.layer)?"selected":
                      relationships?.incoming.some(item=>item.planet===p.planet&&item.house===house)?"source":relatedOutgoing?"target":"muted"}
                    {...(onPick
                      ? {
                          role: "button",
                          "aria-pressed":selected?.kind==="planet"&&selected.planet===p.planet&&(!selected.layer||selected.layer===p.layer),
                          "aria-label": `${p.layer === "transit" ? "Transit " : "Natal "}${tr(p.planet)}`,
                          tabIndex: 0,
                          onClick: (e: React.MouseEvent) => {
                            e.stopPropagation();
                            onPick({ kind: "planet", planet: p.planet, layer:p.layer });
                          },
                          onKeyDown: (e: React.KeyboardEvent) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              e.stopPropagation();
                              onPick({ kind: "planet", planet: p.planet, layer:p.layer });
                            }
                          },
                        }
                      : {})}
                    title={[
                      tr(p.planet),
                      p.degreeInSign !== undefined ? `${p.degreeInSign.toFixed(2)}°` : null,
                      p.house !== undefined ? (hi ? `भाव ${p.house}` : `House ${p.house}`) : null,
                      p.nakshatra ? tr(p.nakshatra) : null,
                      p.dignity ? tr(p.dignity) : null,
                      p.retrograde ? (hi ? "वक्री" : "Retrograde") : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                    className={`chart-fade font-semibold ${relationships?.lord === p.planet && p.layer !== "transit" ? "text-gold-bright underline decoration-gold" : relationships?.incoming.some(item => item.planet === p.planet) && p.layer !== "transit" ? "text-[var(--aspect-incoming,#73b8aa)] underline decoration-[#73b8aa]" : p.layer === "transit" ? "text-[var(--chart-transit-color,#55B6A4)]" : p.layer === "natal" ? "text-[var(--chart-natal-color,var(--color-gold-bright))]" : p.dignity ? DIGNITY_COLOR[p.dignity] : "text-cream"} ${glyphs ? (crowded ? "text-[12px]" : "text-[15px]") : crowded ? "text-[12px]" : "text-[14px]"}`}
                    style={glyphs ? { fontFamily: "'Noto Sans Symbols 2','Segoe UI Symbol','Apple Symbols',serif" } : undefined}
                  >
                    {p.layer === "transit" ? "◇" : p.layer === "natal" ? "●" : ""}{glyphs ? PLANET_GLYPH[p.planet] : planetAbbr(p.planet, locale)}
                    {p.degreeInSign !== undefined && !crowded && <span className="ml-px text-[11px] font-medium text-muted tabular-nums">{Math.floor(p.degreeInSign)}°</span>}
                    {[...(p.markers ?? (p.retrograde ? "R" : ""))].map((m, i) => (
                      <sup key={i} className={m === "↓" || m === "C" || m === "R" ? "text-rose" : "text-gold-bright"}>
                        {markerText(m, locale)}
                      </sup>
                    ))}
                  </span>
                ))}
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}
