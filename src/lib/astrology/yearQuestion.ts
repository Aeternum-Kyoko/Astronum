import { DateTime } from "luxon";
import type { KundaliChart } from "./types";
import { SIGNS } from "./constants";
import { signPeriods } from "./transits";
import type { TransitBody } from "./ephemeris";

export function requestedYear(question:string, baseYear:number){
  const years=[...new Set(question.match(/\b(?:19|20|21)\d{2}\b/g)??[])];
  if(years.length===1)return Number(years[0]);
  if(years.length>1)return null;
  if(/\bnext year\b/i.test(question))return baseYear+1;
  if(/\blast year\b/i.test(question))return baseYear-1;
  return /\bthis year\b/i.test(question)?baseYear:null;
}

export function broadYearQuestion(question:string){
  return /\b(how|hows|year|overview|outlook|forecast|overall|expect|annual|predictions?)\b/i.test(question)
    && !/\b(born|birth|birthday|date|when|day|month|compare|kundli|chart|job|career|work|business|marriage|money|finance|financial|love|health|education|studies|relationship|travel|exam|dasha|mahadasha|antardasha|saturn|jupiter|rahu|ketu|venus|mars|mercury|sun|moon|jan(?:uary)?|feb(?:ruary)?|march|april|may|june|july|august|sept?(?:ember)?|october|november|december)\b/i.test(question)
    && !/[\u0900-\u097f]/.test(question);
}

const topics=[
  "your own direction","pay and family responsibilities","communication and practical skills",
  "home and family life","creative projects","daily work and routines","partnerships",
  "shared obligations","study and mentorship","career and responsibility","professional networks","rest and private work"
];
const actions=[
  "Pick one goal you would still want even if nobody else knew about it.",
  "Before accepting more work, ask what the pay and expectations will be.",
  "Put a skill to use in a small project you can show someone.",
  "Make room in your schedule for a commitment at home.",
  "Give one creative idea a deadline and make a first version.",
  "Fix one recurring problem in your weekly routine.",
  "Agree on what each person will do before making a commitment.",
  "Check what you and the other person have each agreed to cover.",
  "Find someone who can give you specific feedback on what you’re learning.",
  "If you’re offered a bigger role, ask what you’ll own and how your work will be judged.",
  "Follow up with a person whose work you respect and suggest a concrete collaboration.",
  "Leave a little time each week for work that needs quiet concentration."
];

export function yearFacts(chart:KundaliChart,year:number,question=""){
  const zone=chart.input.timezone;
  const from=DateTime.fromObject({year,month:1,day:1},{zone});
  const to=from.plus({years:1});
  const local=(d:Date)=>DateTime.fromJSDate(d,{zone}).toISODate()!;
  const bodies:TransitBody[]=["Jupiter","Saturn","Rahu","Ketu"];
  for(const b of ["Venus","Mars","Mercury","Sun","Moon"] as const){
    if(new RegExp("\\b"+b+"\\b","i").test(question))bodies.push(b);
  }
  const transits=bodies.flatMap(body=>signPeriods(body,from.toJSDate(),to.toJSDate(),chart.ayanamsaId)
    .filter(p=>p.start<p.end).map(p=>({body,from:local(p.start),sign:SIGNS[p.signIndex],
      house:(p.signIndex-chart.ascendant.signIndex+12)%12+1})));
  const dashas=chart.dashas.flatMap(maha=>(maha.subPeriods??[])
    .filter(sub=>+sub.start<to.toMillis()&&+sub.end>from.toMillis())
    .map(sub=>({mahadasha:maha.lord,antardasha:sub.lord,from:local(new Date(Math.max(+sub.start,from.toMillis())))})));
  return {year,zone,ascendant:chart.ascendant.sign,transits,dashas};
}

export function yearReading(chart:KundaliChart,year:number){
  const facts=yearFacts(chart,year);
  const date=(iso:string)=>DateTime.fromISO(iso).setLocale("en").toFormat("d MMM");
  const saturn=facts.transits.filter(p=>p.body==="Saturn");
  const jupiter=facts.transits.filter(p=>p.body==="Jupiter");
  const natalJupiter=chart.planets.find(p=>p.planet==="Jupiter")!;
  const focus=saturn.find(p=>p.house===10)??saturn[1]??saturn[0];
  const after=saturn[saturn.indexOf(focus)+1];
  const window=after?date(focus.from)+" to "+date(after.from):date(focus.from)+" to year-end";
  const lines=[
    "I’d pay closest attention to "+topics[focus.house-1]+" from "+window+". "+actions[focus.house-1],
    "Why then? With "+facts.ascendant+" rising, "+focus.sign+" is your "+ordinal(focus.house)+" house. Saturn moves through it during that stretch."+
      (after?" Around "+date(after.from)+", it moves into "+after.sign+", bringing "+topics[after.house-1]+" back into focus.":"")
  ];
  const change=jupiter.slice(1).find(p=>p.sign===natalJupiter.sign)??jupiter[1];
  const early=jupiter[1];
  if(early&&early!==change)lines.push("Earlier in the year, around "+date(early.from)+", Jupiter moves into "+early.sign+", your "+ordinal(early.house)+" house. "+actions[early.house-1]);
  if(change)lines.push("Around "+date(change.from)+", Jupiter moves into "+change.sign+
    (change.sign===natalJupiter.sign?", the sign it occupied at your birth":"")+". That puts "+topics[change.house-1]+" in the picture. "+actions[change.house-1]);
  if(facts.dashas.length>1){
    const d=facts.dashas[1];
    const placement=chart.planets.find(p=>p.planet===d.antardasha)!;
    lines.push("A separate change comes on "+date(d.from)+". Your "+d.antardasha+" subperiod begins under "+d.mahadasha+". Your natal "+d.antardasha+" is in the "+ordinal(placement.house)+" house, associated with "+topics[placement.house-1]+".");
  }
  const last=jupiter[jupiter.length-1];
  if(last!==change&&last!==early&&last!==jupiter[0]&&last.from>change.from){
    lines.push("From "+date(last.from)+", Jupiter in "+last.sign+" shifts the emphasis to "+topics[last.house-1]+". "+actions[last.house-1]);
  }
  const evidence=["Transits from your "+facts.ascendant+" ascendant · "+facts.zone,
    ...["Jupiter","Saturn","Rahu","Ketu"].map(body=>body+"   "+facts.transits.filter(p=>p.body===body)
      .map(p=>date(p.from)+" "+p.sign+" (H"+p.house+")").join(" → ")),
    "Vimshottari periods · Mahadasha / Antardasha",
    ...facts.dashas.map(d=>date(d.from)+"   "+d.mahadasha+" / "+d.antardasha),
    "1 Jan shows the opening position. Sign-change dates are approximate."];
  return {year,answer:lines.join("\n\n"),evidence};
}

function ordinal(n:number){return n+({1:"st",2:"nd",3:"rd"}[n]??"th");}
