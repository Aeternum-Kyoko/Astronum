"use client";
import { useEffect, useState } from "react";
import type { Entry, Report } from "@/lib/palmistry/archive";
export type Pin = { data: Report; photo?: string };
export function PalmArchive({
  hi,
  report,
  pin,
  onPin,
  photo,
  onNext,
}: {
  hi: boolean;
  report?: Report;
  pin: Pin | null;
  onPin: (p: Pin | null) => void;
  photo?: string;
  onNext?: () => void;
}) {
  const L = (a: string, b: string) => (hi ? b : a);
  const [list, setList] = useState<Entry[]>([]);
  const [selected, setSelected] = useState("");
  const [state, setState] = useState("loading");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [agree, setAgree] = useState(false);
  const current = list.find((r) => r.id === selected);
  const endpoint = "/api/palm-reports";
  const side = (v: string) =>
    v === "Left"
      ? L("Left", "बायाँ")
      : v === "Right"
        ? L("Right", "दायाँ")
        : L("Either", "दोनों");
  useEffect(() => {
    const ctrl = new AbortController();
    fetch(endpoint, { signal: ctrl.signal, cache: "no-store" })
      .then(async (r) => {
        if (r.status === 401) return setState("guest");
        if (!r.ok) throw Error();
        setList(await r.json());
        setState("ready");
      })
      .catch(() => {
        if (!ctrl.signal.aborted) setState("offline");
      });
    return () => ctrl.abort();
  }, []);
  async function update(id?: string) {
    if (id && !confirm(L("Delete this saved reading?", "यह पाठ मिटाएँ?")))
      return;
    if (!id && (!agree || !report)) return;
    setBusy(true);
    setMessage("");
    try {
      const res = await fetch(
        endpoint + (id ? "?id=" + encodeURIComponent(id) : ""),
        id
          ? { method: "DELETE" }
          : {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(report),
            },
      );
      if (res.status === 401) {
        setState("guest");
        setList([]);
        return;
      }
      if (res.status === 409)
        return setMessage(
          L(
            "30 readings saved. Delete one to make room.",
            "30 पाठ सहेजे हैं। एक हटाएँ।",
          ),
        );
      if (!res.ok) throw Error();
      if (id) {
        if (current?.data === pin?.data) onPin(null);
        setList((l) => l.filter((v) => v.id !== id));
        setSelected("");
        setMessage(L("Deleted", "हटा दिया"));
      } else if (report) {
        const saved = await res.json();
        setList((l) => [{ ...saved, data: report }, ...l]);
        setAgree(false);
        setMessage(L("Saved to your account", "खाते में सहेजा"));
      }
    } catch {
      setMessage(
        L(
          "Could not update your account. Try again.",
          "खाता अपडेट नहीं हुआ। पुनः प्रयास करें।",
        ),
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="hasta-panel" id="palm-history">
      <h2>{L("Compare & save", "तुलना और संग्रह")}</h2>
      {report && (
        <div className="hasta-tools">
          <button
            onClick={() => {
              onPin({ data: report, photo });
              onNext?.();
            }}
          >
            {L("Keep this hand & scan another", "यह हाथ रखें और दूसरा स्कैन करें")} →
          </button>
          <button onClick={() => window.print()}>
            {L("Print / Save PDF", "प्रिंट / पीडीएफ सहेजें")}
          </button>
        </div>
      )}
      {pin && (
        <div className="hasta-tools">
          <strong>
            {L("In memory", "अस्थायी")} · {side(pin.data.hand)}
          </strong>
          <button onClick={() => onPin(null)}>
            {L("Clear comparison", "तुलना हटाएँ")}
          </button>
        </div>
      )}
      {pin && report && (
        <>
          {pin.photo && photo && (
            <div className="hasta-pair">
              {[pin.photo, photo].map((src, i) => (
                /* eslint-disable-next-line @next/next/no-img-element -- in-memory previews */
                <img
                  key={i}
                  src={src}
                  alt={side(i ? report.hand : pin.data.hand)}
                />
              ))}
            </div>
          )}
          <p>
            {L("Shared observations", "समान अवलोकन")} ·{" "}
            {
              report.sections.filter(
                (v) =>
                  !v.id.startsWith("area") &&
                  pin.data.sections.some(
                    (other) => other.id === v.id && other.value === v.value,
                  ),
              ).length
            }{" "}
            {pin.data.language !== report.language &&
              L(
                " · Text is compared in the original language.",
                " · तुलना मूल भाषा में होती है।",
              )}
          </p>
          <div className="hasta-compare">
            <div>
              <b>{L("Feature", "संकेत")}</b>
              {[pin.data, report].map((r, i) => (
                <b key={i}>
                  {i ? L("Current", "अभी") : L("Previous", "पहले")} ·{" "}
                  {side(r.hand)} {r.dominant === r.hand ? "✦" : ""}
                </b>
              ))}
            </div>
            {Array.from(
              new Set(
                [...report.sections, ...pin.data.sections].map((r) => r.id),
              ),
            )
              .filter((id) => !id.startsWith("area"))
              .map((id) => {
                const prev = pin.data.sections.find((r) => r.id === id),
                  now = report.sections.find((r) => r.id === id);
                return (
                  <div
                    key={id}
                    data-shared={!!prev && prev.value === now?.value}
                  >
                    <strong>{now?.title ?? prev?.title}</strong>
                    <span>{prev?.value ?? "—"}</span>
                    <span>{now?.value ?? "—"}</span>
                  </div>
                );
              })}
          </div>
          <p>
            {L(
              "✦ Dominant hand. Pose, focus and lighting can change what is visible.",
              "✦ प्रमुख हाथ। मुद्रा, फ़ोकस और रोशनी से दृश्यता बदल सकती है।",
            )}
          </p>
        </>
      )}
      {state === "guest" && (
        <p>
          <a
            target="_blank"
            rel="noopener"
            href={
              (hi ? "/hi" : "") +
              "/login?next=" +
              (hi ? "/hi" : "") +
              "/palmistry"
            }
          >
            {L("Sign in to access saved readings ↗", "सहेजे पाठ के लिए प्रवेश करें ↗")}
          </a>{" "}
          ·{" "}
          <button
            onClick={async () => {
              const res = await fetch(endpoint, { cache: "no-store" }).catch(
                () => null,
              );
              if (res?.ok) {
                setList(await res.json());
                setState("ready");
              } else setMessage(L("Sign in first", "पहले प्रवेश करें"));
            }}
          >
            {L("Refresh after sign-in", "प्रवेश के बाद रीफ़्रेश करें")}
          </button>
        </p>
      )}
      {state === "offline" && (
        <p>{L("Account history unavailable", "खाता संग्रह उपलब्ध नहीं है")}</p>
      )}
      {state === "ready" && (
        <>
          {report && (
            <div className="hasta-tools">
              <label>
                <input
                  type="checkbox"
                  checked={agree}
                  onChange={(e) => setAgree(e.target.checked)}
                />{" "}
                {L(
                  "Save this text reading including any chart interpretations to my account. No photos.",
                  "चार्ट के विश्लेषण सहित केवल पाठ मेरे खाते में सहेजें। तस्वीर नहीं।",
                )}
              </label>
              <button disabled={!agree || busy} onClick={() => update()}>
                {L("Save reading", "पाठ सहेजें")}
              </button>
            </div>
          )}
          <label>
            {L("Saved readings", "सहेजे पाठ")} · {list.length}{" "}
            <select
              value={selected}
              onChange={(e) => setSelected(e.target.value)}
            >
              <option value="">{L("Choose a reading", "पाठ चुनें")}</option>
              {list.map((r) => (
                <option key={r.id} value={r.id}>
                  {side(r.data.hand)} ·{" "}
                  {new Date(r.createdAt).toLocaleString(hi ? "hi-IN" : "en-IN")}{" "}
                  · {r.data.language}
                </option>
              ))}
            </select>
          </label>
          {current && (
            <>
              <div className="hasta-tools">
                <button onClick={() => onPin({ data: current.data })}>
                  {L("Use for comparison", "तुलना के लिए चुनें")}
                </button>
                <button disabled={busy} onClick={() => update(current.id)}>
                  {L("Delete", "हटाएँ")}
                </button>
              </div>
              <p>{current.data.summary}</p>
              {current.data.sections.map((r) => (
                <details key={r.id}>
                  <summary>
                    {r.title} · {r.value}
                  </summary>
                  <p>{r.detail}</p>
                </details>
              ))}
            </>
          )}
        </>
      )}
      <p role="status">{message}</p>
    </section>
  );
}
