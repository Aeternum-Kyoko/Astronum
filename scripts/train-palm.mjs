// node 22.18+ scripts/train-palm.mjs. Procedural labels only, no user images.
import { writeFileSync } from "node:fs";
import { creaseField } from "../src/lib/palmistry/ridges.ts";
import { features, score } from "../src/lib/palmistry/creaseModel.ts";
let seed = 843;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function samples() {
  const rows = [];
  for (let k = 0; k < 60; k++) {
    const width = 80,
      height = 80,
      data = new Float32Array(width * height),
      labels = new Uint8Array(data.length);
    const base = 0.21 + 0.57 * rand(),
      noise = 0.015 + 0.08 * rand(),
      contrast = 0.04 + 0.23 * rand(),
      thickness = 0.7 + rand() * 1.6,
      slope = rand() - 0.5;
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++) {
        const u = k % 2 ? x : y,
          v = k % 2 ? y : x,
          i = y * width + x;
        const d = v - 40 - 9 * Math.sin(u * 0.086) - slope * (u - 40);
        labels[i] = Math.abs(d) <= thickness ? 1 : 0;
        data[i] = Math.max(
          0,
          base +
            noise * (rand() - 0.5) +
            u * 0.001 -
            contrast * Math.exp(-0.5 * (d / thickness) ** 2),
        );
      }
    const f = creaseField({ width, height, data });
    for (let y = 6; y < 74; y++)
      for (let x = 6; x < 74; x++) {
        const i = y * width + x;
        if (labels[i] || rand() < 0.12) rows.push([features(f, i), labels[i]]);
      }
  }
  return rows;
}
const train = samples(),
  weights = [0, 0, 0, 0, 0];
for (let epoch = 0; epoch < 20; epoch++)
  for (const [x, y] of train) {
    const error = ((y - score(x, weights)) * 0.025) / (1 + epoch * 0.2);
    for (let i = 0; i < x.length; i++) weights[i] += error * x[i];
  }
let tp = 0,
  fp = 0,
  fn = 0;
for (const [x, y] of samples()) {
  if (score(x, weights) >= 0.5) {
    if (y) tp++;
    else fp++;
  } else if (y) fn++;
}
console.log("Synthetic sampled pixels only", { tp, fp, fn });
writeFileSync(
  new URL("../src/lib/palmistry/creaseWeights.json", import.meta.url),
  JSON.stringify(weights) + "\n",
);
