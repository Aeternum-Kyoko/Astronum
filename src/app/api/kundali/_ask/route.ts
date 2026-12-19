import { requestedYear, yearFacts, yearReading, broadYearQuestion } from "@/lib/astrology/yearQuestion";
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { DateTime } from "luxon";
import { z } from "zod";
import { birthInputSchema } from "@/lib/birthSchema";
import { calculateKundali } from "@/lib/astrology/kundali";
import { periodsAt } from "@/lib/astrology/dashaTree";
import { currentTransits } from "@/lib/astrology/transits";
import { inspectChart } from "@/lib/astrology/chartInspection";
import { VARGA_KEYS } from "@/lib/astrology/constants";
import { computeBirthPanchang } from "@/lib/astrology/birthDetails";

export const runtime="nodejs";
const query=z.object({
  input:birthInputSchema, question:z.string().trim().min(1).max(1200),
  date:z.string().max(10),time:z.string().max(8),
  method:z.enum(["parashari","jaimini"]),
  division:z.enum(VARGA_KEYS),
  history:z.array(z.object({question:z.string().max(1200),answer:z.string().max(1500)})).max(2)
});
let busy=false;

export async function POST(request:Request){
  const host=request.headers.get("host")??"";
  const home=process.env.ASTRONUM_HOME;
  if(!home||!/^127\.0\.0\.1:\d+$/.test(host)||request.headers.get("origin")!=="http://"+host)
    return Response.json({error:"Open Astronum on this computer to use local AI."},{status:403});
  if(!existsSync(join(home,"model.gguf"))||!existsSync(join(home,"ask.mjs")))
    return Response.json({error:"Local model unavailable. Run the desktop setup."},{status:503});
  if(busy)return Response.json({error:"Another question is running. Try again shortly."},{status:429});
  const result=query.safeParse(await request.json().catch(()=>null));
  if(!result.success)return Response.json({error:"Invalid question or birth details."},{status:400});
  const {input,question,date,time,method,division,history}=result.data;
  const instant=DateTime.fromISO(date+"T"+time,{zone:input.timezone});
  if(!instant.isValid)return Response.json({error:"Invalid reading time."},{status:400});
  busy=true;
  try{
    const at=instant.toJSDate();
    const chart=calculateKundali(input,"en",{at});
    const explicitYear=requestedYear(question,instant.year);
    const followUp=/^(and |what about |how about |what happens |tell me more|then |why |what if )/i.test(question);
    const year=explicitYear??(followUp&&!/\b(today|now|current|currently)\b/i.test(question)?
      requestedYear(history.at(-1)?.question??"",instant.year):null);
    if(year&&explicitYear&&broadYearQuestion(question)){
      return Response.json(yearReading(chart,year),{headers:{"Cache-Control":"no-store"}});
    }
    const moon=chart.planets.find(p=>p.planet==="Moon")!;
    const sun=chart.planets.find(p=>p.planet==="Sun")!;
    const facts={
      analysisDate:year?undefined:instant.toISO(),requestedCalendarYear:year?yearFacts(chart,year,question):undefined,zone:input.timezone,aspectMethod:method,
      birth:input.date+" "+input.time,ascendant:chart.ascendant.sign,
      panchang:computeBirthPanchang(sun.siderealLongitude,moon.siderealLongitude),
      D1:chart.planets.map(p=>({planet:p.planet,sign:p.sign,house:p.house,degree:+p.degreeInSign.toFixed(3),
        nakshatra:p.nakshatra,pada:p.pada,retrograde:p.retrograde,dignity:p.dignity,
        aspectsHouses:inspectChart(chart,"D1",{kind:"planet",planet:p.planet},at,method).outgoing})),
      divisions:Object.fromEntries(VARGA_KEYS.filter(key=>key!=="D1"&&
        (key===division||key==="D9"||key==="D10"||new RegExp("\\b"+key+"\\b","i").test(question)))
        .slice(0,5).map(key=>[key,{lagna:chart.divisionalCharts[key].ascendant.sign,
          planets:chart.divisionalCharts[key].planets.map(p=>[p.planet,p.sign,p.house])}])),
      vimshottariPeriodsNotTransits:year?undefined:periodsAt(chart.dashas,at).map((p,i)=>({level:["Maha","Antar","Pratyantar","Sookshma","Prana"][i],lord:p.lord,start:p.start,end:p.end})),
      mahadashas:year?undefined:chart.dashas.map(p=>({lord:p.lord,start:p.start,end:p.end})),
      yogas:chart.yogas.filter(y=>y.present).map(y=>y.name),
      doshas:chart.doshas.filter(d=>d.present&&!d.cancelled).map(d=>d.name),
      strengthRupas:chart.shadbala.map(p=>[p.planet,p.rupas,p.requiredRupas]),
      transitSnapshotAtAnalysisDate:year?undefined:currentTransits(moon.signIndex,chart.ascendant.signIndex,at).map(p=>({planet:p.planet,sign:p.sign,houseFromLagna:p.houseFromLagna}))
    };
    const answer=await new Promise<string>((resolve,reject)=>{
      const worker=spawn(process.execPath,[join(home,"ask.mjs")],{
        cwd:home,windowsHide:true,timeout:150000,signal:request.signal,stdio:["pipe","pipe","ignore"]
      });
      let output="";
      worker.stdout.setEncoding("utf8").on("data",chunk=>{output+=chunk;});
      worker.on("error",reject);
      worker.stdin.on("error",reject);
      worker.on("close",code=>{
        try{
          if(code!==0)throw new Error();
          resolve(JSON.parse(output).answer);
        }catch{reject(new Error("Local model failed"));}
      });
      worker.stdin.end(JSON.stringify({facts,question,history}));
    });
    if(!answer?.trim())throw new Error("Empty answer");
    return Response.json({answer:answer.replaceAll("**","").replace(/^#{1,6}\s+/gm,""),year},{headers:{"Cache-Control":"no-store"}});
  }catch{
    return Response.json({error:"Local AI could not finish. Close other GPU-heavy apps or try a shorter question."},{status:503});
  }finally{busy=false;}
}
