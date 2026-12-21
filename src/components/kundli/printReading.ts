import { calculateKundali } from "@/lib/astrology/kundali";
import type { KundaliChart } from "@/lib/astrology/types";
import { buildReport } from "@/lib/astrology/report";
import { term } from "@/lib/i18n/terms";
import { nakshatraLord } from "@/lib/astrology/dasha";
import { chapters, titles, type Chapter } from "@/lib/pdf/chapters";
export function printReading(
  source: KundaliChart,
  at: Date,
  selected: Chapter[],
  lang: "en" | "hi" | "both",
) {
  const frame = document.createElement("iframe");
  frame.style.cssText = "position:fixed;left:-200vw;width:800px;height:900px";
  document.body.append(frame);
  const doc = frame.contentDocument!;
  doc.title = "Astronum";
  const style = doc.createElement("style");
  style.textContent =
    "@page{margin:18mm}body{font:11pt/1.55 Arial,sans-serif;color:#123935}h1,h2{color:#805019;break-after:avoid}p{border-bottom:1px solid #ddd;padding-bottom:8px;break-inside:avoid}article+article{break-before:page}";
  doc.head.append(style);
  for (const language of ["en", "hi"] as const) {
    if (lang !== "both" && language !== lang) continue;
    const chart = calculateKundali(source.input, language, {
      at,
      ayanamsa: source.ayanamsaId,
      resolvedInstant: new Date(source.utcDate),
    });
    const article = doc.createElement("article");
    article.lang = language;
    doc.body.append(article);
    const write = (text: string, tag = "p") => {
      const node = doc.createElement(tag);
      node.textContent = text;
      article.append(node);
    };
    const hi = language === "hi",
      n = (s: string) => term(language, s);
    const fmt = (d: Date) =>
      new Date(d).toLocaleDateString(hi ? "hi-IN" : "en-IN", {
        timeZone: chart.input.timezone,
      });
    const r = buildReport(chart, at, language);
    write("Astronum · " + chart.input.name, "h1");
    write(
      [
        chart.input.date,
        chart.input.time,
        chart.input.place,
        chart.input.timezone,
        chart.ayanamsaId,
        fmt(at),
      ].join(" · "),
    );
    for (const k of chapters.filter((c) => selected.includes(c))) {
      write(
        hi
          ? [
              "जन्म ग्रह",
              "जीवन सार",
              "भाव",
              "कर्म",
              "समयरेखा",
              "जीवन क्षेत्र",
              "योगिनी · चर · केपी",
              "विंशोत्तरी",
              "योग व गोचर",
            ][chapters.indexOf(k)]
          : titles[k],
        "h2",
      );
      switch (k) {
        case "birth":
          write((hi ? "लग्न " : "Ascendant ") + n(chart.ascendant.sign));
          chart.planets.forEach((p) =>
            write(
              [
                n(p.planet),
                n(p.sign),
                p.degreeInSign.toFixed(2) + "°",
                "H" + p.house,
                n(p.nakshatra),
                n(nakshatraLord(p.nakshatraIndex)),
                n(p.dignity ?? "—"),
              ].join(" · "),
            ),
          );
          break;
        case "overview":
          r.lifeAreas.forEach((x) => write(x.title + " · " + x.summary));
          break;
        case "houses":
          r.houses.forEach((x) =>
            write(
              x.house +
                " · " +
                n(x.sign) +
                " · " +
                x.lordText +
                " " +
                x.aspectText,
            ),
          );
          break;
        case "career":
          write(r.career.tenth.text.join(" "));
          write(r.career.amatyaText);
          break;
        case "timeline":
          r.timeline.milestones.forEach((x) =>
            write(fmt(x.date) + " · " + x.label + " · " + x.text),
          );
          break;
        case "sectors":
          r.sectors.forEach((x) =>
            write(x.title + " · " + x.score + " · " + x.promise),
          );
          break;
        case "systems":
          r.yogini.forEach((x) =>
            write(
              fmt(x.start) +
                " · " +
                n(x.yogini.name) +
                " · " +
                n(x.yogini.lord),
            ),
          );
          r.chara.periods.forEach((x) => write(x.reading.join(" ")));
          write(
            hi
              ? "केपी · ग्रह / नक्षत्र स्वामी / उपस्वामी"
              : "KP · Planet / Star lord / Sub lord",
            "h3",
          );
          r.kp.planets.forEach((x) =>
            write([x.planet, x.starLord, x.subLord].map(n).join(" / ")),
          );
          break;
        case "dashas":
          chart.dashas.forEach((x) =>
            write(n(x.lord) + " · " + fmt(x.start) + " – " + fmt(x.end)),
          );
          break;
        case "guidance":
          chart.yogas
            .filter((x) => x.present)
            .forEach((x) => write(n(x.name) + " · " + x.description));
          r.transits.forEach((x) =>
            write(n(x.planet) + " · " + n(x.sign) + " · H" + x.houseFromLagna),
          );
          break;
      }
    }
  }
  frame.contentWindow!.onafterprint = () => frame.remove();
  frame.contentWindow!.print();
}
