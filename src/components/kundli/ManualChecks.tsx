import { useAnalysis } from "./AnalysisContext";
import { useLocale } from "@/lib/i18n/LocaleContext";
import { term } from "@/lib/i18n/terms";
import { analyzeYogas } from "@/lib/astrology/yogaAnalysis";
import { periodsAt } from "@/lib/astrology/dashaTree";
import {
  cancellations,
  degreeChecks,
  houseRoles,
  marakaEvidence,
  timingLinks,
  wars,
} from "@/lib/astrology/manualChecks";
import type { KundaliChart } from "@/lib/astrology/types";

function angle(degrees: number) {
  const sec = Math.round(degrees * 3600);
  return (
    Math.floor(sec / 3600) +
    "° " +
    Math.floor((sec % 3600) / 60) +
    "′ " +
    (sec % 60) +
    "″"
  );
}
export function ManualChecks({ chart }: { chart: KundaliChart }) {
  const a = useAnalysis()!,
    locale = useLocale(),
    hi = locale === "hi",
    L = (en: string, h: string) => (hi ? h : en),
    n = (name: string) => term(locale, name);
  const analysis = analyzeYogas(chart, a.at, locale);
  const { planets, ascendant } = chart,
    asc = ascendant.signIndex;
  const roles = houseRoles(asc),
    cancel = cancellations(planets, asc),
    pairs = wars(planets);
  const points = [{ ...ascendant, planet: "Lagna" }, ...planets].map((p) => ({
    ...degreeChecks(p.signIndex, p.degreeInSign),
    name: p.planet === "Lagna" ? L("Lagna", "लग्न") : n(p.planet),
    position: n(p.sign) + " " + angle(p.degreeInSign),
  }));
  const periods = periodsAt(chart.dashas, a.at, 2);
  const links = timingLinks(
    analysis.findings,
    periods.map((p) => p.lord),
    planets,
    a.transits,
  );
  const none = L("None found", "कोई नहीं");
  const names = (items: typeof points) =>
    items.map((p) => p.name).join(", ") || none;
  const groups = [
    [
      L("Neecha Bhanga", "नीचभंग"),
      cancel
        .filter((c) => c.hits.length)
        .map((c) => n(c.planet))
        .join(", ") || none,
      <div key="cancel">
        <p>
          {L(
            "A debilitated planet qualifies here if the lord of its fall or exaltation sign is in house 1, 4, 7 or 10 from Lagna or Moon. This checks cancellation, not a guaranteed rise.",
            "नीच या उच्च राशि का स्वामी लग्न या चंद्र से भाव 1, 4, 7 या 10 में हो तो नीचभंग की शर्त पूरी होती है। यह उन्नति की गारंटी नहीं है।",
          )}
        </p>
        {!cancel.length && (
          <p>{L("No debilitated planets in D1.", "D1 में कोई नीच ग्रह नहीं है।")}</p>
        )}
        {cancel.map((c) => (
          <article key={c.planet}>
            <b>{n(c.planet)}</b>
            {!c.hits.length &&
              L("Neither lord qualifies", "दोनों स्वामी केंद्र से बाहर हैं")}
            {c.hits.map((h) => (
              <span key={String(h.exaltation)}>
                {h.exaltation
                  ? L("Exaltation lord", "उच्च राशि स्वामी")
                  : L("Fall sign lord", "नीच राशि स्वामी")}{" "}
                · {n(h.lord)} ·{" "}
                {[
                  h.lagna && L("Lagna", "लग्न") + " H" + h.lagna,
                  h.lunar && L("Moon", "चंद्र") + " H" + h.lunar,
                ]
                  .filter(Boolean)
                  .join(" / ")}
              </span>
            ))}
          </article>
        ))}
      </div>,
    ],
    [
      L("Pushkara Navamsa & Bhaga", "पुष्कर नवांश और भाग"),
      L("Navamsa", "नवांश") + " · " + names(points.filter((p) => p.pushkara)),
      <div key="push">
        <p>
          {L(
            "The highlighted ninths are Pushkara Navamsas. Bhaga is a specific point. Compare each position to its Jataka Parijata target, nearest first. No extra orb is assumed.",
            "चिह्नित नवांश पुष्कर हैं। भाग एक निश्चित अंश है। जातक पारिजात के अनुसार सबसे पास का बिंदु पहले है। अतिरिक्त सीमा नहीं जोड़ी गई है।",
          )}
        </p>
        {[...points]
          .sort((x, y) => x.offset - y.offset)
          .map((p) => (
            <article key={p.name}>
              <b>
                {p.name} · {p.position}
              </b>
              <span>
                {L("Ninth", "नवांश")} {p.ninth}
                {p.pushkara && L(" ✦ Pushkara", " ✦ पुष्कर")}
              </span>
              <span>
                {L("Bhaga", "भाग")} {p.target}° · {L("Gap", "अंतर")}{" "}
                {angle(p.offset)}
              </span>
            </article>
          ))}
      </div>,
    ],
    [
      L("Gandanta & Rashi Sandhi", "गण्डान्त और राशि संधि"),
      names(points.filter((p) => p.gandanta || p.sandhi)),
      <div key="edge">
        <p>
          {L(
            "Wide Gandanta convention: the last ninth of water signs and first ninth of fire signs (3°20′ each). Sandhi is within 1° of any sign boundary.",
            "विस्तृत गण्डान्त में जल राशि का अंतिम और अग्नि राशि का पहला नवांश (प्रत्येक 3°20′) आता है। राशि सीमा से 1° तक संधि मानी है।",
          )}
        </p>
        {points
          .filter((p) => p.gandanta || p.sandhi)
          .map((p) => (
            <article key={p.name}>
              <b>
                {p.name} · {p.position}
              </b>
              {[
                p.gandanta && L("Gandanta", "गण्डान्त"),
                p.sandhi && L("Sandhi", "संधि"),
              ]
                .filter(Boolean)
                .join(" + ")}{" "}
              · {L("To boundary", "सीमा से दूरी")} {angle(p.edge)}
            </article>
          ))}
      </div>,
    ],
    [
      L("Planetary war", "ग्रह युद्ध"),
      pairs.map((p) => n(p.first) + " / " + n(p.second)).join(", ") || none,
      <div key="war">
        <p>
          {L(
            "Mars, Mercury, Jupiter, Venus and Saturn qualify in pairs less than 1° apart in longitude. Longitude alone does not decide a winner.",
            "मंगल, बुध, गुरु, शुक्र और शनि में दो ग्रहों के देशांतर का अंतर 1° से कम हो। केवल देशांतर से विजेता तय नहीं होता।",
          )}
        </p>
        {pairs.map((p) => (
          <article key={p.first + p.second}>
            {n(p.first)} ↔ {n(p.second)} · {angle(p.gap)}
          </article>
        ))}
      </div>,
    ],
    [
      L("Maraka, Badhakesh & Bhavesh", "मारक, बाधकेश और भावेश"),
      "H2 · " + n(roles.maraka[0]) + " / H7 · " + n(roles.maraka[1]),
      <div key="roles">
        <p>
          {L(
            "Maraka lords rule D1 houses 2 and 7. Occupants and planets sharing a sign with a lord are shown for review. These contacts alone do not establish Maraka status or predict lifespan.",
            "D1 के दूसरे और सातवें भाव के स्वामी मारक हैं। इनमें स्थित और स्वामी के साथ एक ही राशि में बैठे ग्रह अलग दिखाए हैं। केवल इस संबंध से मारकत्व या आयु तय नहीं होती।",
          )}
        </p>
        {marakaEvidence(asc, planets).map((r) => (
          <article key={r.house}>
            <b>
              H{r.house} · {n(r.sign)} · {L("Maraka lord", "मारकेश")} {n(r.lord)}
            </b>
            <span>
              {L("Occupants", "स्थित ग्रह")} ·{" "}
              {r.occupants.map((p) => n(p.planet)).join(", ") || none}
            </span>
            <span>
              {L("With", "साथ में")} {n(r.lord)} ·{" "}
              {r.companions.map((p) => n(p.planet)).join(", ") || none}
            </span>
          </article>
        ))}
        <article>
          <b>
            {L("Badhakesh", "बाधकेश")} · H{roles.badhaka} · {n(roles.obstructor)}
          </b>
          {L(
            "Movable ascendants use H11, fixed H9 and dual H7.",
            "चर लग्न का बाधक भाव 11, स्थिर का 9 और द्विस्वभाव का 7 है।",
          )}
        </article>
        <p>
          {L(
            "Bhavesh is the D1 sign lord of each house. The final number shows where that lord sits in D1.",
            "भावेश D1 में भाव की राशि का स्वामी है। अंतिम संख्या उस स्वामी का जन्म भाव है।",
          )}
        </p>
        {roles.rulers.map((r) => (
          <article key={"lord" + r.house}>
            H{r.house} · {n(r.sign)}
            <b>
              {n(r.lord)} → H{planets.find((p) => p.planet === r.lord)?.house}
            </b>
          </article>
        ))}
      </div>,
    ],
    [
      L("Functional benefics & malefics", "भाव स्वामित्व से शुभ और अशुभ ग्रह"),
      n(ascendant.sign) + " " + L("ascendant", "लग्न"),
      <div key="functional">
        <p>
          {L(
            "D1 lordship rule used in Yogas. Yogakaraka and trine lords take priority except when also ruling H8 without H1. Remaining lords of H3, H6, H8 or H11 are malefic here. Nodes have no independent rulership.",
            "योग अनुभाग का D1 नियम। योगकारक और त्रिकोण स्वामी पहले शुभ हैं, पर लग्नेश को छोड़कर अष्टमेश अपवाद है। शेष में 3, 6, 8 या 11 के स्वामी अशुभ हैं। राहु और केतु को स्वतंत्र स्वामित्व नहीं दिया है।",
          )}
        </p>
        {(["benefics", "malefics", "neutral"] as const).map((k, i) => (
          <article key={k}>
            <b>
              {
                [L("Benefic", "शुभ"), L("Malefic", "अशुभ"), L("Neutral", "तटस्थ")][
                  i
                ]
              }
            </b>
            {analysis.functional[k].map((p) => (
              <span key={p}>
                {n(p)} ·{" "}
                {roles.rulers
                  .filter((r) => r.lord === p)
                  .map((r) => "H" + r.house)
                  .join(", ")}{" "}
                {p === analysis.yogakaraka && L("· Yogakaraka", "· योगकारक")}
              </span>
            ))}
            {!analysis.functional[k].length && none}
          </article>
        ))}
      </div>,
    ],
    [
      L("Yoga timing", "योग का समय"),
      a.date + " · " + (periods.map((p) => n(p.lord)).join(" / ") || "—"),
      <div key="timing">
        <div className="check-date">
          <label>
            {L("Analysis date", "विश्लेषण तिथि")}
            <input
              type="date"
              value={a.date}
              onChange={(e) => {
                if (e.target.value && e.target.validity.valid)
                  a.update({ date: e.target.value });
              }}
            />
          </label>
          <button type="button" onClick={a.resetNow}>
            {L("Now", "अभी")}
          </button>
        </div>
        <p>
          {a.time} · {a.zone}
        </p>
        <p>
          {L(
            "Uses the shared chart date. A link means a yoga participant runs the Mahadasha or Antardasha, or transiting Jupiter or Saturn is within 3° of a participant’s natal longitude. Overlaps appear first. This is a timing filter, not a prediction.",
            "यह कुंडली की चुनी तिथि है। योग का ग्रह महादशा या अंतर्दशा में हो अथवा गोचर गुरु या शनि योग के किसी जन्म ग्रह से 3° तक हो। दोनों संकेत वाले योग पहले हैं। यह संकेत है, भविष्यवाणी नहीं।",
          )}
        </p>
        {!periods.length && (
          <p>
            {L(
              "Outside the available Dasha range.",
              "दशा की उपलब्ध अवधि से बाहर।",
            )}
          </p>
        )}
        {links.length
          ? links.map(({ y, running, contacts }) => (
              <article key={y.id}>
                <b>
                  {y.name} · {y.planets.map(n).join(", ")}
                </b>
                {running.length > 0 && (
                  <span>
                    {L("Dasha", "दशा")} · {running.map(n).join(", ")}
                  </span>
                )}
                {contacts.map((t) => (
                  <span key={t.from + t.to}>
                    {L("Transit", "गोचर")} · {n(t.from)} → {n(t.to)} ·{" "}
                    {angle(t.gap)}
                  </span>
                ))}
              </article>
            ))
          : none}
      </div>,
    ],
  ] as const;
  return (
    <div className="manual-checks">
      {groups.map(([label, value, body]) => (
        <details key={label}>
          <summary>
            {label}
            <span>{value}</span>
          </summary>
          {body}
        </details>
      ))}
    </div>
  );
}
