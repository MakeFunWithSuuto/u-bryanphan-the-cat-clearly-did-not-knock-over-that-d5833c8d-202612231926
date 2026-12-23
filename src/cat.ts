// The suspect: a fluffy orange house cat sitting upright under its own halo, whistling and
// looking anywhere but at the mug, with one coffee-soaked paw.
import { Canvas, scale, shade, tint, type Color, type Volume } from "./canvas.ts";
import { bezier, blend, capsule, circle, clamp, ellipse, intersect, polygon, ribbon, smooth, type Point, type Shape } from "./geometry.ts";
import { noise, random } from "./noise.ts";

const CX = 650;
const HEAD_Y = 335;

const ORANGE: Color = [238, 146, 56];
const STRIPE: Color = [184, 90, 32];
const CREAM: Color = [253, 241, 222];
const PINK: Color = [240, 148, 146];
const INK: Color = [62, 32, 22];
const COFFEE: Color = [104, 58, 28];
const RIM: Color = [255, 232, 180];

type Coat = (x: number, y: number) => Color;
type Flow = (x: number, y: number) => number;

const rng = random(2024);

/** 1 inside a soft-edged ellipse, 0 outside. */
function patch(x: number, y: number, cx: number, cy: number, rx: number, ry: number): number {
  const wobble = (noise(x / 9, y / 9) - 0.5) * 0.22;
  return 1 - smooth(0.82, 1.14, Math.hypot((x - cx) / rx, (y - cy) / ry) + wobble);
}

function stripeAlong(x: number, y: number, points: Point[], width: number): number {
  const d = ribbon(points, width, 1).dist(x + (noise(x / 7, y / 7) - 0.5) * 7, y);
  return clamp(0.5 - d / 6);
}

const headStripes: Point[][] = [
  bezier([CX, 186], [CX - 2, 215], [CX + 2, 232], [CX, 258], 8),
  bezier([CX - 40, 192], [CX - 36, 215], [CX - 34, 230], [CX - 28, 248], 8),
  bezier([CX + 40, 192], [CX + 36, 215], [CX + 34, 230], [CX + 28, 248], 8),
  bezier([CX - 192, 372], [CX - 165, 370], [CX - 150, 378], [CX - 128, 390], 8),
  bezier([CX - 186, 410], [CX - 164, 402], [CX - 148, 408], [CX - 130, 416], 8),
  bezier([CX + 192, 372], [CX + 165, 370], [CX + 150, 378], [CX + 128, 390], 8),
  bezier([CX + 186, 410], [CX + 164, 402], [CX + 148, 408], [CX + 130, 416], 8),
];

const headCoat: Coat = (x, y) => {
  let c = tint(ORANGE, [252, 178, 90], patch(x, y, CX, 340, 165, 105));
  for (const line of headStripes) c = tint(c, STRIPE, stripeAlong(x, y, line, 10));
  c = tint(c, CREAM, patch(x, y, CX - 72, 347, 70, 72) * 0.55);
  c = tint(c, CREAM, patch(x, y, CX + 72, 347, 70, 72) * 0.55);
  c = tint(c, CREAM, patch(x, y, CX, 444, 112, 62));
  return tint(c, CREAM, patch(x, y, CX, 398, 17, 60));
};

const bodyCoat: Coat = (x, y) => {
  const side = Math.abs(x - CX);
  let c = ORANGE;
  const band = Math.sin((y + side * 0.55 + (noise(x / 16, y / 16) - 0.5) * 26) / 17);
  c = tint(c, STRIPE, smooth(0.42, 0.8, band) * smooth(82, 118, side));
  return tint(c, CREAM, patch(x, y, CX, 585, 86, 190));
};

const legCoat: Coat = (x, y) => {
  const c = tint(ORANGE, STRIPE, smooth(0.5, 0.85, Math.sin(y / 14 + x / 60)) * (1 - smooth(720, 780, y)));
  return tint(c, CREAM, smooth(756, 812, y + (noise(x / 8, y / 8) - 0.5) * 22));
};

type Fade = (x: number, y: number) => number;

/** Lays short tapered hairs over a part, lit the same way as the skin underneath. */
function fur(canvas: Canvas, shape: Shape, coat: Coat, flow: Flow, volume: Volume, length: number, fade?: Fade): void {
  const [x0, y0, x1, y1] = shape.box;
  const count = Math.round((x1 - x0) * (y1 - y0) * 0.042);
  for (let i = 0; i < count; i++) {
    const x = x0 + rng() * (x1 - x0);
    const y = y0 + rng() * (y1 - y0);
    const d = shape.dist(x, y);
    if (d > -1) continue;
    const angle = flow(x, y) + (rng() - 0.5) * 0.45;
    const len = length * (0.6 + rng() * 0.8);
    const lit = shade(shape, x, y, d, coat(x, y), volume);
    const color = scale(lit, 0.9 + rng() * 0.22);
    const tip: Point = [x + Math.cos(angle) * len, y + Math.sin(angle) * len];
    canvas.stroke([x, y], tip, 2.6, 0.4, color, 0.8 * (fade ? fade(x, y) : 1));
  }
}

/** Wisps that leave the outline, so each part reads as fluff rather than a smooth solid. */
function fringe(canvas: Canvas, shape: Shape, coat: Coat, flow: Flow, volume: Volume, length: number, fade?: Fade): void {
  const [x0, y0, x1, y1] = shape.box;
  const count = Math.round((x1 - x0 + y1 - y0) * 9);
  for (let i = 0; i < count; i++) {
    const x = x0 + rng() * (x1 - x0);
    const y = y0 + rng() * (y1 - y0);
    const d = shape.dist(x, y);
    if (d > -0.5 || d < -4) continue;
    const out = Math.atan2(shape.dist(x, y + 1) - shape.dist(x, y - 1), shape.dist(x + 1, y) - shape.dist(x - 1, y));
    const along = flow(x, y);
    const angle = Math.atan2(Math.sin(out) * 1.3 + Math.sin(along), Math.cos(out) * 1.3 + Math.cos(along));
    const len = length * (0.5 + rng() * 0.9);
    const color = shade(shape, x, y, d, coat(x, y), volume);
    const tip: Point = [x + Math.cos(angle) * len, y + Math.sin(angle) * len];
    canvas.stroke([x, y], tip, 2.2, 0.2, color, 0.85 * (fade ? fade(x, y) : 1));
  }
}

function part(canvas: Canvas, shape: Shape, coat: Coat, flow: Flow, round: number, hair = 9, fade?: Fade): void {
  const volume: Volume = { round, rim: RIM, rimFrom: [CX - 120, 120], depth: 0.4 };
  canvas.solid(shape, coat, volume, fade);
  fur(canvas, shape, coat, flow, volume, hair, fade);
  fringe(canvas, shape, coat, flow, volume, hair * 0.9, fade);
}

const downward = (spread: number): Flow => (x) => Math.atan2(1, (x - CX) / spread);
const outFrom = (cx: number, cy: number): Flow => (x, y) => Math.atan2(y - cy, x - cx);

const tailCurve = bezier([CX + 132, 812], [CX + 272, 822], [CX + 262, 944], [CX + 74, 926], 30);

function tail(canvas: Canvas): void {
  const shape = ribbon(tailCurve, 42, 30);
  canvas.fill(ribbon(tailCurve.map(([x, y]) => [x - 6, y + 16] as Point), 40, 28), [106, 66, 38], 0.35, 14);
  const coat: Coat = (x, y) => {
    let c = tint(ORANGE, STRIPE, smooth(0.45, 0.8, Math.sin(Math.hypot(x - CX - 110, y - 830) / 11)));
    return tint(c, CREAM, 1 - smooth(46, 76, Math.hypot(x - tailCurve[30][0], y - tailCurve[30][1])));
  };
  const flow: Flow = (x, y) => {
    let best = 0;
    let bestD = Infinity;
    for (let i = 0; i < 30; i++) {
      const d = Math.hypot(x - tailCurve[i][0], y - tailCurve[i][1]);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    return Math.atan2(tailCurve[best + 1][1] - tailCurve[best][1], tailCurve[best + 1][0] - tailCurve[best][0]);
  };
  part(canvas, shape, coat, flow, 36, 12);
}

const legs: Shape[] = [
  capsule([CX - 52, 610], [CX - 60, 858], 52, 37),
  capsule([CX + 52, 610], [CX + 60, 858], 52, 37),
];
const paws: Shape[] = [ellipse(CX - 66, 872, 58, 35), ellipse(CX + 66, 872, 58, 35)];

function toes(canvas: Canvas, cx: number, color: Color): void {
  for (const dx of [-19, 0, 19]) {
    canvas.line(bezier([cx + dx, 885], [cx + dx + 1, 891], [cx + dx + 1, 898], [cx + dx, 903], 6), 3.4, color, 0.75, 0.4);
  }
}

/** How deep the coffee has wicked up the left paw: 0 dry fur, 1 soaked. */
function soak(x: number, y: number): number {
  const line = 800 + 9 * Math.sin(x / 8.5) + 14 * noise(x / 13, 3);
  return x < CX ? smooth(line - 7, line + 7, y) : 0;
}

/** The evidence: fresh coffee soaked up the left paw, still dripping. */
const soakedCoat: Coat = (x, y) => {
  const stain = soak(x, y);
  const edge = smooth(0.05, 0.5, stain) * (1 - smooth(0.5, 0.95, stain));
  const c = tint(legCoat(x, y), tint(COFFEE, [78, 40, 18], smooth(830, 900, y)), stain * 0.96);
  return tint(c, [160, 84, 30], edge);
};

function wetShine(canvas: Canvas): void {
  canvas.fill(ellipse(CX - 92, 856, 5, 15, 0.4), [255, 234, 204], 0.8, 3);
  canvas.fill(circle(CX - 80, 880, 3.4), [255, 244, 224], 0.9, 1.2);
  canvas.fill(ellipse(CX - 52, 866, 9, 3.5, -0.3), [255, 234, 204], 0.6, 2);
  for (const [dx, top, r] of [[-116, 852, 7], [-30, 868, 5]]) {
    const drip = blend(8, circle(CX + dx, top + 24, r), capsule([CX + dx, top], [CX + dx, top + 20], 1.2, r * 0.6));
    canvas.solid(drip, COFFEE, { round: r, gloss: 0.9 });
  }
}

function body(canvas: Canvas): void {
  canvas.fill(ellipse(CX, 896, 205, 38), [96, 58, 34], 0.48, 30);
  for (const side of [-1, 1]) {
    const hx = CX + side * 122;
    part(canvas, ellipse(hx, 790, 94, 110, side * 0.12), bodyCoat, outFrom(hx - side * 30, 700), 66, 11);
    const foot = ellipse(CX + side * 164, 884, 50, 24);
    part(canvas, foot, () => CREAM, () => (side < 0 ? Math.PI : 0), 22, 6);
  }
  const torso = blend(60, ellipse(CX, 540, 118, 120), ellipse(CX, 706, 160, 150));
  part(canvas, torso, bodyCoat, downward(230), 110, 13);
  // The front legs grow out of the chest: they fade in below the collar instead of ending in a cap.
  const emerge: Fade = (_x, y) => smooth(628, 726, y);
  for (let i = 0; i < 2; i++) {
    const side = i ? 1 : -1;
    canvas.fill(capsule([CX + side * 54, 712], [CX + side * 66, 874], 58, 46), [128, 64, 24], 0.42, 20);
    part(canvas, blend(14, legs[i], paws[i]), i ? legCoat : soakedCoat, downward(900), 40, 7, emerge);
  }
  toes(canvas, CX - 66, [42, 20, 8]);
  toes(canvas, CX + 66, [176, 130, 100]);
  wetShine(canvas);
}

function ears(canvas: Canvas): void {
  for (const side of [-1, 1]) {
    const at = (dx: number, y: number): Point => [CX + side * dx, y];
    const outer = polygon([at(178, 300), at(166, 134), at(52, 196)], 14);
    part(canvas, outer, () => ORANGE, outFrom(CX, 330), 30, 10);
    const inner = polygon([at(156, 254), at(151, 166), at(86, 202)], 9);
    canvas.solid(inner, (x, y) => tint([214, 108, 112], PINK, smooth(160, 250, y)), { round: 40, depth: 0.3 });
    for (let i = 0; i < 26; i++) {
      const from = at(90 + rng() * 55, 214 + rng() * 40);
      canvas.stroke(from, [from[0] + side * (4 + rng() * 18), from[1] - 14 - rng() * 22], 2, 0.3, CREAM, 0.75);
    }
  }
}

/** The eyes drift up and to the right: anywhere but the mug, which is down and to the left. */
const GAZE: Point = [21, -17];

function eye(canvas: Canvas, ex: number, ey: number, side: number): void {
  canvas.fill(ellipse(ex, ey + 2, 64, 68), [150, 74, 30], 0.45, 9);
  canvas.fill(ellipse(ex, ey, 58, 62), INK, 1);
  const iris = ellipse(ex, ey + 1, 52, 56);
  const px = ex + GAZE[0];
  const py = ey - 1 + GAZE[1];
  canvas.fill(iris, (x, y) => {
    const low = smooth(ey - 40, ey + 52, y);
    const c = tint([104, 130, 40], [222, 220, 90], low);
    const spoke = noise(Math.atan2(y - py, x - px) * 14, 7) - 0.5;
    return [c[0] + spoke * 52, c[1] + spoke * 44, c[2] + spoke * 20];
  });
  // A smaller pupil jammed into the corner, so the side-eye survives a thumbnail.
  canvas.fill(intersect(ellipse(ex, ey + 1, 51, 55), ellipse(px, py, 29, 32)), [22, 12, 10], 1, 2);
  canvas.fill(intersect(iris, ellipse(ex, ey - 62, 74, 34)), [30, 14, 8], 0.55, 8);
  canvas.fill(circle(px - 9, py - 15, 11), [255, 255, 255], 1);
  canvas.fill(circle(px + 12, py + 13, 5), [255, 255, 255], 0.75);
  canvas.fill(ellipse(ex - 6, ey + 36, 24, 8), [236, 246, 176], 0.5, 8);
  canvas.line(bezier([ex - 59, ey - 3], [ex - 48, ey - 80], [ex + 48, ey - 80], [ex + 59, ey - 3], 20), 7, INK, 0.9);
}

/** A music note: dark outline first, cream core on top, so it reads on any backdrop. */
function note(canvas: Canvas, x: number, y: number, s: number): void {
  for (const [color, width] of [[INK, 12], [CREAM, 5]] as [Color, number][]) {
    canvas.line([[x, y], [x + 4 * s, y - 40 * s], [x + 21 * s, y - 28 * s]], width, color);
    canvas.fill(ellipse(x - 8 * s, y + 1, 9 * s + width / 2, 6 * s + width / 2, -0.35), color);
  }
}

/** Pursed lips pushed to one side and a tune floating up past the ear: "who, me?". */
function whistle(canvas: Canvas): void {
  const [x, y] = [CX + 14, 453];
  canvas.fill(ellipse(x, y, 21, 20), [255, 232, 214], 0.9, 4);
  canvas.fill(ellipse(x + 1, y + 1, 17.5, 18), INK, 0.9);
  canvas.solid(ellipse(x + 1, y + 1, 15, 15.5), [224, 112, 112], { round: 9, gloss: 0.6 });
  canvas.fill(ellipse(x + 2, y + 2, 7.5, 8.5), [66, 20, 18], 1);
  // The tune leaves the lips small and grows as it floats up past the ear.
  note(canvas, CX + 66, 470, 0.7);
  note(canvas, CX + 232, 292, 1.2);
  note(canvas, CX + 286, 224, 0.9);
}

/** A slightly crooked halo, hung there by the suspect. */
function halo(canvas: Canvas): void {
  const points: Point[] = [];
  for (let i = 0; i <= 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const x = 86 * Math.cos(a);
    const y = 21 * Math.sin(a);
    points.push([CX + 6 + x * Math.cos(-0.13) - y * Math.sin(-0.13), 116 + x * Math.sin(-0.13) + y * Math.cos(-0.13)]);
  }
  const ring = ribbon(points, 9);
  canvas.glow(ring, [255, 250, 190], 34, 0.8);
  canvas.solid(ring, [255, 204, 56], { round: 9, gloss: 0.9, depth: 0.4 });
}

function face(canvas: Canvas): void {
  eye(canvas, CX - 77, 348, -1);
  eye(canvas, CX + 77, 348, 1);
  // Brows faint, level and high: breezy, with nothing on its conscience.
  for (const side of [-1, 1]) {
    const brow = bezier([CX + side * 48, 250], [CX + side * 64, 244], [CX + side * 82, 244], [CX + side * 100, 249], 12);
    canvas.line(brow, 8, [160, 78, 28], 0.6, 0.6);
    canvas.fill(ellipse(CX + side * 142, 430, 34, 20), PINK, 0.55, 18);
  }
  const nose = polygon([[CX - 14, 413], [CX + 14, 413], [CX, 426]], 6);
  canvas.solid(nose, [232, 118, 122], { round: 12, gloss: 0.8 });
  canvas.line([[CX, 431], [CX + 6, 440]], 3.6, INK, 0.9);
  for (const side of [-1, 1]) {
    for (const [dx, dy] of [[46, 436], [62, 446], [42, 453]]) canvas.fill(circle(CX + side * dx, dy, 2.6), [172, 108, 76], 0.8);
    const whiskers: [number, number, number][] = [[436, 232, 398], [448, 248, 446], [460, 228, 494]];
    for (const [from, reach, to] of whiskers) {
      const hair = bezier([CX + side * 58, from], [CX + side * 120, from - 16], [CX + side * 180, to - 16], [CX + side * reach, to], 22);
      canvas.line(hair.map(([x, y]) => [x + 2, y + 3] as Point), 2.6, [120, 70, 40], 0.28, 0.2);
      canvas.line(hair, 2.8, [255, 250, 240], 0.95, 0.25);
    }
  }
  whistle(canvas);
}

function collar(canvas: Canvas): void {
  const band = bezier([CX - 120, 478], [CX - 62, 524], [CX + 62, 524], [CX + 120, 478], 24);
  canvas.fill(ribbon(band.map(([x, y]) => [x, y + 9] as Point), 13), [110, 54, 24], 0.4, 10);
  canvas.solid(ribbon(band, 12.5), [48, 110, 178], { round: 11, gloss: 0.5 });
  canvas.fill(circle(CX + 2, 541, 26), [96, 56, 20], 0.45, 8);
  canvas.solid(circle(CX, 534, 24), [250, 194, 58], { round: 24, gloss: 0.9, depth: 0.55 });
  canvas.line([[CX - 14, 540], [CX + 14, 540]], 4, [120, 76, 18]);
  canvas.fill(circle(CX, 549, 4.5), [120, 76, 18]);
}

function head(canvas: Canvas): void {
  canvas.fill(ellipse(CX, 486, 160, 46), [120, 60, 24], 0.45, 30);
  ears(canvas);
  const skull = blend(46, ellipse(CX, HEAD_Y, 172, 154), ellipse(CX, 398, 194, 104));
  // Cheek tufts are welded into the skull outline, so the head reads as one ruff of fur.
  const tufts = [-1, 1].flatMap((side) =>
    [0, 1].map((i) => {
      const y = 408 + i * 32;
      return polygon([[CX + side * 150, y - 30], [CX + side * (216 - i * 18), y + 14 + i * 6], [CX + side * 130, y + 14]], 3);
    }),
  );
  part(canvas, blend(16, skull, ...tufts), headCoat, outFrom(CX, 420), 105, 11);
  face(canvas);
  collar(canvas);
}

export function paintCat(canvas: Canvas): void {
  body(canvas);
  tail(canvas);
  head(canvas);
  halo(canvas);
}
