// The crime scene: a tipped "BEST CAT" mug, fresh coffee running off the table, and paw prints.
import { Canvas, tint, type Color } from "./canvas.ts";
import { bezier, blend, capsule, circle, clamp, ellipse, intersect, polygon, ribbon, smooth, type Point, type Shape } from "./geometry.ts";
import { fbm } from "./noise.ts";

const COFFEE: Color = [98, 52, 22];
const PRINT: Color = [92, 46, 18];
const RED: Color = [220, 72, 62];
const WHITE: Color = [255, 250, 242];

const MUG = { x: 196, y: 796, angle: 0.11, half: 112, radius: 78 };

/** Converts mug-local (along, across) to canvas coordinates. */
function onMug(u: number, v: number): Point {
  const c = Math.cos(MUG.angle);
  const s = Math.sin(MUG.angle);
  return [MUG.x + u * c - v * s, MUG.y + u * s + v * c];
}

/** Gives a puddle a ragged, liquid outline. */
function ragged(shape: Shape): Shape {
  return {
    dist: (x, y) => shape.dist(x, y) + (fbm(x / 34, y / 22, 3) - 0.5) * 26,
    box: [shape.box[0] - 14, shape.box[1] - 14, shape.box[2] + 14, shape.box[3] + 14],
  };
}

const puddle = ragged(
  blend(
    34,
    capsule([316, 838], [330, 896], 20, 40),
    ellipse(286, 920, 172, 46),
    ellipse(352, 934, 62, 32),
    ellipse(162, 942, 90, 26),
    ellipse(270, 964, 132, 24),
  ),
);

function liquid(canvas: Canvas, shape: Shape, depth: number): void {
  canvas.fill(shape, (x, y) => {
    const d = shape.dist(x, y);
    const thick = clamp(-d / depth);
    const c = tint([176, 108, 52], COFFEE, smooth(0, 0.35, thick));
    return tint(c, [60, 28, 10], smooth(0.35, 1, thick));
  });
}

function spill(canvas: Canvas): void {
  canvas.fill(puddle, [150, 92, 48], 0.4, 7);
  liquid(canvas, puddle, 40);
  // Reflections: the bright window, then wet glints along the near edge.
  canvas.fill(ellipse(372, 918, 50, 13, -0.12), [255, 206, 140], 0.6, 12);
  canvas.line(bezier([150, 940], [188, 962], [262, 970], [330, 960], 20), 6, [255, 226, 190], 0.75, 0.2);
  canvas.line(bezier([356, 902], [396, 900], [428, 912], [436, 930], 14), 5, [255, 244, 222], 0.85, 0.2);
  canvas.fill(ellipse(208, 910, 26, 5, -0.1), WHITE, 0.85, 3);
  canvas.fill(circle(246, 906, 4), WHITE, 0.9, 1);
  for (const [x, end, r] of [[212, 1010, 11], [296, 1000, 9], [362, 990, 7]]) {
    const drip = blend(10, capsule([x, 968], [x, 982], 15, 6), capsule([x, 982], [x + 1, end], 4.5, r));
    liquid(canvas, drip, 14);
    canvas.fill(circle(x - r * 0.35, end - r * 0.3, r * 0.28), [255, 240, 220], 0.9, 1);
  }
  const drops: [number, number, number][] = [[62, 930, 10], [92, 966, 6], [440, 878, 6], [404, 854, 4], [118, 896, 5]];
  for (const [x, y, r] of drops) {
    liquid(canvas, ellipse(x, y, r * 1.35, r * 0.8), r);
    canvas.fill(circle(x - r * 0.4, y - r * 0.25, r * 0.22), WHITE, 0.9, 0.8);
  }
}

/** One paw print, toes pointing along `angle`, squashed by the table's perspective. */
function print(canvas: Canvas, x: number, y: number, angle: number, size: number, alpha: number): void {
  const at = (forward: number, side: number): Point => [
    x + (forward * Math.cos(angle) - side * Math.sin(angle)) * size,
    y + (forward * Math.sin(angle) + side * Math.cos(angle)) * size * 0.72,
  ];
  const pad = blend(6, circle(...at(-5, -7), 11 * size), circle(...at(-5, 7), 11 * size), circle(...at(2, 0), 11 * size));
  canvas.fill(pad, PRINT, alpha);
  for (const [f, s] of [[13, -19], [22, -7], [22, 7], [13, 19]]) {
    const [tx, ty] = at(f, s);
    canvas.fill(ellipse(tx, ty, 6.6 * size, 5.4 * size, angle), PRINT, alpha);
  }
}

/** A single trail from the edge of the puddle straight to the paw that made it. */
function pawPrints(canvas: Canvas): void {
  print(canvas, 450, 962, -0.05, 1.05, 0.97);
  print(canvas, 511, 946, -0.45, 1.0, 0.94);
  print(canvas, 548, 912, -0.7, 0.9, 0.9);
}

const GLYPHS: Record<string, [number, number][][]> = {
  B: [[[0, 0], [0, 10]], [[0, 0], [4, 0], [6, 2.4], [4, 4.8], [0, 4.8]], [[4, 4.8], [6.4, 7.4], [4, 10], [0, 10]]],
  E: [[[6, 0], [0, 0], [0, 10], [6, 10]], [[0, 4.9], [4.8, 4.9]]],
  S: [[[6, 1.6], [4.4, 0], [1.6, 0], [0, 1.8], [0.4, 3.8], [5.6, 6], [6, 8.2], [4.4, 10], [1.6, 10], [0, 8.4]]],
  T: [[[0, 0], [6.4, 0]], [[3.2, 0], [3.2, 10]]],
  C: [[[6.2, 2], [4.4, 0], [1.8, 0], [0, 2.6], [0, 7.4], [1.8, 10], [4.4, 10], [6.2, 8]]],
  A: [[[0, 10], [3.2, 0], [6.4, 10]], [[1.3, 6.6], [5.1, 6.6]]],
};

function lettering(canvas: Canvas, word: string, u: number, v: number, unit: number): void {
  let cursor = u;
  for (const letter of word) {
    for (const path of GLYPHS[letter]) {
      const points = path.map(([gx, gy]) => onMug(cursor + gx * unit, v + gy * unit));
      canvas.line(points, unit * 1.9, WHITE);
      for (const p of points) canvas.fill(circle(p[0], p[1], unit * 0.95), WHITE);
    }
    cursor += 9.4 * unit;
  }
}

function heart(canvas: Canvas, u: number, v: number, s: number): void {
  const shape = blend(
    2,
    circle(...onMug(u - s * 0.5, v), s * 0.62),
    circle(...onMug(u + s * 0.5, v), s * 0.62),
    polygon([onMug(u - s * 1.04, v + s * 0.2), onMug(u + s * 1.04, v + s * 0.2), onMug(u, v + s * 1.45)], 1),
  );
  canvas.fill(shape, [255, 214, 206]);
}

function mug(canvas: Canvas): void {
  const { half, radius, angle } = MUG;
  canvas.fill(ellipse(MUG.x, 876, 146, 20, angle), [86, 48, 26], 0.6, 18);
  canvas.fill(ellipse(MUG.x + 4, 872, 112, 9, angle), [60, 28, 12], 0.7, 7);
  // A low D-shaped loop, lying the way a mug handle does once the mug is on its side.
  const handle = ribbon(bezier(onMug(-82, -radius + 6), onMug(-84, -radius - 62), onMug(52, -radius - 66), onMug(56, -radius + 6), 26), 15);
  canvas.solid(handle, RED, { round: 15, gloss: 0.8, depth: 0.55 });
  const shell = blend(
    3,
    polygon([onMug(-half + 14, -radius + 14), onMug(half - 8, -radius + 8), onMug(half - 8, radius - 8), onMug(-half + 14, radius - 14)], 14),
    ellipse(...onMug(half - 6, 0), 32, radius, angle),
  );
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  canvas.fill(shell, (x, y) => {
    const u = (x - MUG.x) * c + (y - MUG.y) * s;
    const across = clamp((-(x - MUG.x) * s + (y - MUG.y) * c) / radius, -1, 1);
    const turn = Math.sqrt(1 - across * across);
    const light = clamp(0.56 + 0.34 * turn - 0.3 * across);
    let col: Color = [RED[0] * (light + 0.1), RED[1] * light, RED[2] * light];
    const streak = Math.max(0, 1 - Math.abs(across + 0.62) / 0.13) * smooth(-half, -half + 40, u);
    col = tint(col, [255, 225, 215], streak * 0.75);
    return tint(col, [255, 176, 120], smooth(0.78, 1, across) * 0.55);
  });
  // The open mouth, seen at a slant, with the last of the coffee inside.
  const rim = ellipse(...onMug(half + 2, 0), 34, radius, angle);
  canvas.solid(rim, [246, 232, 220], { round: 12, gloss: 0.6, depth: 0.3 });
  const hollow = ellipse(...onMug(half + 4, 2), 24, radius - 13, angle);
  canvas.fill(hollow, (x, y) => tint([92, 40, 34], [186, 96, 76], smooth(720, 870, y)));
  // What is left pools on the low side of the mouth and pours over the lip into the puddle.
  const pooled = intersect(hollow, ellipse(...onMug(half + 10, radius - 14), 34, 34, angle));
  liquid(canvas, pooled, 14);
  const lip = onMug(half + 6, radius - 16);
  const course = bezier(lip, [lip[0] + 34, lip[1] + 6], [lip[0] + 40, lip[1] + 34], [lip[0] + 34, 912], 18);
  const stream = blend(16, ribbon(course, 9, 17), ellipse(lip[0] + 34, 910, 40, 13));
  liquid(canvas, stream, 16);
  canvas.line(course.slice(2, 15).map(([x, y]) => [x + 3, y - 3] as Point), 4.5, [255, 230, 200], 0.85, 0.25);
  lettering(canvas, "BEST", -84, -50, 4.4);
  lettering(canvas, "CAT", -84, 8, 4.4);
  heart(canvas, 52, 24, 17);
}

function steam(canvas: Canvas): void {
  const wisps = [
    bezier([236, 926], [196, 880], [262, 852], [224, 800], 30),
    bezier([398, 908], [430, 866], [372, 838], [408, 778], 30),
    bezier([344, 890], [322, 850], [368, 830], [354, 796], 30),
  ];
  for (const wisp of wisps.slice(1)) canvas.fill(ribbon(wisp, 7, 1.5), WHITE, 0.55, 8);
}

/** Comic-strip ticks that say the mug has only just stopped rolling. */
function wobbleMarks(canvas: Canvas): void {
  const marks = [
    bezier([70, 700], [50, 716], [40, 736], [38, 758], 10),
    bezier([46, 682], [22, 702], [12, 732], [12, 760], 10),
    bezier([88, 888], [72, 882], [60, 870], [52, 856], 10),
  ];
  for (const m of marks) canvas.line(m, 6, WHITE, 0.85, 0.35);
}

export function paintSpill(canvas: Canvas): void {
  spill(canvas);
  pawPrints(canvas);
}

export function paintMug(canvas: Canvas): void {
  mug(canvas);
  wobbleMarks(canvas);
  steam(canvas);
}
