// Downloads the pieces every map needs, once, into a folder on this Mac: node tools/maps/fetch.mjs 20261229
// Pieces that lie next to each other in the file are asked for together. Pieces already here are skipped.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { gunzipSync } from 'node:zlib';
import { places, tiles } from './places.mjs'; import { open } from './planet.mjs';
export const DIR = path.join(os.homedir(), 'Library/Caches/climbpals-maps');
const p = await open(process.argv[2]); fs.mkdirSync(DIR, { recursive: true });
const want = new Map(); for (const a of places) for (const [z, x, y] of tiles(a)) { const f = `${z}-${x}-${y}.mvt`; if (!fs.existsSync(path.join(DIR, f))) want.set(f, [z, x, y]); }
const found = []; { const k = [...want]; let i = 0; await Promise.all([0, 1, 2, 3].map(async () => { while (i < k.length) { const [f, t] = k[i++], e = await p.where(...t); if (e) found.push({ f, off: e.off, len: e.len }); else fs.writeFileSync(path.join(DIR, f), ''); } })); }
found.sort((a, b) => a.off - b.off); const runs = []; for (const e of found) { const r = runs.at(-1); if (r && e.off <= r.end && e.off + e.len - r.off < 8e6) { r.end = Math.max(r.end, e.off + e.len); r.list.push(e); } else runs.push({ off: e.off, end: e.off + e.len, list: [e] }); }
let i = 0; await Promise.all([0, 1, 2, 3].map(async () => { while (i < runs.length) { const r = runs[i++], b = await p.get(p.data + r.off, r.end - r.off); for (const e of r.list) fs.writeFileSync(path.join(DIR, e.f), gunzipSync(b.subarray(e.off - r.off, e.off - r.off + e.len))); } }));
console.log(found.length, 'pieces in', runs.length, 'requests,', (p.used() / 1e6).toFixed(0), 'MB');
