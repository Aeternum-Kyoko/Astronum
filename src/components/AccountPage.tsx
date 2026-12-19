import Link from "next/link";
import { redirect } from "next/navigation";
import { DateTime } from "luxon";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/currentUser";
import OpenChart from "@/components/OpenChart";
import { readAstrologySettings } from "@/lib/astrology/settings";
import {
  AlertSettings,
  DeleteChartButton,
  ProfileControls,
  SignOutButton,
} from "@/components/AccountActions";

export async function Account({ hi }: { hi: boolean }) {
  const L = (en: string, hindi: string) => (hi ? hindi : en);
  const user = await getCurrentUser();
  if (!user)
    redirect(hi ? "/hi/login?next=/hi/account" : "/login?next=/account");

  const charts = await prisma.savedChart.findMany({
    where: { userId: user.id },
    orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
  });
  const prefs = await prisma.user.findUnique({
    where: { id: user.id },
    select: {
      notifyDaily: true,
      notifyDasha: true,
      notifyTransits: true,
      notifyFestivals: true,
    },
  });

  return (
    <section className="mx-auto max-w-4xl px-5 py-14 md:py-20">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-gold-bright">
            {L("My account", "मेरा खाता")}
          </p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-cream md:text-4xl">
            {L("Namaste", "नमस्ते")}, {user.name.split(" ")[0]}
          </h1>
          <p className="mt-2 text-sm text-muted">{user.email}</p>
        </div>
        <Link className="text-gold-bright" href={(hi?"/hi":"")+"/palmistry#palm-history"}>{L("Palm readings","हस्तरेखा संग्रह")} →</Link>
        <SignOutButton />
      </header>

      <div className="mt-10 flex items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-cream">
            {L("Family profiles", "परिवार की कुंडलियाँ")}
          </h2>
          <p className="mt-1 text-sm text-muted">
            {L(
              "Your default profile fills in every tool and drives your daily page and emails.",
              "दैनिक राशिफल और ईमेल के लिए मुख्य कुंडली का उपयोग होता है।",
            )}
          </p>
        </div>
        <Link
          href={hi ? "/hi/kundali" : "/kundali"}
          className="text-sm font-semibold text-gold-bright hover:text-gold"
        >
          {L("+ New kundli", "+ नई कुंडली")}
        </Link>
      </div>

      {charts.length === 0 ? (
        <div className="mt-5 rounded-2xl border border-dashed border-border p-10 text-center">
          <p className="text-sm text-muted">
            {L(
              "Generate a Kundli and select Save chart to keep it here.",
              "नई कुंडली बनाकर ‘कुंडली सहेजें’ चुनें।",
            )}
          </p>
          <Link
            href={hi ? "/hi/kundali" : "/kundali"}
            className="mt-5 inline-block rounded-full bg-gold px-6 py-2.5 text-sm font-semibold text-on-gold hover:bg-gold-bright"
          >
            {L("Generate a kundli", "कुंडली बनाएँ")}
          </Link>
        </div>
      ) : (
        <ul className="mt-5 grid gap-3 md:grid-cols-2">
          {charts.map((c) => (
            <li
              key={c.id}
              className={`card-edge flex flex-col gap-3 rounded-2xl p-5 ${c.isDefault ? "ring-1 ring-gold/60" : ""}`}
            >
              <div className="min-w-0">
                <p className="truncate font-semibold text-cream">{c.name}</p>
                <p className="mt-1 break-words text-sm text-muted">
                  {DateTime.fromISO(c.date).setLocale(hi?"hi":"en").toFormat("d LLL yyyy")} · {c.time} ·{" "}
                  {c.place} ·{" "}
                  {c.timeAccuracy === "approximate"
                    ? L("Approximate", "अनुमानित")
                    : L("Recorded", "दर्ज")}{" "}
                  · {readAstrologySettings(c.astrologySettings).ayanamsa}
                </p>
              </div>
              <ProfileControls
                id={c.id}
                relation={c.relation}
                isDefault={c.isDefault}
              />
              <div className="flex flex-wrap gap-2">
                <Link
                  href={`/horoscope/personal?profile=${c.id}`}
                  className="rounded-full border border-border px-4 py-1.5 text-sm font-semibold text-cream hover:border-gold"
                >
                  {L("Today", "आज")}
                </Link>
                <OpenChart
                  input={{
                    ...c,
                    timeAccuracy:
                      c.timeAccuracy === "approximate"
                        ? "approximate"
                        : "recorded",
                  }}
                  settings={readAstrologySettings(c.astrologySettings)}
                  className="rounded-full bg-gold px-4 py-1.5 text-sm font-semibold text-on-gold hover:bg-gold-bright"
                >
                  {L("Open", "खोलें")}
                </OpenChart>
                <DeleteChartButton id={c.id} name={c.name} />
              </div>
            </li>
          ))}
        </ul>
      )}

      <section className="card-edge mt-10 rounded-2xl p-6">
        <h2 className="text-xl font-bold text-cream">
          {L("Email alerts", "ईमेल सूचनाएँ")}
        </h2>
        <p className="mt-1 text-sm text-muted">
          {L("Sent to", "ईमेल पता")} {user.email}.{" "}
          {L(
            "Every email has a one-click unsubscribe link.",
            "हर ईमेल में सदस्यता बंद करने का लिंक है।",
          )}
        </p>
        <div className="mt-4">
          <AlertSettings
            initial={
              prefs ?? {
                notifyDaily: false,
                notifyDasha: false,
                notifyTransits: false,
                notifyFestivals: false,
              }
            }
          />
        </div>
      </section>

      <p className="mt-8 text-center text-sm">
        <Link
          href="/today"
          className="font-semibold text-gold-bright hover:underline"
        >
          {L("Go to Today for you", "आज का राशिफल देखें")}
        </Link>
      </p>
    </section>
  );
}
