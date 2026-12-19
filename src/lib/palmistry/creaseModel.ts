import type { CreaseField } from "./ridges";
// Small logistic mask trained on simulated folds. Only used for optional secondary candidates.
export function features(f: CreaseField, i: number) {
  const a = f.orientation[i],
    dx = Math.round(3 * Math.cos(a)),
    dy = Math.round(3 * Math.sin(a));
  const at = (d: number) => Math.min(3, 30 * (f.response[i + d] || 0));
  const along = dy * f.width + dx,
    across = dx * f.width - dy;
  return [
    1,
    at(0),
    Math.min(at(along), at(-along)),
    (at(across) + at(-across)) / 2,
    Math.abs(at(along) - at(-along)),
  ];
}
export function score(x: number[], weights: number[]) {
  return 1 / (1 + Math.exp(-x.reduce((v, n, i) => v + n * weights[i], 0)));
}
