"use client";
import {useDeviceStore} from "@/lib/useDeviceStore"
import {nakshatraLord} from "@/lib/astrology/dasha";
import { useRef, useState } from "react";
import { DateTime } from "luxon";
import type { KundaliChart } from "@/lib/astrology/types";
import { VARGA_KEYS, type VargaKey, type PlanetName, SIGN_LORDS } from "@/lib/astrology/constants";
import { aspectDistances } from "@/lib/astrology/aspectMethod";
import ComparisonPicker from "./ComparisonPicker";
import DashaDesk from "./DashaDesk";
import { computeBirthPanchang, computeAvakahada } from "@/lib/astrology/birthDetails";
import { moolank, bhagyank } from "@/lib/numerology";
import { kundliSectionStats } from "@/lib/kundliSectionStats";
import { chartRelationships, inspectChart, type InspectionPick } from "@/lib/astrology/chartInspection";
import { vargaInfo } from "@/lib/astrology/content";
import { skyDegreeText } from "@/lib/skyDial";
import { useLocale } from "@/lib/i18n/LocaleContext";
import { term } from "@/lib/i18n/terms";
import KundliChart, {type ChartOrigin} from "../KundliChart";
import ChartSelectionReading from "./ChartSelectionReading";
import { useAnalysis } from "./AnalysisContext";
import { TransitClock, PositionLedger } from "./Observatory";
import ChartRail from "./ChartRail";
import { ChartStyleButtons } from "./ChartPicker";

export function StudioIdentity({chart}:{chart:KundaliChart}) {
 const locale=useLocale(),hi=locale==="hi",moon=chart.planets.find(p=>p.planet==="Moon")!,sun=chart.planets.find(p=>p.planet==="Sun")!;
 const record=useRef<HTMLDialogElement>(null)
 const title=hi?"जन्म विवरण और पंचांग":"Birth details & Panchang"
 const facts=[[hi?"लग्न":"Ascendant",term(locale,chart.ascendant.sign)],[hi?"चंद्र":"Moon",term(locale,moon.sign)],[hi?"निरयन सूर्य":"Sidereal Sun",term(locale,sun.sign)],[hi?"नक्षत्र":"Nakshatra",`${term(locale,moon.nakshatra)} · ${term(locale,nakshatraLord(moon.nakshatraIndex))} · ${moon.pada}`],[hi?"मूलांक":"Mulank",String(moolank(chart.input.date))],[hi?"भाग्यांक":"Bhagyank",String(bhagyank(chart.input.date))]];
 return <section className="studio-identity"><div className="studio-person"><div className="studio-monogram" aria-hidden="true">{chart.input.name.trim().slice(0,1).toLocaleUpperCase()}</div><div><span>{hi?"आपकी व्यक्तिगत कुंडली":"Janma Kundli"}</span><h1>{chart.input.name}</h1><p>{chart.input.date} · {chart.input.time} · {chart.input.place}</p></div></div><div className="studio-identity-facts">{facts.slice(0,4).map(([label,value])=><div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>{chart.input.timeAccuracy==="approximate"&&<span className="studio-reliability">{hi?"अनुमानित जन्म समय":"Approximate birth time"}</span>}
 <button className="birth-record-open" type="button" aria-haspopup="dialog" onClick={()=>record.current?.showModal()}>{title}<span aria-hidden="true">↗</span></button>
 <dialog ref={record} className="birth-sheet" aria-label={title} onClick={e=>{if(e.target===e.currentTarget)record.current?.close()}}>
   <div>
    <header><div><small>{title}</small><h2>{chart.input.name}</h2><p>{chart.input.date} · {chart.input.time} {chart.input.timeAccuracy==="approximate"&&(hi?"(अनुमानित)":"(approximate)")} · {chart.input.place}</p></div>
    <button autoFocus type="button" aria-label={hi?"बंद करें":"Close"} onClick={()=>record.current?.close()}>×</button></header>
    <BirthAlmanac chart={chart} expanded/>
   </div>
 </dialog></section>;
}

export function StudioSectionStats({chart,section}:{chart:KundaliChart;section:string}) {
 const a=useAnalysis()!,[open,setOpen]=useState(false);
 const {stats,precision}=kundliSectionStats(chart,section,a.at,a.primary);
 return <div className="studio-section-data"><dl>{stats.map(s=><div key={s.label}><dt>{s.label}</dt><dd>{s.value}</dd></div>)}</dl><button type="button" aria-expanded={open} onClick={()=>setOpen(!open)}>Calculation scope & precision {open?"−":"+"}</button>{open&&<p className="studio-precision-detail">{precision}</p>}</div>;
}

export function StudioStrength({chart,go}:{chart:KundaliChart;go:(s:string)=>void}) {
 const locale=useLocale(),hi=locale==="hi";
 return <section className="studio-strength"><header><div><span>{hi?"ग्रहों का बल":"Planetary capacity"}</span><h2>{hi?"आपका षड्बल":"Your strength profile"}</h2></div><button type="button" onClick={()=>go("shadbala")}>{hi?"विस्तृत षड्बल देखें ↗":"Inspect six-fold strength ↗"}</button></header><div className="studio-strength-grid">{chart.shadbala.map(p=><button type="button" className="studio-stat-planet" key={p.planet} onClick={()=>go("shadbala")}><span>{term(locale,p.planet)}</span><strong>{p.rupas.toFixed(2)}<small> / {p.requiredRupas} {hi?"रूप":"rupas"}</small></strong><span className="studio-meter"><i style={{width:`${Math.min(100,p.rupas/p.requiredRupas*50)}%`}}/></span><small>{hi?(p.isStrong?"पर्याप्त बल":"आवश्यकता से कम"):p.isStrong?"Meets reference":"Below reference"}</small></button>)}</div><p className="studio-method-note">{hi?"पट्टी का मध्य बिंदु ग्रह का आवश्यक बल बताता है। यह षड्बल का आंशिक अनुमान है, सफलता का प्रतिशत नहीं। काल और चेष्टा बल की गणना की सीमाएँ हैं।":"Bars run from zero to twice each planet’s reference, marked at the midpoint. Partial classical Shadbala approximation. The reference is a strength threshold, not a success score. Kaala and Chesta components have documented limits."}</p></section>;
}

export function StudioCharts({chart,mode,overview=false,transitOnly=false,onOpenDashas}:{chart:KundaliChart;mode:"user"|"astrologer";overview?:boolean;transitOnly?:boolean;onOpenDashas?:()=>void}) {
 const a=useAnalysis()!,locale=useLocale(),hi=locale==="hi";

 const inspector = useRef<HTMLElement>(null);
 const [size,setSize]=useDeviceStore("kundli-chart-size",100)
 const [overviewLens,setOverviewLens]=useState<VargaKey|"transit">("D1");
 const second=a.secondary==="transit"||a.secondary==="D1"?"D9":a.secondary;
 const [showTransit,setShowTransit]=useDeviceStore("kundli-transit-card",false);
 const [birthOrigin,setBirthOrigin]=useState<ChartOrigin>("birth");
 const [showOverlay,setShowOverlay]=useState(false);

 const lens=transitOnly?"transit":overview?(overviewLens==="transit"?showTransit?"transit":"D1":overviewLens==="D1"?"D1":second):a.primary;
 const [pick,setPick]=useState<InspectionPick>((a.selected as InspectionPick|null)??{kind:"planet",planet:"Moon"});
 const [aspects,setAspects]=useState<boolean|null>(null);
 const linesVisible=aspects??(mode==="astrologer"||!!a.selected);
 const [observedMode,setObservedMode]=useState(mode);
 if(observedMode!==mode){setObservedMode(mode);setAspects(null);}
 const selectedDetail=lens==="transit"?null:inspectChart(chart,lens,pick,a.at,a.aspectMethod);
 function choose(p:InspectionPick,key:VargaKey|"transit"){setPick(p);setAspects(true);window.dispatchEvent(new CustomEvent("inspect-graha",{detail:p.kind==="planet"?{planet:p.planet,key}:null}));if(overview)setOverviewLens(key);a.update({selected:p});}
 const cards:(VargaKey|"transit")[]=transitOnly?["transit"]:overview?showTransit?["D1",second,"transit"]:["D1",second]:[a.primary];
 const transitPoints=a.transits.map(p=>({...p,house:p.houseFromLagna,degreeInSign:p.degree,retrograde:p.retrograde}));
 const transitHouse=pick.kind==="house"?pick.house:transitPoints.find(p=>p.planet===pick.planet)?.house??1;
 const transitRelations={focusHouse:transitHouse,lord:SIGN_LORDS[(chart.ascendant.signIndex+transitHouse-1)%12],occupants:transitPoints.filter(p=>p.house===transitHouse).map(p=>p.planet),incoming:transitPoints.filter(p=>p.house!==transitHouse&&aspectDistances(p.planet,p.signIndex,a.aspectMethod).map(n=>(p.house+n-2)%12+1).includes(transitHouse)).map(p=>({planet:p.planet,house:p.house})),outgoing:pick.kind==="planet"?aspectDistances(pick.planet,(chart.ascendant.signIndex+transitHouse-1)%12,a.aspectMethod).map(n=>(transitHouse+n-2)%12+1):[]};
 const navamsa = chart.divisionalCharts.D9;
 const matches = new Set(chart.planets.filter(p=>navamsa?.planets.some(d=>d.planet===p.planet&&d.signIndex===p.signIndex)).map(p=>p.planet));
 const draw=(key:VargaKey|"transit")=>{
  const active=key===lens,division=key==="transit"?null:chart.divisionalCharts[key];
  const points=key==="transit"?transitPoints:key==="D1"?chart.planets:division!.planets;
  const overlay=overview&&key==="D1"&&showTransit&&showOverlay;
  const showMatches = key==="D1"||key==="D9";
  const marked = points.map(p=>({...p,markers:(p.retrograde?"R":"")+(showMatches&&matches.has(p.planet)?"V":"")}));
  const plotted=overlay?[...marked.map(p=>({...p,layer:"natal" as const})),...transitPoints.map(p=>({...p,layer:"transit" as const}))]:marked;
  const focused=active||(overlay&&lens==="transit");
  const origin=key==="D1"?birthOrigin:"birth";
  const firstHouse=origin==="birth"?1:points.find(p=>p.planet===(origin==="moon"?"Moon":a.mahaLord))?.house??1;
  const chartView=<KundliChart reference={origin} onReferenceChange={setBirthOrigin} chartKey={key} ascendantSignIndex={key==="transit"||key==="D1"?chart.ascendant.signIndex:division!.ascendant.signIndex} planets={plotted} style={a.style} showLegend={false} onPick={p=>{if(p.kind==="house")choose(p,key);else if(chart.planets.some(n=>n.planet===p.planet))choose({kind:"planet",planet:p.planet as PlanetName},p.layer==="transit"?"transit":key);}} selected={focused?(overlay&&pick.kind==="planet"?{...pick,layer:lens==="transit"?"transit":"natal"}:pick):null} relationships={linesVisible&&focused?(selectedDetail?chartRelationships(selectedDetail):transitRelations):undefined} ariaLabel={`${key} interactive chart. Select a planet or house.`}/>;
  return <article data-active={active} className={`studio-chart-card ${key==="transit"?"studio-transit-card":""}`} key={key}><header><div><span>{hi?(key==="transit"?"जन्म भावों पर गोचर":key==="D1"?"जन्म कुंडली":"वर्ग कुंडली"):key==="transit"?"Moving sky / natal houses":key==="D1"?"Your foundation":"Divisional chart"}</span><h3>{key==="transit"?(hi?"गोचर":"Transits"):`${key} · ${vargaInfo(key,locale).title}`}</h3></div><select className="planet-picker" aria-label={(hi?"ग्रह चुनें":"Select planet")+" · "+key}
    value={active&&pick.kind==="planet"?pick.planet:""}
    onChange={event=>choose({kind:"planet",planet:event.target.value as PlanetName},key)}>
    <option value="" disabled>{hi?"ग्रह":"Planet"}</option>
    {points.map(p=><option value={p.planet} key={p.planet}>{term(locale,p.planet)}</option>)}
  </select>
  <ExpandedChart title={key==="transit"?(hi?"गोचर":"Transits"):key+" · "+vargaInfo(key,locale).title} onExpand={()=>{if(!focused)choose(pick,key)}}>
    <div>{chartView}</div>
    <div className="expanded-reading">
      <button type="button" aria-pressed={linesVisible} onClick={()=>setAspects(!linesVisible)}>{hi?"ग्रह दृष्टि":"Aspect lines"} {linesVisible?"✓":"+"}</button>
      <ChartSelectionReading chart={chart} lens={lens} pick={pick} mode={mode} id="expanded-chart-guide"/>
    </div>
  </ExpandedChart>
  </header>{key==="transit"&&!overview&&<TransitClock/>}<div className="studio-card-metrics"><span>{points.length} {hi?"ग्रह":"grahas"}</span><span>{new Set(points.map(p=>p.house)).size} {hi?"भावों में ग्रह":"occupied houses"}</span><span>{hi?(key==="transit"?"जन्म भाव":"लग्न "+term(locale,key==="D1"?chart.ascendant.sign:division!.ascendant.sign)):key==="transit"?"Natal-house reference":`Lagna ${key==="D1"?chart.ascendant.sign:division!.ascendant.sign}`}</span></div>{chartView}{showMatches&&matches.size>0&&<p className="varga-match-key">{hi?"वर्ग · वर्गोत्तम":"V · Vargottama"} — {[...matches].map(p=>term(locale,p)).join(", ")}</p>}<div className="studio-planet-picks" role="group" aria-label={`Select a planet in ${key}`}>{points.map(p=><button type="button" key={p.planet} aria-pressed={active&&pick.kind==="planet"&&pick.planet===p.planet} onClick={()=>choose({kind:"planet",planet:p.planet},key)}>{term(locale,p.planet)} <small>H{(p.house-firstHouse+12)%12+1}</small></button>)}</div>{active && selectedDetail && <button type="button" className="placement-jump" onClick={() => {
    inspector.current?.focus({preventScroll:true});
    inspector.current?.scrollIntoView({block:"start"});
  }}>
    <strong>{pick.kind === "planet" ? term(locale,pick.planet) : (hi ? "भाव " : "House ") + pick.house}</strong>
    <span>{term(locale,selectedDetail.sign)} · {hi ? "भाव" : "House"} {selectedDetail.house}</span>
    <span>{hi ? "व्याख्या पढ़ें" : "Read placement"} ↓</span>
  </button>}
  {overview && focused && lens==="transit" && <button type="button" className="placement-jump" onClick={()=>inspector.current?.focus()}><strong>{pick.kind==="planet"?term(locale,pick.planet):hi?"गोचर":"Transit"} · H{transitHouse}</strong><span>{hi?"गोचर पढ़ें":"Read transit"} ↓</span></button>}
  <p className="studio-chart-note">{hi?(key==="transit"?a.date+" · "+a.time+" · भाव जन्म लग्न से":key==="D1"?"लग्न "+skyDegreeText(chart.ascendant.siderealLongitude)+" · राशि आधारित भाव":"भावों की गणना चुने हुए वर्ग के लग्न से होती है।"):key==="transit"?`${a.date} ${a.time} · ${a.zone}. Houses counted from natal Lagna.`:key==="D1"?`Lagna ${skyDegreeText(chart.ascendant.siderealLongitude)} · whole-sign houses`:"Divisional houses use the selected chart’s ascendant."}</p></article>;
 };
 return <section style={{"--desk-size":size+"%"} as React.CSSProperties} className={`studio-chart-workspace ${overview?"is-overview":""}`}><div className="studio-chart-toolbar"><div><h2>{overview?(hi?"कुंडली तुलना":"Chart comparison"):(hi?"कुंडली अध्ययन":"Chart studio")}</h2>{mode==="user"&&<p>{hi?(a.aspectMethod==="jaimini"?"जैमिनी · राशि दृष्टि देखने के लिए ग्रह चुनें।":"पाराशरी · दृष्टि देखने के लिए ग्रह चुनें।"):a.aspectMethod==="jaimini"?"Jaimini · Select a planet to see where its sign casts aspects.":"Parashari · Select a planet to see its aspects."}</p>}</div><div><button type="button" aria-pressed={linesVisible} onClick={()=>setAspects(!linesVisible)}>{hi?(linesVisible?"दृष्टि रेखाएँ चालू":"दृष्टि रेखाएँ बंद"):"Aspect lines "+(linesVisible?"on":"off")}</button><ChartStyleButtons value={a.style} onChange={style=>a.update({style})}/></div></div>{overview&&<div className="desk-controls">
   <ComparisonPicker value={second} onChoose={secondary=>{a.update({secondary});setOverviewLens(secondary);}}/>
   <label>{hi?"आकार":"Chart size"} <input type="range" min="60" max="100" step="5" value={size} onChange={e=>setSize(+e.target.value)}/> {size}%</label>
   <label className="desk-toggle">
     <input type="checkbox" checked={showTransit} onChange={event=>{
       setShowTransit(event.target.checked);
       if(!event.target.checked){
         setShowOverlay(false);
         if(overviewLens==="transit")setOverviewLens("D1");
       }
     }}/>
     {hi?"गोचर कुंडली":"Transit chart"}
   </label>
   {showTransit && <button type="button" aria-pressed={showOverlay} onClick={()=>setShowOverlay(!showOverlay)}>{hi?"D1 पर गोचर":"Overlay on D1"}</button>}
   {showTransit&&showOverlay&&<span>● {hi?"जन्म":"Natal"}　<em>◇ {hi?"गोचर":"Transit"}</em></span>}
   {!showTransit&&<button className="period-jump" type="button" onClick={()=>{const target=document.getElementById("overview-periods");target?.focus({preventScroll:true});target?.scrollIntoView({block:"start"})}}>{hi?"दशा":"Vimshottari dasha"} ↓</button>}
   <TransitClock context={showTransit?"transit":"reading"}/>
 </div>}{!overview&&!transitOnly&&<ChartRail className="studio-varga-tabs" label={hi?"वर्ग कुंडली चुनें":"Choose divisional chart"}>{VARGA_KEYS.map(key=><button key={key} type="button" aria-pressed={a.primary===key} title={vargaInfo(key,locale).blurb} onClick={()=>{a.update({primary:key});const url=new URL(window.location.href);url.searchParams.set("tab",key==="D1"?"rasi":key==="D9"?"navamsa":"vargas");window.history.replaceState(null,"",url);}}>{key}<small>{vargaInfo(key,locale).title}</small></button>)}</ChartRail>}
 {(overview||(!transitOnly&&a.primary==="D1"))&&<HouseShift chart={chart}/>}<div className="studio-chart-inspection"><div className="studio-chart-cards">{cards.map(draw)}{overview&&!showTransit&&<OverviewDasha chart={chart} onOpen={onOpenDashas}/>}</div><div className="studio-chart-aside"><aside className="studio-inspector" ref={inspector} tabIndex={-1}>
 <ChartSelectionReading chart={chart} lens={lens} pick={pick} mode={mode} id="studio-selection-reading"/>
 <details className="guide-evidence">
   <summary>{hi?"ग्रह दृष्टि और गणना":"Explore aspects & calculation details"}</summary>
   {selectedDetail&&<><dl className="studio-inspector-facts"><div><dt>House</dt><dd>{selectedDetail.house}</dd></div><div><dt>Sign</dt><dd>{selectedDetail.sign}</dd></div><div><dt>House lord</dt><dd>{selectedDetail.lord}</dd></div><div><dt>Ruler in house</dt><dd>{selectedDetail.lordPlacement.house}</dd></div>{selectedDetail.natal&&<><div><dt>Dignity in {lens}</dt><dd>{selectedDetail.planet?.dignity??"Not available"}</dd></div><div><dt>Rules houses</dt><dd>{selectedDetail.planetReading?.rules.join(", ")||"—"}</dd></div><div><dt>Natal Shadbala</dt><dd>{(()=>{const b=chart.shadbala.find(p=>p.planet===selectedDetail.natal?.planet);return b?`${b.rupas.toFixed(2)} / ${b.requiredRupas} rupas (partial)`:"Not defined for nodes";})()}</dd></div><div><dt>Natal longitude</dt><dd>{selectedDetail.natal.siderealLongitude.toFixed(5)}°</dd></div><div><dt>Natal mansion</dt><dd>{selectedDetail.natal.nakshatra} · {nakshatraLord(selectedDetail.natal.nakshatraIndex)} / {selectedDetail.natal.pada}</dd></div></>}</dl><div className="studio-aspect-links"><span>Aspects received</span>{selectedDetail.incoming.length?selectedDetail.incoming.map(p=><button key={p.planet} type="button" onClick={()=>choose({kind:"planet",planet:p.planet},lens)}>{p.planet} · H{p.house} ↗</button>):<small>No contacts under selected rules</small>}<span>Aspects sent to houses</span>{selectedDetail.outgoing.map(h=><button key={h} type="button" onClick={()=>choose({kind:"house",house:h},lens)}>House {h} ↗</button>)}<span>House occupants</span>{selectedDetail.occupants.map(p=><button key={p.planet} type="button" onClick={()=>choose({kind:"planet",planet:p.planet},lens)}>{p.planet} ↗</button>)}</div></>}
 <p className="studio-method-note">{a.aspectMethod==="jaimini"?"Jaimini sign aspects use the movable, fixed and dual signs.":"Parashari planetary aspects use whole signs. Rahu and Ketu use the seventh aspect."} Natal strength is not recomputed for each division.</p>
 </details></aside></div></div>
 {mode==="astrologer"&&<StudioAspectMatrix chart={chart} lens={lens} onPick={p=>choose(p,lens)}/>}
 </section>;
}

export function StudioAspectMatrix({chart,lens,onPick}:{chart:KundaliChart;lens:VargaKey|"transit";onPick:(p:InspectionPick)=>void}) {
 const analysis=useAnalysis()!;
 const planets=lens==="transit"?analysis.transits.map(p=>({...p,house:p.houseFromLagna})):inspectChart(chart,lens,null,analysis.at).planets;
 return <section className="studio-aspect-matrix"><header><h3>{lens} / Aspect matrix</h3><span>Source planet → receiving house</span></header><div className="studio-table-scroll"><table><thead><tr><th scope="col">Graha</th>{Array.from({length:12},(_,i)=><th scope="col" key={i}>H{i+1}</th>)}</tr></thead><tbody>{planets.map(p=>{const outgoing=aspectDistances(p.planet,p.signIndex,analysis.aspectMethod).map(n=>(p.house+n-2)%12+1);return <tr key={p.planet}><th scope="row"><button type="button" onClick={()=>onPick({kind:"planet",planet:p.planet})}>{p.planet}</button></th>{Array.from({length:12},(_,i)=><td key={i}><button type="button" aria-label={`${p.planet}, house ${i+1}${p.house===i+1?", occupies":outgoing.includes(i+1)?", aspects":" , no contact"}`} data-contact={p.house===i+1?"occupies":outgoing.includes(i+1)?"aspects":"none"} onClick={()=>onPick({kind:"house",house:i+1})}>{p.house===i+1?"●":outgoing.includes(i+1)?"↗":"·"}</button></td>)}</tr>;})}</tbody></table></div><small>● Occupies · ↗ {analysis.aspectMethod==="jaimini"?"Jaimini sign aspect":"Parashari planetary aspect"}</small></section>;
}

function OverviewDasha({ chart, onOpen }: { chart: KundaliChart; onOpen?: () => void }) {
  const locale = useLocale();
  const hi = locale === "hi";
  return <section id="overview-periods" tabIndex={-1} className="overview-dasha">
    <h3>{hi?"विंशोत्तरी दशा":"Vimshottari dasha"}</h3>
    <DashaDesk chart={chart}/>
    {onOpen && <button type="button" onClick={onOpen}>{hi ? "पूरी दशा समयरेखा" : "Open dasha timeline"} ↗</button>}
  </section>;
}

import {Upcoming} from "./SkyAgenda";
import {HouseShift} from "./DeskActions";
import {PlacementChecks} from "./PlacementChecks";
import HouseCompass from "./HouseCompass";
export function StudioOverview({chart,go,mode}:{chart:KundaliChart;go:(s:string)=>void;mode:"user"|"astrologer"}) {
 const hi=useLocale()==="hi";
 return <div className="studio-overview"><HouseCompass chart={chart} go={go}/><Upcoming chart={chart} go={go}/><BirthAlmanac chart={chart}/><StudioCharts chart={chart} mode={mode} overview onOpenDashas={()=>go("dashas")}/><PlacementChecks chart={chart}/><StudioStrength chart={chart} go={go}/>{mode==="astrologer"?<PositionLedger chart={chart}/>:<section className="studio-guide-next"><h2>{hi?"कुंडली को समझें":"Explore your Kundli"}</h2><div>{(hi?[["career","करियर और उद्देश्य","दशम भाव और दशमांश एक साथ देखें।"],["relationships","संबंध","राशि और नवांश में साझेदारी के संकेत देखें।"],["wealth","आय और बचत","धन से जुड़े भाव देखें।"],["dashas","ग्रह दशाएँ","वर्तमान दशाओं को समझें।"],["report","जीवन के विषय","हर विषय का ज्योतिषीय आधार जानें।"],["precision","जन्म समय की जाँच","समय बदलने पर क्या बदलता है, देखें।"]]:[["career","Career & purpose","Read your tenth house and D10 together."],["relationships","Relationships","Explore partnership indicators in D1 and D9."],["wealth","Money & resources","See the houses connected to earnings and savings."],["dashas","Planetary periods","Explore the periods active in your life."],["report","Read your life themes","Follow the chart evidence behind each topic."],["precision","Check your birth precision","See what changes when the birth time changes."]]).map(([slug,title,description])=><button type="button" key={slug} onClick={()=>go(slug)}><strong>{title}</strong><span>{description}</span><small>{hi?"देखें ↗":"Explore ↗"}</small></button>)}</div></section>}</div>;
}


export function StudioEvidenceBoard({chart,go,topic}:{chart:KundaliChart;go:(s:string)=>void;topic?:string}) {
 const a=useAnalysis()!;
 const topics=[{slug:"career",name:"Career",house:10,varga:"D10"},{slug:"relationships",name:"Relationships",house:7,varga:"D9"},{slug:"wealth",name:"Wealth",house:2,varga:"D2"},{slug:"education",name:"Education",house:5,varga:"D24"},{slug:"property",name:"Home & property",house:4,varga:"D4"}].filter(t=>!topic||t.slug===topic);
 return <section className="studio-evidence-board"><header><h2>{topic?topics[0]?.name:"Life-area evidence ledger"}</h2><span>D1 focal houses / natal planetary conditions</span></header><div className="studio-table-scroll"><table><thead><tr>{["Area","House / sign","Ruler","Ruler’s placement","Occupants","Aspects received","Related division"].map(c=><th key={c} scope="col">{c}</th>)}</tr></thead><tbody>{topics.map(t=>{const d=inspectChart(chart,"D1",{kind:"house",house:t.house},a.at,a.aspectMethod);return <tr key={t.slug}><th scope="row"><button type="button" onClick={()=>go(t.slug)}>{t.name} ↗</button></th><td>H{t.house} / {d.sign}</td><td>{d.lord}</td><td>H{d.lordPlacement.house} / {d.lordPlacement.sign} / {d.lordPlacement.dignity??"—"}</td><td>{d.occupants.map(p=>p.planet).join(", ")||"—"}</td><td>{d.incoming.map(p=>`${p.planet} (H${p.house})`).join(", ")||"—"}</td><td>{t.varga}</td></tr>;})}</tbody></table></div><p className="studio-method-note">Focal-house relationships are calculated from D1. Related divisions are separate investigative lenses, not independent outcome scores. Open Charts to inspect their placements.</p>{topic&&<StudioAspectMatrix chart={chart} lens="D1" onPick={p=>{a.update({selected:p});go("rasi");}}/>}</section>;
}


function BirthAlmanac({chart,expanded=false}:{chart:KundaliChart;expanded?:boolean}) {
 const locale=useLocale(), hi=locale==="hi";
 const {input,ascendant}=chart;
 const moon=chart.planets.find(p=>p.planet==="Moon")!;
 const sun=chart.planets.find(p=>p.planet==="Sun")!;
 const birth=DateTime.fromISO(chart.utcDate).setZone(input.timezone).setLocale(hi?"hi-IN":"en-IN");
 const pan=computeBirthPanchang(sun.siderealLongitude,moon.siderealLongitude);
 const av=computeAvakahada(moon);
 const facts=[
   [hi?"वार":"Weekday",birth.toFormat("cccc")],
   [hi?"तिथि":"Tithi",term(locale,pan.paksha)+" "+term(locale,pan.tithi)],
   [hi?"नक्षत्र":"Nakshatra",term(locale,moon.nakshatra)+" · "+moon.pada+" · "+term(locale,av.nakshatraLord)],
   [hi?"योग":"Nitya yoga",term(locale,pan.yoga)],
   [hi?"करण":"Karana",term(locale,pan.karana)],
 ];
 const positions=[
   [hi?"लग्न":"Ascendant",term(locale,ascendant.sign)+" "+skyDegreeText(ascendant.siderealLongitude)],
   [hi?"चंद्र":"Moon",term(locale,moon.sign)],[hi?"सूर्य":"Sun",term(locale,sun.sign)],
   [hi?"राशि स्वामी":"Moon sign lord",term(locale,av.signLord)],

 ];
 const calculations=[
   [hi?"समय क्षेत्र":"Time zone",input.timezone],
   [hi?"निर्देशांक":"Coordinates",input.latitude+"°, "+input.longitude+"°"],
   ["UTC",chart.utcDate],[hi?"अयनांश":(chart.ayanamsaId??"lahiri")+" ayanamsa",chart.ayanamsa.toFixed(5)+"°"],
 ];
 const attributes=[
   [hi?"गण / नाड़ी":"Gana / Nadi",term(locale,av.gana)+" / "+term(locale,av.nadi)],
   [hi?"योनि / वर्ण":"Yoni / Varna",term(locale,av.yoni)+" / "+term(locale,av.varna)],
   [hi?"मूलांक / भाग्यांक":"Mulank / Bhagyank",moolank(input.date)+" / "+bhagyank(input.date)]
 ];
 const list=(items:string[][])=><dl>{items.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>;
 if(expanded)return <div className="birth-sheet-body">
 <h3>{hi?"जन्म पंचांग":"Birth Panchang"}</h3>{list(facts)}
 <h3>{hi?"लग्न और जन्म संकेत":"Ascendant & birth attributes"}</h3>{list([...positions,...attributes])}
 <h3>{hi?"गणना का आधार":"Calculation details"}</h3>{list(calculations)}
 </div>
 return <section className="birth-almanac">
   <h3>{hi?"जन्म पंचांग":"Birth Panchang"}</h3>{list(facts)}
   <details><summary>{hi?"जन्म विवरण और अवकहड़ा":"Birth data & Avakahada"}</summary>{list([...positions,...calculations,...attributes])}</details>
 </section>;
}


function ExpandedChart({title,onExpand,children}:{title:string;onExpand:()=>void;children:React.ReactNode}) {
 const dialog=useRef<HTMLDialogElement>(null);
 const [open,setOpen]=useState(false);
 const hi=useLocale()==="hi";
 const label=(hi?"बड़ा करें · ":"Expand ")+title;
 return <>
   <button type="button" className="expand-chart" aria-label={label} title={label} aria-haspopup="dialog"
     onClick={()=>{onExpand();setOpen(true);dialog.current?.showModal()}}>
     <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
       <path d="M3 8V3h5M12 3h5v5M17 12v5h-5M8 17H3v-5M3 3l5 5m4 4 5 5M3 17l5-5m4-4 5-5"/>
     </svg>
   </button>
   <dialog ref={dialog} aria-label={title} className="expanded-chart" onClose={()=>setOpen(false)}
     onClick={event=>{if(event.target===event.currentTarget)dialog.current?.close()}}>
     <div>
       <header><h2>{title}</h2><button type="button" autoFocus onClick={()=>dialog.current?.close()}>{hi?"बंद करें":"Close"} ×</button></header>
       {open&&<div className="expanded-body">{children}</div>}
     </div>
   </dialog>
 </>;
}
