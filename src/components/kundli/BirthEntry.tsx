"use client";

import { useRef, useState, type FormEvent, type ReactNode } from "react";
import PlaceInput, { type PlaceSuggestion } from "../PlaceInput";
import { inspectBirthMoment } from "@/lib/birthMoment";
import type { BirthParams } from "@/lib/birthParams";
import { useLocale } from "@/lib/i18n/LocaleContext";

type Accuracy = NonNullable<BirthParams["timeAccuracy"]>;
interface EntryProps {
  name: string;
  date: string;
  time: string;
  place: PlaceSuggestion | null;
  accuracy: Accuracy;
  setName(value: string): void;
  setDate(value: string): void;
  setTime(value: string): void;
  setPlace(value: PlaceSuggestion | null): void;
  setAccuracy(value: Accuracy): void;
  onGenerate(value: BirthParams): void;
  error: string | null;
  children: ReactNode;
}

export default function BirthEntry({
  name, date, time, place, accuracy, setName, setDate, setTime, setPlace,
  setAccuracy, onGenerate, error, children,
}: EntryProps) {
  const submitButton=useRef<HTMLButtonElement>(null);
  const hi = useLocale() === "hi";
  const placeField = useRef<HTMLInputElement>(null);
  const [submitted, setSubmitted] = useState(false);
  const moment = date && time && place ? inspectBirthMoment(date, time, place.timezone) : null;

  function submit(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (!place) {
      placeField.current?.focus();
      return;
    }
    if (!moment?.valid) return;
    onGenerate({name: name.trim(), date, time, place: place.displayName, latitude: place.latitude,
      longitude: place.longitude, timezone: place.timezone, timeAccuracy: accuracy});
  }

  return <section className="birth-entry">
    <header>
            <svg className="birth-emblem" viewBox="-120 -120 240 240" fill="none" stroke="currentColor" aria-hidden="true">
        {[40, 44, 84, 91, 108].map(radius => <circle key={radius} r={radius} strokeWidth=".7" />)}
        {Array.from({length: 24}, (_, i) => <g key={i} transform={`rotate(${15*i})`}>
          <path d="M0 -44 Q-17 -60 0 -83 Q17 -60 0 -44 M0 -51V-72" strokeWidth=".9"/>
          <path d="M0 -90v-11" />
          <circle cy="-105" r="1.3" fill="currentColor" />
        </g>)}
        <path d="M-26 -26H26V26H-26Z M-26 -26L26 26 M26 -26L-26 26 M0 -26L26 0 0 26 -26 0Z" strokeWidth="1.3"/>
      </svg>
      <h1>{hi ? "अपनी जन्म कुंडली बनाएँ" : "Create your Kundli"}</h1>
      <p>{hi ? "जन्म के समय और स्थान से अपने ग्रहों की स्थिति जानें।" : "Find where the planets were at the moment you were born."}</p>
    </header>
    <div className="birth-sheet"><div className="birth-shortcuts">{children}</div>
    <form onSubmit={submit}>
      <label>{hi ? "नाम" : "Name on your chart"}
        <input className="input" autoComplete="name" required pattern={".*\\S.*"} maxLength={100}
          value={name} onChange={e => setName(e.target.value)} />
      </label>
      <div className="birth-when">
        <label>{hi ? "जन्म तिथि" : "Date of birth"}
          <input className="input" type="date" autoComplete="bday" required value={date} onChange={e => setDate(e.target.value)} />
        </label>
        <label>{hi ? "स्थानीय जन्म समय" : "Local time of birth"}
          <input className="input" type="time" required step="1" value={time} onChange={e => setTime(e.target.value)} />
        </label>
      </div>
      <label className="birth-approx"><input type="checkbox" checked={accuracy === "approximate"}
        onChange={e => setAccuracy(e.target.checked ? "approximate" : "recorded")} />
        {hi ? "जन्म समय अनुमानित है" : "My birth time is approximate"}
      </label>
      {accuracy === "approximate" && <p className="birth-caption">{hi ? "कुंडली में समय पर निर्भर फल चिह्नित होंगे।" : "Your chart will flag readings that depend on an exact birth time."}</p>}
      <div>
        <label htmlFor="kundli-birthplace">{hi ? "जन्म स्थान" : "Birthplace"}</label>
        <PlaceInput inputId="kundli-birthplace" inputRef={placeField} selected={place} onSelect={p=>{setPlace(p);if(p&&name.trim()&&date&&time&&window.innerWidth<1024)requestAnimationFrame(()=>submitButton.current?.scrollIntoView({block:"nearest"}))}} showTimezone={false} />
        {place && <p className="birth-zone">{place.timezone}{moment?.valid && ` · UTC${moment.offset}`}</p>}
        {submitted && !place && <p role="alert">{hi ? "सूची से जन्म स्थान चुनें या निर्देशांक दर्ज करें।" : "Choose a birthplace from the suggestions or enter coordinates."}</p>}
      </div>
      {moment && !moment.valid && <p role="alert">{hi?(moment.error.includes("twice")?"घड़ी बदलने से यह समय दो बार आता है। दर्ज यूटीसी अंतर की पुष्टि करें।":moment.error.includes("clock change")?"घड़ी बदलने के कारण यह समय मान्य नहीं है। जन्म समय जाँचें।":"तिथि, समय और समय क्षेत्र जाँचें।"):moment.error}</p>}
      {error && <p role="alert">{error}</p>}
      <button ref={submitButton} className="birth-generate" type="submit">{hi ? "मेरी कुंडली बनाएँ" : "Generate my Kundli"} <span aria-hidden="true">↗</span></button>
    </form></div>
  </section>;
}
