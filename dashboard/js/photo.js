import { climbsIn, findHolds, split } from './holds.js';
import { HOLD, button, count, dialog, dot, field, h, toast } from './ui.js';

const LIMIT = 1800, near = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
export const compact = (o) => [o.u, o.v, o.a, o.b, o.t].map((x, i) => Number(x.toFixed(i > 3 ? 2 : 3)));

/**
 * A photo of the wall becomes its climbs: put the four corners on the wall, check what was found, done. The photo is read here
 * in the browser. `done` gets { w, h, vols, climbs: [{ color, holds }], file }.
 */
export function fromPhoto({ name, w = 6, h: high = 4.5 }, done) {
  let img, file, q = [[.08, .1], [.92, .1], [.92, .9], [.08, .9]], found, climbs = [], at = -1, joining = false;
  const d = dialog(name ? `${name}, from a photo` : 'From a photo', () => h('div', { class: 'photo' }), { wide: true }), box = d.querySelector('.photo');
  const wide = h('input', { type: 'number', min: 1, max: 40, step: .5, value: w, inputmode: 'decimal' }), tall = h('input', { type: 'number', min: 1, max: 40, step: .5, value: high, inputmode: 'decimal' });

  function pick() {
    const input = h('input', { type: 'file', accept: 'image/*', 'aria-label': 'Take or pick a photo of the wall', onchange: () => open(input.files[0]) });
    const drop = h('div', { class: 'drop post' }, h('label', {}, h('span', {}, 'Take or pick a photo of the wall')), input);
    drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('over'); }); drop.addEventListener('dragleave', () => drop.classList.remove('over'));
    drop.addEventListener('drop', (e) => { e.preventDefault(); open(e.dataTransfer.files[0]); });
    box.replaceChildren(drop, h('p', { class: 'muted' }, 'Stand straight in front, with the whole wall in the picture and nobody on it. Good light helps most.'));
  }
  async function open(f) {
    if (!f) return;
    let pic; try { pic = await createImageBitmap(f, { imageOrientation: 'from-image' }); } catch { return toast('That picture can’t be opened here. Use a JPEG or PNG.', true); }
    const k = Math.min(1, LIMIT / Math.max(pic.width, pic.height)); img = document.createElement('canvas'); img.width = Math.round(pic.width * k); img.height = Math.round(pic.height * k);
    img.getContext('2d').drawImage(pic, 0, 0, img.width, img.height); pic.close(); file = f; corners();
  }
  function corners() {
    const NAMES = ['Top left', 'Top right', 'Bottom right', 'Bottom left'], shape = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), poly = document.createElementNS(shape.namespaceURI, 'path'), stage = h('div', { class: 'shot' }, img, shape);
    shape.setAttribute('viewBox', '0 0 1 1'); shape.setAttribute('preserveAspectRatio', 'none'); poly.setAttribute('fill-rule', 'evenodd'); shape.append(poly);
    const draw = () => { poly.setAttribute('d', `M0 0H1V1H0zM${q.map((p) => p.join(' ')).join('L')}z`); knobs.forEach((b, i) => { b.style.left = `${q[i][0] * 100}%`; b.style.top = `${q[i][1] * 100}%`; }); };
    const knobs = NAMES.map((t, i) => {
      const b = h('button', { type: 'button', class: 'knob', 'aria-label': `${t} corner of the wall. Move it with the arrow keys` });
      b.onpointerdown = (e) => b.setPointerCapture(e.pointerId);
      b.onpointermove = (e) => { if (!b.hasPointerCapture(e.pointerId)) return; const r = stage.getBoundingClientRect(); q[i] = [near((e.clientX - r.left) / r.width, 0, 1), near((e.clientY - r.top) / r.height, 0, 1)]; draw(); };
      b.onkeydown = (e) => { const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!m) return; e.preventDefault(); q[i] = q[i].map((v, k) => near(v + m[k] * (e.shiftKey ? .05 : .005), 0, 1)); draw(); };
      return b;
    });
    stage.append(...knobs); draw();
    box.replaceChildren(h('p', {}, h('b', {}, 'Put the four corners on the wall.')), stage, h('div', { class: 'row' }, field('Wide, in metres', wide), field('High, in metres', tall)),
      h('div', { class: 'row end' }, h('button', { type: 'button', class: 'btn left', onclick: pick }, 'Another photo'), button('Find the climbs', async () => {
        const W = Number(wide.value), H = Number(tall.value), turns = q.map((a, i) => { const b = q[(i + 1) % 4], c = q[(i + 2) % 4]; return (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]); });
        if (!(W >= 1 && W <= 40 && H >= 1 && H <= 40)) return toast('The wall is between 1 and 40 metres.', true);
        if (turns.some((t) => t < .002)) return toast('The corners cross. Put each one on its own corner of the wall.', true);
        await new Promise((r) => setTimeout(r, 60));
        found = findHolds(img, q, W, H); climbs = climbsIn(found, W, H); at = -1;
        if (!climbs.length) return toast('No climbs found. Try a photo taken straight on, in good light.', true);
        check(W, H);
      }, { kind: 'primary', wait: 'Looking for holds…' })));
  }
  function check(W, H) {
    const cv = h('canvas', { class: 'flat', 'aria-hidden': 'true' }), flat = document.createElement('canvas'), list = h('div', { class: 'cl' }), acts = h('div', { class: 'row' }), use = button('', () => { done({ w: W, h: H, vols: found.vols.map((v) => v.q), climbs: climbs.map((c) => ({ color: c.color, holds: c.holds.slice(0, 80).map(compact) })), file }); d.close(); }, { kind: 'primary' });
    flat.width = found.flat.width; flat.height = found.flat.height; flat.getContext('2d').putImageData(found.flat, 0, 0);
    cv.width = flat.width * 2; cv.height = flat.height * 2;
    const k = cv.width / W, xy = (o) => [o.u * cv.width, (1 - o.v) * cv.height];
    function draw() {
      const x = cv.getContext('2d'); x.drawImage(flat, 0, 0, cv.width, cv.height);
      if (at >= 0) { x.fillStyle = '#0B0B0CA0'; x.fillRect(0, 0, cv.width, cv.height); }
      found.vols.forEach((v) => { x.beginPath(); v.q.forEach((p, i) => (i ? x.lineTo : x.moveTo).call(x, p[0] * cv.width, (1 - p[1]) * cv.height)); x.closePath(); x.setLineDash([12, 10]); x.lineWidth = 3; x.strokeStyle = '#F5F5F6'; x.stroke(); x.setLineDash([]); });
      climbs.forEach((c, i) => { if (at >= 0 && at !== i) return; c.holds.forEach((o) => { x.beginPath(); x.ellipse(...xy(o), o.a * k * 1.1, o.b * k * 1.1, -o.t, 0, 7); x.fillStyle = HOLD[c.color]; x.globalAlpha = .7; x.fill(); x.globalAlpha = 1; x.lineWidth = 4; x.strokeStyle = '#fff'; x.stroke(); }); });
    }
    function rows() {
      list.replaceChildren(...climbs.map((c, i) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(i === at), onclick: () => {
        if (joining && i !== at) { climbs[at].holds.push(...c.holds); climbs.splice(i, 1); if (i < at) at--; joining = false; } else at = at === i ? -1 : i;
        all();
      } }, dot(c.color), count(c.holds.length, 'hold'))));
      const c = climbs[at];
      acts.replaceChildren(...(!c ? [h('p', { class: 'muted' }, 'Tap a climb to see only its holds.')] : joining ? [h('p', {}, 'Tap the climb it belongs to.'), h('button', { type: 'button', class: 'btn small', onclick: () => { joining = false; all(); } }, 'Cancel')] : [
        c.holds.length > 3 ? h('button', { type: 'button', class: 'btn small', onclick: () => { climbs.splice(at, 1, ...split(c)); all(); } }, 'It’s two climbs') : null,
        climbs.length > 1 ? h('button', { type: 'button', class: 'btn small', onclick: () => { joining = true; all(); } }, 'Join with another') : null,
        h('button', { type: 'button', class: 'btn small', onclick: () => { climbs.splice(at, 1); at = -1; all(); } }, 'Not a climb')].filter(Boolean)));
      use.disabled = !climbs.length; use.textContent = `Use ${count(climbs.length, 'climb')}`;
    }
    const all = () => { draw(); rows(); };
    cv.onclick = (e) => { const r = cv.getBoundingClientRect(), u = (e.clientX - r.left) / r.width, v = 1 - (e.clientY - r.top) / r.height; let best = .35, hit = -1; climbs.forEach((c, i) => c.holds.forEach((o) => { const g = Math.hypot((o.u - u) * W, (o.v - v) * H) - o.b; if (g < best) { best = g; hit = i; } })); if (joining && hit >= 0 && hit !== at) return list.children[hit].click(); joining = false; at = hit === at ? -1 : hit; all(); };
    all();
    box.replaceChildren(h('p', {}, h('b', {}, `${count(climbs.length, 'climb')} found.`), ' One colour is one climb. Check them, then set the grades.'), cv, list, acts, h('div', { class: 'row end' }, h('button', { type: 'button', class: 'btn left', onclick: corners }, 'Move the corners'), use));
  }
  pick();
}
