import { useState } from "react";
import { ManualChecks } from "./ManualChecks";
import type { KundaliChart } from "@/lib/astrology/types";
import { placementChecks } from "@/lib/astrology/placementChecks";
import { useLocale } from "@/lib/i18n/LocaleContext";
import { term } from "@/lib/i18n/terms";
import "./placements.css";

export function PlacementChecks({ chart }: { chart: KundaliChart }) {
  const [expanded, setExpanded] = useState(false);
  const locale = useLocale(),
    hi = locale === "hi";
  const n = (s: string) => term(locale, s);
  const { rows, lagna, exchanges } = placementChecks(chart);
  const matches = rows.filter((r) => r.same).map((r) => n(r.p.planet) + " (" + n(r.p.sign) + ")");
  if (lagna) matches.unshift((hi ? "लग्न" : "Lagna") + " (" + n(chart.ascendant.sign) + ")");
  const none = hi ? "कोई नहीं" : "None";
  const groups = [
    [
      hi ? "परिवर्तन योग" : "Sign exchanges",
      exchanges.map((pair) => pair.map(n).join(" ↔ ")),
    ],
    ...[
      ["C", "Combust", "अस्त"],
      ["R", "Retrograde", "वक्री"],
      ["↑", "Exalted", "उच्च"],
      ["↓", "Debilitated", "नीच"],
    ].map(
      ([code, en, h]) =>
        [
          hi ? h : en,
          rows.filter((r) => r.marks.includes(code)).map((r) => n(r.p.planet)),
        ] as const,
    ),
  ] as const;
  return (
    <details
      className="placement-checks"
      onToggle={(e) => setExpanded(e.currentTarget.open)}
    >
      <summary>
        <span>{hi ? "ग्रह जाँच" : "Planet checks"} · D1 / D9</span>
        <strong>
          {hi ? "वर्गोत्तम" : "Vargottama"} ·{" "}
          {chart.divisionalCharts.D9 ? matches.join(", ") || none : "—"}
        </strong>
        <small>
          {hi
            ? "नीचभंग, पुष्कर, ग्रह युद्ध और योग का समय देखें"
            : "Check cancellation, Pushkara, planetary war and yoga timing"}
        </small>
      </summary>
      <div>
        <p>
          {hi
            ? "जन्म कुंडली और नवांश में एक ही राशि को वर्गोत्तम कहते हैं। भाव अलग हो सकता है।"
            : "Vargottama means the same sign in D1 and D9. The house can change. Dignity is checked separately."}
        </p>
        {chart.input.timeAccuracy === "approximate" && (
          <p>
            {hi
              ? "अनुमानित समय से नवांश लग्न बदल सकता है।"
              : "Approximate birth time can change the D9 ascendant."}
          </p>
        )}
        <dl>
          {groups.map(([label, list]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{list.join(", ") || none}</dd>
            </div>
          ))}
        </dl>
        {expanded && <ManualChecks chart={chart} />}
        <p>
          {hi
            ? "D1 की राशि → D9 की राशि। ग्रह चुनकर विवरण देखें।"
            : "D1 sign → D9 sign. Select a planet for its full reading."}
        </p>
        <section>
          {rows.map(({ p, nav, same }) => (
            <button
              type="button"
              key={p.planet}
              data-match={same}
              onClick={() =>
                window.dispatchEvent(
                  new CustomEvent("inspect-graha", {
                    detail: { planet: p.planet, key: "D1" },
                  }),
                )
              }
            >
              <strong>
                {n(p.planet)}
                {same ? " ✦" : ""}
              </strong>
              <span>
                {n(p.sign)} → {nav ? n(nav.sign) : "—"}
              </span>
            </button>
          ))}
        </section>
        <details>
          <summary>
            {hi
              ? "राशि स्वामी श्रृंखला और अन्य वर्ग"
              : "Dispositor chains & repeated signs"}
          </summary>
          <p>
            {hi
              ? "हर तीर अगली राशि के स्वामी को दिखाता है। दोहराया ग्रह चक्र पूरा करता है।"
              : "Each arrow points to the lord of the preceding planet’s D1 sign. A repeated planet closes a loop. Chart numbers show where the D1 sign repeats."}
          </p>
          {rows.map(({ p, repeats, chain }) => (
            <div className="lord-path" key={p.planet}>
              {chain.path.map(n).join(" → ")}
              {chain.cycle.length === 1 && (hi ? " · स्वराशि" : " · own sign")}
              <small>{repeats.join(" · ") || "—"}</small>
            </div>
          ))}
        </details>
      </div>
    </details>
  );
}
