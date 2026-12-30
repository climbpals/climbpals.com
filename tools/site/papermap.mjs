// The map on every gym page: a paper drawing (tools/maps/draw.py) with the gyms and cities on top as real links and text,
// so they stay readable on a phone. Works without scripts; assets/js/map.js adds the card you see when you tap a gym.
import fs from 'node:fs';
import crypto from 'node:crypto';
import { places, at, W, H } from '../maps/places.mjs';
import { attr, esc } from './layout.mjs';
const ROOT = new URL('../../', import.meta.url), by = new Map(places.map((p) => [p.id, p])), r1 = (n) => Math.round(n * 10) / 10;
const pos = (x, y) => `left:${r1(x / W * 100)}%;top:${r1(y / H * 100)}%`;
const picture = (id, src) => { const f = new URL(`assets/maps/${id}.svg`, ROOT); return `<img src="${src || `/assets/maps/${id}.svg?v=${crypto.createHash('sha1').update(fs.readFileSync(f)).digest('hex').slice(0, 8)}`}" width="${W}" height="${H}" alt="" fetchpriority="high" decoding="async">`; };
const credit = '<a class="map-from" href="https://www.openstreetmap.org/copyright" rel="noopener">© OpenStreetMap</a>';
const box = (id, label, on, { cls = '', src } = {}) => `<div class="map-box${cls}" role="group" aria-label="${attr(label)}"><div class="map-stage">${picture(id, src)}${on}</div>${src ? '' : credit}<div class="map-card" aria-live="polite" hidden></div></div>`;
const PIN = '<svg viewBox="0 0 32 44" width="32" height="44" aria-hidden="true"><path d="M16 43C16 43 31 28 31 16A15 15 0 1 0 1 16C1 28 16 43 16 43Z" fill="#fff"/><circle cx="16" cy="16" r="5.5" fill="#153256"/></svg>';
const placed = (g) => g.lat || g.lng, mid = (l, k) => l.map((g) => g[k]).sort((a, b) => a - b)[l.length >> 1];

// A city: a pin on every gym. The list under the map says the same, so readers and the Tab key skip the pins.
export function cityMap(id, gyms, label, src) {
  if (!by.has(id)) return ''; // no gym here has a place on the map yet
  const p = by.get(id), on = gyms.filter(placed).map((g) => [g, ...at(p, g.lng, g.lat)]).filter(([, x, y]) => x > 0 && x < W && y > 40 && y < H).sort((a, b) => a[2] - b[2]);
  return box(id, label, on.map(([g, x, y]) => `<a class="pin" href="#${g.id || ''}" title="${attr(g.name)}" tabindex="-1" aria-hidden="true" style="${pos(x, y)}">${PIN}</a>`).join(''), { src });
}
const city = ({ name, n, href, x, y, r, side, hide = '', unit = 'px' }) => `<a class="city${hide}" href="${href}" style="${pos(x, y)};--q:${r1(r)}${unit}" aria-label="${attr(`${name}, ${n} ${n === 1 ? 'gym' : 'gyms'}`)}"><b>${n}</b><span class="${side}">${esc(name)}</span></a>`;

// A country: its cities by number of gyms, and single gyms as dots. Laid out twice, so nothing overlaps: for the smallest phone
// (its box is 320 x 384) and for a computer window from 1100 px (its box is 1036 x 518). On bigger screens things only move apart.
const SCREENS = [{ s: 384 / H, half: 156, tall: 154, max: 12, z: 0.86 }, { s: 1036 / W, half: 500, tall: 254, max: 18, z: 1 }];
const wide = (t) => [...t].reduce((a, ch) => a + (/[A-ZМШ]/.test(ch) ? 10.5 : /[iljtfr .'’-]/.test(ch) ? 5.2 : 8.6), 0) + 4;
const hits = (a, b) => a.r > b.l && a.l < b.r && a.b > b.t && a.t < b.b;
function fit({ s, half, tall, max, z }, groups, one) {
  const taken = [], sides = new Map(), at_ = (q) => [(q.x - W / 2) * s, (q.y - H / 2) * s], around = (u, v, k) => ({ l: u - k, r: u + k, t: v - k, b: v + k, c: [u, v, k] });
  // Two circles may share the edge of their outer sheets, like paper does; a name may touch nothing.
  const touch = (a, b) => (a.c && b.c ? Math.hypot(a.c[0] - b.c[0], a.c[1] - b.c[1]) < a.c[2] + b.c[2] - 7 : a.r + 2 > b.l && a.l - 2 < b.r && a.b + 1 > b.t && a.t - 1 < b.b);
  const free = (a) => a.l >= -half && a.r <= half && a.t >= -tall && a.b <= tall && !taken.some((b) => touch(a, b));
  // Each name goes on the side where it hides the fewest gyms of the cities still to come.
  const names = (q) => { const [u, v] = at_(q), k = q.r * z + 10 * z, w = wide(q.name) * z + 2, h = 9 * z, e = k - 6; return { r: { l: u + k, r: u + k + w + 4, t: v - h, b: v + h }, l: { l: u - k - w - 4, r: u - k, t: v - h, b: v + h }, b: { l: u - w / 2, r: u + w / 2, t: v + k, b: v + k + 29 * z }, t: { l: u - w / 2, r: u + w / 2, t: v - k - 29 * z, b: v - k }, br: { l: u - e, r: u - e + w, t: v + k, b: v + k + 29 * z }, bl: { l: u + e - w, r: u + e, t: v + k, b: v + k + 29 * z }, tr: { l: u - e, r: u - e + w, t: v - k - 29 * z, b: v - k }, tl: { l: u + e - w, r: u + e, t: v - k - 29 * z, b: v - k } }; };
  groups.forEach((q, i) => {
    if (sides.size === max) return; const k = q.r * z + 10 * z, ring = around(...at_(q), k); if (!free(ring)) return;
    const next = groups.slice(i + 1, i + 25).filter((o) => o.n > 2).map((o) => ({ n: o.n, a: around(...at_(o), o.r * z + 8) })).filter((o) => !touch(o.a, ring) && free(o.a));
    const best = Object.entries(names(q)).filter(([, a]) => free(a)).map(([d, a], j) => [next.reduce((t, o) => t + (hits(a, o.a) ? o.n : 0), 0) + j * 0.3, d, a]).sort((x, y) => x[0] - y[0])[0]; if (!best) return;
    taken.push(ring, best[2]); sides.set(q, best[1]);
  });
  for (const g of one) { const a = around(...at_(g), 11); if (free(a)) { taken.push(a); sides.set(g, 'dot'); } }
  return sides;
}
export function countryMap(c, label) {
  if (!by.has(c.slug)) return '';
  const p = by.get(c.slug), xy = (g) => { const [x, y] = at(p, g.lng, g.lat); return { x, y }; };
  const groups = [...c.cities].map(([name, all]) => { const page = c.pages.find((q) => q.name === name), l = all.filter(placed); const n = page ? page.gyms.length : all.length, spread = page || !l.length ? 0 : Math.max(...l.map((g) => Math.hypot(g.lat - l[0].lat, g.lng - l[0].lng))); if (n < (c.gyms.length > 40 && c.pages.length > 3 ? 3 : 2) || !l.length || spread > 0.6) return null; return { name, n, r: Math.min(20, 11 + 2 * Math.sqrt(n)), href: page ? page.path : '#' + all[0].id, ...xy(page || { lat: mid(l, 'lat'), lng: mid(l, 'lng') }) }; }).filter(Boolean).sort((a, b) => b.n - a.n || a.name.localeCompare(b.name, 'en'));
  const one = c.gyms.length > 40 ? [] : c.gyms.filter((g) => placed(g) && !(c.cities.get(g.city)?.length > 1)).map((g) => ({ g, ...xy(g) }));
  const [m, d] = SCREENS.map((q) => fit(q, groups, one)), hide = (q) => (m.has(q) ? '' : ' no-m') + (d.has(q) ? '' : ' no-d');
  return box(c.slug, label, [...groups, ...one].filter((q) => m.has(q) || d.has(q)).map((q) => (q.g ? `<a class="dot${hide(q)}" href="#${q.g.id}" title="${attr(q.g.name)}" aria-label="${attr(q.g.name)}" style="${pos(q.x, q.y)}"></a>` : city({ ...q, hide: hide(q), side: `m-${m.get(q) || 'r'} d-${d.get(q) || 'r'}` }))).join(''));
}

// The world: ten cities that don't stand in each other's way at this size. On a phone the numbers go (the list has them).
const TEN = [['Paris', 'FR', 'l'], ['Seoul', 'KR', 'l'], ['Tokyo', 'JP', 'r'], ['Singapore', 'SG', 'l'], ['Hong Kong', 'CN', 'l'], ['Melbourne', 'AU', 'l'], ['New York', 'US', 'r'], ['Denver', 'US', 'l'], ['Las Condes', 'CL', 'r', 'Santiago'], ['Moscow', 'RU', 'r']];
export function worldMap(world, link, label, src) {
  return box('world', label, TEN.map(([name, cc, side, say]) => { const c = world.cities.find((q) => q.name === name && q.cc === cc), [x, y] = at(by.get('world'), c.lng, c.lat); return city({ name: say || name, n: c.n, href: link({ ...c, name: say || name }), x, y, r: (15 + 1.2 * Math.sqrt(c.n)) / 14, side: `m-${{ Paris: 't', 'New York': 'b' }[name] || side} d-${side}`, unit: 'cqw' }); }).join(''), { cls: ' is-world', src });
}
export const mapScript = (v) => `<script src="/assets/js/map.js?v=${v.map}" defer></script>\n`;
