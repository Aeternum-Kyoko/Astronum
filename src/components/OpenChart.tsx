"use client";
import type { BirthParams } from "@/lib/birthParams";
import { recordParams } from "@/lib/chartRecord";
import { useLocale } from "@/lib/i18n/LocaleContext";
import type { ReactNode } from "react";

export type ChartPreferences = {
  ayanamsa: string;
  systems: string[];
  style?: "north" | "south";
  houses?: "whole" | "sripati";
};
export function openChart(
  input: BirthParams,
  hi: boolean,
  settings?: ChartPreferences,
  tab?: string,
) {
  const params = recordParams(input);
  if (!params.has("record")) {
    window.alert(
      hi
        ? "कुंडली खोलने के लिए इस टैब में संग्रहण की अनुमति दें।"
        : "Allow tab storage to reopen this chart.",
    );
    return;
  }
  if (settings) {
    params.set("ayanamsa", settings.ayanamsa);
    params.set(
      "drishti",
      settings.systems.includes("jaimini") ? "jaimini" : "parashari",
    );
    params.set("houses", settings.houses ?? "whole");
    params.set("layout", settings.style ?? "north");
  }
  if (tab) params.set("tab", tab);
  location.assign((hi ? "/hi" : "") + "/kundali?" + params);
}
export default function OpenChart({
  input,
  settings,
  tab,
  children,
  className,
}: {
  input: BirthParams;
  settings?: ChartPreferences;
  tab?: string;
  children: ReactNode;
  className?: string;
}) {
  const hi = useLocale() === "hi";
  return (
    <button
      type="button"
      className={className}
      onClick={() => openChart(input, hi, settings, tab)}
    >
      {children}
    </button>
  );
}
