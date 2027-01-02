// Finds climbing holds in a photo of one wall and sorts them into climbs. Runs in the browser; the photo never leaves it.
// q: the wall's four corners in the photo, 0 to 1 (top left, top right, bottom right, bottom left). w, h: the wall in metres.
export function findHolds(img, q, w, h) {
  const k = Math.min(1, 1400 / Math.max(img.naturalWidth || img.width, img.naturalHeight || img.height)), sw = Math.round((img.naturalWidth || img.width) * k), sh = Math.round((img.naturalHeight || img.height) * k);
  const c = document.createElement('canvas'); c.width = sw; c.height = sh; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, sw, sh); const src = x.getImageData(0, 0, sw, sh).data;
  const W = 620, H = Math.round(W * h / w), n = W * H, [a, b, d, e] = q.map(p => [p[0] * sw, p[1] * sh]); // a tl, b tr, d br, e bl
  // straighten the wall: four corners to a flat rectangle
  const s1 = b[0] - d[0], s2 = e[0] - d[0], s3 = a[0] - b[0] + d[0] - e[0], t1 = b[1] - d[1], t2 = e[1] - d[1], t3 = a[1] - b[1] + d[1] - e[1], dt = s1 * t2 - s2 * t1, g = (s3 * t2 - s2 * t3) / dt, hh = (s1 * t3 - s3 * t1) / dt;
  const m = [b[0] - a[0] + g * b[0], e[0] - a[0] + hh * e[0], a[0], b[1] - a[1] + g * b[1], e[1] - a[1] + hh * e[1], a[1]];
  const L = new Float32Array(n), A = new Float32Array(n), B = new Float32Array(n), flat = new Uint8ClampedArray(n * 4), lin = v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, LUT = Float32Array.from({ length: 256 }, (_, i) => lin(i)), f = t => t > .008856 ? Math.cbrt(t) : 7.787 * t + .1379;
  for (let j = 0, i = 0; j < H; j++) for (let u = 0; u < W; u++, i++) { const U = (u + .5) / W, V = (j + .5) / H, z = g * U + hh * V + 1, px = Math.round((m[0] * U + m[1] * V + m[2]) / z), py = Math.round((m[3] * U + m[4] * V + m[5]) / z);
    if (px < 0 || py < 0 || px >= sw || py >= sh) { L[i] = -1; continue } const o = (py * sw + px) * 4, r = LUT[src[o]], G = LUT[src[o + 1]], bb = LUT[src[o + 2]]; flat.set([src[o], src[o + 1], src[o + 2], 255], i * 4);
    const X = f((.4124 * r + .3576 * G + .1805 * bb) / .9505), Y = f(.2126 * r + .7152 * G + .0722 * bb), Z = f((.0193 * r + .1192 * G + .9505 * bb) / 1.089); L[i] = 116 * Y - 16; A[i] = 500 * (X - Y); B[i] = 200 * (Y - Z) }
  // what the bare wall looks like here, so light and shade don't matter
  const C = 62, cw = Math.ceil(W / C) + 1, ch = Math.ceil(H / C) + 1, med = v => v.length ? v.sort((p, q) => p - q)[v.length >> 1] : 0, bg = [];
  for (let j = 0; j < ch; j++) for (let u = 0; u < cw; u++) { const l = [], aa = [], bb = []; for (let y = Math.max(0, (j - 1.2) * C | 0); y < Math.min(H, (j + 1.2) * C); y += 5) for (let v = Math.max(0, (u - 1.2) * C | 0); v < Math.min(W, (u + 1.2) * C); v += 5) { const i = y * W + v; if (L[i] >= 0) { l.push(L[i]); aa.push(A[i]); bb.push(B[i]) } } bg.push([med(l), med(aa), med(bb)]) }
  const at = (x, y, z) => { const u = x / C, v = y / C, i = u | 0, j = v | 0, p = u - i, r = v - j, o = j * cw + i; return (bg[o][z] * (1 - p) + bg[o + 1][z] * p) * (1 - r) + (bg[Math.min(o + cw, bg.length - 2)][z] * (1 - p) + bg[Math.min(o + cw + 1, bg.length - 1)][z] * p) * r };
  const NAMES = ['', 'black', 'white', 'red', 'orange', 'yellow', 'green', 'mint', 'blue', 'purple', 'pink']; let kind = new Uint8Array(n);
  const name = (i, bl, ba, bb, far) => { const dl = L[i] - bl, da = A[i] - ba, db = B[i] - bb, ch = Math.hypot(da, db); if (Math.hypot(.4 * dl, da, db) < far) return 0;
    const c = Math.hypot(A[i], B[i]), t = (Math.atan2(B[i], A[i]) * 180 / Math.PI + 360) % 360;
    if (c < 14 || (L[i] < 32 && c < 18)) return L[i] < 42 && dl < -22 ? 1 : L[i] > 84 && dl > 0 ? 2 : 0;
    return ch < 11 ? 0 : t < 12 || t >= 325 ? 10 : t < 44 ? 3 : t < 68 ? 4 : t < 122 ? 5 : t < 165 ? 6 : t < 215 ? (L[i] > 58 ? 7 : 6) : t < 292 ? 8 : 9 };
  for (let i = 0; i < n; i++) if (L[i] >= 0) { const x = i % W, y = i / W | 0; kind[i] = name(i, at(x, y, 0), at(x, y, 1), at(x, y, 2), 15) }
  const smooth = kind => { for (let r = 0; r < 2; r++) { const o = kind.slice(); for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x, z = {}; let best = 0, bn = 0; for (const s of [-W - 1, -W, -W + 1, -1, 0, 1, W - 1, W, W + 1]) { const v = kind[i + s], q = z[v] = (z[v] || 0) + 1; if (q > bn) { bn = q; best = v } } o[i] = bn > 4 ? best : 0 } kind = o } return kind };
  const M = w / W, DIR = Array.from({ length: 32 }, (_, i) => [Math.cos(i / 16 * Math.PI), Math.sin(i / 16 * Math.PI)]);
  const blobs = kind => { const seen = new Uint8Array(n), out = [];
    for (let s = 0; s < n; s++) { const v = kind[s]; if (!v || seen[s]) continue; const st = [s], all = []; seen[s] = 1; let c = 0, X = 0, Y = 0, XX = 0, YY = 0, XY = 0;
      while (st.length) { const i = st.pop(), x = i % W, y = i / W | 0; all.push(i); c++; X += x; Y += y; XX += x * x; YY += y * y; XY += x * y; for (const o of [-1, 1, -W, W, -W - 1, W + 1, -W + 1, W - 1]) { const j = i + o; if (j >= 0 && j < n && !seen[j] && kind[j] === v && Math.abs(j % W - x) < 2) { seen[j] = 1; st.push(j) } } }
      X /= c; Y /= c; const p = XX / c - X * X, r = YY / c - Y * Y, o = XY / c - X * Y, D = Math.sqrt((p - r) ** 2 / 4 + o * o), l1 = 2 * Math.sqrt((p + r) / 2 + D) * M, l2 = 2 * Math.sqrt(Math.max(0, (p + r) / 2 - D)) * M, area = c * M * M;
      out.push({ v, all, x: X * M, y: h - Y * M, a: l1, b: l2, t: -.5 * Math.atan2(2 * o, p - r), area, fill: area / (Math.PI * l1 * l2 || 1) }) } return out };
  // a volume is big with straight sides: four corners cover nearly all of it. Holds are round, so they don't
  const inside = (q, x, y) => { let c = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if ((q[i][1] > y) !== (q[j][1] > y) && x < (q[j][0] - q[i][0]) * (y - q[i][1]) / (q[j][1] - q[i][1]) + q[i][0]) c = !c; return c };
  const four = o => { const e = DIR.map(([dx, dy]) => { let b = -1e9, at = 0; for (const i of o.all) { const v = (i % W) * dx + (i / W | 0) * dy; if (v > b) { b = v; at = i } } return [at % W, at / W | 0] }), p = e.filter((v, i) => !i || v[0] !== e[i - 1][0] || v[1] !== e[i - 1][1]), T = (a, b, c) => Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2; let hull = 0, best = 0, q = null;
    for (let i = 1; i < p.length - 1; i++) hull += T(p[0], p[i], p[i + 1]);
    for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) for (let k = j + 1; k < p.length; k++) for (let l = k; l < p.length; l++) { const z = T(p[i], p[j], p[k]) + (l > k ? T(p[i], p[k], p[l]) : 0); if (z > best) { best = z; q = l > k ? [p[i], p[j], p[k], p[l]] : [p[i], p[j], p[k]] } } return { r: best / (hull || 1), q } };
  kind = smooth(kind); let out = blobs(kind); const vols = [];
  out = out.filter(o => { if (o.area < .12 || o.v < 3) return true; const z = four(o); o.r = z.r; if (z.r < .77) return true; const m = [L, A, B].map(c => med(o.all.map(i => c[i]))); vols.push({ q: z.q, m, k: NAMES[o.v], area: o.area }); return false });
  // look again on each volume, against the volume's own colour, for the holds sitting on it
  vols.forEach(o => { const k2 = new Uint8Array(n), xs = o.q.map(p => p[0]), ys = o.q.map(p => p[1]); for (let y = Math.min(...ys); y <= Math.max(...ys); y++) for (let x = Math.min(...xs); x <= Math.max(...xs); x++) if (kind[y * W + x] && inside(o.q, x, y)) k2[y * W + x] = name(y * W + x, ...o.m, 17); const X = p => p[0] * M, Y = p => h - p[1] * M; blobs(smooth(k2)).forEach(b => { if (b.area > .0028 && b.area < o.area * .25 && b.b > .024 && !(NAMES[b.v] === o.k && b.a / b.b > 1.9)) out.push({ ...b, on: 1 }) }) });
  // one hold can come out in two pieces: join them. Then leave out tape, screws, mats and shadows
  for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) { const p = out[i], r = out[j]; if (p.v === r.v && p.on === r.on && Math.hypot(p.x - r.x, p.y - r.y) < (Math.max(p.a, r.a) + Math.min(p.b, r.b)) * .8) { if (r.area > p.area) out[i] = { ...r, area: p.area + r.area }; else p.area += r.area; out.splice(j--, 1) } }
  const ok = out.filter(o => o.area > .0032 && o.b > .024 && o.a / o.b < 5.5 && o.fill > .6 && o.a < 1.1 && !(o.v < 3 && (o.a > .45 || o.area < .006 || o.a / o.b > 3.2)) && !(o.v === 2 && o.area < .03) && !(o.v === 10 && o.area < .0055 && o.a / o.b > 2.2)).filter((o, i, l) => !l.some(p => p !== o && p.area > o.area * 3 && Math.hypot((p.x - o.x), (p.y - o.y)) < p.b + o.b * .9));
  const to = (U, v) => { const V = 1 - v, z = g * U + hh * V + 1; return [(m[0] * U + m[1] * V + m[2]) / z / sw, (m[3] * U + m[4] * V + m[5]) / z / sh] };
  return { to, vols: vols.map(o => ({ k: o.k, q: o.q.map(p => [p[0] / W, 1 - p[1] / H]) })), holds: ok.map(o => ({ on: o.on, k: NAMES[o.v], u: o.x / w, v: o.y / h, a: o.a, b: o.b, t: o.t })), flat: new ImageData(flat, W, H) };
}

/** Holds of one colour that hang together are one climb. Two lines of the same colour with a gap between them are two. */
export function climbsIn(found, w, h, reach = 1.7) {
  const by = {}, out = [];
  found.holds.forEach((o) => (by[o.k] ??= []).push(o));
  for (const [color, all] of Object.entries(by)) {
    if (all.length < 3) continue;   // a tag, a bit of tape
    const far = (a, b) => Math.hypot((a.u - b.u) * w * 1.35, (a.v - b.v) * h * .8);   // lines go up: a gap sideways says more
    let sets = all.map((o) => [o]);
    for (let on = true; on;) { on = false; for (let i = 0; i < sets.length && !on; i++) for (let j = i + 1; j < sets.length; j++) if (sets[i].some((a) => sets[j].some((b) => far(a, b) < reach))) { sets[i].push(...sets[j]); sets.splice(j, 1); on = true; break; } }
    const big = sets.filter((s) => s.length > 2);
    if (!big.length) big.push(sets.sort((a, b) => b.length - a.length).shift());
    sets.filter((s) => !big.includes(s)).flat().forEach((o) => big.sort((p, q) => Math.min(...p.map((a) => far(a, o))) - Math.min(...q.map((a) => far(a, o))))[0].push(o));
    big.forEach((s) => out.push({ color, holds: s }));
  }
  const at = (c) => c.holds.reduce((a, o) => a + o.u, 0) / c.holds.length;
  return out.sort((a, b) => at(a) - at(b));
}
/** One climb into two, down the widest gap between its holds. */
export function split(c) {
  const s = [...c.holds].sort((a, b) => a.u - b.u); if (s.length < 2) return [c]; if (s.length < 4) return [{ ...c, holds: s.slice(0, 1) }, { ...c, holds: s.slice(1) }];
  let at = 2, gap = -1; for (let i = 2; i <= s.length - 2; i++) if (s[i].u - s[i - 1].u > gap) { gap = s[i].u - s[i - 1].u; at = i; }
  return [{ ...c, holds: s.slice(0, at) }, { ...c, holds: s.slice(at) }];
}
/** The wall straightened out at full size, as a picture to keep: `to` is where a spot of the wall is in the photo. */
export function straighten(img, to, w, h, most = 1600) {
  const W = Math.round(w >= h ? most : most * w / h), H = Math.round(w >= h ? most * h / w : most), sw = img.width, sh = img.height, src = img.getContext('2d').getImageData(0, 0, sw, sh).data, out = new ImageData(W, H), o = out.data;
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) {
    const [a, b] = to((x + .5) / W, 1 - (y + .5) / H), px = Math.min(sw - 1.001, Math.max(0, a * sw - .5)), py = Math.min(sh - 1.001, Math.max(0, b * sh - .5)), X = px | 0, Y = py | 0, p = px - X, q = py - Y, k = (Y * sw + X) * 4;
    for (let c = 0; c < 3; c++) o[i + c] = (src[k + c] * (1 - p) + src[k + 4 + c] * p) * (1 - q) + (src[k + sw * 4 + c] * (1 - p) + src[k + sw * 4 + 4 + c] * p) * q;
    o[i + 3] = 255;
  }
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; cv.getContext('2d').putImageData(out, 0, 0);
  return new Promise((r) => cv.toBlob(r, 'image/jpeg', .84));
}
/** Which climbs are still there on a new photo of the same wall: pairs of [before, now], both with the holds as [u, v, …]. */
export function stillThere(before, now, w, h) {
  const near = (a, l) => l.some((b) => Math.hypot((a[0] - b[0]) * w, (a[1] - b[1]) * h) < .32), share = (a, b) => a.filter((x) => near(x, b)).length / a.length, all = [];
  before.forEach((a) => now.forEach((b) => { if (a.color !== b.color || !a.holds?.length) return; const s = Math.min(share(a.holds, b.holds), share(b.holds, a.holds)); if (s >= .6) all.push([s, a, b]); }));
  const done = new Set();
  return all.sort((a, b) => b[0] - a[0]).filter(([, a, b]) => !done.has(a) && !done.has(b) && done.add(a) && done.add(b)).map(([, a, b]) => [a, b]);
}
