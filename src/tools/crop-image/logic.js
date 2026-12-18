// Crop rules on top of the shared crop maths. Pure: tested in tests/crop-image.test.js.
import { dragRect } from '../../core/image-math.js';

/** Shape presets. 'original' uses the image's own ratio; null = free. */
export const RATIOS = [
  ['free', null],
  ['original', 'original'],
  ['1:1', 1],
  ['4:3', 4 / 3],
  ['3:2', 3 / 2],
  ['16:9', 16 / 9],
];

export function resolveRatio(ratio, imgW, imgH) {
  return ratio === 'original' ? imgW / imgH : ratio;
}

/** Keyboard step: 1% of the longer side, at least 1 px. */
export function keyStep(imgW, imgH) {
  return Math.max(1, Math.round(Math.max(imgW, imgH) / 100));
}

/** Arrow keys move the crop box; with Shift they resize it from the bottom-right corner. */
export function nudge(rect, key, shift, imgW, imgH, ratio) {
  const step = keyStep(imgW, imgH);
  const delta = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[key];
  if (!delta) return null;
  return dragRect(rect, shift ? 'se' : 'move', delta[0], delta[1], imgW, imgH, ratio);
}
