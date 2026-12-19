import { useMemo, useState, type MouseEvent } from "react";
import type { PalmAnalysis } from "@/lib/palmistry/analyze";
import type { Report } from "@/lib/palmistry/archive";
import {
  extras,
  minorCandidates,
  poseDetails,
  type Edits,
  type Minor,
} from "@/lib/palmistry/explorer";
import { buildFolio, marks, type Annotation } from "@/lib/palmistry/folio";
import {
  dist,
  toImage,
  palmFrame,
  skinMask,
  toPixels,
  type Hand,
  type Point,
} from "@/lib/palmistry/frame";
import type { MountReading } from "@/lib/palmistry/mounts";
import type { LineKey } from "@/lib/palmistry/lines";
import type { KundaliChart } from "@/lib/astrology/types";
import type { Shot } from "./PalmReader";

const point = (i: number, r: number) =>
  [
    100 + r * Math.sin(i * Math.PI * 0.4),
    100 - r * Math.cos(i * Math.PI * 0.4),
  ].join(",");
const polygon = (r: number) =>
  [0, 1, 2, 3, 4].map((i) => point(i, r)).join(" ");

export function usePalmDesk(
  shot: Shot,
  a: PalmAnalysis,
  mounts: MountReading[],
  hi: boolean,
  hand: Hand,
  dominant: Report["dominant"],
  setDominant: (h: Report["dominant"]) => void,
  chart: KundaliChart | undefined,
  edit: (e: Edits) => boolean,
  edits: Edits,
  plainPhoto: boolean,
) {
  const L = (en: string, h: string) => (hi ? h : en);
  const [zoom, setZoom] = useState(1);
  const [lens, setLens] = useState<Point | null>(null);
  const [mode, setMode] = useState<"view" | "trace" | "mark" | "minor">("view");
  const [key, setKey] = useState<LineKey>("heart");
  const [draft, setDraft] = useState<Point[]>([]);
  const [invalid, setInvalid] = useState(false);
  const [kind, setKind] = useState<Annotation["kind"]>("fork");
  const [notes, setNotes] = useState<Annotation[]>([]);
  const [confirmed, setConfirmed] = useState<Minor[]>([]);
  const [minor, setMinor] = useState<Minor>("sun");
  const [side, setSide] = useState("");
  const [union, setUnion] = useState("");
  const [theme, setTheme] = useState(0);
  const [include, setInclude] = useState(false);
  const frame = useMemo(
    () => palmFrame(toPixels(shot.landmarks, shot.width, shot.height)),
    [shot],
  );
  const candidates = useMemo(
    () =>
      a.issues.length
        ? []
        : minorCandidates(
            a,
            skinMask(shot.pixels, frame, a.field.width, a.field.height),
          ),
    [a, frame, shot],
  );
  const detail = useMemo(
    () => poseDetails(toPixels(shot.landmarks, shot.width, shot.height), hi),
    [shot, hi],
  );
  const { rows, themes } = buildFolio(
    a,
    mounts,
    hi,
    confirmed,
    notes,
    union,
    chart,
  );
  const report: Report = {
    hand,
    dominant,
    language: hi ? "hi" : "en",
    summary: [
      a.reading.summary,
      a.issues.length
        ? L(
            "Photo quality limited. Recheck faint features.",
            "तस्वीर सीमित है। हल्की रेखाएँ फिर जाँचें।",
          )
        : "",
      L("For traditional reflection only.", "केवल पारंपरिक चिंतन के लिए।"),
    ]
      .filter(Boolean)
      .join(" "),
    sections: [...rows, ...detail],
  };
  function tap(e: MouseEvent<SVGSVGElement>) {
    const svg = e.currentTarget,
      matrix = svg.getScreenCTM();
    if (!matrix) return;
    const { x, y } = new DOMPoint(e.clientX, e.clientY).matrixTransform(
      matrix.inverse(),
    );
    if (mode === "view") setLens(lens ? null : { x, y });
    if (mode === "trace" && draft.length < 60) {
      setDraft([...draft, { x, y }]);
      setInvalid(false);
    }
    if (mode === "mark" && notes.length < 20) {
      const nearest = mounts
        .slice()
        .sort((a, b) => dist(a.centre, { x, y }) - dist(b.centre, { x, y }))[0];
      if (nearest) setNotes([...notes, { kind, x, y, zone: nearest.key }]);
    }
  }
  const r = Math.max(shot.width, shot.height) / 110;
  function drawing(print = false) {
    return (
      <>
        {!print && lens && mode === "view" && (
          <g pointerEvents="none">
            <defs>
              <clipPath id="hasta-lens">
                <circle cx={lens.x} cy={lens.y} r={r * 10} />
              </clipPath>
            </defs>
            <image
              href={shot.url}
              clipPath="url(#hasta-lens)"
              x={-1.5 * lens.x}
              y={-1.5 * lens.y}
              width={shot.width * 2.5}
              height={shot.height * 2.5}
            />
            <circle
              cx={lens.x}
              cy={lens.y}
              r={r * 10}
              fill="none"
              stroke="#fff1a6"
              strokeWidth={r * 0.4}
            />
          </g>
        )}
        {(print || mode !== "view" || !plainPhoto) &&
          candidates
            .filter(
              (l) =>
                confirmed.includes(l.key) ||
                (!print && mode === "minor" && minor === l.key),
            )
            .map((l) =>
              l.segments.map((seg, i) => (
                <polyline
                  key={l.key + i}
                  points={seg
                    .map((p) => {
                      const q = toImage(frame, p.s, p.t);
                      return q.x + "," + q.y;
                    })
                    .join(" ")}
                  strokeWidth={r * 0.65}
                  stroke={l.key === minor && !print ? "#ffef98" : "#65f5c8"}
                  strokeDasharray={
                    confirmed.includes(l.key) ? undefined : r + " " + r * 0.45
                  }
                  fill="none"
                />
              )),
            )}
        {(print || mode === "mark" || (mode === "view" && !plainPhoto)) &&
          notes.map((n, i) => (
            <text
              key={i}
              x={n.x}
              y={n.y}
              fontSize={r * 5}
              fill="#ffec94"
              textAnchor="middle"
              dominantBaseline="middle"
              paintOrder="stroke"
              stroke="#101c1d"
              strokeWidth={r * 0.4}
            >
              {marks.find((m) => m[0] === n.kind)?.[3]}
            </text>
          ))}
        {!print && mode === "trace" && (
          <>
            <polyline
              points={draft.map((p) => p.x + "," + p.y).join(" ")}
              fill="none"
              stroke="#fff"
              strokeWidth={r * 0.5}
            />
            {draft.map((p, i) => (
              <circle
                key={i}
                cx={p.x}
                cy={p.y}
                r={r}
                fill="#ffe5a1"
                stroke="#132b28"
              />
            ))}
          </>
        )}
      </>
    );
  }
  const tools = (
    <div className="hasta-panel hasta-editor">
      <div className="hasta-tools">
        {(["view", "trace", "mark", "minor"] as const).map((v, i) => (
          <button
            key={v}
            aria-pressed={mode === v}
            onClick={() => {
              setMode(v);
              setLens(null);
            }}
          >
            {
              (hi
                ? ["देखें", "सुधारें", "चिह्न", "सूक्ष्म"]
                : ["Explore", "Correct", "Mark", "Minor lines"])[i]
            }
          </button>
        ))}
        <label>
          {L("Zoom", "ज़ूम")}{" "}
          <input
            type="range"
            min={1}
            max={4}
            step={0.25}
            value={zoom}
            onChange={(e) => setZoom(+e.target.value)}
          />{" "}
          {zoom}×
        </label>
      </div>
      {mode === "view" && (
        <small>
          {L(
            "Tap the photo for a magnifier. Scroll inside the image when zoomed.",
            "आवर्धक के लिए तस्वीर पर टैप करें। ज़ूम करके तस्वीर को स्क्रॉल करें।",
          )}
        </small>
      )}
      {mode === "trace" && (
        <>
          <p>
            {L(
              "Tap along one crease from end to end. Applying replaces this trace and recalculates the reading.",
              "एक रेखा पर शुरू से अंत तक बिंदु लगाएँ। लागू करने पर पाठ फिर से बनेगा।",
            )}
          </p>
          <div className="hasta-tools">
            <select
              aria-label={L("Line", "रेखा")}
              value={key}
              onChange={(e) => {
                setKey(e.target.value as LineKey);
                setDraft([]);
                setInvalid(false);
              }}
            >
              {a.reading.lines.map((l) => (
                <option value={l.key} key={l.key}>
                  {l.name}
                </option>
              ))}
            </select>
            <button
              disabled={!draft.length}
              onClick={() => setDraft(draft.slice(0, -1))}
            >
              {L("Undo", "पूर्ववत")}
            </button>
            <button
              disabled={draft.length < 2}
              onClick={() => {
                if (edit({ ...edits, [key]: draft })) {
                  setDraft([]);
                  setMode("view");
                } else setInvalid(true);
              }}
            >
              {L("Apply", "लागू करें")}
            </button>
            <button
              disabled={!edits[key]}
              onClick={() => {
                const next = { ...edits };
                delete next[key];
                edit(next);
                setDraft([]);
              }}
            >
              {L("Restore", "मूल रेखा")}
            </button>
          </div>
          {invalid && (
            <p role="alert">
              {L(
                "Trace farther across the palm, inside its edges.",
                "हथेली के भीतर लंबी रेखा बनाएँ।",
              )}
            </p>
          )}
        </>
      )}
      {mode === "mark" && (
        <>
          <div className="hasta-tools">
            <select
              aria-label={L("Mark", "चिह्न")}
              value={kind}
              onChange={(e) => setKind(e.target.value as typeof kind)}
            >
              {marks.map((m) => (
                <option value={m[0]} key={m[0]}>
                  {m[3]} {m[hi ? 2 : 1]}
                </option>
              ))}
            </select>
            <button
              disabled={!notes.length}
              onClick={() => setNotes(notes.slice(0, -1))}
            >
              {L("Undo", "पूर्ववत")} · {notes.length}
            </button>
          </div>
          <p>
            {marks.find((m) => m[0] === kind)?.[hi ? 5 : 4]} ·{" "}
            {L(
              "Tap the photo to mark the nearest mount.",
              "निकटतम पर्वत चिह्नित करने के लिए तस्वीर पर टैप करें।",
            )}
          </p>
        </>
      )}
      {mode === "minor" && (
        <>
          <p>
            {L(
              "Experimental traces trained on simulated folds. Confirm only a visible crease. You can also record your own observation.",
              "कृत्रिम रेखाओं पर प्रशिक्षित प्रयोग। केवल स्पष्ट रेखा की पुष्टि करें। आप खुद भी अवलोकन दर्ज कर सकते हैं।",
            )}
          </p>
          <div className="hasta-tools">
            <select
              aria-label={L("Minor line", "सूक्ष्म रेखा")}
              value={minor}
              onChange={(e) => setMinor(e.target.value as Minor)}
            >
              {extras.map((m) => (
                <option key={m[0]} value={m[0]}>
                  {confirmed.includes(m[0]) ? "✓ " : ""}
                  {m[hi ? 2 : 1]}
                </option>
              ))}
            </select>
            <button
              aria-pressed={confirmed.includes(minor)}
              onClick={() =>
                setConfirmed(
                  confirmed.includes(minor)
                    ? confirmed.filter((v) => v !== minor)
                    : [...confirmed, minor],
                )
              }
            >
              {confirmed.includes(minor)
                ? L("Remove", "हटाएँ")
                : L("I see this line", "यह रेखा दिखती है")}
            </button>
          </div>
          <p>
            {extras.find((m) => m[0] === minor)?.[hi ? 4 : 3]} ·{" "}
            {candidates.some((v) => v.key === minor)
              ? L("Candidate", "संभावित")
              : a.issues.length
                ? L("Retake for detection", "फिर तस्वीर लें")
                : L("No automatic trace", "स्वतः रेखा नहीं मिली")}
          </p>
        </>
      )}
    </div>
  );

  const selected = themes[theme];
  const dashboard = (
    <section className="hasta-panel hasta-theme" id="palm-themes">
      <div className="hasta-tools">
        <h2>{L("Five perspectives", "पाँच दृष्टियाँ")}</h2>
        <label>
          {L("Dominant hand", "प्रमुख हाथ")}{" "}
          <select
            value={dominant}
            onChange={(e) => setDominant(e.target.value as typeof dominant)}
          >
            <option value="Either">
              {L("Either / unsure", "दोनों / अनिश्चित")}
            </option>
            <option value="Left">{L("Left", "बायाँ")}</option>
            <option value="Right">{L("Right", "दायाँ")}</option>
          </select>
        </label>
      </div>
      <div className="hasta-radar">
        <svg viewBox="0 0 200 200" aria-hidden="true">
          {[20, 40, 60, 80].map((n) => (
            <polygon
              key={n}
              points={polygon(n)}
              fill="none"
              stroke="#acdbc5"
              strokeOpacity=".28"
            />
          ))}
          <polygon
            fill="#eab96138"
            stroke="#f9cc80"
            strokeWidth="2"
            points={themes
              .slice(0, 5)
              .map((t, i) => point(i, t.coverage * 80))
              .join(" ")}
          />
          {themes.slice(0, 5).map((t, i) => (
            <g key={i}>
              <line
                x1="100"
                y1="100"
                x2={point(i, 80).split(",")[0]}
                y2={point(i, 80).split(",")[1]}
                stroke="#ffffff44"
              />
              <text
                textAnchor="middle"
                dominantBaseline="central"
                x={point(i, 92).split(",")[0]}
                y={point(i, 92).split(",")[1]}
                fill={theme === i ? "#ffde8e" : "#eee"}
              >
                {i + 1}
              </text>
            </g>
          ))}
        </svg>
        <div>
          {themes.slice(0, 5).map((v, i) => (
            <button
              aria-pressed={theme === i}
              key={i}
              onClick={() => setTheme(i)}
            >
              {i + 1} · {v.title}
            </button>
          ))}
        </div>
      </div>
      <small>
        {L(
          "The pentagon shows traced span for each theme’s line. Two themes can share a line. These are traditional reflections, not personality scores.",
          "पंचभुज में हर विषय की रेखा का विस्तार दिखता है। एक रेखा दो विषयों से जुड़ सकती है। ये पारंपरिक विचार हैं, व्यक्तित्व के अंक नहीं।",
        )}
      </small>
      <label>
        {L("Life areas", "जीवन क्षेत्र")}{" "}
        <select value={theme} onChange={(e) => setTheme(+e.target.value)}>
          {themes.map((t, i) => (
            <option key={i} value={i}>
              {t.title}
            </option>
          ))}
        </select>
      </label>
      <strong>{selected.value}</strong>
      <p>{selected.detail}</p>
    </section>
  );
  const further = (
    <section className="hasta-panel" id="palm-guide">
      <h2>{L("Observation journal", "अवलोकन पत्रिका")}</h2>
      <details>
        <summary>
          {L(
            "Finger proportions & thumb angle",
            "उँगलियों के अनुपात और अँगूठे का कोण",
          )}
        </summary>
        <p>
          {L(
            "Base, middle and tip as shares of finger length. Gaps are relative to knuckle span. These projected measurements change with pose.",
            "उँगली की लंबाई में आधार, मध्य और सिरे का हिस्सा। अंतर गाँठों की चौड़ाई के अनुपात में है। मुद्रा से ये माप बदलते हैं।",
          )}
        </p>
        {detail.map((v) => (
          <p key={v.id}>
            <b>
              {v.title} · {v.value}
            </b>
            <br />
            {v.detail}
          </p>
        ))}
      </details>
      <details>
        <summary>{L("Side view · union lines", "किनारे से · संबंध रेखाएँ")}</summary>
        <p>
          {L(
            "Photograph the outer edge below the little finger. Count distinct short creases above the heart line yourself. This cannot tell the number of marriages.",
            "कनिष्ठा के नीचे हथेली के किनारे की तस्वीर लें। हृदय रेखा के ऊपर छोटी स्पष्ट रेखाएँ स्वयं गिनें। इनसे विवाह की संख्या ज्ञात नहीं होती।",
          )}
        </p>
        <input
          aria-label={L("Side photo", "किनारे की तस्वीर")}
          type="file"
          capture="environment"
          accept="image/*"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            const reader = new FileReader();
            reader.onload = () => {
              setSide(String(reader.result));
              setUnion("");
            };
            reader.readAsDataURL(f);
          }}
        />
        {side && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element -- local only */}
            <img
              src={side}
              className="max-h-72"
              alt={L("Side view", "किनारा")}
            />
            <select
              aria-label={L("Crease count", "रेखा संख्या")}
              value={union}
              onChange={(e) => setUnion(e.target.value)}
            >
              <option value="">{L("Unclear", "अस्पष्ट")}</option>
              {["0", "1", "2", "3", "4+"].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
            <button
              onClick={() => {
                setSide("");
                setUnion("");
              }}
            >
              {L("Remove", "हटाएँ")}
            </button>
          </>
        )}
      </details>
      <details>
        <summary>{L("Line & symbol guide", "रेखा और चिह्न परिचय")}</summary>
        {extras.map((m) => (
          <p key={m[0]}>
            <b>{m[hi ? 2 : 1]}</b> · {m[hi ? 4 : 3]}
          </p>
        ))}
        {marks.map((m) => (
          <p key={m[0]}>
            <b>
              {m[3]} {m[hi ? 2 : 1]}
            </b>{" "}
            · {m[hi ? 5 : 4]}
          </p>
        ))}
      </details>
      {rows
        .filter(
          (v) =>
            v.id.startsWith("mark") ||
            v.id.startsWith("crossing-") ||
            confirmed.some((k) => k === v.id),
        )
        .map((v) => (
          <p key={v.id}>
            {v.title} · {v.value} · {v.detail}
          </p>
        ))}
      {chart && (
        <details open>
          <summary>
            {L(
              "Kundli · D1 birth, D9 partnership, D10 work",
              "कुंडली · D1 जन्म, D9 साझेदारी, D10 कर्म",
            )}
          </summary>
          {rows
            .filter((v) => v.id.startsWith("mount-"))
            .map((r) => (
              <details key={r.id}>
                <summary>
                  {r.title} · {r.value}
                </summary>
                <p>{r.detail}</p>
              </details>
            ))}
        </details>
      )}
      <label>
        <input
          type="checkbox"
          checked={include}
          onChange={(e) => setInclude(e.target.checked)}
        />{" "}
        {L("Include my photo in print / PDF", "प्रिंट / पीडीएफ में तस्वीर शामिल करें")}
      </label>
    </section>
  );
  const printable = (
    <article className="hasta-print">
      <h1>Astronum · {L("Hasta Samudrika", "हस्त सामुद्रिक शास्त्र")}</h1>
      <p>
        {hand === "Left" ? L("Left", "बायाँ") : L("Right", "दायाँ")} ·{" "}
        {new Date().toLocaleDateString(hi ? "hi-IN" : "en-IN")}
      </p>
      <p>{report.summary}</p>

      <svg viewBox={"0 0 " + shot.width + " " + shot.height}>
        {include && (
          <image href={shot.url} width={shot.width} height={shot.height} />
        )}
        {!include &&
          mounts
            .filter((m) => m.inView)
            .map((m) => (
              <g key={m.key}>
                <polygon
                  points={m.outline.map((p) => p.x + "," + p.y).join(" ")}
                  fill="#14463b"
                  stroke="#76a994"
                  strokeWidth={r * 0.15}
                />
                <text
                  textAnchor="middle"
                  x={m.centre.x}
                  y={m.centre.y}
                  fill="#fff"
                  fontSize={r * 1.7}
                >
                  {m.name.split(" (")[0]}
                </text>
              </g>
            ))}
        {a.lines.map(
          (l, i) =>
            l.found && (
              <g key={l.key}>
                {l.segments.map((seg, j) => (
                  <polyline
                    key={j}
                    points={seg.map((p) => p.x + "," + p.y).join(" ")}
                    fill="none"
                    stroke={["#e63a58", "#3391ff", "#e79d12", "#995bf3"][i]}
                    strokeWidth={r}
                  />
                ))}
                <text
                  x={l.path[0].x}
                  y={l.path[0].y}
                  fontSize={r * 3}
                  stroke="white"
                  paintOrder="stroke"
                  strokeWidth={r * 0.45}
                >
                  {a.reading.lines[i].name}
                </text>
              </g>
            ),
        )}
        {drawing(true)}
      </svg>
      <p>
        {L(
          "Finger proportions are base / middle / tip. Gaps are relative to knuckle span. Angles depend on pose.",
          "उँगलियों का अनुपात आधार / मध्य / सिरा है। अंतर गाँठों की चौड़ाई के अनुपात में है। कोण मुद्रा से बदलते हैं।",
        )}
      </p>
      {report.sections.map((v) => (
        <section key={v.id}>
          <h3>
            {v.title} · {v.value}
          </h3>
          <p>{v.detail}</p>
        </section>
      ))}
    </article>
  );
  return {
    explore: () => {
      setMode("view");
      setLens(null);
    },
    tools,
    dashboard,
    further,
    printable,
    report,
    tap,
    zoom,
    mode,
    overlay: drawing(),
  };
}
