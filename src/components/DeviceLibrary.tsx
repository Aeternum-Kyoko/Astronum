"use client";
import { useRef, useState } from "react";
import {
  libraryEntries,
  removeChart,
  type ChartSummary,
} from "@/lib/offlineCharts";
import { recordParams } from "@/lib/chartRecord";
import "./phone.css";

export default function DeviceLibrary({
  hi,
  children,
  onPick,
}: {
  hi: boolean;
  children?: React.ReactNode;
  onPick?: (entry: ChartSummary) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [rows, setRows] = useState<ChartSummary[]>([]);
  const [query, search] = useState("");
  const [limit, show] = useState(15);
  const [error, fail] = useState(false);
  const [busy, loading] = useState(false);
  const [auto, toggle] = useState(true);
  const [pending, confirm] = useState("");
  const title = hi ? "इस डिवाइस की कुंडलियाँ" : "Device library";
  async function open() {
    dialog.current?.showModal();
    search("");
    show(15);
    confirm("");
    fail(false);
    loading(true);
    try {
      toggle(localStorage.getItem("charts-private") !== "1");
    } catch {
      fail(true);
    }
    try {
      setRows(await libraryEntries());
    } catch {
      fail(true);
    } finally {
      loading(false);
    }
  }
  const matches = rows.filter(({ input: i, method }) =>
    [i.name, i.date, i.time, i.place, method]
      .join(" ")
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  return (
    <>
      <button
        type="button"
        className="device-open"
        aria-haspopup="dialog"
        onClick={open}
      >
        {children ?? title}
      </button>
      <dialog
        ref={dialog}
        className="device-library"
        aria-label={title}
        onClick={(e) => {
          if (e.target === e.currentTarget) dialog.current?.close();
        }}
      >
        <div>
          <div className="library-title">
            <h2>{title}</h2>
            <button
              type="button"
              aria-label={hi ? "बंद करें" : "Close"}
              onClick={() => dialog.current?.close()}
            >
              ×
            </button>
          </div>
          <input
            type="search"
            aria-label={hi ? "कुंडली खोजें" : "Search charts"}
            placeholder={hi ? "नाम, तारीख या शहर" : "Name, date or city"}
            value={query}
            onChange={(e) => {
              search(e.target.value);
              show(15);
              confirm("");
            }}
          />
          <label>
            <input
              type="checkbox"
              checked={auto}
              onChange={() => {
                try {
                  localStorage.setItem("charts-private", auto ? "1" : "0");
                  toggle(!auto);
                } catch {
                  fail(true);
                }
              }}
            />
            {hi
              ? "खोली गई कुंडलियाँ स्वतः सहेजें"
              : "Automatically save charts I open"}
          </label>
          <p>
            {hi
              ? "इस ब्राउज़र का उपयोग करने वाला कोई भी व्यक्ति इन्हें देख सकता है। साइट डेटा हटाने पर ये मिट जाएँगी।"
              : "Anyone using this browser can read these charts. Clearing site data removes them. Sign in and save separately for a cloud copy."}
          </p>
          {error && (
            <p role="alert">
              {hi
                ? "स्टोरेज उपलब्ध नहीं है।"
                : "Check your browser storage permissions."}
            </p>
          )}
          <strong role="status">
            {busy ? "…" : matches.length + " / " + rows.length}
          </strong>
          {!busy && !matches.length && (
            <p>{hi ? "कोई कुंडली नहीं मिली।" : "No charts found."}</p>
          )}
          {!busy &&
            matches.slice(0, limit).map((entry) => {
              const { key, input: i, method } = entry;
              return (
                <article key={key}>
                  <button
                    type="button"
                    onClick={() => {
                      if (onPick) {
                        dialog.current?.close();
                        onPick(entry);
                        return;
                      }
                      const q = recordParams(i);
                      if (!q.has("record")) return fail(true);
                      q.set("ayanamsa", method ?? "lahiri");
                      location.assign((hi ? "/hi" : "") + "/kundali?" + q);
                    }}
                  >
                    <strong>{i.name}</strong>
                    <small>
                      {i.date} · {i.time}{" "}
                      {i.timeAccuracy === "approximate" &&
                        (hi ? "अनुमानित" : "Approx.")}
                    </small>
                    <small>
                      {i.place} · {method}
                    </small>
                  </button>
                  {pending === key ? (
                    <div>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await removeChart(key);
                            setRows((r) => r.filter((c) => c.key !== key));
                            confirm("");
                          } catch {
                            fail(true);
                          }
                        }}
                      >
                        {hi ? "हटाएँ" : "Delete"}
                      </button>
                      <button type="button" onClick={() => confirm("")}>
                        {hi ? "रद्द" : "Cancel"}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      aria-label={(hi ? "हटाएँ " : "Remove ") + i.name}
                      onClick={() => confirm(key)}
                    >
                      {hi ? "हटाएँ" : "Remove"}
                    </button>
                  )}
                </article>
              );
            })}
          {limit < matches.length && (
            <button type="button" onClick={() => show(limit + 15)}>
              {hi ? "और दिखाएँ" : "Show more"}
            </button>
          )}
        </div>
      </dialog>
    </>
  );
}
