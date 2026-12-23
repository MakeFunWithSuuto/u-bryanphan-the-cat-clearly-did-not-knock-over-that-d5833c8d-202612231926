// Minimal PNG writer for an 8-bit RGB buffer (no external libraries).
import { deflateSync } from "node:zlib";

const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c >>> 0;
}

function crc32(data: Uint8Array): number {
  let c = 0xffffffff;
  for (const byte of data) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Uint8Array): Buffer {
  const body = Buffer.concat([Buffer.from(type, "latin1"), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body), body.length + 4);
  return out;
}

function paeth(a: number, b: number, c: number): number {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  return pb <= pc ? b : c;
}

/** Filters each row with the filter that leaves the smallest absolute sum. */
function filterRows(rgb: Uint8Array, width: number, height: number): Uint8Array {
  const stride = width * 3;
  const out = new Uint8Array((stride + 1) * height);
  const trial = [new Uint8Array(stride), new Uint8Array(stride), new Uint8Array(stride)];
  const types = [1, 2, 4];
  for (let y = 0; y < height; y++) {
    let best = 0;
    let bestSum = Infinity;
    for (let t = 0; t < types.length; t++) {
      let sum = 0;
      for (let i = 0; i < stride; i++) {
        const at = y * stride + i;
        const left = i >= 3 ? rgb[at - 3] : 0;
        const up = y > 0 ? rgb[at - stride] : 0;
        const upLeft = y > 0 && i >= 3 ? rgb[at - stride - 3] : 0;
        const predicted = types[t] === 1 ? left : types[t] === 2 ? up : paeth(left, up, upLeft);
        const v = (rgb[at] - predicted) & 0xff;
        trial[t][i] = v;
        sum += v < 128 ? v : 256 - v;
      }
      if (sum < bestSum) {
        bestSum = sum;
        best = t;
      }
    }
    out[y * (stride + 1)] = types[best];
    out.set(trial[best], y * (stride + 1) + 1);
  }
  return out;
}

export function encodePng(rgb: Uint8Array, width: number, height: number): Buffer {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = 2;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(filterRows(rgb, width, height), { level: 9 })),
    chunk("IEND", new Uint8Array(0)),
  ]);
}
