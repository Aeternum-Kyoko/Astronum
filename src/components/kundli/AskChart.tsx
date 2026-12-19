"use client";
import { useRef, useState } from "react";
import type { KundaliChart } from "@/lib/astrology/types";
import { useAnalysis } from "./AnalysisContext";
import { useLocale } from "@/lib/i18n/LocaleContext";

type Turn={question:string;answer:string;year?:number;evidence?:string[]};
export default function AskChart({chart}:{chart:KundaliChart}){
 const a=useAnalysis()!;
 const hi=useLocale()==="hi";
 const dialog=useRef<HTMLDialogElement>(null);
 const abort=useRef<AbortController|null>(null);
 const [draft,setDraft]=useState("");
 const [turns,setTurns]=useState<Turn[]>([]);
 const [waiting,setWaiting]=useState(false);
 const [error,setError]=useState("");
 const title=hi?"कुंडली से पूछें":"Ask my Kundli";
 async function ask(){
   const question=draft.trim();
   if(!question||waiting)return;
   setError("");setWaiting(true);
   const controller=new AbortController();
   abort.current=controller;
   try{
     const response=await fetch("/api/kundali/ask",{method:"POST",headers:{"Content-Type":"application/json"},
       signal:controller.signal,body:JSON.stringify({question,input:chart.input,date:a.date,time:a.time,method:a.aspectMethod,
       division:a.primary==="D1"&&a.secondary!=="transit"?a.secondary:a.primary,
       history:turns.slice(-2).map(t=>({question:t.question,answer:t.answer.slice(0,1500)}))})});
     const data=await response.json();
     if(!response.ok){setError(data.error);return;}
     setTurns(prev=>[...prev,{question,answer:data.answer,year:data.year,evidence:data.evidence}]);setDraft("");
     requestAnimationFrame(()=>dialog.current?.querySelector("article:last-of-type")?.scrollIntoView({block:"start"}));
   }catch{if(!controller.signal.aborted)setError("Unable to reach local AI.");}
   finally{setWaiting(false);}
 }
 return <>
   <button type="button" className="ask-launch" aria-haspopup="dialog" onClick={()=>dialog.current?.showModal()}>✧ {title} <small>Local AI</small></button>
   <dialog className="ask-chart" ref={dialog} aria-label={title} onClose={()=>abort.current?.abort()}>
    <header><div><h2>{title}</h2><small>{a.date} · {a.time.slice(0,5)} · {a.zone} · {a.aspectMethod}</small></div>
      <button type="button" onClick={()=>dialog.current?.close()} aria-label="Close">×</button></header>
    <section aria-live="polite">
      {!turns.length&&<><p>{hi?"अपने ग्रह, दशा और गोचर के बारे में पूछें।":"Ask about placements, timing or transits for this chart."}</p>
      {["How does "+(Number(a.date.slice(0,4))+1)+" look for me?","Explain my ascendant and Moon sign","Which dasha is active on the selected date?","How does D10 compare with my birth chart?"].map(s=><button key={s} type="button" disabled={waiting} onClick={()=>setDraft(s)}>{s}</button>)}</>}
      {turns.map((t,i)=><article key={i}><strong>{t.question}</strong>{t.evidence&&<h3>{t.year} · Your year in Jyotish</h3>}
        <p>{t.answer}</p>
        {t.evidence&&<details><summary>See the calculated dates</summary>
          {t.evidence.map(line=><p key={line}>{line}</p>)}
        </details>}
        {t.evidence&&<small>Traditional interpretation. The dates describe planetary movements and periods, not guaranteed events.</small>}
      </article>)}
      {waiting&&<p role="status">Reading your chart locally…</p>}
      {error&&<p role="alert">{error}</p>}
    </section>
    <form onSubmit={event=>{event.preventDefault();void ask()}}>
      <textarea autoFocus maxLength={1200} rows={3} aria-label={title} placeholder={hi?"अपना प्रश्न लिखें":"Ask a question…"} value={draft} disabled={waiting} onChange={e=>setDraft(e.target.value)}/>
      <div><small>Qwen3 4B · Local only · AI can make mistakes.</small>
        <button type="button" disabled={waiting} onClick={()=>{setTurns([]);setError("");setDraft("")}}>Clear</button>
        {waiting?<button type="button" onClick={()=>abort.current?.abort()}>Stop</button>:<button disabled={!draft.trim()} type="submit">{hi?"पूछें":"Ask"}</button>}
      </div>
    </form>
   </dialog>
 </>;
}
