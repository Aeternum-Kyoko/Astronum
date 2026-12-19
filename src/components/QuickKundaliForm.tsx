"use client";
import { useLocale } from "@/lib/i18n/LocaleContext";
import Field, { focusInvalid } from "./BirthField";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import DatePicker from "@/components/DatePicker";
import TimePicker from "@/components/TimePicker";
import PlaceInput, { type PlaceSuggestion } from "@/components/PlaceInput";
import { recordParams } from "@/lib/chartRecord";
import { storeToolEntry } from "@/lib/toolEntry";
import type { BirthParams } from "@/lib/birthParams";
import type { Dictionary } from "@/lib/i18n/dictionary";

/** Compact birth-details form; hands off to `target` (default /kundali) using a tab-local chart reference for Kundli. */
export default function QuickKundaliForm({
  copy,
  initial,
  target = "/kundali",
}: {
  initial?: BirthParams;
  copy: Dictionary["home"]["form"];
  target?: string;
}) {
  const hi = useLocale() === "hi";
  const router = useRouter();
  const [name, setName] = useState(initial?.name ?? "");
  const [date, setDate] = useState(initial?.date ?? "");
  const [time, setTime] = useState(initial?.time ?? "");
  const [place, setPlace] = useState<PlaceSuggestion | null>(
    initial ? { ...initial, displayName: initial.place } : null,
  );
  const [error, setError] = useState<string | null>(null);
  const [submitting, startNavigation] = useTransition();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!name.trim() || !date || !time || !place) {
      focusInvalid(e.currentTarget);
      setError(copy.error);
      return;
    }
    setError(null);
    const input = {
      name: name.trim(),
      date,
      time,
      place: place.displayName,
      latitude: place.latitude,
      longitude: place.longitude,
      timezone: place.timezone,
    };
    startNavigation(async () => {
      try {
        const query = target.endsWith("/kundali")
          ? recordParams(input).toString()
          : "entry=" + (await storeToolEntry(target, input));
        if (!query) throw Error();
        router.push(target + "?" + query);
      } catch {
        setError(copy.error);
      }
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="card-edge shadow-floating rounded-3xl p-6 text-left md:p-7"
    >
      <p className="font-display text-2xl text-cream">{copy.title}</p>
      <p className="mt-1 text-sm text-muted">{copy.subtitle}</p>

      <div className="mt-5 space-y-4">
        <Field
          label={copy.name}
          error={
            error && !name.trim()
              ? hi
                ? "नाम भरें।"
                : "Enter your name."
              : undefined
          }
        >
          <input
            value={name}
            aria-label={copy.name}
            onChange={(e) => setName(e.target.value)}
            placeholder={copy.namePlaceholder}
            className="input"
            autoComplete="name"
          />
        </Field>
        <div className="@container">
          <div className="grid gap-3 @sm:grid-cols-2">
            <Field
              label={copy.date}
              error={
                error && !date
                  ? hi
                    ? "तिथि चुनें।"
                    : "Choose a date."
                  : undefined
              }
            >
              <DatePicker value={date} onChange={setDate} />
            </Field>
            <Field
              label={copy.time}
              error={
                error && !time
                  ? hi
                    ? "समय चुनें।"
                    : "Choose the time."
                  : undefined
              }
            >
              <TimePicker value={time} onChange={setTime} />
            </Field>
          </div>
        </div>
        <Field
          label={copy.place}
          error={
            error && !place
              ? hi
                ? "स्थान चुनें।"
                : "Select a location."
              : undefined
          }
        >
          <PlaceInput
            selected={place}
            onSelect={setPlace}
            showTimezone={false}
            placeholder={copy.placePlaceholder}
          />
        </Field>
      </div>

      {error && (
        <p
          role="alert"
          className="mt-4 rounded-xl border border-rose/30 bg-rose/5 px-4 py-2.5 text-sm text-rose"
        >
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="mt-6 w-full rounded-full bg-gold px-6 py-3.5 text-base font-semibold text-on-gold transition-colors hover:bg-gold-bright disabled:opacity-70"
      >
        {submitting ? copy.submitting : copy.submit}
      </button>
    </form>
  );
}
