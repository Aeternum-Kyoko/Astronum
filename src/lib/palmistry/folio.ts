import type { PalmAnalysis } from "./analyze";
import type { Report } from "./archive";
import type { LineKey } from "./lines";
import type { MountReading, MountKey } from "./mounts";
import type { KundaliChart } from "../astrology/types";
import { term } from "../i18n/terms";
import { extras, intersects, type Minor } from "./explorer";

const areas: [LineKey, MountKey, string, string, string, string][] = [
  [
    "heart",
    "venus",
    "Emotional expression",
    "भावनाएँ",
    "What helps you express affection clearly?",
    "आप स्नेह किस तरह सहजता से व्यक्त करते हैं?",
  ],
  [
    "head",
    "mercury",
    "Decisions",
    "निर्णय",
    "Which decision would benefit from another perspective?",
    "किस निर्णय में दूसरा दृष्टिकोण सहायक होगा?",
  ],
  [
    "head",
    "sun",
    "Creativity",
    "रचनात्मकता",
    "What unfinished idea would you like to share?",
    "कौन सा अधूरा विचार आप साझा करना चाहेंगे?",
  ],
  [
    "fate",
    "jupiter",
    "Independence",
    "स्वतंत्रता",
    "Which responsibilities did you choose for yourself?",
    "आपने कौन से दायित्व स्वयं चुने?",
  ],
  [
    "life",
    "moon",
    "Adaptability",
    "अनुकूलन",
    "Which routine helps you through a change?",
    "बदलाव में कौन सी आदत सहारा देती है?",
  ],
  [
    "fate",
    "saturn",
    "Work & career",
    "कर्म और करियर",
    "Which skill would reward steady daily practice?",
    "कौन सा कौशल रोज़ अभ्यास से निखरेगा?",
  ],
  [
    "head",
    "saturn",
    "Money habits",
    "धन की आदतें",
    "How do you weigh present needs against longer goals?",
    "आज की ज़रूरतों और भविष्य के लक्ष्यों को कैसे संतुलित करते हैं?",
  ],
  [
    "heart",
    "mercury",
    "Partnership",
    "साझेदारी व विवाह",
    "Which expectation would be worth discussing together?",
    "किस अपेक्षा पर मिलकर बात करनी चाहिए?",
  ],
  [
    "head",
    "jupiter",
    "Learning",
    "अध्ययन",
    "Do you remember more by teaching or experimenting?",
    "सिखाकर या प्रयोग करके आप अधिक सीखते हैं?",
  ],
  [
    "fate",
    "mercury",
    "Enterprise",
    "व्यवसाय",
    "What would you ask a prospective customer?",
    "भावी ग्राहक से आप क्या पूछना चाहेंगे?",
  ],
  [
    "heart",
    "jupiter",
    "Leadership",
    "नेतृत्व",
    "When did listening change how you led?",
    "दूसरों को सुनने से आपका नेतृत्व कब बदला?",
  ],
  [
    "life",
    "ketu",
    "Spiritual practice",
    "साधना",
    "Where can you make space for quiet reflection?",
    "आत्मचिंतन के लिए समय कहाँ निकाल सकते हैं?",
  ],
  [
    "life",
    "moon",
    "Travel & relocation",
    "यात्रा और स्थान परिवर्तन",
    "What makes a new place feel like home?",
    "नई जगह में अपनापन किससे आता है?",
  ],
];
export const marks = [
  ["fork", "Fork", "शाखा", "Y", "One crease divides", "एक रेखा दो में बँटे"],
  [
    "trident",
    "Trident",
    "त्रिशूल",
    "Ψ",
    "Three branches at one end",
    "एक सिरे पर तीन शाखाएँ",
  ],
  ["triangle", "Triangle", "त्रिकोण", "△", "Three closed sides", "तीन बंद भुजाएँ"],
  ["square", "Square", "वर्ग", "□", "Four closed sides", "चार बंद भुजाएँ"],
  ["island", "Island", "द्वीप", "⬭", "Split paths rejoin", "शाखाएँ दोबारा मिलें"],
  [
    "star",
    "Star",
    "तारा",
    "✳",
    "Three or more intersecting lines",
    "तीन या अधिक रेखाएँ एक बिंदु पर",
  ],
  ["cross", "Cross", "क्रॉस", "×", "Two lines cross", "दो रेखाएँ काटें"],
  [
    "parallel",
    "Parallel",
    "समानांतर",
    "∥",
    "Two lines run together",
    "दो रेखाएँ साथ चलें",
  ],
  ["gap", "Gap", "अंतराल", "⋯", "Check for glare first", "पहले चमक जाँचें"],
] as const;
export type Annotation = {
  kind: (typeof marks)[number][0];
  x: number;
  y: number;
  zone: MountKey;
};
export function buildFolio(
  a: PalmAnalysis,
  mounts: MountReading[],
  hi: boolean,
  confirmed: Minor[],
  notes: Annotation[],
  union: string,
  chart?: KundaliChart,
) {
  const L = (en: string, h: string) => (hi ? h : en);
  const lang = hi ? "hi" : "en";
  const unknown = L("Unclear", "अस्पष्ट");
  const rows: Report["sections"] = [];
  const { reading } = a;
  rows.push({
    id: "element",
    title: L("Hand type", "हस्त प्रकार"),
    value: reading.element.name,
    detail: reading.element.text,
  });
  for (const line of reading.lines) {
    const trace = a.traced.find((l) => l.key === line.key)!;
    rows.push({
      id: line.key,
      title: line.name,
      value: line.found ? line.traits.join(" · ") : unknown,
      detail:
        (line.found
          ? Math.round(100 * trace.coverage) + L("% span · ", "% विस्तार · ")
          : "") + line.text,
    });
  }
  for (let i = 0; i < a.traced.length; i++)
    for (let j = i + 1; j < a.traced.length; j++) {
      const first = a.traced[i],
        second = a.traced[j];
      if (intersects(first, second))
        rows.push({
          id: "crossing-" + first.key + "-" + second.key,
          title: reading.lines[i].name + " × " + reading.lines[j].name,
          value: L("Visible paths intersect", "दृश्य रेखाएँ मिलती हैं"),
          detail: L(
            "Inspect the intersection on the photo. It only describes the traced geometry.",
            "तस्वीर में मिलन बिंदु जाँचें। यह केवल रेखाओं का दृश्य संबंध है।",
          ),
        });
    }
  for (const m of mounts) {
    const value = !m.inView
      ? unknown
      : {
          cross: L("Cross", "क्रॉस"),
          star: L("Star", "तारा"),
          grille: L("Grille", "जाल"),
          vertical: L("Vertical", "खड़ी रेखा"),
          clear: L("No distinct mark", "स्पष्ट चिह्न नहीं"),
        }[m.sign];
    const fullness = m.fullness
      ? {
          full: L("Full", "उभरा"),
          flat: L("Flat", "समतल"),
          normal: L("Moderate", "सामान्य"),
        }[m.fullness]
      : "";
    const p = chart?.planets.find((p) => p.planet === m.planet);
    const placement = (house: number, sign: string) =>
      term(lang, sign) + L(" · House ", " · भाव ") + house;
    const parts = [m.text];
    if (p && chart) {
      parts.push(
        "D1 · " +
          placement(p.house, p.sign) +
          " · " +
          term(lang, p.nakshatra) +
          " " +
          p.pada,
      );
      for (const k of ["D9", "D10"] as const) {
        const d = chart.divisionalCharts?.[k]?.planets.find(
          (d) => d.planet === p.planet,
        );
        if (d) parts.push(k + " · " + placement(d.house, d.sign));
      }
      if (m.kundli) parts.push(m.kundli);
    }
    rows.push({
      id: "mount-" + m.key,
      title: m.name,
      value: [value, fullness].filter(Boolean).join(" · "),
      detail: parts.join("\n"),
    });
  }
  reading.fingers.forEach((f, i) =>
    rows.push({
      id: "finger" + i,
      title: f.label,
      value: f.value,
      detail: f.text,
    }),
  );
  for (const [key, en, h, desc, dh] of extras)
    if (confirmed.includes(key))
      rows.push({
        id: key,
        title: L(en, h),
        value: L("Confirmed manually", "स्वयं पुष्टि की"),
        detail: L(desc, dh),
      });
  notes.forEach((n, i) => {
    const m = marks.find((v) => v[0] === n.kind)!;
    rows.push({
      id: "mark" + i,
      title: L(m[1], m[2]),
      value: mounts.find((v) => v.key === n.zone)!.name,
      detail: L("Marked by you · ", "आपका चिह्न · ") + L(m[4], m[5]),
    });
  });
  if (union)
    rows.push({
      id: "union",
      title: L("Union lines", "संबंध रेखाएँ"),
      value: union,
      detail: L(
        "Side view, counted manually. No prediction of marriages or dates.",
        "किनारे की तस्वीर से स्वयं गिनी गईं। विवाह की संख्या या समय का अनुमान नहीं।",
      ),
    });
  const themes = areas.map(([key, zone, en, h, q, qh], i) => {
    const l = reading.lines.find((l) => l.key === key)!;
    const t = a.traced.find((l) => l.key === key)!;
    const m = mounts.find((m) => m.key === zone)!;
    const evidence = [
      l.found ? l.name + " · " + l.traits.join(", ") : "",
      m.inView
        ? m.name + " · " + rows.find((r) => r.id === "mount-" + zone)!.value
        : "",
    ].filter(Boolean);
    const house = [4, 3, 5, 1, 4, 10, 2, 7, 5, 7, 10, 9, 12][i];
    const owner = chart?.houseLords.find((x) => x.house === house);
    const link = owner
      ? L("D1 · House ", "D1 · भाव ") +
        house +
        " · " +
        term(lang, owner.lord) +
        L(" in house ", " भाव ") +
        owner.lordHouse
      : "";
    const detail = [
      l.found ? l.text : "",
      m.inView && m.sign !== "clear" ? m.text : "",
      link,
      L(q, qh),
    ]
      .filter(Boolean)
      .join("\n");
    const row = {
      id: "area" + i,
      title: L(en, h),
      value: evidence.join(" / ") || unknown,
      detail,
    };
    rows.push(row);
    return { ...row, key, zone, coverage: t.found ? t.coverage : 0 };
  });
  return { rows, themes };
}
