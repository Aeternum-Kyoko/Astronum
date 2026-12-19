"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AUTH_CHANGED_EVENT } from "@/lib/safeRedirect";
import {useLocale} from "@/lib/i18n/LocaleContext";
import { RELATIONS } from "@/lib/relations";

export function SignOutButton() {
  const hi=useLocale()==="hi";
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function signOut() {
    setBusy(true); setError(null);
    try {
    const res = await fetch("/api/auth/logout", { method: "POST", signal: AbortSignal.timeout(30000) });
    if (!res.ok) throw new Error("Could not sign out.");
    window.dispatchEvent(new Event(AUTH_CHANGED_EVENT));
    router.push("/");
    router.refresh();
    } catch {
      setError("Could not sign out. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <><button
      type="button"
      onClick={signOut}
      disabled={busy}
      className="rounded-full border border-border px-4 py-2 text-xs font-semibold text-cream transition-colors hover:border-gold hover:text-gold-bright"
    >
      {hi?(busy?"लॉग आउट हो रहा है…":"लॉग आउट करें"):busy ? "Signing out…" : "Sign out"}
    </button>{error && <span role="alert" className="text-xs text-rose">{error}</span>}</>
  );
}

/** Two-step delete (no browser confirm dialog): first click arms it, second click deletes. */
export function DeleteChartButton({ id, name }: { id: string; name: string }) {
  const hi=useLocale()==="hi";
  const router = useRouter();
  const [armed, setArmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remove() {
    if (!armed) {
      setArmed(true);
      setTimeout(() => setArmed(false), 4000);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/charts/${id}`, { method: "DELETE", signal: AbortSignal.timeout(30000) });
      if (!res.ok) throw new Error("Could not delete the chart. Please try again.");
      router.refresh();
    } catch {
      setError("Could not delete the chart. Please try again.");
    } finally {
      setBusy(false); setArmed(false);
    }
  }

  return (
    <><button
      type="button"
      onClick={remove}
      disabled={busy}
      aria-label={armed ? `Confirm deleting ${name}` : `Delete ${name}`}
      className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-60 ${
        armed ? "border-rose bg-rose/10 text-rose" : "border-border text-muted hover:border-rose hover:text-rose"
      }`}
    >
      {hi?(busy?"हटा रहे हैं…":armed?"हटाने की पुष्टि करें":"हटाएँ"):busy ? "Deleting…" : armed ? "Tap again to delete" : "Delete"}
    </button>{error && <span role="alert" className="text-xs text-rose">{error}</span>}</>
  );
}

/** Relation picker and "make default" for one saved profile. */
export function ProfileControls({ id, relation, isDefault }: { id: string; relation: string; isDefault: boolean }) {
  const hi=useLocale()==="hi";
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function patch(body: Record<string, unknown>) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/charts/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(30000) });
      if (!res.ok) throw new Error("Could not update the profile.");
      router.refresh();
    } catch {
      setError("Could not update the profile. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      <label className="sr-only" htmlFor={`rel-${id}`}>
        Relation
      </label>
      <select id={`rel-${id}`} value={relation} disabled={busy} onChange={(e) => patch({ relation: e.target.value })} className="rounded-full border border-border bg-transparent px-3 py-1.5 text-xs text-cream">
        {RELATIONS.map((r) => (
          <option key={r} value={r}>
            {hi?["स्वयं","जीवनसाथी","संतान","माता-पिता","भाई-बहन","मित्र","अन्य"][RELATIONS.indexOf(r)]:r}
          </option>
        ))}
      </select>
      {isDefault ? (
        <span className="rounded-full bg-gold/15 px-3 py-1.5 text-xs font-semibold text-gold-bright">{hi?"मुख्य कुंडली":"Default profile"}</span>
      ) : (
        <button type="button" disabled={busy} onClick={() => patch({ isDefault: true })} className="rounded-full border border-border px-3 py-1.5 text-xs font-semibold text-muted hover:border-gold hover:text-gold-bright">
          {hi?"मुख्य कुंडली बनाएँ":"Make default"}
        </button>
      )}
      {error && <span role="alert" className="text-xs text-rose">{error}</span>}
    </div>
  );
}

const ALERTS = [
  { key: "notifyDaily", label: "Daily horoscope from my default profile", note: "Each morning: stars, Tarabala, running dasha and what to watch." },
  { key: "notifyDasha", label: "Dasha changes", note: "A week before a new Antardasha begins for any profile." },
  { key: "notifyTransits", label: "Sade Sati and major transits", note: "When Sade Sati or Dhaiya is about to begin for any profile." },
  { key: "notifyFestivals", label: "Festivals and vrats", note: "The day before major festivals, Ekadashi and Purnima." },
] as const;

export type AlertPrefs = Record<(typeof ALERTS)[number]["key"], boolean>;

/** Email alert toggles, saved as they change. */
export function AlertSettings({ initial }: { initial: AlertPrefs }) {
 const hi=useLocale()==="hi";
  const [prefs, setPrefs] = useState(initial);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function toggle(key: keyof AlertPrefs) {
    if (busy) return;
    const next = { ...prefs, [key]: !prefs[key] };
    const previous = prefs;
    setBusy(true);
    setPrefs(next);
    try {
      const res = await fetch("/api/account/notifications", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(next), signal: AbortSignal.timeout(30000) });
      if (!res.ok) throw new Error("Could not save preferences.");
      setStatus(hi?"सहेजा गया":"Saved");
    } catch {
      setPrefs(previous);
      setStatus("Couldn't save — try again");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div>
      <ul className="space-y-3">
        {ALERTS.map((a,i) => (
          <li key={a.key}>
            <label className="flex cursor-pointer items-start gap-3">
              <input type="checkbox" disabled={busy} checked={prefs[a.key]} onChange={() => toggle(a.key)} className="mt-1 h-4 w-4 accent-[var(--color-gold)]" />
              <span>
                <span className="block text-sm font-semibold text-cream">{hi?["दैनिक राशिफल","दशा परिवर्तन","साढ़ेसाती और प्रमुख गोचर","त्योहार और व्रत"][i]:a.label}</span>
                <span className="block text-xs text-muted">{hi?["हर सुबह मुख्य कुंडली का ताराबल और वर्तमान दशा।","नई अंतर्दशा शुरू होने से एक सप्ताह पहले।","साढ़ेसाती या ढैया आरंभ होने से पहले।","प्रमुख त्योहारों, एकादशी और पूर्णिमा से एक दिन पहले।"][i]:a.note}</span>
              </span>
            </label>
          </li>
        ))}
      </ul>
      <p role="status" className="mt-2 text-xs text-muted">
        {status}
      </p>
    </div>
  );
}
