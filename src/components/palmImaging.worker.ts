import { imaging } from "../lib/palmistry/detail";
self.onmessage = (event: MessageEvent<ImageData>) => {
  const layers = imaging(event.data);
  self.postMessage(layers, {
    transfer: [
      layers.angle.buffer,
      layers.strength.buffer,
      layers.contrast.buffer,
      layers.dx.buffer,
      layers.dy.buffer,
    ],
  });
};
