import type { ReactNode } from "react";

const engravings: Record<string, ReactNode> = {
  kundli: <><path d="M5 5h22v22H5zM5 5l22 22M27 5 5 27M16 5l11 11-11 11-11-11z"/><circle cx="16" cy="16" r="2" fill="currentColor"/></>,
  matching: <><path d="M7 26c0-10 15-11 15-19M25 26C25 16 10 15 10 7M4 26h6m12 0h6M11 15l10 3m-10 1 10-3"/><circle cx="10" cy="6" r="3"/><circle cx="22" cy="6" r="3"/></>,
  horoscope: <><path d="M18 4C7 2 2 16 9 23c5 5 14 3 17-3C15 23 10 11 18 4Z"/><path d="m24 4 1 3 3 1-3 1-1 3-1-3-3-1 3-1zM5 27h16"/></>,
  personal: <><circle cx="16" cy="12" r="4"/><path d="M8 25v-2a8 8 0 0 1 16 0v2zM5 18a12 12 0 0 1 22 0M16 3v2"/></>,
  panchang: <><path d="M5 7h22v17H5zM3 11h26M3 21h26M8 16h2m2 0h2m2 0h2m2 0h2m2 0h1M16 24v5m-2 0h4"/><circle cx="16" cy="5" r="2"/></>,
  festivals: <><path d="M5 20h22c-1 5-6 8-11 8S6 25 5 20Zm4 3h14M16 17c-7-3-1-9 0-13 6 6 7 11 0 13ZM4 14l2 1m20 0 2-1M16 2v1"/></>,
  muhurat: <><path d="M6 4h20M6 28h20M9 4v4c0 4 7 6 7 8s-7 4-7 8v4m14-24v4c0 4-7 6-7 8s7 4 7 8v4M12 25l4-4 4 4zM11 9h10"/></>,
  sadeSati: <><circle cx="16" cy="16" r="7"/><ellipse cx="16" cy="16" rx="15" ry="4.5" transform="rotate(-32 16 16)"/><path d="M8 5v4M6 7h4m15 15v4m-2-2h4"/></>,
  numerology: <><circle cx="16" cy="16" r="12"/><path d="M6 10h20M6 22h20M10 6v20M22 6v20"/><text x="16" y="20" textAnchor="middle" fontSize="13" fill="currentColor" stroke="none">९</text></>,
  palmistry: <><path d="M11 28c-2-4-5-6-7-11-1-3 1-4 3-2l3 3V8a2 2 0 0 1 4 0v6-9a2 2 0 0 1 4 0v9-7a2 2 0 0 1 4 0v8-5a2 2 0 0 1 4 0v9c0 5-3 7-4 9zM11 19c4-3 9-3 13 0m-8 7c0-3 1-5 4-7"/></>,
  rectification: <><circle cx="16" cy="17" r="11"/><path d="M16 9v8l5 3M12 3h8M16 3v3M5 17h3m16 0h3M16 25v3"/></>,
  vastu: <><path d="M5 5h22v22H5zM12 5v22m8-22v22M5 12h22M5 20h22"/><path d="m16 12 4 4-4 4-4-4z" fill="currentColor" fillOpacity=".3"/></>,
  learn: <><path d="M16 9c-3-5-8-5-13-4v19c5-1 10-1 13 3 3-4 8-4 13-3V5c-5-1-10-1-13 4Zm0 0v18M6 10c3 0 5 0 7 2m-7 3c3 0 5 0 7 2m6-5c2-2 4-2 7-2m-7 7c2-2 4-2 7-2"/></>,
  research: <><path d="M5 3h18v25H5zM8 7h11M8 11h8M8 24h10m6-5 5 7"/><circle cx="21" cy="16" r="5"/><path d="M21 13v6m-3-3h6"/></>,
};

export default function ToolIcon({ name, className = "h-6 w-6" }: { name: string; className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
      {engravings[name] ?? engravings.kundli}
    </svg>
  );
}
