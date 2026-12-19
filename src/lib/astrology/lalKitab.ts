import { term } from "../i18n/terms";
import type { Locale } from "../i18n/locale";
import type { PlanetName } from "./constants";
import type { KundaliChart } from "./types";

/**
 * Lal Kitab. The chart is fixed — Aries is always the 1st house — and each
 * planet sits in the house it occupies from the Lagna. Planets are judged by
 * house alone: their permanent house (pakka ghar), exaltation and
 * debilitation by house, and the classic house-by-house readings. The book
 * is known for karmic debts (rin) shown by specific placements, and for
 * simple, inexpensive remedies (upay).
 */

type Verdict = "Good" | "Mixed" | "Weak";

export interface LalKitabPlanet {
  planet: PlanetName;
  house: number;
  status: string[];
  verdict: Verdict;
  reading: string;
  remedies: string[];
}

export interface Rin {
  name: string;
  cause: string;
  signs: string;
  remedy: string;
}

export interface LalKitabReading {
  planets: LalKitabPlanet[];
  rins: Rin[];
  rules: string[];
}

const PAKKA_GHAR: Record<PlanetName, number[]> = {
  Sun: [1],
  Moon: [4],
  Mars: [3, 8],
  Mercury: [7],
  Jupiter: [2],
  Venus: [7],
  Saturn: [8, 10],
  Rahu: [12],
  Ketu: [6],
};
const EXALTED: Record<PlanetName, number[]> = {
  Sun: [1],
  Moon: [2],
  Mars: [10],
  Mercury: [6],
  Jupiter: [4],
  Venus: [12],
  Saturn: [7],
  Rahu: [3, 6],
  Ketu: [9, 12],
};
const DEBILITATED: Record<PlanetName, number[]> = {
  Sun: [7],
  Moon: [8],
  Mars: [4],
  Mercury: [12],
  Jupiter: [10],
  Venus: [6],
  Saturn: [1],
  Rahu: [8, 9],
  Ketu: [3, 6],
};

/** [verdict, reading] for houses 1–12. */
const READINGS: Record<PlanetName, [Verdict, string][]> = {
  Sun: [
    [
      "Good",
      "A king-like Sun: self-respect, government favour and good health. Keep your character clean; dishonesty makes it fall.",
    ],
    [
      "Good",
      "Wealth through your own effort and family support; generous speech. Avoid accepting gifts you have not earned.",
    ],
    [
      "Good",
      "Brave and self-made; siblings and neighbours help. Long life; keep good conduct towards neighbours.",
    ],
    [
      "Mixed",
      "Comforts and inherited property, but a heated home atmosphere. Help the needy and keep peace with your mother.",
    ],
    [
      "Good",
      "Clever, respected and blessed with children; rise through intelligence. Don't delay good deeds.",
    ],
    [
      "Mixed",
      "Victory over enemies and a service career, but family friction. Keep the Sun strong through discipline.",
    ],
    [
      "Weak",
      "Debilitated: strain in marriage and business partnerships, and the father's health may suffer. Remedies help a great deal.",
    ],
    [
      "Mixed",
      "Long life but a hot temper and sudden changes. Never accept free things from others.",
    ],
    [
      "Good",
      "Fortunate and religious; good relations with father and teachers. Generosity multiplies luck.",
    ],
    [
      "Good",
      "High position and authority, often in government. Avoid wearing blue or black; keep good relations with seniors.",
    ],
    [
      "Good",
      "Gains from powerful people; a vegetarian, clean life keeps the Sun strong.",
    ],
    [
      "Weak",
      "Expenses, poor sleep and trouble with government. Keep your house's courtyard open to sunlight.",
    ],
  ],
  Moon: [
    [
      "Good",
      "Calm, kind and caring; the mother's blessings protect you. Keep water or milk flowing to others.",
    ],
    [
      "Good",
      "Exalted: steady wealth, a sweet voice and a good family life. Never sell milk or water for profit.",
    ],
    [
      "Good",
      "Long life and helpful siblings; a sharp, imaginative mind. Serve young girls.",
    ],
    [
      "Good",
      "In its own house: home comforts, property and a loving mother — one of the best placements.",
    ],
    [
      "Good",
      "Good children and education; a sensitive heart. Don't be greedy.",
    ],
    [
      "Mixed",
      "Service to others and caring work, but worry and weak health. Offer milk at a temple.",
    ],
    [
      "Mixed",
      "An emotional, devoted marriage; mother-in-law relations need care. Keep silver with you.",
    ],
    [
      "Weak",
      "Debilitated: anxiety, emotional losses and trouble with inheritance. Perform the Moon's remedies faithfully.",
    ],
    [
      "Good",
      "Religious, fortunate and fond of travel; blessings of the elders.",
    ],
    ["Mixed", "Public fame but a fluctuating career; avoid milk at night."],
    ["Good", "Gains through the public and women; many friends."],
    [
      "Mixed",
      "Restless mind and sleep trouble, but spiritual and generous. Avoid sleeping late.",
    ],
  ],
  Mars: [
    [
      "Good",
      "Brave, energetic and honest; leadership. Keep away from lies and quarrels.",
    ],
    [
      "Mixed",
      "Earnings through property or courage, but harsh speech hurts the family.",
    ],
    [
      "Good",
      "In its own house: courage, helpful brothers and success through effort.",
    ],
    [
      "Weak",
      "Debilitated: fire in the home — anger, property disputes and trouble with the mother. Remedies needed.",
    ],
    [
      "Mixed",
      "Intelligent and competitive; care needed for children's health.",
    ],
    [
      "Good",
      "Defeats enemies and wins disputes; good for service, sport and the police.",
    ],
    [
      "Mixed",
      "Passionate partnerships with friction — Mangal Dosha by Lal Kitab. Keep sweetness in speech.",
    ],
    [
      "Weak",
      "Sudden accidents or surgery and trouble with siblings. Donate sweets on Tuesdays.",
    ],
    ["Good", "Fortune through brothers and courage; respect elders."],
    ["Good", "Exalted: authority, property, engineering or army success."],
    ["Good", "Gains through property and siblings; a fearless nature."],
    ["Mixed", "Expenses on land and hospitals; control anger at night."],
  ],
  Mercury: [
    [
      "Mixed",
      "Clever and witty, but restless; avoid gossip and eggs, alcohol and meat.",
    ],
    ["Good", "Wealth through trade, writing and speech."],
    ["Mixed", "Skilled communicator, but can harm siblings through words."],
    ["Good", "Educated, with comforts; gains through trade and property."],
    ["Good", "Intelligent children and success in study and business."],
    [
      "Good",
      "Exalted: brilliant intellect, success in accounts, law and trade.",
    ],
    ["Good", "In its own house: a smart partner and good business sense."],
    [
      "Weak",
      "Nervous strain and trouble through speech or documents. Clean your teeth with alum.",
    ],
    [
      "Mixed",
      "Religious learning, but beware of hypocrisy; respect sisters and daughters.",
    ],
    ["Good", "A career in business, media or accounts."],
    ["Mixed", "Gains through friends, but friends may deceive."],
    [
      "Weak",
      "Debilitated: loss through bad advice, worry and sleeplessness. Avoid green in the bedroom.",
    ],
  ],
  Jupiter: [
    ["Good", "Wise, respected and religious; a teacher's nature."],
    [
      "Good",
      "In its own house: wealth, a large family and honour — the best place for Jupiter.",
    ],
    ["Mixed", "Learned and courageous, but may lose through overconfidence."],
    ["Good", "Exalted: property, vehicles, a happy home and a noble mother."],
    ["Good", "Blessed children and deep intelligence."],
    ["Mixed", "Service and healing, but health of the liver needs care."],
    ["Mixed", "A wise spouse, but delays in marriage; respect gurus."],
    ["Mixed", "Long life and inheritance; spiritual research."],
    ["Good", "Highly fortunate, religious and prosperous."],
    [
      "Weak",
      "Debilitated: career setbacks unless you stay humble; don't hoard wealth.",
    ],
    ["Good", "Gains through elders and good deeds."],
    [
      "Mixed",
      "Spiritual and charitable, but expenses; keep yellow items at home.",
    ],
  ],
  Venus: [
    ["Good", "Attractive and artistic; a comfortable life."],
    ["Good", "Wealth through family, beauty or art; a sweet voice."],
    ["Mixed", "Romantic and social, but careless with money."],
    ["Mixed", "Comforts and vehicles, but domestic arguments."],
    ["Mixed", "Creative and romantic; love life is eventful."],
    [
      "Weak",
      "Debilitated: trouble in marriage and with women's health. Remedies for Venus help.",
    ],
    [
      "Good",
      "In its own house: a loving, beautiful partner and business success.",
    ],
    ["Mixed", "Hidden desires and sudden gains through the spouse."],
    ["Good", "Fortunate marriage and religious journeys."],
    ["Good", "Success in arts, fashion and luxury trades."],
    ["Good", "Gains through women and arts."],
    ["Good", "Exalted: luxurious pleasures and a happy bed life; generous."],
  ],
  Saturn: [
    [
      "Weak",
      "Debilitated: struggle early in life and health trouble. Avoid alcohol and meat.",
    ],
    ["Mixed", "Wealth that comes slowly; avoid lies."],
    ["Good", "Hardworking and long-lived; property later in life."],
    [
      "Mixed",
      "Mother's health and domestic peace need care; don't keep liquor at home.",
    ],
    ["Mixed", "Delays with children; keep a disciplined life."],
    ["Mixed", "Victory over enemies through patience; service jobs."],
    ["Good", "Exalted: a mature partner, success in business and law."],
    ["Good", "In its own house: long life, inheritance and endurance."],
    ["Good", "Fortunate after hard work; respect elders."],
    [
      "Good",
      "In its own house: a strong career through discipline; government or industry.",
    ],
    ["Good", "Steady gains and a long life."],
    [
      "Mixed",
      "Expenses and isolation, but good for spiritual life; don't lie.",
    ],
  ],
  Rahu: [
    ["Mixed", "Ambitious and unconventional; sudden rise and fall."],
    ["Weak", "Unstable finances and family quarrels; keep silver with you."],
    ["Good", "Exalted: courage and success against enemies; long life."],
    ["Mixed", "Restless home life; property through unusual means."],
    ["Mixed", "Clever but anxious about children."],
    ["Good", "Exalted: defeats enemies and wins disputes."],
    ["Mixed", "An unusual marriage; avoid deception in partnerships."],
    [
      "Weak",
      "Debilitated: sudden troubles, accidents and scandals. Remedies strongly advised.",
    ],
    [
      "Weak",
      "Debilitated: confusion in faith and trouble with father. Keep good relations with in-laws.",
    ],
    ["Mixed", "Rise in career through bold moves; avoid shortcuts."],
    ["Mixed", "Gains, but through risky company."],
    [
      "Mixed",
      "In its own house: expenses and sleep trouble, but foreign links.",
    ],
  ],
  Ketu: [
    ["Mixed", "Spiritual and intuitive, but restless."],
    ["Mixed", "Irregular income; speak carefully."],
    ["Weak", "Debilitated: separation from siblings and travel troubles."],
    ["Mixed", "Unsettled home; mother's health needs care."],
    ["Mixed", "Intelligent but worries over children."],
    [
      "Weak",
      "Debilitated in Lal Kitab: health and legal troubles — though its own house; feed dogs.",
    ],
    ["Mixed", "Detached partnerships; travel with the spouse."],
    ["Mixed", "Research and occult gifts; sudden events."],
    ["Good", "Exalted: spiritual fortune and blessings; good for sons."],
    ["Mixed", "A career with breaks and changes."],
    ["Good", "Gains through spiritual or technical work."],
    ["Good", "Exalted: liberation, peaceful sleep and spiritual growth."],
  ],
};

const UPAY: Record<PlanetName, string[]> = {
  Sun: [
    "Offer water mixed with jaggery to the rising Sun every morning",
    "Float a copper coin in flowing water",
    "Respect and serve your father; avoid accepting free gifts",
  ],
  Moon: [
    "Keep a silver piece or square of silver with you",
    "Serve your mother and take her blessings",
    "Keep a pot of water by your bed at night and pour it on a plant in the morning",
  ],
  Mars: [
    "Float sweets (batashe) in flowing water on Tuesdays",
    "Keep good relations with brothers",
    "Keep honey or a red handkerchief with you",
  ],
  Mercury: [
    "Feed green fodder to cows",
    "Float a copper coin with a hole in flowing water",
    "Clean your teeth with alum; respect your sisters and daughters",
  ],
  Jupiter: [
    "Apply a saffron or turmeric tilak on the forehead",
    "Serve teachers and priests; water a peepal tree",
    "Keep a yellow cloth or turmeric at home",
  ],
  Venus: [
    "Donate curd, ghee or camphor",
    "Respect your spouse and keep your appearance clean",
    "Feed cows with part of your meal",
  ],
  Saturn: [
    "Feed crows and help labourers",
    "Donate mustard oil after seeing your reflection in it on Saturdays",
    "Avoid alcohol, meat and lies",
  ],
  Rahu: [
    "Keep a square piece of solid silver with you",
    "Float barley or coal in flowing water",
    "Keep good relations with your in-laws; avoid wearing blue",
  ],
  Ketu: [
    "Feed dogs, especially black-and-white ones",
    "Donate a blanket to the needy",
    "Worship Ganesha and help your nephews",
  ],
};

// Short Hindi readings follow the same planet and house order as READINGS.
export const HOUSE_HINTS_HI: Record<PlanetName, string[]> = {
  Sun: [
    "स्वाभिमान और प्रशासन का सहयोग",
    "परिवार और अपने प्रयास से धन",
    "साहस और भाई-बहनों का सहयोग",
    "पैतृक संपत्ति और घरेलू तनाव",
    "बुद्धि, प्रतिष्ठा और संतान",
    "सेवा और प्रतिस्पर्धा में बढ़त, घर में मतभेद",
    "साझेदारी और दांपत्य में तनाव",
    "क्रोध और अचानक बदलाव",
    "धर्म, पिता और गुरु का सहयोग",
    "प्रशासन में पद और अधिकार",
    "प्रभावशाली लोगों से लाभ",
    "खर्च, विश्राम और सरकारी कामों पर ध्यान",
  ],
  Moon: [
    "शांत स्वभाव और माता का सहयोग",
    "स्थिर आय, मधुर वाणी और पारिवारिक सुख",
    "कल्पनाशक्ति और भाई-बहनों का सहयोग",
    "घर, संपत्ति और मातृसुख",
    "शिक्षा, संतान और संवेदनशीलता",
    "सेवा भाव के साथ चिंता",
    "दांपत्य में भावनात्मक लगाव",
    "मानसिक उलझन और विरासत से जुड़े प्रश्न",
    "यात्रा और बड़ों का आशीर्वाद",
    "लोकप्रियता और काम में उतार-चढ़ाव",
    "जनसंपर्क और मित्रों से लाभ",
    "बेचैनी के साथ अध्यात्म और उदारता",
  ],
  Mars: [
    "साहस, ऊर्जा और नेतृत्व",
    "संपत्ति से आय और वाणी में संयम की आवश्यकता",
    "परिश्रम और भाई-बहनों का सहयोग",
    "घर और संपत्ति से जुड़े विवाद",
    "प्रतिस्पर्धा और संतान पर ध्यान",
    "खेल, सेवा और प्रतिस्पर्धा में बढ़त",
    "साझेदारी में उत्साह और मतभेद",
    "अचानक बदलाव और परिवार में तनाव",
    "साहस और भाई-बहनों से सहयोग",
    "तकनीकी कार्य, संपत्ति और अधिकार",
    "संपत्ति से लाभ और निर्भीकता",
    "जमीन से जुड़े खर्च और क्रोध पर संयम",
  ],
  Mercury: [
    "वाक्पटुता और चंचलता",
    "व्यापार, लेखन और वाणी से आय",
    "संवाद में कुशलता, शब्दों में सावधानी",
    "शिक्षा, व्यापार और संपत्ति",
    "अध्ययन और व्यापार में योग्यता",
    "लेखा, कानून और व्यापार में दक्षता",
    "समझदार साथी और व्यावसायिक सूझबूझ",
    "बातचीत और दस्तावेज़ों में सावधानी",
    "धार्मिक अध्ययन और व्यवहार में ईमानदारी",
    "व्यापार, मीडिया और लेखा कार्य",
    "मित्रों से लाभ, भरोसे में विवेक",
    "सलाह की जाँच और मन की शांति पर ध्यान",
  ],
  Jupiter: [
    "विवेक, प्रतिष्ठा और शिक्षण",
    "धन, परिवार और मान-सम्मान",
    "विद्या और साहस, अति आत्मविश्वास से सावधानी",
    "संपत्ति, वाहन और घरेलू सुख",
    "संतान और गहन अध्ययन",
    "सेवा और देखभाल",
    "विवेकशील साथी और विवाह में विलंब",
    "विरासत और आध्यात्मिक शोध",
    "धर्म और समृद्धि",
    "काम में रुकावट और विनम्रता की आवश्यकता",
    "बड़ों और परोपकार से लाभ",
    "दान, अध्यात्म और खर्च",
  ],
  Venus: [
    "कला, आकर्षण और सुख-सुविधाएँ",
    "कला या परिवार से आय और मधुर वाणी",
    "मेलजोल और खर्च पर ध्यान",
    "वाहन सुख के साथ घरेलू मतभेद",
    "रचनात्मकता और प्रेम",
    "दांपत्य में तनाव",
    "स्नेही साथी और व्यापार में सहयोग",
    "साथी से अप्रत्याशित लाभ",
    "विवाह और धार्मिक यात्रा",
    "कला और सौंदर्य से जुड़ा व्यवसाय",
    "कला और सामाजिक संबंधों से लाभ",
    "सुख-सुविधा और उदारता",
  ],
  Saturn: [
    "शुरुआती संघर्ष और धैर्य",
    "धीरे-धीरे धन संचय",
    "परिश्रम और आगे चलकर संपत्ति",
    "माता और घरेलू शांति पर ध्यान",
    "संतान के विषय में धैर्य",
    "सेवा और निरंतर परिश्रम से बढ़त",
    "परिपक्व साथी, व्यापार और कानून",
    "विरासत और सहनशक्ति",
    "परिश्रम से प्रगति",
    "अनुशासन से करियर में प्रगति",
    "स्थिर लाभ",
    "खर्च और एकांत के साथ आध्यात्मिक रुचि",
  ],
  Rahu: [
    "महत्त्वाकांक्षा और उतार-चढ़ाव",
    "आय और परिवार में अस्थिरता",
    "साहस और प्रतिस्पर्धा में बढ़त",
    "घरेलू बेचैनी और संपत्ति के नए अवसर",
    "बुद्धि और संतान की चिंता",
    "विवाद और प्रतिस्पर्धा में बढ़त",
    "साझेदारी में पारदर्शिता की आवश्यकता",
    "अप्रत्याशित कठिनाइयों में सावधानी",
    "आस्था और पिता से जुड़े मतभेद",
    "साहस से करियर में बदलाव",
    "संगति और जोखिम पर ध्यान",
    "विदेश से संबंध और खर्च",
  ],
  Ketu: [
    "अंतर्ज्ञान और आध्यात्मिक रुचि",
    "आय में उतार-चढ़ाव और वाणी पर ध्यान",
    "भाई-बहनों से दूरी और यात्रा में बाधा",
    "घर की अस्थिरता और माता पर ध्यान",
    "बुद्धि और संतान की चिंता",
    "दिनचर्या और विवादों में सावधानी",
    "साझेदारी में स्वतंत्रता और यात्रा",
    "अनुसंधान और गूढ़ विषयों में रुचि",
    "अध्यात्म और भाग्य",
    "करियर में बदलाव या विराम",
    "तकनीकी या आध्यात्मिक काम से लाभ",
    "आध्यात्मिक विकास और मन की शांति",
  ],
};
const practiceHi: Record<PlanetName, string> = {
  Sun: "प्रातः सूर्य को अर्घ्य और पिता का सम्मान।",
  Moon: "माता की सेवा और पौधों को जल देना।",
  Mars: "भाई-बहनों से मधुर संबंध रखना।",
  Mercury: "गाय को हरा चारा देना।",
  Jupiter: "गुरुजनों की सेवा और पीपल को जल देना।",
  Venus: "दही या घी का दान और जीवनसाथी का सम्मान।",
  Saturn: "श्रमिकों की सहायता और अन्नदान।",
  Rahu: "ससुराल से मधुर संबंध रखना।",
  Ketu: "गणेश की उपासना और ज़रूरतमंद को कंबल देना।",
};
const rinHi = [
  ["पितृ ऋण", "कुल परंपरा और बुज़ुर्गों का सम्मान", "परिवार की सहमति से दान"],
  [
    "मातृ ऋण",
    "माता और देखभाल करने वालों के प्रति आभार",
    "परिवार में मिलकर सेवा",
  ],
  ["स्त्री ऋण", "परिवार में महिलाओं का सम्मान", "पशुओं के लिए चारे का दान"],
  ["संबंधी ऋण", "मित्रों और परिवार के प्रति ईमानदारी", "ज़रूरतमंदों की सहायता"],
  ["बहन-बेटी ऋण", "बहनों और बेटियों का सम्मान", "परिवार का साझा सहयोग"],
  ["ज़ुल्म ऋण", "असहाय लोगों से करुणापूर्ण व्यवहार", "श्रमिकों को भोजन"],
  [
    "अजन्मा ऋण",
    "गर्भवती महिलाओं की देखभाल",
    "परिवार की भागीदारी से नारियल अर्पण",
  ],
  [
    "कुदरती ऋण",
    "जीवों और प्रकृति की देखभाल",
    "पशुओं को भोजन और ज़रूरतमंदों की सहायता",
  ],
];
export function lalKitab(
  chart: KundaliChart,
  locale: Locale = "en",
): LalKitabReading {
  const hi = locale === "hi";
  const H = new Map(chart.planets.map((p) => [p.planet, p.house]));
  const planets: LalKitabPlanet[] = chart.planets.map((p) => {
    const h = p.house;
    const status: string[] = [];
    if (PAKKA_GHAR[p.planet].includes(h))
      status.push("In its permanent house (pakka ghar)");
    if (EXALTED[p.planet].includes(h))
      status.push("Exalted (uchcha) by Lal Kitab");
    if (DEBILITATED[p.planet].includes(h))
      status.push("Debilitated (neecha) by Lal Kitab");
    const [verdict, reading] = READINGS[p.planet][h - 1];
    return {
      planet: p.planet,
      house: h,
      status: hi
        ? status.map((v) =>
            v.startsWith("In")
              ? "पक्का घर"
              : v.startsWith("Exalted")
                ? "लाल किताब के अनुसार उच्च"
                : "लाल किताब के अनुसार नीच",
          )
        : status,
      verdict,
      reading: hi
        ? "लाल किताब की परंपरा में इस स्थिति के मुख्य विषय हैं — " +
          HOUSE_HINTS_HI[p.planet][h - 1] +
          "।"
        : reading,
      remedies:
        verdict === "Good" ? [] : hi ? [practiceHi[p.planet]] : UPAY[p.planet],
    };
  });

  const inAny = (pl: PlanetName[], houses: number[]) =>
    pl.filter((x) => houses.includes(H.get(x)!));
  const rins: Rin[] = [];
  let ruleIndex = 0;
  const push = (
    name: string,
    hit: PlanetName[],
    houses: number[],
    cause: string,
    remedy: string,
  ) => {
    const row = rinHi[ruleIndex++];
    if (hi && hit.length) {
      rins.push({
        name: row[0],
        cause:
          "इस पारंपरिक संकेत का विषय है " +
          row[1] +
          "। इससे किसी घटना या दोष की पुष्टि नहीं होती।",
        remedy: row[2],
        signs: hit.map((p) => term("hi", p) + " · भाव " + H.get(p)).join(", "),
      });
      return;
    }
    if (hit.length)
      rins.push({
        name,
        cause,
        signs: `${hit.join(" and ")} in the ${houses
          .filter((h) => hit.some((x) => H.get(x) === h))
          .map(ord)
          .join(" or ")} house`,
        remedy,
      });
  };
  push(
    "Pitra Rin (ancestral debt)",
    inAny(["Venus", "Mercury", "Rahu"], [2, 5, 9, 12]),
    [2, 5, 9, 12],
    "Disrespect of family deities, elders or the family priest in past generations.",
    "Collect an equal amount of money from every family member and donate it for a good cause on one day; water a peepal tree.",
  );
  push(
    "Matri Rin (debt to the mother)",
    inAny(["Ketu"], [4]),
    [4],
    "Neglect of a mother or mother-figure in the family line.",
    "Collect equal silver from all family members and float it in flowing water on one day.",
  );
  push(
    "Stri Rin (debt to women)",
    inAny(["Sun", "Rahu", "Ketu"], [2, 7]),
    [2, 7],
    "Mistreatment of a wife or women in the family line.",
    "Feed 100 cows in one day with money contributed by all family members.",
  );
  push(
    "Bhai-Bandhu Rin (debt to relatives)",
    inAny(["Mercury", "Ketu"], [1, 8]),
    [1, 8],
    "Deceiving or harming relatives or friends.",
    "Collect money from all relatives and spend it on medicines or help for the needy.",
  );
  push(
    "Behen-Beti Rin (debt to sisters and daughters)",
    inAny(["Moon"], [3, 6]),
    [3, 6],
    "Mistreatment of a sister or daughter.",
    "Buy yellow cowries with family contributions, burn them and float the ash in flowing water.",
  );
  push(
    "Zulm Rin (debt of cruelty)",
    inAny(["Sun", "Moon", "Mars"], [10, 11]),
    [10, 11],
    "Cruelty or cheating towards the helpless.",
    "Feed 100 labourers in one day with money from all family members.",
  );
  push(
    "Ajanma Rin (debt to the unborn)",
    inAny(["Sun", "Venus", "Mars"], [12]),
    [12],
    "Harm to an unborn child or a pregnant woman in the family line.",
    "Collect one coconut from each family member and float them all in flowing water on one day.",
  );
  push(
    "Kudrati Rin (divine debt)",
    inAny(["Mars", "Moon"], [6]),
    [6],
    "Harm to animals or disregard for nature.",
    "Feed dogs and help widows; the whole family should contribute.",
  );

  return {
    planets,
    rins,
    rules: hi
      ? [
          "लाल किताब की कुछ परंपराओं में दिन में एक उपाय 40 या 43 दिनों तक करने का उल्लेख है।",
          "उपाय स्वैच्छिक हैं। इनके प्रभाव की गारंटी नहीं है।",
          "सदाचार और परिवार के सहयोग पर विशेष ज़ोर दिया जाता है।",
        ]
      : [
          "Lal Kitab remedies are done for 40 or 43 consecutive days, one remedy at a time, and only during daylight.",
          "Remedies should be done by you or a blood relative; someone else's remedy doesn't work for you.",
          "Keep good conduct — Lal Kitab holds that behaviour strengthens or spoils every planet.",
          "For a karmic debt (rin), the whole family contributes equally; the remedy is done together.",
        ],
  };
}

function ord(n: number) {
  return `${n}${n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th"}`;
}
