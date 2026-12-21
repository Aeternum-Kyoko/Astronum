import { blur, creaseField } from "./ridges";
export type Layers = ReturnType<typeof imaging>;
export function imaging({ width, height, data }: ImageData) {
  const n = width * height;
  const gray = new Float32Array(n);
  for (let i = 0; i < n; i++)
    gray[i] =
      (0.25 * data[i * 4] + 0.65 * data[i * 4 + 1] + 0.1 * data[i * 4 + 2]) /
      255;
  const img = { width, height, data: gray };
  const light = blur(img, 7).data;
  const smooth = blur(img, 1).data;
  const contrast = new Uint8ClampedArray(n),
    dx = new Float32Array(n),
    dy = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    contrast[i] = 145 + (720 * (gray[i] - light[i])) / Math.max(0.22, light[i]);
    dx[i] = smooth[i + 1] - smooth[i - 1];
    dy[i] = smooth[i + width] - smooth[i - width];
  }
  const field = creaseField(img, 1, [0.85, 1.55, 2.8, 4.6]);
  const strength = new Float32Array(n);
  // Keep dark ridges with brighter shoulders on both sides, rejecting step edges.
  for (let y = 6; y < height - 6; y++)
    for (let x = 6; x < width - 6; x++) {
      const i = y * width + x,
        a = field.orientation[i];
      let best = 0;
      for (const radius of [2, 4, 6]) {
        const d =
          Math.round(Math.cos(a) * radius) * width -
          Math.round(Math.sin(a) * radius);
        best = Math.max(
          best,
          Math.min(smooth[i + d], smooth[i - d]) - smooth[i],
        );
      }
      strength[i] = Math.min(
        field.response[i],
        best / Math.max(0.22, light[i]),
      );
    }
  return {
    width,
    height,
    contrast,
    dx,
    dy,
    strength,
    angle: field.orientation,
  };
}
export function network(l: Layers, threshold: number, min: number) {
  const { strength, width } = l;
  const keep = new Uint8Array(strength.length),
    queue = new Int32Array(strength.length);
  let groups = 0;
  for (let start = 0; start < strength.length; start++) {
    if (keep[start] || strength[start] < threshold) continue;
    queue[0] = start;
    keep[start] = 1;
    let end = 1;
    for (let j = 0; j < end; j++) {
      const i = queue[j];
      for (let y = -1; y <= 1; y++)
        for (let x = -1; x <= 1; x++) {
          const k = i + y * width + x;
          if (!keep[k] && strength[k] >= threshold * 0.58) {
            keep[k] = 1;
            queue[end++] = k;
          }
        }
    }
    if (end >= min) {
      groups++;
      for (let j = 0; j < end; j++) keep[queue[j]] = 2;
    }
  }
  return { keep, groups };
}
