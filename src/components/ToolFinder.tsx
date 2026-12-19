"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { PRIMARY_NAV,isGroup,type NavItem } from "@/lib/nav";
import { localizeHref,type Locale } from "@/lib/i18n/locale";

const items:NavItem[]=[
 ...PRIMARY_NAV.flatMap(item=>isGroup(item)?item.items:[item]),
 {href:"/learn",label:"Jyotish library",labelHi:"ज्योतिष पुस्तकालय"},
 {href:"/research",label:"Chart research",labelHi:"कुंडली शोध"},
 {href:"/blog",label:"Articles",labelHi:"लेख"},
 {href:"/account",label:"My charts",labelHi:"मेरी कुंडलियाँ"}
];
const catalog=items.filter((item,index)=>items.findIndex(other=>other.href===item.href)===index);
export default function ToolFinder({locale}:{locale:Locale}){
 const hi=locale==="hi";
 const modal=useRef<HTMLDialogElement>(null);
 const [query,setQuery]=useState("");
 const words=query.trim().toLowerCase().split(/\s+/);
 const results=catalog.filter(item=>words.every(word=>Object.values(item).join(" ").toLowerCase().includes(word)));
 const title=hi?"उपकरण खोजें":"Find a tool";
 useEffect(()=>{
   function key(event:KeyboardEvent){
     if(event.key!=="/"||event.ctrlKey||event.metaKey||event.altKey||document.querySelector("dialog[open]")||
       (event.target instanceof HTMLElement&&event.target.closest("input,textarea,select,[contenteditable]")))return;
     event.preventDefault();modal.current?.showModal();
   }
   window.addEventListener("keydown",key);
   return ()=>window.removeEventListener("keydown",key);
 },[]);
 return <>
  <button className="finder-open" type="button" title={title+" ( / )"} aria-label={title} aria-haspopup="dialog" onClick={()=>modal.current?.showModal()}>
    <svg width="19" height="19" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.7" fill="none" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
  </button>
  <dialog className="tool-finder" ref={modal} aria-label={title} onClose={()=>setQuery("")} onClick={e=>{if(e.target===e.currentTarget)modal.current?.close()}}>
    <div><header><h2>{title}</h2><button type="button" aria-label={hi?"बंद करें":"Close"} onClick={()=>modal.current?.close()}>×</button></header>
    <input type="search" autoFocus aria-label={title} value={query} onChange={e=>setQuery(e.target.value)}
      placeholder={hi?"कुंडली, पंचांग, नक्षत्र…":"Try matching, Panchang or birth time…"}
      onKeyDown={event=>{if(event.key==="Enter"&&!event.nativeEvent.isComposing)modal.current?.querySelector("a")?.click()}}/>
    <div className="finder-list" key={query}>
      {results.map(item=><Link key={item.href} href={localizeHref(locale,item.href)} onClick={()=>modal.current?.close()}>
        <span>{hi&&item.labelHi||item.label}<small>{hi&&item.descriptionHi||item.description}</small></span><span aria-hidden="true">↗</span></Link>)}
      {!results.length&&<p role="status">{hi?"दूसरा शब्द खोजें।":"No matches. Try a shorter search."}</p>}
    </div></div>
  </dialog>
 </>;
}
