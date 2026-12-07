// Draws the map of the Bay of Algiers used on the home page.
//
//   npm run make:bay
//
// It downloads elevation tiles once (AWS Terrain Tiles, built from SRTM and
// other open data), then writes:
//   src/lib/bay.json       contour lines, water lines and the coastline
//   public/bay-height.png  a small heightmap, used to light the hills by the
//                          real sun in the browser
// Run it only to change the map. The site builds from the two files above.

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { contours } from 'd3-contour';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const cache = path.join(root, 'node_modules/.cache/bay-tiles');

// Tiles at zoom 12 around the bay, then the window of them to draw.
const Z = 12;
const TILES_X = [2080, 2085];
const TILES_Y = [1593, 1599];
const CROP = { x: 0, y: 700, w: 1536, h: 760 }; // in stitched pixels
const STEP = 2; // downsample, so one map unit is about 61 m
const LAND = Array.from({ length: 40 }, (_, i) => 25 * (i + 1)); // every 25 m
const WATER = [3, 6.5, 10.5, 15, 20.5, 27, 35]; // map units out from the coast

// ---- PNG in and out, with nothing but zlib ----

function readPng(buf) {
  let pos = 8;
  let w, h, depth, type;
  const idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const kind = buf.toString('ascii', pos + 4, pos + 8);
    const data = buf.subarray(pos + 8, pos + 8 + len);
    if (kind === 'IHDR') [w, h, depth, type] = [data.readUInt32BE(0), data.readUInt32BE(4), data[8], data[9]];
    if (kind === 'IDAT') idat.push(data);
    if (kind === 'IEND') break;
    pos += 12 + len;
  }
  if (depth !== 8 || type !== 2) throw new Error(`expected an 8-bit RGB tile, got depth ${depth} type ${type}`);
  const bpp = 3;
  const stride = w * bpp;
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const out = Buffer.alloc(h * stride);
  for (let y = 0; y < h; y++) {
    const filter = raw[y * (stride + 1)];
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? out[y * stride + x - bpp] : 0;
      const b = y > 0 ? out[(y - 1) * stride + x] : 0;
      const c = x >= bpp && y > 0 ? out[(y - 1) * stride + x - bpp] : 0;
      let v = raw[y * (stride + 1) + 1 + x];
      if (filter === 1) v += a;
      else if (filter === 2) v += b;
      else if (filter === 3) v += (a + b) >> 1;
      else if (filter === 4) {
        const p = a + b - c;
        const [pa, pb, pc] = [Math.abs(p - a), Math.abs(p - b), Math.abs(p - c)];
        v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      out[y * stride + x] = v & 255;
    }
  }
  return { w, h, data: out };
}

function writeGrayPng(w, h, px) {
  // Each row uses the "up" filter: heightmaps change slowly, so it packs well.
  const raw = Buffer.alloc((w + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w + 1)] = 2;
    for (let x = 0; x < w; x++) raw[y * (w + 1) + 1 + x] = (px[y * w + x] - (y ? px[(y - 1) * w + x] : 0)) & 255;
  }
  const chunk = (kind, data) => {
    const head = Buffer.alloc(4);
    head.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(kind, 'ascii'), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(zlib.crc32(body) >>> 0);
    return Buffer.concat([head, body, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // depth
  ihdr[9] = 0; // grayscale
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---- Elevation ----

async function tile(x, y) {
  const file = path.join(cache, `${Z}-${x}-${y}.png`);
  if (!fs.existsSync(file)) {
    const res = await fetch(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${Z}/${x}/${y}.png`);
    if (!res.ok) throw new Error(`tile ${x},${y}: HTTP ${res.status}`);
    fs.mkdirSync(cache, { recursive: true });
    fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  }
  return readPng(fs.readFileSync(file));
}

const cols = TILES_X[1] - TILES_X[0] + 1;
const rows = TILES_Y[1] - TILES_Y[0] + 1;
const W = cols * 256;
const elev = new Float32Array(W * rows * 256);
for (let i = 0; i < cols; i++)
  for (let j = 0; j < rows; j++) {
    const { data } = await tile(TILES_X[0] + i, TILES_Y[0] + j);
    for (let py = 0; py < 256; py++)
      for (let px = 0; px < 256; px++) {
        const k = (py * 256 + px) * 3;
        // Terrarium encoding: metres = R * 256 + G + B / 256 - 32768
        elev[(j * 256 + py) * W + i * 256 + px] = data[k] * 256 + data[k + 1] + data[k + 2] / 256 - 32768;
      }
  }

const w = CROP.w / STEP;
const h = CROP.h / STEP;
let g = new Float32Array(w * h);
for (let y = 0; y < h; y++)
  for (let x = 0; x < w; x++) {
    let s = 0;
    for (let dy = 0; dy < STEP; dy++)
      for (let dx = 0; dx < STEP; dx++) s += elev[(CROP.y + y * STEP + dy) * W + CROP.x + x * STEP + dx];
    g[y * w + x] = s / (STEP * STEP);
  }

function blur(src, r) {
  const k = Array.from({ length: 2 * r + 1 }, (_, i) => Math.exp(-((i - r) ** 2) / (2 * (r / 2) ** 2)));
  const sum = k.reduce((a, b) => a + b);
  const pass = (a, horizontal) => {
    const b = new Float32Array(w * h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        let s = 0;
        for (let i = -r; i <= r; i++) {
          const xx = horizontal ? Math.min(w - 1, Math.max(0, x + i)) : x;
          const yy = horizontal ? y : Math.min(h - 1, Math.max(0, y + i));
          s += a[yy * w + xx] * k[i + r];
        }
        b[y * w + x] = s / sum;
      }
    return b;
  };
  return pass(pass(src, true), false);
}

// A light blur so the 30 m source steps don't zigzag.
g = blur(g, 2);

let peak = { x: 0, y: 0, m: -Infinity };
for (let i = 0; i < g.length; i++) if (g[i] > peak.m) peak = { x: i % w, y: Math.floor(i / w), m: g[i] };

// Distance from land, for the water lines.
const dist = new Float32Array(w * h);
for (let i = 0; i < g.length; i++) dist[i] = g[i] > 0.5 ? 0 : 1e6;
const D = Math.SQRT2;
for (let y = 0; y < h; y++)
  for (let x = 0; x < w; x++) {
    let v = dist[y * w + x];
    if (x > 0) v = Math.min(v, dist[y * w + x - 1] + 1);
    if (y > 0) v = Math.min(v, dist[(y - 1) * w + x] + 1);
    if (x > 0 && y > 0) v = Math.min(v, dist[(y - 1) * w + x - 1] + D);
    if (x < w - 1 && y > 0) v = Math.min(v, dist[(y - 1) * w + x + 1] + D);
    dist[y * w + x] = v;
  }
for (let y = h - 1; y >= 0; y--)
  for (let x = w - 1; x >= 0; x--) {
    let v = dist[y * w + x];
    if (x < w - 1) v = Math.min(v, dist[y * w + x + 1] + 1);
    if (y < h - 1) v = Math.min(v, dist[(y + 1) * w + x] + 1);
    if (x < w - 1 && y < h - 1) v = Math.min(v, dist[(y + 1) * w + x + 1] + D);
    if (x > 0 && y < h - 1) v = Math.min(v, dist[(y + 1) * w + x - 1] + D);
    dist[y * w + x] = v;
  }
const water = blur(dist, 2);

// ---- Contours to SVG paths ----

function simplify(pts, tol) {
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const [ax, ay] = pts[a];
    const [dx, dy] = [pts[b][0] - ax, pts[b][1] - ay];
    const len = dx * dx + dy * dy;
    let far = 0;
    let at = -1;
    for (let i = a + 1; i < b; i++) {
      const t = len ? Math.max(0, Math.min(1, ((pts[i][0] - ax) * dx + (pts[i][1] - ay) * dy) / len)) : 0;
      const d = (ax + t * dx - pts[i][0]) ** 2 + (ay + t * dy - pts[i][1]) ** 2;
      if (d > far) [far, at] = [d, i];
    }
    if (far > tol * tol) {
      keep[at] = 1;
      stack.push([a, at], [at, b]);
    }
  }
  return pts.filter((_, i) => keep[i]);
}

// d3 closes every contour along the edge of the grid. Those edge runs aren't
// real lines, so split rings there and keep only the parts inside.
const onEdge = ([x, y]) => x <= 0.01 || y <= 0.01 || x >= w - 0.01 || y >= h - 0.01;
function pieces(ring) {
  const n = ring.length - 1;
  const border = (i) => onEdge(ring[i]) && onEdge(ring[i + 1]);
  let start = -1;
  for (let i = 0; i < n; i++) if (border(i)) { start = i; break; }
  if (start < 0) return [{ closed: true, pts: ring }];
  const out = [];
  let cur = null;
  for (let s = 1; s <= n; s++) {
    const i = (start + s) % n;
    if (border(i)) {
      if (cur) out.push({ closed: false, pts: cur });
      cur = null;
    } else {
      cur ??= [ring[i]];
      cur.push(ring[i + 1]);
    }
  }
  if (cur) out.push({ closed: false, pts: cur });
  return out;
}

const area = (pts) => Math.abs(pts.reduce((s, [x, y], i) => {
  const [nx, ny] = pts[(i + 1) % pts.length];
  return s + x * ny - nx * y;
}, 0)) / 2;

const round = (v) => +v.toFixed(1);
function toPath(geometry, tol) {
  let d = '';
  for (const polygon of geometry.coordinates)
    for (const ring of polygon)
      for (const { closed, pts } of pieces(ring)) {
        const line = simplify(pts, tol);
        if (line.length < (closed ? 4 : 2)) continue;
        if (closed && area(line) < 6) continue; // specks, not hills
        d += 'M' + line.slice(0, closed ? -1 : undefined).map(([x, y]) => `${round(x)} ${round(y)}`).join('L');
        if (closed) d += 'Z';
      }
  return d;
}

const gen = contours().size([w, h]).smooth(true);
const map = {
  w,
  h,
  // Where map unit (0, 0) sits, in zoom-12 tile coordinates, for the
  // coordinates shown on hover.
  origin: { z: Z, x: TILES_X[0] + CROP.x / 256, y: TILES_Y[0] + CROP.y / 256, unit: STEP / 256 },
  peak: { x: peak.x, y: peak.y, m: Math.round(peak.m) },
  coast: toPath(gen.contour(g, 0.5), 0.5),
  land: LAND.map((t) => ({ t, d: toPath(gen.contour(g, t), 0.6) })).filter((c) => c.d),
  water: WATER.map((t, i) => ({ i, d: toPath(gen.contour(water, t), 0.7) })).filter((c) => c.d),
};
fs.writeFileSync(path.join(root, 'src/lib/bay.json'), JSON.stringify(map));

// Heightmap: 2 m per grey level.
const heights = new Uint8Array(w * h);
for (let i = 0; i < g.length; i++) heights[i] = Math.max(0, Math.min(255, Math.round(g[i] / 2)));
fs.writeFileSync(path.join(root, 'public/bay-height.png'), writeGrayPng(w, h, heights));

console.log(`bay.json: ${(JSON.stringify(map).length / 1024).toFixed(1)} KB, ${map.land.length} contour levels, highest point ${map.peak.m} m`);
console.log(`bay-height.png: ${w}×${h}, ${(fs.statSync(path.join(root, 'public/bay-height.png')).size / 1024).toFixed(1)} KB`);
