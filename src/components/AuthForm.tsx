"use client";

import { recover } from "@/lib/chartRecord";
import { useLocale } from "@/lib/i18n/LocaleContext";
import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AUTH_CHANGED_EVENT, safeRedirectPath } from "@/lib/safeRedirect";

export default function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const hi = useLocale() === "hi";
  const L = (en: string, hindi: string) => (hi ? hindi : en);
  const searchParams = useSearchParams();
  const next = safeRedirectPath(
    searchParams.get("next"),
    hi ? "/hi/account" : "/account",
  );
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const isSignup = mode === "signup";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          isSignup ? { name, email, password } : { email, password },
        ),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok)
        throw Error(
          hi
            ? res.status === 429
              ? "कुछ देर बाद पुनः प्रयास करें।"
              : res.status === 409
                ? "इस ईमेल का खाता पहले से है। लॉग इन करें।"
                : isSignup
                  ? "नाम, ईमेल और पासवर्ड जाँचें।"
                  : "ईमेल या पासवर्ड सही नहीं है।"
            : (data.error ?? "Something went wrong"),
        );
      window.dispatchEvent(new Event(AUTH_CHANGED_EVENT));
      let pending;
      try {
        pending = JSON.parse(
          sessionStorage.getItem("save-after-login") ?? "null",
        );
        sessionStorage.removeItem("save-after-login");
      } catch {
        /* sign-in also works without tab storage */
      }
      if (pending && pending.next === next && pending.until > Date.now()) {
        const params = new URL(next, location.origin).searchParams;
        const birth = recover(params);
        if (birth && params.get("record") === pending.record) {
          const saved = await fetch("/api/charts", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ...birth, settings: pending.settings }),
          });
          if (!saved.ok)
            throw Error(
              L(
                "Signed in, but the chart could not be saved. Return to the chart and retry.",
                "लॉग इन हो गया, लेकिन कुंडली सहेजी नहीं गई। कुंडली पर लौटकर पुनः प्रयास करें।",
              ),
            );

        }
      }
      location.replace(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setLoading(false);
    }
  }

  const otherHref = `${hi ? "/hi" : ""}${isSignup ? "/login" : "/signup"}${next !== "/today" ? `?next=${encodeURIComponent(next)}` : ""}`;

  return (
    <form
      onSubmit={handleSubmit}
      className="card-edge w-full rounded-3xl p-7 md:p-9"
    >
      <h1 className="font-display text-3xl text-cream">
        {isSignup
          ? L("Create your account", "अपना खाता बनाएँ")
          : L("Welcome back", "स्वागत है")}
      </h1>
      <p className="mt-2 text-sm text-muted">
        {isSignup
          ? L(
              "Save the charts of everyone you care about and open them in one tap.",
              "परिवार की कुंडलियाँ सहेजें और एक स्पर्श में खोलें।",
            )
          : L(
              "Sign in to see your saved charts.",
              "अपनी सहेजी हुई कुंडलियाँ देखने के लिए लॉग इन करें।",
            )}
      </p>

      <div className="mt-6 space-y-4">
        {isSignup && (
          <Field label={L("Name", "नाम")}>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
              className="input"
            />
          </Field>
        )}
        <Field label={L("Email", "ईमेल")}>
          <input
            required
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            className="input"
          />
        </Field>
        <Field label={L("Password", "पासवर्ड")}>
          <input
            required
            type="password"
            minLength={isSignup ? 8 : undefined}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={isSignup ? "new-password" : "current-password"}
            className="input"
          />
          {isSignup ? (
            <span className="mt-1.5 block text-xs text-muted">
              {L("At least 8 characters.", "कम से कम 8 अक्षर।")}
            </span>
          ) : (
            <Link
              href="/forgot-password"
              className="mt-1.5 block text-right text-xs font-semibold text-gold-bright hover:text-gold"
            >
              {L("Forgot password?", "पासवर्ड भूल गए?")}
            </Link>
          )}
        </Field>
      </div>

      {error && (
        <p
          role="alert"
          className="mt-5 rounded-xl border border-rose/30 bg-rose/5 px-4 py-3 text-sm text-rose"
        >
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="mt-6 w-full rounded-full bg-gold px-6 py-3.5 text-base font-semibold text-on-gold transition-colors hover:bg-gold-bright disabled:opacity-70"
      >
        {loading
          ? isSignup
            ? L("Creating account…", "खाता बन रहा है…")
            : L("Signing in…", "लॉग इन हो रहा है…")
          : isSignup
            ? L("Create account", "खाता बनाएँ")
            : L("Sign in", "लॉग इन करें")}
      </button>

      <p className="mt-5 text-center text-sm text-muted">
        {isSignup
          ? L("Already have an account?", "पहले से खाता है?")
          : L("New here?", "नए उपयोगकर्ता हैं?")}{" "}
        <Link
          href={otherHref}
          className="font-semibold text-gold-bright hover:text-gold"
        >
          {isSignup
            ? L("Sign in", "लॉग इन करें")
            : L("Create an account", "खाता बनाएँ")}
        </Link>
      </p>
    </form>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold text-muted">
        {label}
      </span>
      {children}
    </label>
  );
}
