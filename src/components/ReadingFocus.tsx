"use client";
import { useEffect, useRef, type ReactNode } from "react";
export default function ReadingFocus({ children }: { children: ReactNode }) {
  const result = useRef<HTMLDivElement>(null);
  useEffect(() => {
    result.current?.focus({ preventScroll: true });
    result.current?.scrollIntoView({ block: "start" });
  }, []);
  return (
    <div className="mt-8 scroll-mt-24" ref={result} tabIndex={-1}>
      {children}
    </div>
  );
}
