import {it,expect} from "vitest";
import {calculateKundali} from "../kundali";
import {yearFacts,yearReading,requestedYear,broadYearQuestion} from "../yearQuestion";
const chart=calculateKundali({name:"Demo",place:"Jaipur",date:"1995-07-23",time:"04:00:00",latitude:26.9124,longitude:75.7873,timezone:"Asia/Kolkata"});
it("resolves the question year instead of the analysis year",()=>{
 const question="How will my year 2027 be according to transits?";
 expect(requestedYear(question,2026)).toBe(2027);
 expect(requestedYear("next year",2027)).toBe(2028);
 expect(broadYearQuestion(question)).toBe(true);
 expect(broadYearQuestion("How about my career in 2027?")).toBe(false);
});
it("keeps the 2027 Lahiri transit windows distinct from Vimshottari periods",()=>{
 const facts=yearFacts(chart,2027,"Venus");
 expect(facts.transits.filter(p=>p.body==="Jupiter").map(p=>[p.from,p.sign])).toEqual([
   ["2027-01-01","Leo"],["2027-01-25","Cancer"],["2027-06-26","Leo"],["2027-11-26","Virgo"]]);
 expect(facts.transits.filter(p=>p.body==="Saturn").map(p=>p.from)).toEqual(["2027-01-01","2027-06-03","2027-10-20"]);
 expect(facts.transits.filter(p=>p.body==="Rahu").map(p=>p.sign)).toEqual(["Capricorn"]);
 expect(facts.transits.filter(p=>p.body==="Venus"&&p.sign==="Libra").map(p=>p.from)).toEqual(["2027-01-01","2027-10-03"]);
 expect(facts.dashas.map(d=>[d.from,d.mahadasha,d.antardasha])).toEqual([["2027-01-01","Rahu","Mars"],["2027-06-14","Jupiter","Jupiter"]]);
 const result=yearReading(chart,2027);
 expect(result.answer).toContain("1 Jan to 3 Jun");
 expect(result.answer).toContain("14 Jun");
});
