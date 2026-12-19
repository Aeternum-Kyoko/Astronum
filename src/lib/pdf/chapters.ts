export const chapters = [
  "birth",
  "overview",
  "houses",
  "career",
  "timeline",
  "sectors",
  "systems",
  "dashas",
  "guidance",
] as const;
export type Chapter = (typeof chapters)[number];
export const titles: Record<Chapter, string> = {
  birth: "Birth chart & positions",
  overview: "Life overview",
  houses: "Twelve houses",
  career: "Career & rulers",
  timeline: "Timeline & milestones",
  sectors: "Life sectors",
  systems: "Yogini, Chara & KP",
  dashas: "Vimshottari & planets",
  guidance: "Yogas, remedies & transits",
};
export type ReportOptions = {
  sections?: Chapter[];
  style?: "north" | "south";
  houses?: "whole" | "sripati";
};
