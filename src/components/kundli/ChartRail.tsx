"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { useLocale } from "@/lib/i18n/LocaleContext";

export default function ChartRail({ children, className, label, navigation = false }: {
  children: ReactNode;
  className?: string;
  label: string;
  navigation?: boolean;
}) {
  const id = useId();
  const hi = useLocale() === "hi";
  const rail = useRef<HTMLElement>(null);
  const [edges, setEdges] = useState({ left: false, right: false });
  const Tag = navigation ? "nav" : "div";

  useEffect(() => {
    const element = rail.current;
    if (!element) return;
    const update = () => {
      const left = element.scrollLeft > 1;
      const right = element.scrollLeft + element.clientWidth < element.scrollWidth - 1;
      setEdges(previous => previous.left === left && previous.right === right ? previous : { left, right });
    };
    const observer = new ResizeObserver(update);
    observer.observe(element);
    for (const item of element.children) observer.observe(item);
    element.addEventListener("scroll", update, { passive: true });
    update();
    return () => {
      observer.disconnect();
      element.removeEventListener("scroll", update);
    };
  }, []);

  function move(direction: -1 | 1) {
    const element = rail.current;
    if (!element) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    element.scrollBy({ left: direction * element.clientWidth * .8, behavior: reduced ? "instant" : "smooth" });
  }

  return <div className="chart-rail" data-overflow={edges.left || edges.right}>
    <button type="button" className="chart-rail-arrow" aria-controls={id}
      aria-label={hi ? "बाएँ स्क्रॉल करें" : "Scroll left"} disabled={!edges.left} onClick={() => move(-1)}>‹</button>
    <Tag id={id} ref={rail as React.Ref<HTMLDivElement>} className={className}
      role={navigation ? undefined : "group"} aria-label={label}
      onKeyDown={event => {
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        move(event.key === "ArrowLeft" ? -1 : 1);
      }}>
      {children}
    </Tag>
    <button type="button" className="chart-rail-arrow" aria-controls={id}
      aria-label={hi ? "दाएँ स्क्रॉल करें" : "Scroll right"} disabled={!edges.right} onClick={() => move(1)}>›</button>
  </div>;
}
