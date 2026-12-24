"use client";

import { useId, useRef } from "react";
import { VARGA_KEYS, type VargaKey } from "@/lib/astrology/constants";
import { vargaInfo } from "@/lib/astrology/content";
import { useLocale } from "@/lib/i18n/LocaleContext";
import "./comparison-picker.css";

type Comparison = Exclude<VargaKey, "D1">;

export default function ComparisonPicker({
  value,
  onChoose,
}: {
  value: Comparison;
  onChoose: (key: Comparison) => void;
}) {
  const locale = useLocale();
  const label = locale === "hi" ? "D1 से तुलना करें" : "Compare D1 with";
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();

  function open() {
    const sheet = dialog.current;
    if (!sheet) return;
    sheet.showModal();
    const selected = sheet.querySelector<HTMLButtonElement>(
      '[aria-pressed="true"]',
    );
    selected?.focus({ preventScroll: true });
    selected?.scrollIntoView({ block: "nearest" });
  }

  return (
    <>
      <button
        type="button"
        className="comparison-trigger"
        aria-haspopup="dialog"
        aria-controls={id}
        onClick={open}
      >
        <span>{label}</span>
        <strong>
          {value} · {vargaInfo(value, locale).title}
        </strong>
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
          <path
            d="m3 6 5 5 5-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
          />
        </svg>
      </button>
      <dialog
        id={id}
        ref={dialog}
        className="comparison-sheet"
        aria-label={label}
        onClick={(e) => {
          if (e.target === e.currentTarget) dialog.current?.close();
        }}
      >
        <div>
          <div className="comparison-heading">
            <strong>{label}</strong>
            <button
              type="button"
              aria-label={locale === "hi" ? "बंद करें" : "Close"}
              onClick={() => dialog.current?.close()}
            >
              ×
            </button>
          </div>
          <div className="comparison-options">
            {VARGA_KEYS.filter((key) => key !== "D1").map((key) => (
              <button
                key={key}
                type="button"
                aria-pressed={value === key}
                onClick={() => {
                  dialog.current?.close();
                  onChoose(key);
                }}
              >
                <b>{key}</b>
                <span>{vargaInfo(key, locale).title}</span>
                {key === value && <span aria-hidden="true">✓</span>}
              </button>
            ))}
          </div>
        </div>
      </dialog>
    </>
  );
}
