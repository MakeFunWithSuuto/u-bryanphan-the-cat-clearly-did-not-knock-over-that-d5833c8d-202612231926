// A float RGB canvas that paints distance shapes with soft edges and fake volume lighting.
import { clamp, mix, type Point, type Shape } from "./geometry.ts";

export type Color = [number, number, number];
export type Paint = Color | ((x: number, y: number) => Color);

export const tint = (a: Color, b: Color, t: number): Color => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
export const scale = (a: Color, k: number): Color => [a[0] * k, a[1] * k, a[2] * k];

/** Key light from the upper left, toward the viewer. */
const LIGHT: [number, number, number] = [-0.45, -0.6, 0.66];

export type Volume = {
  /** Width of the rounded bevel in pixels. */
  round: number;
  /** Colour of the back light that catches the outline. */
  rim?: Color;
  /** Point the back light comes from. */
  rimFrom?: Point;
  /** Glossy highlight strength. */
  gloss?: number;
  /** How dark the shadow side gets, 0 to 1. */
  depth?: number;
};

export class Canvas {
  readonly width: number;
  readonly height: number;
  readonly data: Float32Array;

  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.data = new Float32Array(width * height * 3);
  }

  put(x: number, y: number, c: Color, alpha: number): void {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height || alpha <= 0) return;
    const i = (y * this.width + x) * 3;
    const a = alpha > 1 ? 1 : alpha;
    this.data[i] += (c[0] - this.data[i]) * a;
    this.data[i + 1] += (c[1] - this.data[i + 1]) * a;
    this.data[i + 2] += (c[2] - this.data[i + 2]) * a;
  }

  /** Visits every pixel within `pad` of the shape's box. */
  private scan(shape: Shape, pad: number, visit: (x: number, y: number, d: number) => void): void {
    const x0 = Math.max(0, Math.floor(shape.box[0] - pad));
    const y0 = Math.max(0, Math.floor(shape.box[1] - pad));
    const x1 = Math.min(this.width - 1, Math.ceil(shape.box[2] + pad));
    const y1 = Math.min(this.height - 1, Math.ceil(shape.box[3] + pad));
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) visit(x, y, shape.dist(x + 0.5, y + 0.5));
    }
  }

  /** Flat fill. `soft` blurs the edge over that many pixels on each side. */
  fill(shape: Shape, paint: Paint, alpha = 1, soft = 0): void {
    const w = Math.max(soft, 0.6);
    this.scan(shape, w, (x, y, d) => {
      if (d >= w) return;
      const t = clamp(0.5 - d / (2 * w));
      const cover = soft > 0 ? t * t * (3 - 2 * t) : t;
      if (cover > 0) this.put(x, y, typeof paint === "function" ? paint(x, y) : paint, cover * alpha);
    });
  }

  /** Adds light where the shape is, fading out over `soft` pixels. */
  glow(shape: Shape, color: Color, soft: number, strength: number): void {
    this.scan(shape, soft, (x, y, d) => {
      if (d >= soft) return;
      const t = clamp(1 - (d + soft) / (2 * soft));
      const k = strength * t * t;
      const i = (y * this.width + x) * 3;
      for (let c = 0; c < 3; c++) this.data[i + c] += (color[c] / 255) * (255 - this.data[i + c]) * k;
    });
  }

  /** Fill with rounded-volume shading derived from the distance field. `fade` scales opacity per pixel. */
  solid(shape: Shape, paint: Paint, v: Volume, fade?: (x: number, y: number) => number): void {
    this.scan(shape, 1, (x, y, d) => {
      const cover = clamp(0.5 - d) * (fade ? fade(x, y) : 1);
      if (cover <= 0) return;
      const base = typeof paint === "function" ? paint(x, y) : paint;
      this.put(x, y, shade(shape, x + 0.5, y + 0.5, d, base, v), cover);
    });
  }

  /** A tapered anti-aliased stroke, used for hair, whiskers and line work. */
  stroke(a: Point, b: Point, wa: number, wb: number, color: Color, alpha = 1): void {
    const bx = b[0] - a[0];
    const by = b[1] - a[1];
    const len2 = bx * bx + by * by || 1;
    const r = Math.max(wa, wb) / 2 + 1;
    const x1 = Math.ceil(Math.max(a[0], b[0]) + r);
    const y1 = Math.ceil(Math.max(a[1], b[1]) + r);
    for (let y = Math.floor(Math.min(a[1], b[1]) - r); y <= y1; y++) {
      for (let x = Math.floor(Math.min(a[0], b[0]) - r); x <= x1; x++) {
        const px = x + 0.5 - a[0];
        const py = y + 0.5 - a[1];
        const t = clamp((px * bx + py * by) / len2);
        const d = Math.hypot(px - bx * t, py - by * t) - mix(wa, wb, t) / 2;
        if (d < 0.5) this.put(x, y, color, clamp(0.5 - d) * alpha);
      }
    }
  }

  line(points: Point[], width: number, color: Color, alpha = 1, taper = 1): void {
    const n = points.length - 1;
    for (let i = 0; i < n; i++) {
      const w = (k: number) => width * mix(1, taper, k / n);
      this.stroke(points[i], points[i + 1], w(i), w(i + 1), color, alpha);
    }
  }

  /** Rounds to bytes, keeping every `step`th level so the PNG stays small. */
  toBytes(step: number): Uint8Array {
    const out = new Uint8Array(this.data.length);
    for (let i = 0; i < this.data.length; i++) out[i] = clamp(Math.round(this.data[i] / step) * step, 0, 255);
    return out;
  }
}

/** Lights one point of a shape as if its edge rolled away from the viewer. */
export function shade(shape: Shape, x: number, y: number, d: number, base: Color, v: Volume): Color {
  const t = clamp(-d / v.round);
  const gx = shape.dist(x + 1, y) - shape.dist(x - 1, y);
  const gy = shape.dist(x, y + 1) - shape.dist(x, y - 1);
  const g = Math.hypot(gx, gy) || 1;
  const flat = 1 - t;
  const nz = Math.sqrt(1 - flat * flat);
  const nx = (gx / g) * flat;
  const ny = (gy / g) * flat;
  const lambert = clamp(nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]);
  const depth = v.depth ?? 0.45;
  const k = 1 - depth + depth * 1.45 * lambert;
  // Shadows lean toward a cool violet so they read as light, not dirt.
  let c: Color = [base[0] * k, base[1] * k * (0.97 + 0.03 * lambert), base[2] * (k + (1 - lambert) * 0.08)];
  if (v.gloss) {
    const half = clamp(nx * -0.25 + ny * -0.34 + nz * 0.9);
    c = tint(c, [255, 250, 240], clamp(Math.pow(half, 28) * v.gloss));
  }
  if (v.rim && v.rimFrom) {
    const tx = v.rimFrom[0] - x;
    const ty = v.rimFrom[1] - y;
    const facing = clamp(((gx / g) * tx + (gy / g) * ty) / (Math.hypot(tx, ty) || 1) + 0.35);
    c = tint(c, v.rim, clamp(flat * flat * flat * facing));
  }
  return c;
}
