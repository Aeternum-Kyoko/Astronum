import {
  type LineKey,
  type TracedLine,
  TEMPLATES,
  traceLine,
  creaseThreshold,
} from "./lines";
import {
  toPalm,
  toImage,
  dist,
  type Point,
  type PalmFrame,
  type Landmark,
  INDEX,
  MIDDLE,
  RING,
  LITTLE,
} from "./frame";
import type { PalmAnalysis } from "./analyze";
import { readPalm } from "./reading";
import { features, score } from "./creaseModel";
import weights from "./creaseWeights.json";

export type Edits = Partial<Record<LineKey, Point[]>>;
export function corrected(
  scan: PalmAnalysis,
  frame: PalmFrame,
  edits: Edits,
  world: Landmark[] | null,
  hi: boolean,
): PalmAnalysis {
  if (!Object.keys(edits).length) return scan;
  const traced = scan.traced.map((l) => {
    const pts = edits[l.key]?.map((p) => toPalm(frame, p));
    if (!pts || pts.length < 2) return l;
    const { axis, from, to } = TEMPLATES.find((t) => t.key === l.key)!;
    if ((pts.at(-1)![axis] - pts[0][axis]) * (to - from) < 0) pts.reverse();
    const coverage = Math.min(
      1,
      Math.abs((pts.at(-1)![axis] - pts[0][axis]) / (to - from)),
    );
    if (
      !Number.isFinite(coverage) ||
      coverage < 0.12 ||
      pts.some((p) => p.s < -0.35 || p.s > 1.25 || p.t < -0.2 || p.t > 1.25)
    )
      return l;
    const path = pts.flatMap((a, i) => {
      const b = pts[i + 1];
      if (!b) return [a];
      const n = Math.ceil(Math.hypot(b.s - a.s, b.t - a.t) * 100);
      return Array.from({ length: n }, (_, j) => ({
        s: a.s + ((b.s - a.s) * j) / n,
        t: a.t + ((b.t - a.t) * j) / n,
      }));
    });
    return { ...l, path, found: true, segments: [path], coverage, depth: 0 };
  });
  const lines = traced.map((l, i) => {
    if (l === scan.traced[i]) return scan.lines[i];
    const path = l.path.map((p) => toImage(frame, p.s, p.t));
    return { key: l.key, found: true, path, segments: [path] };
  });
  return {
    ...scan,
    traced,
    lines,
    reading: readPalm(traced, world, hi ? "hi" : "en"),
  };
}
export const extras = [
  [
    "sun",
    "Sun",
    "सूर्य",
    "Below the ring finger · creative work",
    "अनामिका के नीचे · सृजन",
  ],
  [
    "mercury",
    "Mercury",
    "बुध",
    "Toward the little finger · communication",
    "कनिष्ठा की ओर · संवाद",
  ],
  [
    "mars",
    "Mars",
    "मंगल",
    "Inside the life arc · perseverance",
    "जीवन रेखा के भीतर · दृढ़ता",
  ],
  [
    "intuition",
    "Intuition",
    "अंतर्ज्ञान",
    "Outer curved edge · intuition",
    "बाहरी घुमाव · अंतर्दृष्टि",
  ],
  [
    "travel",
    "Travel",
    "यात्रा",
    "Lower outer edge · exploration",
    "बाहरी निचला किनारा · खोज",
  ],
  [
    "girdle",
    "Girdle of Venus",
    "शुक्र वलय",
    "Arc above the heart line · sensitivity",
    "हृदय रेखा के ऊपर चाप · संवेदना",
  ],
  [
    "solomon",
    "Ring of Solomon",
    "गुरु वलय",
    "Around the index base · learning",
    "तर्जनी के आधार पर · अध्ययन",
  ],
  [
    "wrist",
    "Wrist crease",
    "मणिबंध",
    "At the wrist · routines",
    "कलाई पर · दिनचर्या",
  ],
] as const;
export type Minor = (typeof extras)[number][0];
type Search = ["s" | "t", number, number, (u: number) => number];
const regions: Record<Minor, Search> = {
  sun: ["t", 0.68, 0.06, (t) => 0.67 - 0.11 * t],
  mercury: ["t", 0.78, 0.08, (t) => 0.96 - 0.34 * t],
  mars: ["t", 0.22, 0.84, (t) => 0.45 * Math.sqrt((t - 0.14) / 0.75) - 0.14],
  intuition: ["t", 0.8, 0.16, (t) => 0.98 - 0.14 * Math.sin((t - 0.16) * 4.9)],
  travel: ["s", 1, 0.62, () => 0.76],
  girdle: ["s", 0.15, 0.85, (s) => 0.075 - 0.58 * (s - 0.5) ** 2],
  solomon: ["s", -0.12, 0.16, (s) => 0.063 - 2.7 * s * s],
  wrist: ["s", 0.02, 0.77, () => 1],
};
export function minorCandidates(scan: PalmAnalysis, skin: Uint8Array) {
  const f = scan.field;
  const data = f.response.map((v, i) =>
    skin[i] && f.valid[i] ? v * score(features(f, i), weights) : 0,
  );
  const field = { width: f.width, height: f.height, data };
  const threshold = creaseThreshold({ ...field, data: f.response });
  const found: TracedLine<Minor>[] = [];
  for (const [key] of extras) {
    const [axis, from, to, prior] = regions[key];
    const taken = [...scan.traced, ...found].filter(
      (l) =>
        l.found &&
        (TEMPLATES.find((t) => t.key === l.key)?.axis ??
          regions[l.key as Minor][0]) === axis,
    );
    const line = traceLine(
      { key, axis, from, to, prior, halfWidth: 0.055 },
      field,
      threshold,
      taken.map((l) => l.path),
    );
    if (line.found && line.coverage > 0.44 && line.depth >= 1.25)
      found.push(line);
  }
  return found;
}
export function poseDetails(lm: Landmark[], hi: boolean) {
  const ratio = (v: number) => Math.round(100 * v) + "%";
  const angle = (a: Point, b: Point, c: Point) =>
    Math.round(
      (Math.acos(
        Math.max(
          -1,
          Math.min(
            1,
            ((a.x - b.x) * (c.x - b.x) + (a.y - b.y) * (c.y - b.y)) /
              (dist(a, b) * dist(b, c) || 1),
          ),
        ),
      ) *
        180) /
        Math.PI,
    ) + "°";
  const width = dist(lm[5], lm[17]) || 1;
  return [INDEX, MIDDLE, RING, LITTLE]
    .map((ids, i) => {
      const [a, b, c, d] = ids.map((k) => lm[k]);
      const lengths = [dist(a, b), dist(b, c), dist(c, d)];
      const total = lengths.reduce((a, b) => a + b, 0) || 1;
      return {
        id: "digit" + i,
        title: (hi
          ? ["तर्जनी", "मध्यमा", "अनामिका", "कनिष्ठा"]
          : ["Index", "Middle", "Ring", "Little"])[i],
        value: lengths.map((v) => ratio(v / total)).join(" / "),
        detail:
          (hi ? "मध्य जोड़ " : "Middle joint ") +
          angle(a, b, c) +
          (i === 3
            ? ""
            : (hi ? " · अगली उँगली से दूरी " : " · Next tip gap ") +
              ratio(dist(d, lm[ids[3] + 4]) / width)),
      };
    })
    .concat({
      id: "thumbPose",
      title: hi ? "अँगूठे का फैलाव" : "Thumb opening",
      value: angle(lm[4], lm[2], lm[5]),
      detail:
        (hi ? "अँगूठे का जोड़ " : "Thumb joint ") + angle(lm[2], lm[3], lm[4]),
    });
}

// Test actual visible segments only. Never bridge a gap just to find a crossing.
export function intersects(first: TracedLine, second: TracedLine) {
  if (!first.found || !second.found) return false;
  type P = TracedLine["path"][number];
  const side = (a: P, b: P, p: P) =>
    (b.s - a.s) * (p.t - a.t) - (b.t - a.t) * (p.s - a.s);
  for (const left of first.segments)
    for (const right of second.segments)
      for (let i = 1; i < left.length; i++)
        for (let j = 1; j < right.length; j++) {
          const a = left[i - 1],
            b = left[i],
            c = right[j - 1],
            d = right[j];
          if (
            side(a, b, c) * side(a, b, d) <= 0 &&
            side(c, d, a) * side(c, d, b) <= 0 &&
            Math.abs(side(a, b, c) - side(a, b, d)) > 1e-10
          )
            return true;
        }
  return false;
}
