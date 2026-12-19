"use client";
import { isValidElement, useState, type ReactNode } from "react";
import { DateTime } from "luxon";
import { researchHindi } from "@/lib/i18n/researchHindi";
import { useLocale } from "@/lib/i18n/LocaleContext";
import { useAnalysis } from "./AnalysisContext";
import "./research.css";

function LocalText({ value }: { value: ReactNode }) {
  const hi = useLocale() === "hi";
  return hi && typeof value === "string" ? researchHindi(value) : value;
}
export function Research({
  children,
  kind,
}: {
  children: ReactNode;
  kind: string;
}) {
  return (
    <div className="research-workbench" data-workbench={kind}>
      {children}
    </div>
  );
}
export function Panel({
  title,
  description,
  children,
  actions,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <section className="research-panel">
      <header>
        <div>
          <h3>
            <LocalText value={title} />
          </h3>
          {description && (
            <p>
              <LocalText value={description} />
            </p>
          )}
        </div>
        {actions}
      </header>
      {children}
    </section>
  );
}
export function Facts({
  items,
}: {
  items: { label: string; value: ReactNode; note?: string }[];
}) {
  return (
    <dl className="research-facts">
      {items.map((item) => (
        <div key={item.label}>
          <dt>
            <LocalText value={item.label} />
          </dt>
          <dd>
            <LocalText value={item.value} />
          </dd>
          {item.note && (
            <small>
              <LocalText value={item.note} />
            </small>
          )}
        </div>
      ))}
    </dl>
  );
}
export function Tabs<T extends string>({
  value,
  onChange,
  items,
  label,
}: {
  value: T;
  onChange: (v: T) => void;
  items: { key: T; label: string }[];
  label: string;
}) {
  return (
    <div className="research-tabs" role="group" aria-label={label}>
      {items.map((item) => (
        <button
          type="button"
          key={item.key}
          aria-pressed={value === item.key}
          onClick={() => onChange(item.key)}
          onKeyDown={(event) => {
            const buttons = Array.from(
              event.currentTarget.parentElement!.querySelectorAll("button"),
            );
            const index = buttons.indexOf(event.currentTarget);
            const target: Record<string, number> = {
              Home: 0,
              End: buttons.length - 1,
              ArrowLeft: (index + buttons.length - 1) % buttons.length,
              ArrowRight: (index + 1) % buttons.length,
            };
            if (!Object.hasOwn(target, event.key)) return;
            event.preventDefault();
            buttons[target[event.key]].focus();
            buttons[target[event.key]].click();
          }}
        >
          <LocalText value={item.label} />
        </button>
      ))}
    </div>
  );
}
type TableProps = { caption: string; columns: string[]; rows: ReactNode[][] };
function cellText(node: ReactNode): string {
  if (Array.isArray(node)) return node.map(cellText).join("");
  if (isValidElement<{ children?: ReactNode }>(node))
    return cellText(node.props.children);
  return typeof node === "number" || typeof node === "string"
    ? String(node)
    : "";
}
export function Table(props: TableProps) {
  return (
    <DataTable key={props.caption + JSON.stringify(props.columns)} {...props} />
  );
}
function DataTable(props: TableProps) {
  const hi = useLocale() === "hi";
  const caption = hi ? researchHindi(props.caption) : props.caption;
  const columns = hi ? props.columns.map(researchHindi) : props.columns;
  const rows = hi
    ? props.rows.map((row) =>
        row.map((cell) =>
          typeof cell === "string" ? researchHindi(cell) : cell,
        ),
      )
    : props.rows;
  const [query, setQuery] = useState("");
  const [all, setAll] = useState(false);
  const [sort, setSort] = useState(0);
  const searchable = rows.length > 10;
  const needle = query.trim().toLocaleLowerCase();
  const matches =
    searchable && needle
      ? rows.filter((row) =>
          row.some((cell) =>
            cellText(cell).toLocaleLowerCase().includes(needle),
          ),
        )
      : rows;
  const collator = new Intl.Collator(hi ? "hi" : "en", {
    numeric: true,
    sensitivity: "base",
  });
  const col = Math.abs(sort) - 1;
  const ordered = sort
    ? [...matches].sort((a, b) => {
        const first = cellText(a[col]).trim(),
          second = cellText(b[col]).trim();
        const number = /^[+-]?\d+(?:\.\d+)?[%°]?$/;
        return (
          Math.sign(sort) *
          (number.test(first) && number.test(second)
            ? parseFloat(first) - parseFloat(second)
            : collator.compare(first, second))
        );
      })
    : matches;
  const visible = all ? ordered : ordered.slice(0, 16);
  const sortable = columns.map(
    (_, i) =>
      rows.length > 1 &&
      rows.every((row) => {
        const text = cellText(row[i]);
        return text && !/\d{1,2}\s+[^\s\d]+\s+\d{4}/.test(text);
      }),
  );
  return (
    <div
      className="research-table"
      tabIndex={0}
      role="region"
      aria-label={caption}
    >
      <div className="study-filter">
        <strong>{caption}</strong>
        {searchable && (
          <>
            <input
              type="search"
              aria-label={hi ? "सारणी में खोजें" : "Filter " + caption}
              placeholder={hi ? "सारणी में खोजें" : "Filter table"}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            <span role="status">
              {visible.length} / {matches.length}
            </span>
            {matches.length > 16 && (
              <button type="button" onClick={() => setAll(!all)}>
                {all
                  ? hi
                    ? "कम दिखाएँ"
                    : "Show fewer"
                  : hi
                    ? "सभी दिखाएँ"
                    : "Show all"}
              </button>
            )}
          </>
        )}
        {(query || sort !== 0) && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setSort(0);
              setAll(false);
            }}
          >
            {hi ? "रीसेट" : "Reset"}
          </button>
        )}
      </div>
      <table>
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            {columns.map((c, i) => (
              <th
                key={i}
                scope="col"
                aria-sort={
                  col === i
                    ? sort > 0
                      ? "ascending"
                      : "descending"
                    : undefined
                }
              >
                {sortable[i] ? (
                  <button
                    className="sort-field"
                    type="button"
                    onClick={() =>
                      setSort(col !== i ? i + 1 : sort > 0 ? -sort : 0)
                    }
                  >
                    {c}{" "}
                    <span aria-hidden="true">
                      {col !== i ? "↕" : sort > 0 ? "↑" : "↓"}
                    </span>
                  </button>
                ) : (
                  c
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {visible.map((row) => (
            <tr key={rows.indexOf(row)}>
              {row.map((cell, j) =>
                j === 0 ? (
                  <th key={j} scope="row">
                    {cell}
                  </th>
                ) : (
                  <td key={j} data-column={columns[j]}>
                    {cell ?? "—"}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
      {!matches.length && (
        <p className="research-empty">
          {needle
            ? hi
              ? "कोई पंक्ति नहीं मिली।"
              : "No matching rows."
            : hi
              ? "इस चयन के लिए कोई परिणाम नहीं है।"
              : "No results for this selection."}
        </p>
      )}
    </div>
  );
}
export function Disclosure({
  title,
  children,
  open = false,
}: {
  title: string;
  children: ReactNode;
  open?: boolean;
}) {
  return (
    <details className="research-disclosure" open={open}>
      <summary>
        <LocalText value={title} />
      </summary>
      <div>{children}</div>
    </details>
  );
}
export function Notes({ items }: { items: readonly string[] }) {
  return (
    <ul className="research-notes">
      {items.map((text, i) => (
        <li key={i}>
          <LocalText value={text} />
        </li>
      ))}
    </ul>
  );
}
export function Empty({
  text = "Preparing this calculation…",
}: {
  text?: string;
}) {
  return (
    <div className="research-empty" role="status">
      <LocalText value={text} />
    </div>
  );
}
export function Meter({
  value,
  max = 100,
  label,
  note,
}: {
  value: number;
  max?: number;
  label: string;
  note?: string;
}) {
  const percent = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div className="research-meter">
      <div>
        <strong>
          <LocalText value={label} />
        </strong>
        <span>
          {value.toFixed(1)}
          {max === 100 ? " / 100" : ""}
        </span>
      </div>
      <div
        className="research-meter-track"
        data-minimum={max !== 100 || undefined}
        aria-hidden="true"
      >
        <i style={{ width: `${percent}%` }} />
      </div>
      {note && (
        <p>
          <LocalText value={note} />
        </p>
      )}
    </div>
  );
}
export function useResearchCopy() {
  const locale = useLocale();
  return {
    locale,
    hi: locale === "hi",
    L: (en: string, hi: string) => (locale === "hi" ? hi : en),
  };
}
export function useDateLabel() {
  const a = useAnalysis();
  const locale = useLocale();
  return (v: Date | string, time = false) =>
    DateTime.fromJSDate(new Date(v))
      .setZone(a?.zone ?? "Asia/Kolkata")
      .setLocale(locale)
      .toFormat(time ? "dd LLL yyyy · HH:mm" : "dd LLL yyyy");
}
export function EvidenceList({
  items,
}: {
  items: { text: string; points?: number; source?: string }[];
}) {
  return (
    <ul className="research-evidence">
      {items.map((item, i) => (
        <li key={i}>
          <p>
            <LocalText value={item.text} />
          </p>
          <span>
            {item.source}
            {item.points !== undefined
              ? ` · ${item.points > 0 ? "+" : ""}${item.points}`
              : ""}
          </span>
        </li>
      ))}
    </ul>
  );
}
export function Search({
  label,
  onChange,
  value,
}: {
  label: string;
  value: string;
  onChange: (s: string) => void;
}) {
  return (
    <input
      className="research-search"
      type="search"
      value={value}
      placeholder={label}
      aria-label={label}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}
export function TopicChips({
  items,
  onSelect,
}: {
  items: string[];
  onSelect: (item: string) => void;
}) {
  const [active, setActive] = useState("");
  return (
    <div className="research-tabs">
      {items.map((item) => (
        <button
          type="button"
          key={item}
          aria-pressed={active === item}
          onClick={() => {
            setActive(item);
            onSelect(item);
          }}
        >
          {item}
        </button>
      ))}
    </div>
  );
}
