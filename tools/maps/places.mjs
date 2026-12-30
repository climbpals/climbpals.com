// Every place that gets a map, and the piece of the world it shows. The picture is 1400 x 900; the gyms sit in its middle
// 620 x 600, so a phone, which shows only the middle, still shows them all.
import { cities, countries } from '../site/gyms.mjs';
export const W = 1400, H = 900, T = 512;
const X = (lng) => (lng + 180) / 360, Y = (lat) => { const s = Math.sin(lat * Math.PI / 180); return 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI); };
const q = (a, t) => [...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.max(0, Math.round((a.length - 1) * t)))];
// Small countries: close enough to see their shape.
const NEAR = { SG: 9.6, MT: 8.9, LU: 8.2, HK: 9, MO: 10.5, AD: 9.3, LI: 10, MC: 12, JE: 10.4, GG: 10.4, IM: 9.2, BH: 8.7, MU: 8.6, RE: 8.8, GP: 8.6, MQ: 8.8, CW: 8.8, AW: 9.6, BM: 10.4, GI: 11, FO: 8.4, MV: 7 };
function frame(id, kind, gyms, cc) {
  let on = gyms.filter((g) => g.lat || g.lng); const cut = kind === 'country' && on.length > 30 ? 0.03 : 0;
  // Gyms on islands far away (the Azores, the Canaries, Hawaii) don't pull the map off the country.
  const main = { PT: (g) => g.lng > -12, ES: (g) => g.lat > 35, US: (g) => g.lng > -130 }[kind === 'country' ? cc : '']; if (main) on = on.filter(main);
  const xs = on.map((g) => X(g.lng)), ys = on.map((g) => Y(g.lat));
  const x0 = q(xs, cut), x1 = q(xs, 1 - cut), y0 = q(ys, cut), y1 = q(ys, 1 - cut);
  const fit = Math.log2(Math.min(620 / Math.max(x1 - x0, 1e-9), 580 / Math.max(y1 - y0, 1e-9)) / T);
  const zoom = Math.max(1.35, Math.min(fit, kind === 'city' ? 11.6 : (NEAR[cc] || 6.4)));
  return { id, kind, zoom, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
}
export const at = (p, lng, lat) => { const s = T * 2 ** p.zoom; return [(X(lng) - p.cx) * s + W / 2, (Y(lat) - p.cy) * s + H / 2]; };
export const places = [
  { id: 'world', kind: 'world', zoom: 1.35, cx: X(10), cy: Y(28) },
  ...countries.map((c) => ({ ...frame(c.slug, 'country', c.gyms, c.cc), cc: c.cc })),
  ...cities.filter((c) => c.lat).map((c) => ({ ...frame(`${c.country.slug}/${c.slug}`, 'city', c.gyms, c.cc), cc: c.country.cc })),
].filter((p) => Number.isFinite(p.cx));
// The map pieces a place needs: a step or two coarser than the screen, because the paper is smooth anyway.
export function tiles(p) {
  const z = Math.max(p.kind === 'world' ? 0 : 3, Math.min(10, p.kind === 'world' ? 1 : Math.round(p.zoom - 1.7))), n = 2 ** z, s = T * 2 ** p.zoom, out = [];
  const pad = 10, c = (v) => Math.floor(v * n);
  for (let x = c(p.cx - (W / 2 + pad) / s); x <= c(p.cx + (W / 2 + pad) / s); x++) for (let y = Math.max(0, c(p.cy - (H / 2 + pad) / s)); y <= Math.min(n - 1, c(p.cy + (H / 2 + pad) / s)); y++) out.push([z, ((x % n) + n) % n, y, x]);
  return out;
}
if (process.argv[1]?.endsWith('places.mjs')) {
  const gy = Object.fromEntries([...countries.map((c) => [c.slug, c.gyms]), ...cities.map((c) => [`${c.country.slug}/${c.slug}`, c.gyms])]), all = countries.flatMap((c) => c.gyms.filter((g) => g.lat || g.lng));
  const pts = (p, l) => l.filter((g) => g.lat || g.lng).map((g) => at(p, g.lng, g.lat).map((v) => +v.toFixed(1))).filter(([x, y]) => x >= 0 && x < W && y >= 0 && y < H);
  console.log(JSON.stringify(places.map((p) => ({ ...p, tiles: tiles(p), pts: p.kind === 'world' ? [] : pts(p, gy[p.id]), other: p.kind === 'country' ? pts(p, all.filter((g) => g.cc !== p.cc)) : [] }))));
}
