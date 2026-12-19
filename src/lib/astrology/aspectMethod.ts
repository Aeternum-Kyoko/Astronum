import { getAspectedHouses } from "./aspects";
import { rashiDrishti } from "./charaDasha";
import type { PlanetName } from "./constants";

export type AspectMethod = "parashari" | "jaimini";

/** Inclusive offsets from the source sign, so the same rule works with any ascendant. */
export function aspectDistances(planet:PlanetName, signIndex:number, method:AspectMethod="parashari"):number[] {
  return method==="jaimini"
    ? rashiDrishti(signIndex).map(target=>(target-signIndex+12)%12+1)
    : getAspectedHouses(planet);
}
