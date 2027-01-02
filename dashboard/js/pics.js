// A wall's own photo with its climbs on it: which climb is which, without guessing from a colour.
import { photoUrl } from './api.js';
import { HOLD, climbName, gradeOf, h } from './ui.js';

const NS = 'http://www.w3.org/2000/svg', s = (tag, props, ...kids) => { const el = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(props)) if (v != null) el.setAttribute(k, v); el.append(...kids); return el; };
/** A hold as a path, in metres from the top left of the wall. */
const ring = ([u, v, a, b, t], w, hi, more = 1.25) => { const x = u * w, y = (1 - v) * hi, A = a * more + .02, B = b * more + .02, dx = A * Math.cos(t), dy = -A * Math.sin(t), r = -t * 180 / Math.PI; return `M${x - dx} ${y - dy}A${A} ${B} ${r} 1 1 ${x + dx} ${y + dy}A${A} ${B} ${r} 1 1 ${x - dx} ${y - dy}Z`; };
const photo = (pic, w, hi) => s('image', { href: photoUrl(pic), x: 0, y: 0, width: w, height: hi, preserveAspectRatio: 'none' });
/** Everything but these holds goes dark. */
const dark = (holds, w, hi) => [s('path', { d: `M0 0H${w}V${hi}H0Z${holds.map((o) => ring(o, w, hi)).join('')}`, 'fill-rule': 'evenodd', fill: '#0B0B0C', 'fill-opacity': .58 }), ...holds.map((o) => s('path', { d: ring(o, w, hi), fill: 'none', stroke: '#fff', 'stroke-width': w / 260 }))];

/** One climb, close up, with only its holds lit. Nothing when its wall has no photo. */
export function climbPic(wall, holds, cls = 'climbpic') {
  const { pic, w, h: hi } = wall;
  if (!pic || !w || !hi || !holds?.length) return null;
  const xs = holds.map((o) => o[0] * w), ys = holds.map((o) => (1 - o[1]) * hi), side = Math.min(Math.max(w, hi), Math.max(2.2, Math.max(...xs) - Math.min(...xs) + .9, Math.max(...ys) - Math.min(...ys) + .9));
  const fit = (l, most) => { const at = (Math.min(...l) + Math.max(...l)) / 2 - side / 2; return side >= most ? (most - side) / 2 : Math.min(most - side, Math.max(0, at)); };
  return s('svg', { viewBox: `${fit(xs, w)} ${fit(ys, hi)} ${side} ${side}`, class: cls, 'aria-hidden': 'true' }, photo(pic, w, hi), ...dark(holds, w, hi));
}
/** The whole wall. `lit` is the climb that stays bright; a tap on a hold says which climb it's on. */
export function wallPic(wall, climbs, lit, pick) {
  const { pic, w, h: hi } = wall;
  if (!pic || !w || !hi) return null;
  const on = climbs.find((c) => c.id === lit && c.holds?.length), el = s('svg', { viewBox: `0 0 ${w} ${hi}`, class: 'wallpic', role: 'img', 'aria-label': on ? `${climbName(on)} on the wall` : `The wall, with ${climbs.length} climbs` }, photo(pic, w, hi));
  if (on) el.append(...dark(on.holds, w, hi));
  climbs.filter((c) => c.holds && c !== on).forEach((c) => c.holds.forEach((o) => el.append(s('path', { d: ring(o, w, hi), fill: HOLD[c.color], 'fill-opacity': 0, stroke: on ? 'none' : '#fff', 'stroke-width': w / 420 }))));
  if (pick) el.addEventListener('click', (e) => {
    const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * w, y = (e.clientY - r.top) / r.height * hi; let best = .4, hit = null;
    climbs.forEach((c) => c.holds?.forEach((o) => { const d = Math.hypot(o[0] * w - x, (1 - o[1]) * hi - y) - o[2]; if (d < best) { best = d; hit = c.id; } }));
    pick(hit === lit ? null : hit);
  });
  return el;
}
export const label = (c) => `${gradeOf(c)}, ${climbName(c)}`;
