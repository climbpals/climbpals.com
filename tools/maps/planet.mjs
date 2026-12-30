// Reads single pieces out of Protomaps' daily planet file (made from OpenStreetMap, ODbL). docs.protomaps.com/pmtiles
import { gunzipSync } from 'node:zlib';
const URL_ = (day) => `https://build.protomaps.com/${day}.pmtiles`;
export function id(z, x, y) { let a = 0; for (let i = 0; i < z; i++) a += 4 ** i; let d = 0; for (let s = 2 ** (z - 1); s >= 1; s /= 2) { const rx = (x & s) > 0 ? 1 : 0, ry = (y & s) > 0 ? 1 : 0; d += s * s * ((3 * rx) ^ ry); if (ry === 0) { if (rx === 1) { x = s - 1 - (x & (s - 1)); y = s - 1 - (y & (s - 1)); } else { x &= s - 1; y &= s - 1; } [x, y] = [y, x]; } else { x &= s - 1; y &= s - 1; } } return a + d; }
function list(buf) { let o = 0; const v = () => { let r = 0, m = 1, b; do { b = buf[o++]; r += (b & 127) * m; m *= 128; } while (b & 128); return r; }; const n = v(), e = Array.from({ length: n }, () => ({})); let last = 0; for (const x of e) x.id = last += v(); for (const x of e) x.run = v(); for (const x of e) x.len = v(); e.forEach((x, i) => { const t = v(); x.off = t === 0 && i ? e[i - 1].off + e[i - 1].len : t - 1; }); return e; }
const find = (e, t) => { let a = 0, b = e.length - 1; while (a <= b) { const m = (a + b) >> 1; if (e[m].id <= t) a = m + 1; else b = m - 1; } return e[b]; };
export async function open(day) {
  let bytes = 0; const get = async (off, len) => { for (let k = 0; ; k++) { const r = await fetch(URL_(day), { headers: { Range: `bytes=${off}-${off + len - 1}` } }); if (r.status === 206) { bytes += len; return Buffer.from(await r.arrayBuffer()); } if (k > 3) throw new Error('planet ' + r.status); await new Promise((ok) => setTimeout(ok, 1000 * 2 ** k)); } };
  const h = await get(0, 16384), n = (o) => Number(h.readBigUInt64LE(o)), root = list(gunzipSync(h.subarray(n(8), n(8) + n(16)))), leaf = new Map();
  return { get, used: () => bytes, data: n(56), async where(z, x, y) { const t = id(z, x, y); let e = find(root, t); while (e && e.run === 0) { if (!leaf.has(e.off)) leaf.set(e.off, get(n(40) + e.off, e.len).then((b) => list(gunzipSync(b)))); e = find(await leaf.get(e.off), t); } return e && t < e.id + e.run ? e : null; } };
}
