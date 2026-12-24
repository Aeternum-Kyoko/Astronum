"use client";
import MobileHomeLink from "../MobileHomeLink";
import DeviceLibrary from "../DeviceLibrary";
import { createPortal } from "react-dom";
import { useDeviceStore } from "@/lib/useDeviceStore";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { KUNDLI_SECTIONS } from "@/lib/kundliLibrary";
import { useAnalysis } from "./AnalysisContext";
import { useLocale } from "@/lib/i18n/LocaleContext";

const subscribeHost = () => () => {};
const groups = [
  { label: "Overview", hi: "अवलोकन", slug: "summary", slugs: ["summary"] },
  {
    label: "Charts",
    hi: "कुंडलियाँ",
    slug: "rasi",
    slugs: ["rasi", "navamsa", "vargas", "compare"],
  },
  {
    label: "Dashas",
    hi: "दशाएँ",
    slug: "dashas",
    slugs: ["dashas", "yogini", "chara", "timeline"],
  },
  {
    label: "Transits",
    hi: "गोचर",
    slug: "transits",
    slugs: ["transits", "monthly", "annual", "calendar"],
  },
  {
    label: "Strength",
    hi: "बल",
    slug: "shadbala",
    slugs: ["shadbala", "ashtakavarga", "lords", "tables"],
  },
  {
    label: "Life readings",
    hi: "जीवन व्याख्या",
    slug: "report",
    slugs: [
      "report",
      "planets",
      "houses",
      "career",
      "relationships",
      "wealth",
      "education",
      "property",
      "sectors",
    ],
  },
  {
    label: "Yogas & systems",
    hi: "योग और मार्गदर्शन",
    slug: "yogas",
    slugs: ["yogas", "remedies", "rudraksha", "vastu", "kp", "lalkitab"],
  },
  {
    label: "Birth details",
    hi: "जन्म विवरण",
    slug: "calculations",
    slugs: ["calculations", "precision", "journal"],
  },
];
const navIcons = [
  "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  "M12 2 22 12 12 22 2 12ZM2 12h20M12 2v20",
  "M12 3v9l6 3M21 12a9 9 0 1 1-9-9",
  "M3 12h18M15 6l6 6-6 6M3 5h6M3 19h6",
  "M4 20V12M10 20V4M16 20V9M22 20V2",
  "M4 4h6a3 3 0 0 1 3 3v14a4 4 0 0 0-4-3H4ZM13 7a3 3 0 0 1 3-3h5v14h-4a4 4 0 0 0-4 3",
  "m12 2 3 7 7 3-7 3-3 7-3-7-7-3 7-3Z",
  "M5 4h14v17H5ZM9 2v4M15 2v4M8 10h8M8 14h8M8 18h5",
];
function SectionIcon({ index }: { index: number }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={navIcons[index]} />
    </svg>
  );
}
export default function ObservatoryNavigation({
  tab,
  go,
}: {
  mode: "user" | "astrologer";
  tab: string;
  go: (slug: string) => void;
}) {
  const hi = useLocale() === "hi";
  const [query, setQuery] = useState("");
  const host = useSyncExternalStore(
    subscribeHost,
    () => document.body,
    () => null,
  );
  const search = useRef<HTMLInputElement>(null);
  const library = useRef<HTMLDialogElement>(null);
  const { active, current } = useCurrentSection(tab);
  useEffect(() => {
    function openTools(event: KeyboardEvent) {
      if (
        event.key.toLowerCase() !== "k" ||
        (!event.ctrlKey && !event.metaKey) ||
        event.altKey ||
        document.querySelector("dialog[open]")
      )
        return;
      event.preventDefault();
      if (window.innerWidth < 1024) library.current?.showModal();
      else search.current?.focus();
    }
    window.addEventListener("keydown", openTools);
    return () => window.removeEventListener("keydown", openTools);
  }, []);
  const needle = query.trim().toLowerCase();
  function rank(section: (typeof KUNDLI_SECTIONS)[number]) {
    const names = [
      section.title,
      section.titleHi,
      section.slug,
      section.tab,
    ].map((name) => name.toLowerCase());
    if (names.includes(needle)) return 0;
    if (names.some((name) => name.includes(needle))) return 1;
    return [section.description, section.descriptionHi].some((text) =>
      text.toLowerCase().includes(needle),
    )
      ? 2
      : 3;
  }
  const topics = [
    [
      "work",
      "Career & money",
      "करियर और धन",
      ["career", "wealth", "vargas", "lords", "monthly", "annual"],
      "job work salary business earnings नौकरी",
    ],
    [
      "partner",
      "Relationships",
      "संबंध",
      ["relationships", "navamsa", "compare", "yogas", "calendar"],
      "love marriage spouse wedding partner विवाह",
    ],
    [
      "timing",
      "Timing",
      "समय",
      [
        "dashas",
        "transits",
        "timeline",
        "calendar",
        "monthly",
        "annual",
        "yogini",
        "chara",
      ],
      "when forecast future year gochar gochara",
    ],
    [
      "practice",
      "Remedies",
      "उपाय",
      ["remedies", "rudraksha", "vastu", "lalkitab", "yogas"],
      "stone mantra gems dosha remedy",
    ],
    [
      "verify",
      "Birth time",
      "जन्म समय",
      ["precision", "compare", "journal", "calculations"],
      "rectification verify records",
    ],
  ] as const;

  const related = topics.filter(
    (t) => needle && t[4].split(" ").includes(needle),
  );
  const visible = needle
    ? KUNDLI_SECTIONS.filter(
        (section) =>
          rank(section) < 3 ||
          related.some((t) =>
            (t[3] as readonly string[]).includes(section.slug),
          ),
      ).sort((a, b) => rank(a) - rank(b))
    : KUNDLI_SECTIONS;
  const title = hi ? "कुंडली उपकरण" : "Kundli tools";
  const links = [
    ["palmistry", "Palm reading", "हस्तरेखा"],
    ["matching", "Matching", "मिलान"],
    ["panchang", "Panchang", "पंचांग"],
    ["muhurat", "Muhurat", "मुहूर्त"],
    ["prashna", "Prashna", "प्रश्न"],
    ["sade-sati", "Sade Sati", "साढ़े साती"],
    ["numerology", "Numerology", "अंक ज्योतिष"],
    ["lo-shu", "Lo Shu", "लो शू"],
    ["rectification", "Birth rectification", "जन्म समय सुधार"],
    ["nakshatra-finder", "Nakshatra finder", "नक्षत्र खोजें"],
    ["baby-names", "Baby names", "शिशु नाम"],
    ["festivals", "Festivals", "त्योहार"],
    ["horoscope", "Horoscope", "राशिफल"],
    ["today", "Today", "आज"],
    ["research", "Chart research", "शोध"],
    ["learn", "Learn Jyotish", "ज्योतिष सीखें"],
  ].filter((row) => !needle || row.join(" ").toLowerCase().includes(needle));
  const [expanded, setExpanded] = useState(active?.slug ?? "summary");
  const [previous, setPrevious] = useState(tab);
  if (previous !== tab) {
    setPrevious(tab);
    setExpanded(active?.slug ?? "summary");
  }
  const [recent,remember]=useDeviceStore<string[]>("kundli-recent-tools",[])
  function visit(slug: string) {
    remember([slug,...recent.filter(v=>v!==slug)].slice(0,5))
    library.current?.close();
    setQuery("");
    go(slug);
  }
  const [storedPins, savePins] = useDeviceStore<string[]>(
    "kundli-pinned-tools",
    [],
  );
  const pins = Array.isArray(storedPins) ? storedPins : [];
  function star(id: string, name: string) {
    const pinned = pins.includes(id);
    const label =
      (pinned ? (hi ? "हटाएँ" : "Unpin") : hi ? "पिन करें" : "Pin") +
      " " +
      name;
    return (
      <button
        type="button"
        className="tree-pin"
        title={label}
        aria-label={label}
        aria-pressed={pinned}
        onClick={() =>
          savePins(pinned ? pins.filter((key) => key !== id) : [id, ...pins])
        }
      >
        <svg
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill={pinned ? "currentColor" : "none"}
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="m12 2 3.1 6.3 7 1-5.05 4.94 1.2 6.96L12 17.9l-6.25 3.3 1.2-6.96L1.9 9.3l7-1Z" />
        </svg>
      </button>
    );
  }
  function tool(section: (typeof KUNDLI_SECTIONS)[number]) {
    const name = hi
      ? section.titleHi
      : (shortLabels[section.slug] ?? section.title);
    return (
      <div className="tree-item" key={section.slug}>
        <button
          type="button"
          aria-current={current === section.slug ? "page" : undefined}
          onClick={() => visit(section.slug)}
        >
          {name}
        </button>
        {star(section.slug, name)}
      </div>
    );
  }
  function siteTool([slug, en, hindi]: string[]) {
    const name = hi ? hindi : en;
    const prefix =
      hi &&
      ["palmistry", "lo-shu", "panchang", "festivals", "horoscope"].includes(
        slug,
      )
        ? "/hi/"
        : "/";
    return (
      <div className="tree-item" key={"/" + slug}>
        <Link prefetch={false} href={prefix + slug}>
          {name}
          <span aria-hidden>↗</span>
        </Link>
        {star("/" + slug, name)}
      </div>
    );
  }
  const pinnedTools = pins
    .map((id) => {
      const section = KUNDLI_SECTIONS.find((item) => item.slug === id);
      const site = links.find(([slug]) => "/" + slug === id);
      return section ? tool(section) : site ? siteTool(site) : null;
    })
    .filter(Boolean);
  function tree(mobile: boolean) {
    return (
      <div className="tool-tree">
        <input
          ref={mobile ? undefined : search}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={
            hi
              ? "उपकरण खोजें"
              : mobile
                ? "Search tools"
                : "Search tools   Ctrl K"
          }
          aria-label={title}
        />
        {!needle&&recent.length>0&&<details className="tree-pinned"><summary>{hi?"हाल के उपकरण":"Recent tools"}</summary>{recent.map(id=>KUNDLI_SECTIONS.find(x=>x.slug===id)).map(s=>s?tool(s):null)}</details>}
        {!needle && pinnedTools.length > 0 && (
          <section className="tree-pinned">
            <strong>{hi ? "पिन किए गए" : "Pinned"}</strong>
            {pinnedTools}
          </section>
        )}
        {needle ? (
          <div className="tree-children">
            {visible.map(tool)}
            {!visible.length && !links.length && (
              <p role="status">
                {hi ? "कोई परिणाम नहीं" : "No matching tools"}
              </p>
            )}
          </div>
        ) : (
          <nav aria-label={title}>
            {groups.map((group, index) => {
              const open = expanded === group.slug;
              const label = hi ? group.hi : group.label;
              return (
                <div key={group.slug}>
                  <button
                    type="button"
                    className="tree-group"
                    aria-expanded={index ? open : undefined}
                    aria-current={active === group ? "true" : undefined}
                    onClick={() =>
                      index
                        ? setExpanded(open ? "" : group.slug)
                        : visit("summary")
                    }
                  >
                    <SectionIcon index={index} />
                    {label}
                    {index > 0 && <span aria-hidden>{open ? "−" : "+"}</span>}
                  </button>
                  {index > 0 && open && (
                    <div className="tree-children">
                      {group.slugs
                        .map((slug) =>
                          KUNDLI_SECTIONS.find((s) => s.slug === slug),
                        )
                        .map((s) => s && tool(s))}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>
        )}
        {[
          [
            "Personal readings",
            "व्यक्तिगत अध्ययन",
            [
              "palmistry",
              "matching",
              "prashna",
              "sade-sati",
              "numerology",
              "lo-shu",
            ],
          ],
          [
            "Daily & dates",
            "दिन और तिथियाँ",
            ["panchang", "muhurat", "horoscope", "today", "festivals"],
          ],
          [
            "Birth & study",
            "जन्म और अध्ययन",
            [
              "rectification",
              "nakshatra-finder",
              "baby-names",
              "research",
              "learn",
            ],
          ],
        ].map(([enTitle, hiTitle, slugs]) => {
          const rows = links.filter(([slug]) => slugs.includes(slug));
          return rows.length ? (
            <div className="tree-extras" key={String(enTitle)}>
              <strong>{hi ? hiTitle : enTitle}</strong>
              {rows.map(siteTool)}
            </div>
          ) : null;
        })}
      </div>
    );
  }
  return (
    <div className="studio-navigation" id="kundli-sections">
      <div className="sidebar-tree">{tree(false)}</div>
      {host &&
        createPortal(
          <nav
            className="chart-phone-tabs"
            aria-label={hi ? "त्वरित पहुँच" : "Chart shortcuts"}
          >
            <MobileHomeLink href={hi?"/hi":"/"} className="dock-home">
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 10 12 3l9 7v11h-6v-7H9v7H3Z"/>
              </svg>
              {hi?"होम":"Home"}
            </MobileHomeLink>
            {groups.slice(0, 4).map((group, i) => (
              <button
                key={group.slug}
                type="button"
                onClick={() => go(group.slug)}
                aria-current={active === group ? "page" : undefined}
              >
                <SectionIcon index={i} />
                {hi ? ["सार","कुंडली","दशा","गोचर"][i] : group.label}
              </button>
            ))}
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={() => library.current?.showModal()}
            >
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M3 5h18M3 12h18M3 19h18"/></svg>
              {hi ? "उपकरण" : "Tools"}
            </button>
          </nav>,
          host,
        )}
      <dialog
        ref={library}
        className="tool-drawer"
        aria-label={title}
        onClose={() => setQuery("")}
        onClick={(e) => {
          if (e.target === e.currentTarget) library.current?.close();
        }}
      >
        <div>
          <header>
            <strong>{title}</strong>
            <button
              type="button"
              aria-label={hi ? "बंद करें" : "Close"}
              onClick={() => library.current?.close()}
            >
              ×
            </button>
          </header>
          <DeviceLibrary hi={hi}/>
          {tree(true)}
          <button
            className="directory-site"
            type="button"
            onClick={() => {
              library.current?.close();
              document
                .querySelector<HTMLButtonElement>(
                  ".mobile-app-tabs button[aria-haspopup=dialog]",
                )
                ?.click();
            }}
          >
            {hi ? "अन्य सेवाएँ" : "Explore site"} ↗
          </button>
        </div>
      </dialog>
    </div>
  );
}
function useCurrentSection(tab: string) {
  const analysis = useAnalysis()!;
  const current = ["D1 · Rasi Chart", "D9 · Navamsa", "More Vargas"].includes(
    tab,
  )
    ? analysis.primary === "D1"
      ? "rasi"
      : analysis.primary === "D9"
        ? "navamsa"
        : "vargas"
    : tab === "Summary"
      ? "summary"
      : KUNDLI_SECTIONS.find((section) => section.tab === tab)?.slug;
  const active = groups.find((group) => group.slugs.includes(current ?? ""));
  return { active, current };
}

const shortLabels: Record<string, string> = {
  report: "Life overview",
  planets: "Planets",
  houses: "Houses",
  career: "Career",
  relationships: "Relationships",
  wealth: "Money",
  education: "Education",
  property: "Property",
  sectors: "Life areas",
  rasi: "D1 · Birth chart",
  navamsa: "D9 · Navamsa",
  vargas: "Divisional charts",
  compare: "Compare",
  dashas: "Vimshottari",
  yogini: "Yogini",
  chara: "Chara",
  timeline: "Timeline",
  transits: "Transits",
  monthly: "Monthly",
  annual: "Annual",
  calendar: "Calendar",
  shadbala: "Shadbala",
  ashtakavarga: "Ashtakavarga",
  lords: "House lords",
  tables: "Tables",
  yogas: "Yogas",
  remedies: "Remedies",
  rudraksha: "Rudraksha",
  vastu: "Vastu",
  kp: "KP",
  lalkitab: "Lal Kitab",
  calculations: "Calculations",
  precision: "Birth time",
  journal: "Journal",
};

export function SectionNavigation({
  tab,
  go,
}: {
  tab: string;
  go: (slug: string) => void;
}) {
  const hi = useLocale() === "hi";
  const { active, current } = useCurrentSection(tab);
  if (!active || active.slugs.length < 2) return null;
  return (
    <nav
      className="studio-subnav"
      aria-label={hi ? "इस अनुभाग के उपकरण" : "Tools in this section"}
    >
      <strong>{hi ? active.hi : active.label}</strong>
      {active.slugs
        .map((slug) => KUNDLI_SECTIONS.find((section) => section.slug === slug))
        .filter((section) => !!section)
        .map((section) => (
          <button
            key={section.slug}
            type="button"
            aria-current={current === section.slug ? "page" : undefined}
            title={hi ? section.titleHi : section.title}
            onClick={() => go(section.slug)}
          >
            {hi
              ? section.titleHi
              : (shortLabels[section.slug] ?? section.title)}
          </button>
        ))}
    </nav>
  );
}
