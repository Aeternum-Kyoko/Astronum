import type { BirthInput } from "./types";
import type { Locale } from "../i18n/locale";
import { ayanamsaDegrees, normalizeDegrees } from "./ayanamsa";
import { ashtakavargaAdvanced } from "./ashtakavargaAdvanced";
import { analyzeBhavaStrength } from "./bhavaStrength";
import { ASHTAKAVARGA_PLANETS } from "./constants";
import { ghatakChakra, jaiminiTables, vimshopakaBala } from "./kundliTables";
import { analyzeYogas } from "./yogaAnalysis";
import { rudrakshaPlan } from "./rudraksha";
import { computeAspects } from "./aspects";
import { computeAvakahada, computeBirthPanchang, isCombust } from "./birthDetails";
import { charaDasha, charaKarakas } from "./charaDasha";
import { dailyMotion, computeRawPositions } from "./ephemeris";
import { kpAnalysis } from "./kp";
import { calculateKundali } from "./kundali";
import { lalKitab } from "./lalKitab";
import { computeRemedies } from "./remedies";
import { astrologySettingsSchema, CALCULATION_CONVENTIONS } from "./settings";
import { yoginiDasha } from "./yoginiDasha";
import type { z } from "zod";

type Settings = z.output<typeof astrologySettingsSchema>;

export function calculateAstrology(birth: BirthInput, settings: Settings, at: Date, locale: Locale) {
  const chart = calculateKundali(birth, locale, { ayanamsa: settings.ayanamsa, at });
  const { planets, ascendant, midheaven, bhavas, chalitHouses, divisionalCharts, utcDate } = chart;
  const birthDate = new Date(utcDate);
  const sun = planets.find((planet) => planet.planet === "Sun")!;
  const moon = planets.find((planet) => planet.planet === "Moon")!;
  const tropical = computeRawPositions(at).tropicalLongitudes;
  const transitOffset = ayanamsaDegrees(at, settings.ayanamsa);

  return {
    settings,
    conventions: CALCULATION_CONVENTIONS,
    at: at.toISOString(),
    natal: {
      utcDate,
      timeAccuracy: birth.timeAccuracy ?? null,
      ayanamsaDegrees: chart.ayanamsa,
      ascendant,
      midheaven,
      planets: planets.map((planet) => ({
        ...planet,
        combust: isCombust(planet, sun),
        tropicalMotionDegreesPerDay: planet.planet === "Rahu" || planet.planet === "Ketu"
          ? null
          : dailyMotion(planet.planet, birthDate),
      })),
      bhavas,
      chalitHouses,
      divisionalCharts,
      panchang: computeBirthPanchang(sun.siderealLongitude, moon.siderealLongitude),
      avakahada: computeAvakahada(moon),
    },
    transits: planets.map(({ planet }) => {
      const longitude = normalizeDegrees(tropical[planet] - transitOffset);
      const signIndex = Math.floor(longitude / 30);
      return { planet, longitude, signIndex, houseFromLagna: ((signIndex - ascendant.signIndex + 12) % 12) + 1 };
    }),
    systems: {
      ...(settings.systems.includes("parashari") && {
        parashari: {
          aspects: computeAspects(planets),
          houseLords: chart.houseLords,
          vimshottari: {
            periods: chart.dashas,
            currentMaha: chart.currentDasha,
            currentAntar: chart.currentAntardasha,
            currentPratyantar: chart.currentPratyantardasha,
          },
          yogas: chart.yogas,
          vargaYogas: chart.vargaYogas,
          doshas: chart.doshas,
          mangalDosha: chart.mangalDosha,
          sadeSati: chart.sadeSati,
          shadbala: chart.shadbala,
          ashtakavarga: chart.ashtakavarga,
          advancedAshtakavarga: ASHTAKAVARGA_PLANETS.map((planet) => ({ planet, ...ashtakavargaAdvanced(chart, planet) })),
          bhavaStrength: analyzeBhavaStrength(ascendant.signIndex, planets, chart.shadbala, locale),
          vimshopakaBala: vimshopakaBala(chart),
          yogaAnalysis: analyzeYogas(chart, at, locale),
          ghatakChakra: ghatakChakra(chart),
          remedies: computeRemedies(chart),
          rudraksha: rudrakshaPlan(chart, locale),
        },
      }),
      ...(settings.systems.includes("jaimini") && {
        jaimini: { karakas: charaKarakas(chart), periods: charaDasha(chart, 100), tables: jaiminiTables(chart) },
      }),
      ...(settings.systems.includes("kp") && { kp: Math.abs(birth.latitude) < 66 ? kpAnalysis(chart, at) : { unavailable: "KP Placidus cusps are supported only below 66 degrees latitude." } }),
      ...(settings.systems.includes("lal-kitab") && { "lal-kitab": lalKitab(chart) }),
      ...(settings.systems.includes("yogini") && { yogini: yoginiDasha(moon.siderealLongitude, birthDate, 100) }),
    },
  };
}
