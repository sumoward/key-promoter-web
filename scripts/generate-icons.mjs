import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const SIZES = [16, 32, 48, 128];
const OUT_DIR = path.resolve("src/icons");

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (stride + 1);
    raw[rowStart] = 0;
    rgba.copy(raw, rowStart + 1, y * stride, (y + 1) * stride);
  }

  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    sig,
    makeChunk("IHDR", ihdr),
    makeChunk("IDAT", idat),
    makeChunk("IEND", Buffer.alloc(0))
  ]);
}

function blendPixel(buf, size, x, y, r, g, b, a) {
  if (x < 0 || y < 0 || x >= size || y >= size || a <= 0) return;
  const idx = (y * size + x) * 4;
  const alpha = a / 255;
  const inv = 1 - alpha;
  buf[idx] = Math.round(r * alpha + buf[idx] * inv);
  buf[idx + 1] = Math.round(g * alpha + buf[idx + 1] * inv);
  buf[idx + 2] = Math.round(b * alpha + buf[idx + 2] * inv);
  buf[idx + 3] = Math.min(255, Math.round(a + buf[idx + 3] * inv));
}

function roundedRectSignedDist(px, py, cx, cy, hw, hh, r) {
  const dx = Math.abs(px - cx) - hw + r;
  const dy = Math.abs(py - cy) - hh + r;
  const outside = Math.hypot(Math.max(dx, 0), Math.max(dy, 0));
  const inside = Math.min(Math.max(dx, dy), 0);
  return outside + inside - r;
}

function renderIcon(size) {
  const buf = Buffer.alloc(size * size * 4);
  const cx = (size - 1) / 2;
  const cy = (size - 1) / 2;
  const pad = size * 0.08;
  const hw = size / 2 - pad;
  const hh = size / 2 - pad;
  const radius = size * 0.22;

  // Outer keycap body with dark slate-indigo gradient & inner key face
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const d = roundedRectSignedDist(x, y, cx, cy, hw, hh, radius);
      if (d <= 0.8) {
        const cov = Math.max(0, Math.min(1, 0.5 - d));
        const t = y / size;
        // Deep charcoal-indigo base
        const r = Math.round(24 + t * 14);
        const g = Math.round(28 + t * 12);
        const b = Math.round(46 + t * 24);
        blendPixel(buf, size, x, y, r, g, b, Math.round(cov * 255));
      }

      // Raised inner keycap top face
      const innerD = roundedRectSignedDist(
        x,
        y,
        cx,
        cy - size * 0.03,
        hw * 0.82,
        hh * 0.78,
        radius * 0.72
      );
      if (innerD <= 0.8) {
        const cov = Math.max(0, Math.min(1, 0.5 - innerD));
        const t = y / size;
        const r = Math.round(46 + t * 20);
        const g = Math.round(52 + t * 18);
        const b = Math.round(86 + t * 34);
        blendPixel(buf, size, x, y, r, g, b, Math.round(cov * 255));
      }

      // Crisp accent border on inner keycap
      if (Math.abs(innerD) <= Math.max(0.7, size * 0.018)) {
        const alpha = Math.round((1 - Math.abs(innerD) / Math.max(0.7, size * 0.018)) * 140);
        blendPixel(buf, size, x, y, 139, 148, 255, alpha);
      }
    }
  }

  // Draw a crisp geometric "K" glyph in bright white/cyan in the center
  const stroke = Math.max(1.4, size * 0.1);
  const leftX = size * 0.35;
  const topY = size * 0.28;
  const botY = size * 0.68;
  const midY = (topY + botY) / 2;
  const rightX = size * 0.67;

  function distToSegment(px, py, x1, y1, x2, y2) {
    const vx = x2 - x1;
    const vy = y2 - y1;
    const wx = px - x1;
    const wy = py - y1;
    const lenSq = vx * vx + vy * vy || 1;
    const t = Math.max(0, Math.min(1, (wx * vx + wy * vy) / lenSq));
    return Math.hypot(px - (x1 + t * vx), py - (y1 + t * vy));
  }

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const d1 = distToSegment(x, y, leftX, topY, leftX, botY);
      const d2 = distToSegment(x, y, leftX + stroke * 0.2, midY, rightX, topY);
      const d3 = distToSegment(x, y, leftX + stroke * 0.4, midY - stroke * 0.1, rightX, botY);
      const d = Math.min(d1, d2, d3) - stroke * 0.5;
      if (d <= 0.8) {
        const cov = Math.max(0, Math.min(1, 0.5 - d));
        blendPixel(buf, size, x, y, 238, 242, 255, Math.round(cov * 255));
      }
    }
  }

  return encodePng(size, size, buf);
}

fs.mkdirSync(OUT_DIR, { recursive: true });
for (const size of SIZES) {
  const png = renderIcon(size);
  const outPath = path.join(OUT_DIR, `icon-${size}.png`);
  fs.writeFileSync(outPath, png);
  console.log(`Generated ${outPath} (${png.length} bytes)`);
}
