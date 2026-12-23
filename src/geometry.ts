// Signed distance shapes. Negative inside, positive outside, in pixels.

export type Point = [number, number];

export type Shape = {
  dist: (x: number, y: number) => number;
  /** Bounding box as [left, top, right, bottom]. */
  box: [number, number, number, number];
};

export const clamp = (v: number, lo = 0, hi = 1): number => (v < lo ? lo : v > hi ? hi : v);
export const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
export function smooth(a: number, b: number, v: number): number {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
}

export function ellipse(cx: number, cy: number, rx: number, ry: number, angle = 0): Shape {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const r = Math.max(rx, ry);
  return {
    dist: (x, y) => {
      const dx = x - cx;
      const dy = y - cy;
      const u = dx * c + dy * s;
      const v = dy * c - dx * s;
      const k0 = Math.hypot(u / rx, v / ry);
      const k1 = Math.hypot(u / (rx * rx), v / (ry * ry));
      return k1 === 0 ? -Math.min(rx, ry) : (k0 * (k0 - 1)) / k1;
    },
    box: [cx - r, cy - r, cx + r, cy + r],
  };
}

export const circle = (cx: number, cy: number, r: number): Shape => ellipse(cx, cy, r, r);

/** A segment whose radius changes linearly from ra to rb. */
export function capsule(a: Point, b: Point, ra: number, rb = ra): Shape {
  const bx = b[0] - a[0];
  const by = b[1] - a[1];
  const len2 = bx * bx + by * by || 1;
  const r = Math.max(ra, rb);
  return {
    dist: (x, y) => {
      const px = x - a[0];
      const py = y - a[1];
      const t = clamp((px * bx + py * by) / len2);
      return Math.hypot(px - bx * t, py - by * t) - mix(ra, rb, t);
    },
    box: [Math.min(a[0], b[0]) - r, Math.min(a[1], b[1]) - r, Math.max(a[0], b[0]) + r, Math.max(a[1], b[1]) + r],
  };
}

export function polygon(points: Point[], round = 0): Shape {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  return {
    dist: (x, y) => {
      let d = Infinity;
      let inside = false;
      for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
        const [ax, ay] = points[j];
        const [bx, by] = points[i];
        const ex = bx - ax;
        const ey = by - ay;
        const t = clamp(((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey || 1));
        d = Math.min(d, Math.hypot(x - ax - ex * t, y - ay - ey * t));
        if (ay > y !== by > y && x < ax + ((y - ay) / (by - ay)) * ex) inside = !inside;
      }
      return (inside ? -d : d) - round;
    },
    box: [Math.min(...xs) - round, Math.min(...ys) - round, Math.max(...xs) + round, Math.max(...ys) + round],
  };
}

/** Points along a cubic Bezier curve. */
export function bezier(p0: Point, p1: Point, p2: Point, p3: Point, steps = 24): Point[] {
  const out: Point[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const u = 1 - t;
    const a = u * u * u;
    const b = 3 * u * u * t;
    const c = 3 * u * t * t;
    const d = t * t * t;
    out.push([a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]]);
  }
  return out;
}

/** A thick curve through the points, tapering from ra to rb. */
export function ribbon(points: Point[], ra: number, rb = ra): Shape {
  const n = points.length - 1;
  const parts = [];
  for (let i = 0; i < n; i++) {
    parts.push(capsule(points[i], points[i + 1], mix(ra, rb, i / n), mix(ra, rb, (i + 1) / n)));
  }
  return union(...parts);
}

export function union(...shapes: Shape[]): Shape {
  return blend(0, ...shapes);
}

/** Union with a rounded seam of width k. */
export function blend(k: number, ...shapes: Shape[]): Shape {
  const box: Shape["box"] = [
    Math.min(...shapes.map((s) => s.box[0])) - k,
    Math.min(...shapes.map((s) => s.box[1])) - k,
    Math.max(...shapes.map((s) => s.box[2])) + k,
    Math.max(...shapes.map((s) => s.box[3])) + k,
  ];
  return {
    dist: (x, y) => {
      let d = Infinity;
      for (const shape of shapes) {
        const e = shape.dist(x, y);
        if (k <= 0 || d === Infinity) d = Math.min(d, e);
        else {
          const h = clamp(0.5 + (0.5 * (e - d)) / k);
          d = mix(e, d, h) - k * h * (1 - h);
        }
      }
      return d;
    },
    box,
  };
}

export function intersect(a: Shape, b: Shape): Shape {
  return {
    dist: (x, y) => Math.max(a.dist(x, y), b.dist(x, y)),
    box: [
      Math.max(a.box[0], b.box[0]),
      Math.max(a.box[1], b.box[1]),
      Math.min(a.box[2], b.box[2]),
      Math.min(a.box[3], b.box[3]),
    ],
  };
}
