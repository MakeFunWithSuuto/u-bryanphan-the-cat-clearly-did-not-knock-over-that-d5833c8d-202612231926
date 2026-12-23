// The set: a teal kitchen wall, a round sunlit window that sits behind the cat's head like a halo,
// and a pale wooden table seen slightly from above.
import { Canvas, tint, type Color } from "./canvas.ts";
import { bezier, blend, circle, clamp, ellipse, polygon, smooth } from "./geometry.ts";
import { fbm, random } from "./noise.ts";

export const WINDOW = { x: 640, y: 318, r: 278 };
export const TABLE_BACK = 668;
export const TABLE_FRONT = 978;

function wall(canvas: Canvas): void {
  const top: Color = [46, 104, 114];
  const low: Color = [86, 150, 150];
  const room = polygon([[0, 0], [1024, 0], [1024, TABLE_BACK], [0, TABLE_BACK]]);
  canvas.fill(room, (x, y) => {
    const base = tint(top, low, y / TABLE_BACK);
    const stripe = Math.floor(x / 64) % 2 === 0 ? 3 : -3;
    const fall = 1 - 0.38 * smooth(250, 760, Math.hypot(x - WINDOW.x, y - WINDOW.y));
    return [(base[0] + stripe) * fall, (base[1] + stripe) * fall, (base[2] + stripe) * fall];
  });
}

function skyAt(x: number, y: number): Color {
  const near = clamp(1 - Math.hypot(x - WINDOW.x, y - WINDOW.y + 40) / 330);
  let c = tint([255, 196, 118], [255, 246, 208], near);
  const cloud = smooth(0.54, 0.72, fbm(x / 120, y / 58, 4));
  c = tint(c, [255, 250, 236], cloud * 0.7);
  const hill = 468 + 30 * Math.sin(x / 90) + 14 * Math.sin(x / 31);
  if (y > hill) c = tint([150, 184, 108], [196, 206, 128], near);
  return c;
}

function windowHalo(canvas: Canvas): void {
  const { x, y, r } = WINDOW;
  canvas.glow(circle(x, y, r + 30), [255, 214, 150], 80, 0.34);
  canvas.fill(circle(x + 8, y + 16, r + 30), [18, 52, 60], 0.45, 26);
  canvas.solid(circle(x, y, r + 27), [246, 226, 188], { round: 26, gloss: 0.25 });
  canvas.fill(circle(x, y, r), skyAt);
  // A soft inner shadow seats the glass inside the frame.
  canvas.fill(circle(x, y, r), [150, 96, 60], 0.28);
  canvas.fill(circle(x + 10, y + 18, r - 14), skyAt, 1, 24);
  canvas.glow(circle(x, y - 40, 120), [255, 252, 228], 190, 0.62);
}

function plant(canvas: Canvas): void {
  const rng = random(11);
  const root: [number, number] = [944, 600];
  for (let i = 0; i < 13; i++) {
    const angle = -Math.PI / 2 + (i / 12 - 0.5) * 2.7 + (rng() - 0.5) * 0.2;
    const len = 86 + rng() * 96;
    const tip: [number, number] = [root[0] + Math.cos(angle) * len, root[1] + Math.sin(angle) * len];
    const stem = bezier(root, [root[0], root[1] - 40], [tip[0], tip[1] + 30], tip, 14);
    canvas.line(stem, 4, [58, 102, 70], 0.9);
    const leaf = ellipse(tip[0], tip[1], 34, 15, angle);
    canvas.solid(leaf, i % 2 ? [92, 146, 92] : [70, 124, 82], { round: 14 });
  }
  const pot = polygon([[898, 592], [996, 592], [980, 672], [914, 672]], 6);
  canvas.solid(pot, [204, 116, 80], { round: 36, gloss: 0.2 });
  canvas.solid(polygon([[894, 586], [1000, 586], [1000, 604], [894, 604]], 6), [222, 134, 94], { round: 12 });
}

function table(canvas: Canvas): void {
  const top = polygon([[-20, TABLE_BACK], [1044, TABLE_BACK], [1044, TABLE_FRONT], [-20, TABLE_FRONT]]);
  canvas.fill(top, (x, y) => {
    const depth = (y - TABLE_BACK) / (TABLE_FRONT - TABLE_BACK);
    let c = tint([214, 170, 118], [244, 208, 156], depth);
    // Planks run toward the viewer and widen as they come closer.
    const u = (x - 512) / (0.72 + 0.55 * depth);
    const plank = Math.floor((u + 1000) / 172);
    const grain = fbm(u / 9 + plank * 7.3, y / 90, 3) - 0.5;
    c = [c[0] + grain * 30, c[1] + grain * 26, c[2] + grain * 20];
    const seam = Math.abs(((u + 1000) % 172) - 86);
    if (seam > 84) c = tint(c, [150, 106, 70], 0.55);
    const sun = clamp(1 - Math.hypot((x - 650) / 520, (y - 830) / 260));
    return tint(c, [255, 236, 190], sun * 0.45);
  });
  canvas.fill(polygon([[-20, TABLE_BACK - 7], [1044, TABLE_BACK - 7], [1044, TABLE_BACK + 6], [-20, TABLE_BACK + 6]]), [250, 224, 178]);
  canvas.fill(polygon([[-20, TABLE_BACK + 6], [1044, TABLE_BACK + 6], [1044, TABLE_BACK + 30], [-20, TABLE_BACK + 30]]), [120, 82, 56], 0.3, 14);
  const apron = polygon([[-20, TABLE_FRONT], [1044, TABLE_FRONT], [1044, 1044], [-20, 1044]]);
  canvas.fill(apron, (x, y) => tint([164, 112, 74], [112, 72, 50], (y - TABLE_FRONT) / 46));
  canvas.fill(polygon([[-20, TABLE_FRONT - 3], [1044, TABLE_FRONT - 3], [1044, TABLE_FRONT + 5], [-20, TABLE_FRONT + 5]]), [255, 232, 190]);
}

export function paintRoom(canvas: Canvas): void {
  wall(canvas);
  windowHalo(canvas);
  const shelfShade = blend(30, ellipse(946, 664, 92, 20), ellipse(946, 640, 40, 30));
  canvas.fill(shelfShade, [30, 66, 70], 0.3, 16);
  table(canvas);
  plant(canvas);
}
