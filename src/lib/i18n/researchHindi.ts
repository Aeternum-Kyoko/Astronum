import { hindiTerm } from "./monthlyHindi";
import { RESEARCH_HI as copy } from "./research.hi";
export function researchHindi(value: string): string {
  if (/^\d+ raw bindus$/.test(value)) return value.split(" ")[0] + " मूल बिंदु";
  if (Object.hasOwn(copy, value)) return copy[value];
  if (value.startsWith("Below its required Shadbala"))
    return (
      "आवश्यक षड्बल से कम · " + value.match(/[0-9.]+/g)?.join(" / ") + " रूप"
    );
  if (value.startsWith("Debilitated in "))
    return hindiTerm(value.slice(15)) + " में नीच";
  if (value.startsWith("Deity correspondence: "))
    return "आराध्य · " + researchHindi(value.slice(22));
  if (/^\d+ Mukhi$/.test(value)) return value.split(" ")[0] + " मुखी";
  if (/^\d+ support factors?$/.test(value))
    return value.split(" ")[0] + " कारण";
  if (/^±\d+ minutes$/.test(value)) return value.split(" ")[0] + " मिनट";
  if (/^House \d+$/.test(value)) return value.replace("House", "भाव");
  if (/^([A-Za-z]+, )+[A-Za-z]+$/.test(value))
    return value.split(", ").map(hindiTerm).join(", ");
  if (value.includes(" · "))
    return value.split(" · ").map(researchHindi).join(" · ");
  if (/^house \d+$/.test(value)) return value.replace("house", "भाव");
  if (/^\d+ years?$/.test(value)) return value.split(" ")[0] + " वर्ष";
  return /^[a-zA-Z]+$/.test(value) ? hindiTerm(value) : value;
}
