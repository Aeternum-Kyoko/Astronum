"use client";
import { useMemo, useState } from "react";
import { analyzeBhavaStrength } from "@/lib/astrology/bhavaStrength";
import type { KundaliChart } from "@/lib/astrology/types";
import { useLocale } from "@/lib/i18n/LocaleContext";

const axes = [
  [10, "Career", "करियर", "career"],
  [2, "Resources", "धन", "wealth"],
  [7, "Partnership", "साझेदारी", "relationships"],
  [4, "Home", "घर", "property"],
  [5, "Learning", "विद्या", "education"],
] as const;

function point(i: number, r: number) {
  const angle = (i * 2 * Math.PI) / 5;
  return [100 + r * Math.sin(angle), 100 - r * Math.cos(angle)];
}
const ring = (r: number) => axes.map((_, i) => point(i, r).join(",")).join(" ");

export default function HouseCompass({
  chart,
  go,
}: {
  chart: KundaliChart;
  go: (slug: string) => void;
}) {
  const locale = useLocale(),
    hi = locale === "hi";
  const [index, select] = useState(0);
  const values = useMemo(() => {
    const scores = analyzeBhavaStrength(
      chart.ascendant.signIndex,
      chart.planets,
      chart.shadbala,
      locale,
    );
    return axes.map(([house]) => scores.find((s) => s.house === house)!);
  }, [chart, locale]);
  const selected = values[index];
  return (
    <section className="house-compass">
      <div className="compass-profile">
        <h2>{hi ? "पाँच भावों का बल" : "Natal house profile"}</h2>
        <div className="compass-plot">
          <svg viewBox="0 0 200 200" aria-hidden="true" fill="none">
            <g stroke="#edc786" strokeWidth=".65" opacity=".48">
              <circle cx="100" cy="100" r="98" />
              <circle cx="100" cy="100" r="93" strokeDasharray="1 4" />
              {Array.from({ length: 60 }, (_, i) => (
                <path
                  key={i}
                  transform={"rotate(" + i * 6 + " 100 100)"}
                  d={i % 3 === 0 ? "M100 2v6" : "M100 2v2"}
                />
              ))}
            </g>
            <path
              d={"M100 100 L" + point(index, 70).join(" ")}
              stroke="#ffe2a4"
              strokeWidth="2"
            />
            {[14, 28, 42, 56, 70].map((r) => (
              <polygon
                key={r}
                points={ring(r)}
                stroke="currentColor"
                opacity={r === 70 ? 0.75 : 0.36}
              />
            ))}
            {axes.map(([house], i) => {
              const [x, y] = point(i, 70),
                [tx, ty] = point(i, 87);
              return (
                <g
                  key={house}
                  style={{ cursor: "pointer" }}
                  onClick={() => select(i)}
                >
                  <circle
                    cx={tx}
                    cy={ty}
                    r={12}
                    fill={i === index ? "#f4d395" : "#123e3c"}
                  />
                  <path
                    d={"M100 100 L" + x + " " + y}
                    stroke="currentColor"
                    opacity=".4"
                  />
                  <text
                    x={tx}
                    y={ty + 4}
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="600"
                    fill={i === index ? "#133735" : "#f4ecda"}
                  >
                    H{house}
                  </text>
                </g>
              );
            })}
            <polygon
              points={values
                .map((s, i) => point(i, s.score * 0.7).join(","))
                .join(" ")}
              fill="currentColor"
              pointerEvents="none"
              fillOpacity=".30"
              stroke="currentColor"
              strokeWidth="2"
            />
            {values.map((s, i) => {
              const [x, y] = point(i, s.score * 0.7);
              return (
                <circle
                  key={s.house}
                  cx={x}
                  cy={y}
                  r={index === i ? 5.5 : 3.5}
                  fill={index === i ? "#ffdb91" : "#84e2ce"}
                  style={{ cursor: "pointer" }}
                  onClick={() => select(i)}
                  stroke="#103332"
                  strokeWidth="1.5"
                />
              );
            })}
          </svg>
          <div>
            {axes.map(([house, en, hindi], i) => (
              <button
                key={house}
                type="button"
                onClick={() => select(i)}
                aria-pressed={index === i}
              >
                <small>H{house}</small>
                <span>
                  {hi ? hindi : en}
                  <i className="axis-score" aria-hidden="true">
                    <i style={{ width: values[i].score + "%" }} />
                  </i>
                </span>
                <b>{values[i].score}</b>
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="compass-note" aria-live="polite">
        <svg
          className="compass-flower"
          viewBox="-100 -100 200 200"
          aria-hidden="true"
          fill="none"
          stroke="currentColor"
        >
          {[95, 89, 67, 42, 20].map((r) => (
            <circle key={r} r={r} />
          ))}
          {Array.from({ length: 16 }, (_, i) => (
            <g transform={"rotate(" + 22.5 * i + ")"} key={i}>
              <path d="M0 -91Q-24 -60 0 -21Q24 -60 0 -91ZM0 -64Q-11 -45 0 -24Q11 -45 0 -64Z" />
              <path d="M0 0L0 -89" strokeDasharray="2 4" />
            </g>
          ))}
        </svg>
        <small>
          {hi ? "जन्म कुंडली" : "Birth chart"} · D1 · {hi ? "भाव" : "House"}{" "}
          {selected.house}
        </small>
        <h3>
          {axes[index][hi ? 2 : 1]} · {selected.score}
          <small> / 100</small>
        </h3>
        <p>{selected.rationale}</p>
        <button type="button" onClick={() => go(axes[index][3])}>
          {hi ? "व्याख्या पढ़ें" : "Read about " + axes[index][1].toLowerCase()}{" "}
          ↗
        </button>
      </div>
      <div className="compass-links">
        <h3>{hi ? "त्वरित पहुँच" : "Quick access"}</h3>
        {(
          [
            ["rasi", "Chart studio", "कुंडली"],
            ["monthly", "Next 12 months", "आगामी १२ महीने"],
            ["calendar", "Timing windows", "समय संकेत"],
            ["remedies", "Remedies", "उपाय"],
          ] as const
        ).map(([slug, en, hindi], i) => (
          <button key={slug} type="button" onClick={() => go(slug)}>
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinejoin="round"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path
                d={
                  [
                    "M2 2h20v20H2zM2 2l20 20M22 2 2 22M12 2l10 10-10 10L2 12Z",
                    "M3 5h18v16H3zM7 3v4M17 3v4M3 10h18M7 14h2m3 0h2m3 0h.1M7 17h2m3 0h2",
                    "M19 6a9 9 0 1 1-6-3 7 7 0 0 0 6 13M17 2l1.5 4L22 7.5l-3.5 1L17 12l-1.5-3.5-3.5-1L15.5 6Z",
                    "M2 13h20q-2 7-10 7T2 13ZM8 22h8M12 2Q5 11 12 11Q19 11 12 2Z",
                  ][i]
                }
              />
            </svg>
            {hi ? hindi : en}
            <span>↗</span>
          </button>
        ))}
      </div>
      <small className="compass-key">
        {hi
          ? "भाव के अनुमानित अंक, घटना की संभावना नहीं।"
          : "Each ring adds 20 points of estimated house strength. Scores are separate from event probabilities."}
      </small>
    </section>
  );
}
