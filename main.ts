// "I was sitting here the whole time." Paints one 1024x1024 picture and writes it as a PNG.
// The grader runs `node main.ts`; a path argument overrides the output for local work.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { Canvas } from "./src/canvas.ts";
import { paintCat } from "./src/cat.ts";
import { paintMug, paintSpill } from "./src/evidence.ts";
import { noise } from "./src/noise.ts";
import { encodePng } from "./src/png.ts";
import { paintRoom } from "./src/room.ts";

const SIZE = 1024;
const MAX_BYTES = 1024 * 1024;

/** A gentle vignette and paper grain tie the layers together. */
function finish(canvas: Canvas): void {
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const edge = Math.hypot(x - 540, y - 500) / 720;
      const k = 1 - 0.26 * Math.max(0, edge - 0.45) * 1.8;
      const grain = (noise(x / 2.2, y / 2.2) - 0.5) * 4;
      const i = (y * SIZE + x) * 3;
      for (let c = 0; c < 3; c++) canvas.data[i + c] = canvas.data[i + c] * k + grain;
    }
  }
}

function render(): Canvas {
  const canvas = new Canvas(SIZE, SIZE);
  paintRoom(canvas);
  paintSpill(canvas);
  paintCat(canvas);
  paintMug(canvas);
  finish(canvas);
  return canvas;
}

/** Coarsens the colour levels only as far as needed to stay under the size cap. */
function encodeWithinCap(canvas: Canvas): Buffer {
  for (let step = 2; ; step++) {
    const png = encodePng(canvas.toBytes(step), SIZE, SIZE);
    if (png.length <= MAX_BYTES) return png;
  }
}

const out = process.argv[2] ?? "/output/entry.png";
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, encodeWithinCap(render()));
