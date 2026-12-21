"use client";
import { useEffect, useRef, useState } from "react";
import { network, type Layers } from "@/lib/palmistry/detail";
const modes = [
  ["Creases", "रेखाएँ"],
  ["Ink", "स्याही"],
  ["Direction", "दिशा"],
  ["Contrast", "कंट्रास्ट"],
  ["Relief", "उभार"],
  ["Original", "मूल"],
];
type Scan = { pixels: ImageData; layers: Layers };
export default function PalmImaging({
  hi,
  photo,
}: {
  hi: boolean;
  photo?: ImageData;
}) {
  const L = (en: string, h: string) => (hi ? h : en);
  const dialog = useRef<HTMLDialogElement>(null),
    canvas = useRef<HTMLCanvasElement>(null);
  const [photos, setPhotos] = useState<(File | ImageData)[]>([]);
  const [index, select] = useState(0),
    [scan, setScan] = useState<Scan>(),
    [error, fail] = useState(false);
  const [mode, view] = useState(0),
    [zoom, magnify] = useState(1),
    [sensitivity, tune] = useState(64),
    [minimum, filter] = useState(14),
    [angle, rotate] = useState(45),
    [split, compare] = useState(0);
  const [groups, count] = useState(0);
  const source = photos[index];
  useEffect(() => {
    if (!source) return;
    let alive = true;
    const worker = new Worker(
      new URL("./palmImaging.worker.ts", import.meta.url),
    );
    worker.onerror = () => {
      if (alive) fail(true);
    };
    async function processImage(src: File | ImageData) {
      const img =
        src instanceof File
          ? await createImageBitmap(src, { imageOrientation: "from-image" })
          : src;
      if (!alive) {
        if (img instanceof ImageBitmap) img.close();
        return;
      }
      const scale = Math.min(
        1,
        1800 / Math.max(img.width, img.height),
        Math.sqrt(1800000 / (img.width * img.height)),
      );
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * scale);
      c.height = Math.round(img.height * scale);
      const ctx = c.getContext("2d")!;
      if (img instanceof ImageData) {
        const raw = document.createElement("canvas");
        raw.width = img.width;
        raw.height = img.height;
        raw.getContext("2d")!.putImageData(img, 0, 0);
        ctx.drawImage(raw, 0, 0, c.width, c.height);
      } else {
        ctx.drawImage(img, 0, 0, c.width, c.height);
        img.close();
      }
      const pixels = ctx.getImageData(0, 0, c.width, c.height);
      worker.onmessage = (e: MessageEvent<Layers>) => {
        if (alive) setScan({ pixels, layers: e.data });
        worker.terminate();
      };
      worker.postMessage(pixels);
    }
    processImage(source).catch(() => {
      if (alive) fail(true);
    });
    return () => {
      alive = false;
      worker.terminate();
    };
  }, [source]);
  useEffect(() => {
    if (!scan || !canvas.current) return;
    const { layers: l, pixels } = scan;
    const ctx = canvas.current.getContext("2d")!;
    const result = ctx.createImageData(l.width, l.height);
    const out = result.data;
    const { keep, groups } = network(
      l,
      0.004 + 0.09 * ((100 - sensitivity) / 100) ** 2,
      minimum,
    );
    const cos = Math.cos((angle * Math.PI) / 180),
      sin = Math.sin((angle * Math.PI) / 180);
    for (let i = 0; i < keep.length; i++) {
      const j = i * 4;
      let r = pixels.data[j],
        g = pixels.data[j + 1],
        b = pixels.data[j + 2];
      if (i % l.width >= (split * l.width) / 100) {
        const on = keep[i] === 2;
        if (mode === 0) {
          const k = on ? 0.14 : 0.68;
          r = r * k + (on ? 218 : 0);
          g = g * k + (on ? 178 : 0);
          b = b * k + (on ? 55 : 0);
        }
        if (mode === 1) r = g = b = on ? 19 : 249;
        if (mode === 2) {
          const a = l.angle[i] * 2;
          r = on ? 160 + 95 * Math.cos(a) : 9;
          g = on ? 160 + 95 * Math.cos(a + 2.094) : 29;
          b = on ? 160 + 95 * Math.cos(a - 2.094) : 34;
        }
        if (mode === 3) r = g = b = l.contrast[i];
        if (mode === 4)
          r = g = b = 132 + 1150 * (cos * l.dx[i] + sin * l.dy[i]);
      }
      out[j] = r;
      out[j + 1] = g;
      out[j + 2] = b;
      out[j + 3] = 255;
    }
    ctx.putImageData(result, 0, 0);
    count(groups);
  }, [scan, mode, sensitivity, minimum, angle, split]);
  function load(items: (File | ImageData)[], i = 0) {
    setScan(undefined);
    fail(false);
    setPhotos(items);
    select(i);
    if (!dialog.current?.open) dialog.current?.showModal();
  }
  const upload = (
    <label className="lab-upload">
      {L("Choose 1–3 photos", "१–३ तस्वीरें चुनें")}
      <input
        className="sr-only"
        type="file"
        accept="image/*"
        multiple
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []).slice(0, 3);
          if (files.length) load(files);
          e.target.value = "";
        }}
      />
    </label>
  );
  const slider = (
    title: string,
    v: number,
    set: (n: number) => void,
    max = 100,
    min = 0,
    step = 1,
  ) => (
    <label>
      {title} · {v}
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={v}
        onChange={(e) => set(+e.target.value)}
      />
    </label>
  );
  return (
    <>
      {photo ? (
        <button className="lab-open" onClick={() => load([photo])}>
          {L("Inspect all visible creases", "सभी दृश्य रेखाएँ देखें")} ↗
        </button>
      ) : (
        <section className="lab-intro">
          <div>
            <strong>{L("Fine-line studio", "सूक्ष्म रेखा अध्ययन")}</strong>
            <p>
              {L(
                "Use a sharp close-up, even without fingers in frame. Keep the hand still and take separate photos with soft light from above, left and right.",
                "हथेली की पास से स्पष्ट तस्वीर लें। उँगलियाँ दिखना ज़रूरी नहीं। हाथ स्थिर रखकर ऊपर, बाएँ और दाएँ से हल्की रोशनी में अलग तस्वीरें लें।",
              )}
            </p>
          </div>
          {upload}
        </section>
      )}
      <dialog
        ref={dialog}
        className="palm-lab"
        aria-label={L("Fine-line studio", "सूक्ष्म रेखा अध्ययन")}
        onClose={() => {
          setPhotos([]);
          setScan(undefined);
          select(0);
        }}
      >
        <header>
          <strong>{L("Fine-line studio", "सूक्ष्म रेखा अध्ययन")}</strong>
          {photos.map((_, i) => (
            <button
              key={i}
              aria-pressed={i === index}
              onClick={() => {
                if (i !== index) load(photos, i);
              }}
            >
              {i + 1}
            </button>
          ))}
          <button onClick={() => dialog.current?.close()}>
            {L("Close", "बंद करें")} ×
          </button>
        </header>
        <div className="lab-body">
          <div className="lab-image">
            {scan ? (
              <canvas
                ref={canvas}
                width={scan.layers.width}
                height={scan.layers.height}
                style={{ width: zoom * 100 + "%" }}
              />
            ) : (
              <p role="status">
                {error
                  ? L(
                      "Could not read this file. Try JPEG or PNG.",
                      "फ़ाइल नहीं खुली। JPEG या PNG चुनें।",
                    )
                  : L(
                      "Tracing fine and broad creases…",
                      "सूक्ष्म और गहरी रेखाओं की जाँच…",
                    )}
              </p>
            )}
          </div>
          <aside>
            <div className="lab-modes">
              {modes.map((m, i) => (
                <button
                  key={i}
                  aria-pressed={mode === i}
                  onClick={() => view(i)}
                >
                  {m[hi ? 1 : 0]}
                </button>
              ))}
            </div>
            {mode < 3 && (
              <>
                <strong>
                  {scan ? groups : "—"} {L("connected regions", "जुड़े हुए क्षेत्र")}
                </strong>
                {slider(L("Sensitivity", "संवेदनशीलता"), sensitivity, tune)}
                {slider(
                  L("Minimum area · px", "न्यूनतम क्षेत्र · px"),
                  minimum,
                  filter,
                  100,
                  1,
                )}
              </>
            )}
            {mode === 4 &&
              slider(
                L("Simulated light °", "कृत्रिम प्रकाश °"),
                angle,
                rotate,
                360,
              )}
            {mode !== 5 &&
              slider(L("Original on left %", "बाईं ओर मूल %"), split, compare)}
            {slider(L("Zoom ×", "ज़ूम ×"), zoom, magnify, 6, 1, 0.25)}
            <p>
              {mode === 2
                ? L(
                    "Colour follows local line direction. ",
                    "रंग रेखा की दिशा दर्शाता है। ",
                  )
                : mode === 4
                  ? L(
                      "Simulated shading, not measured depth. ",
                      "यह कृत्रिम छाया है, गहराई का माप नहीं। ",
                    )
                  : ""}
              {L(
                "Scroll to pan. Compare across photos. Shadows, pores and hair can appear as marks. Regions are not a count of palm lines.",
                "स्क्रॉल करके देखें। तस्वीरें मिलाएँ। छाया, रोमछिद्र और बाल भी दिख सकते हैं। क्षेत्र की संख्या हस्तरेखाओं की संख्या नहीं है।",
              )}
            </p>
            {upload}
            <button
              disabled={!scan}
              onClick={() => {
                const link = document.createElement("a");
                link.download = "Astronum-" + modes[mode][0] + ".png";
                link.href = canvas.current!.toDataURL();
                link.click();
              }}
            >
              {L("Download current view", "दृश्य सहेजें")} ↓ PNG
            </button>
            <button
              onClick={() => {
                view(0);
                magnify(1);
                rotate(45);
                compare(0);
                tune(64);
                filter(14);
              }}
            >
              {L("Reset controls", "रीसेट करें")}
            </button>
          </aside>
        </div>
      </dialog>
    </>
  );
}
