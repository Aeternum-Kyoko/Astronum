import { DateTime } from "luxon";
import type { MonthlyForecast, Reason } from "@/lib/astrology/monthlyForecast";
import { term } from "./terms";

const labels: Record<string, string> = {
  Supportive:"सहायक",Demanding:"चुनौतीपूर्ण",ChallengingPeriod:"चुनौतीपूर्ण",
  Excellent: "बहुत अनुकूल",
  Favourable: "अनुकूल",
  Mixed: "मिश्रित",
  Challenging: "चुनौतीपूर्ण",
  Difficult: "कठिन",
  Good: "अच्छा",
  Average: "सामान्य",
  Weak: "कमज़ोर",
  "Very weak": "बहुत कमज़ोर",
  good: "अनुकूल",
  hard: "सावधानी",
  neutral: "सामान्य",
  career: "काम और करियर",
  money: "आय और बचत",
  love: "प्रेम और विवाह",
  health: "स्वास्थ्य और ऊर्जा",
  home: "घर और परिवार",
  growth: "शिक्षा और अध्यात्म",
  Dasha: "दशा",
  Transit: "गोचर",
  Gochara: "चंद्र गोचर",
  Ashtakavarga: "अष्टकवर्ग",
  Numerology: "अंक ज्योतिष",
  Chart: "जन्म कुंडली",
  lahiri: "लाहिड़ी",
  raman: "रामन",
  krishnamurti: "कृष्णमूर्ति",
  jaimini: "जैमिनी",
  parashari: "पाराशरी",
  Lagna: "लग्न",
  Ascendant: "लग्न",
  Mahadasha: "महादशा",
  Antardasha: "अंतर्दशा",
  Pratyantardasha: "प्रत्यंतरदशा",
  "Sookshma dasha": "सूक्ष्म दशा",
  "Prana dasha": "प्राण दशा",
};
export const hindiTerm = (s: string) => labels[s] ?? term("hi", s);
const planets = (s: string) =>
  (
    s.match(
      /\b(Sun|Moon|Mars|Mercury|Jupiter|Venus|Saturn|Rahu|Ketu|Lagna|Ascendant)\b/g,
    ) ?? []
  ).map(hindiTerm);
const houses = (s: string) =>
  [...s.matchAll(/\b(\d+)(st|nd|rd|th)\b/g)].map((m) => m[1]).join(", ");
function dateEvent(s: string) {
  const bodies = planets(s),
    [planet] = bodies;
  const sign = hindiTerm(s.match(/(?:enters| in) (\w+)/)?.[1] ?? "");
  if (s.includes("dasha begins"))
    return (
      bodies.join(" › ") +
      " की " +
      (s.includes("Pratyantar") ? "प्रत्यंतरदशा" : "अंतर्दशा") +
      " आरंभ।"
    );
  if (s.includes("enters")) {
    const [lagna, moon] = houses(s).split(", ");
    return (
      planet +
      " का " +
      sign +
      " में प्रवेश। लग्न से भाव " +
      lagna +
      " और चंद्र से भाव " +
      moon +
      "।"
    );
  }
  if (s.includes("turns"))
    return (
      sign +
      " में " +
      planet +
      " " +
      (s.includes("retrograde") ? "वक्री" : "मार्गी") +
      " होंगे।"
    );
  if (s.includes("crosses"))
    return (
      "गोचर के " +
      planet +
      " जन्मकालीन " +
      bodies[1] +
      " के एक अंश के भीतर हैं।"
    );
  return (
    sign +
    " में " +
    (s.includes("Solar") ? "सूर्यग्रहण" : "चंद्रग्रहण") +
    " · भाव " +
    houses(s) +
    (bodies.length ? " · निकट जन्म बिंदु " + bodies.join(", ") : "")
  );
}
function evidence(r: Reason) {
  const s = r.text,
    h = houses(s),
    p = planets(s);
  let text = p.join(" और ") + (h ? " · भाव " + h : "");
  if (r.source === "Dasha") {
    const varga = s.match(/D\d+/)?.[0] ?? "होरा";
    text =
      hindiTerm(s.split(" ")[0]) +
      " · " +
      text +
      " · " +
      varga +
      " में " +
      (/strong|suits/.test(s)
        ? "बलवान"
        : /weak|against/.test(s)
          ? "कमज़ोर"
          : "मध्यम बल");
  } else if (r.source === "Numerology")
    text =
      "व्यक्तिगत मासांक " +
      s.match(/\d+/)?.[0] +
      (r.points > 0
        ? " आपके अंकों से मेल खाता है।"
        : " आपके अंकों से मेल नहीं खाता।");
  else if (r.source === "Ashtakavarga")
    text =
      "भाव " +
      h +
      " में सर्वाष्टकवर्ग के " +
      s.match(/(\d+) Sarvashtakavarga/)?.[1] +
      " बिंदु हैं।";
  else if (r.source === "Gochara")
    text = s.startsWith("Overall")
      ? "चंद्र राशि से सभी गोचरों का संयुक्त प्रभाव"
      : "शनि का प्रभाव · दिनचर्या नियमित रखें।";
  else
    text += s.includes("Double transit")
      ? " · दोहरा गोचर"
      : s.includes("aspects")
        ? " · दृष्टि"
        : " · गोचर";
  return {
    ...r,
    source: hindiTerm(r.source),
    text:
      text +
      " · " +
      (r.points > 0 ? "सहायक" : r.points < 0 ? "चुनौती" : "तटस्थ"),
  };
}
export function diagnosisHindi(s: string) {
  const nums = s.match(/\d+(?:\.\d+)?/g) ?? [];
  if (s.startsWith("Shadbala"))
    return "षड्बल " + nums[0] + " / " + nums[1] + " रूप (" + nums[2] + "%)";
  if (s.startsWith("Vimshopaka")) return "विंशोपक बल " + nums[0] + " / 20";
  if (s.includes(" in the Rasi") || s.includes(" in the Navamsa"))
    return (
      (s.includes("Navamsa") ? "नवांश" : "राशि कुंडली") +
      " · " +
      hindiTerm(s.split(" in the ")[0])
    );
  if (s.includes("lord")) return "राशि स्वामी " + planets(s).join(" ");
  if (s.includes("avastha"))
    return (
      (
        {
          Yuva: "युवा",
          Kumara: "कुमार",
          Vriddha: "वृद्ध",
          Mrita: "मृत",
        } as Record<string, string>
      )[s.split(" ")[0]] + " अवस्था"
    );
  if (s.startsWith("Combust")) return "सूर्य के निकट होने से अस्त";
  if (s.startsWith("Vargottama"))
    return "वर्गोत्तम · राशि और नवांश में समान राशि";
  return (
    "भाव " +
    houses(s) +
    " · " +
    (s.includes("kendra")
      ? "केंद्र"
      : s.includes("trikona")
        ? "त्रिकोण"
        : s.includes("upachaya")
          ? "उपचय"
          : s.includes("gains")
            ? "लाभ"
            : "दुःस्थान")
  );
}
export function hindiMonth(m: MonthlyForecast["months"][number]) {
  const areas = m.areas.map((x) => {
    const reasons = x.reasons.map(evidence);
    return {
      ...x,
      label: hindiTerm(x.key),
      verdict: hindiTerm(x.verdict),
      reasons,
      text:
        reasons
          .slice(0, 2)
          .map((r) => r.text)
          .join("। ") + "।",
    };
  });
  const sorted = [...areas].sort((a, b) => b.score - a.score);
  const headline =
    "इस महीने सबसे अधिक समर्थन " +
    sorted[0].label +
    " में है (" +
    sorted[0].score +
    "/100)। " +
    sorted[5].label +
    " में समर्थन अपेक्षाकृत कम है (" +
    sorted[5].score +
    "/100)।";
  return {
    ...m,
    label: DateTime.fromISO(m.month + "-01")
      .setLocale("hi")
      .toFormat("LLLL yyyy"),
    headline,
    areas,
    verdict: hindiTerm(m.verdict),
    dasha: {
      ...m.dasha,
      maha: hindiTerm(m.dasha.maha),
      antar: hindiTerm(m.dasha.antar),
      text:
        "इस महीने की प्रत्यंतरदशाएँ · " +
        m.dasha.pratyantars
          .map((p) => hindiTerm(p.lord) + " (" + p.start + " – " + p.end + ")")
          .join(" › "),
    },
    keyDates: m.keyDates.map((d) => ({
      ...d,
      tone: hindiTerm(d.tone),
      text: dateEvent(d.text),
    })),
    focus: [
      sorted[0].label + " से जुड़े कामों की योजना बनाएँ।",
      sorted[5].label + " में निर्णय से पहले परिस्थितियाँ जाँचें।",
      ...(m.chandrashtama.length
        ? ["चंद्राष्टम के समय विश्राम के लिए समय रखें।"]
        : []),
    ],
    numerology: {
      ...m.numerology,
      text: m.numerology.supportive
        ? "मासांक और जन्मांक में अनुकूलता है।"
        : "मासांक और जन्मांक में अनुकूलता कम है।",
    },
    remedy: m.remedy
      ? {
          planet: hindiTerm(m.remedy.planet),
          text: "ज्योतिष परंपरा में इस ग्रह का मंत्र जप और दान सुझाया जाता है। यह वैकल्पिक है और परिणाम की गारंटी नहीं है।",
        }
      : null,
    gochara: m.gochara.map((r) => {
      const t = m.transits.find((t) => r.text.startsWith(t.planet + " "));
      return {
        ...r,
        source: "चंद्र गोचर",
        text: t
          ? hindiTerm(t.planet) +
            " · " +
            hindiTerm(t.sign) +
            (t.retrograde ? " (वक्री)" : "") +
            " · चंद्र से भाव " +
            t.houseFromMoon +
            " · " +
            (t.vedhaBlockers.length
              ? "वेध · " + t.vedhaBlockers.map(hindiTerm).join(", ")
              : t.favourable
                ? "अनुकूल"
                : "कम अनुकूल")
          : evidence(r).text,
      };
    }),
  };
}
