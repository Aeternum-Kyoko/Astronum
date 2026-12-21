import { useId } from "react";
import type { ChartRelationships } from "@/lib/astrology/chartInspection";

type Point = readonly [number, number];
export default function AspectLines({
  links,
  center,
}: {
  links: ChartRelationships;
  center: (house: number, source?: string) => Point;
}) {
  const id = useId().replace(/[^a-z0-9]/gi, "");
  function arc(from: number, to: number, incoming: boolean, source?: string) {
    const [x, y] = center(from, source),
      [u, v] = center(to);
    const length = Math.hypot(u - x, v - y);
    if (!length) return null;
    const dx = (u - x) / length,
      dy = (v - y) / length;
    const pad = Math.min(24, length * 0.25);
    const bend =
      links.incoming.length && links.outgoing.length
        ? Math.min(34, length * 0.19)
        : Math.min(16, length * 0.08);
    const path =
      "M" +
      (x + dx * pad) +
      " " +
      (y + dy * pad) +
      " Q" +
      ((x + u) / 2 - dy * bend) +
      " " +
      ((y + v) / 2 + dx * bend) +
      " " +
      (u - dx * pad) +
      " " +
      (v - dy * pad);
    const kind = incoming ? "incoming" : "outgoing";
    return (
      <path
        key={kind + from + "-" + to + source}
        data-direction={kind}
        data-from={from}
        data-to={to}
        d={path}
        stroke={"var(--aspect-" + kind + ")"}
        strokeWidth="2.5"
        strokeDasharray={incoming ? "5 5" : undefined}
        markerEnd={"url(#" + id + kind + ")"}
      />
    );
  }
  return (
    <g
      className="chart-relation-lines"
      aria-hidden="true"
      pointerEvents="none"
      fill="none"
      strokeLinecap="round"
    >
      <defs>
        {["incoming", "outgoing"].map((kind) => (
          <marker
            key={kind}
            id={id + kind}
            orient="auto"
            markerUnits="userSpaceOnUse"
            markerWidth="14"
            markerHeight="14"
            refX="12"
            refY="6"
          >
            <path d="M0 0L13 6L0 12L3 6Z" fill={"var(--aspect-" + kind + ")"} />
          </marker>
        ))}
      </defs>
      {links.incoming.map((p) =>
        arc(p.house, links.focusHouse, true, p.planet),
      )}
      {links.outgoing.map((h) => arc(links.focusHouse, h, false))}
    </g>
  );
}
