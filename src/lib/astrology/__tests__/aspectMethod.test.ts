import { describe, expect, it } from "vitest";
import { aspectDistances } from "../aspectMethod";
import { rashiDrishti } from "../charaDasha";

describe("chart aspect methods",()=>{
  it("respects planetary exceptions and the default node convention",()=>{
    expect(aspectDistances("Mars",0)).toEqual([4,7,8]);
    expect(aspectDistances("Saturn",11)).toEqual([3,7,10]);
    expect(aspectDistances("Jupiter",1)).toEqual([5,7,9]);
    expect(aspectDistances("Rahu",8)).toEqual([7]);
  });
  it("uses the source sign, independent of the planet and ascendant",()=>{
    for(let sign=0;sign<12;sign++){
      for(let asc=0;asc<12;asc++){
        const house=(sign-asc+12)%12+1;
        const offsets=aspectDistances("Mars",sign,"jaimini");
        expect(offsets).toEqual(aspectDistances("Sun",sign,"jaimini"));
        expect(offsets.map(n=>(asc+house+n-2)%12)).toEqual(rashiDrishti(sign));
      }
    }
  });
});
