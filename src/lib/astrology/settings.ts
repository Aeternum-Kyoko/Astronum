import { z } from "zod";
import { AYANAMSAS } from "./ayanamsa";

export const ASTROLOGY_SYSTEMS = ["parashari", "jaimini", "kp", "lal-kitab", "yogini"] as const;

export const astrologySettingsSchema = z.object({
  ayanamsa: z.enum(AYANAMSAS).default("lahiri"),
  style: z.enum(["north","south"]).optional(),
  houses: z.enum(["whole","sripati"]).optional(),
  systems: z.array(z.enum(ASTROLOGY_SYSTEMS)).max(ASTROLOGY_SYSTEMS.length)
    .transform((systems) => ASTROLOGY_SYSTEMS.filter((system) => systems.includes(system))).default(["parashari"]),
}).strict();

export function readAstrologySettings(value: string | null) {
  return astrologySettingsSchema.parse(value === null ? {} : JSON.parse(value));
}

export const CALCULATION_CONVENTIONS = {
  version: "astronum-1",
  ephemeris: "Astronomy Engine",
  zodiac: "sidereal",
  precession: "IAU 2006 longitude polynomial",
  lunarNodes: "mean",
  natalHouses: "whole sign",
  bhavaChalit: "Sripati",
  kp: "Existing KP model with its own offset (Lahiri minus 0.1 degrees) and Placidus cusps",
} as const;
