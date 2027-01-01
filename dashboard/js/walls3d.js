import { rpc } from './api.js';
import { climbName, count, dot, empty, gradeOf, h, oops } from './ui.js';
import { gym3d } from './gym3d.js';

/** The gym as climbers see it in the app, in 3D. Pick a wall to set its size and lean, or to move a climb. */
export async function walls3d({ gym }) {
  const extra = new Map((await rpc('gym_3d', { p_gym: gym.id })).map((w) => [w.id, w]));
  const walls = gym.walls.map((w) => ({ id: w.id, name: w.name, shape: extra.get(w.id)?.shape ?? null, climbs: w.climbs.map((c) => ({ ...c, holds: extra.get(w.id)?.holds?.[c.id] ?? null })) }));
  if (!walls.length) return h('div', { class: 'page' }, h('div', { class: 'head' }, h('h1', { class: 'wide-type' }, '3D gym')), h('section', { class: 'card' }, empty('No walls yet', 'Put a set up from one photo of the wall. It becomes the first wall of your 3D gym.', h('a', { class: 'btn primary', href: '#/set?photo=1' }, 'New set from a photo'))));
  const stage = h('div', { class: 'world' }), side = h('div', { class: 'card side' });
  let pick = -1, climb = -1, late = null;
  const g = gym3d(stage, { onWall: (i) => choose(i), onClimb: (j) => { climb = j; g.light(j); panel(); }, onMove: (i, j, holds) => { const id = walls[i].climbs[j].id; save(id, () => rpc('place_gym_climbs', { p_gym: gym.id, p_climbs: [{ id, holds }] })); } });
  /** Saves by itself, once the hand rests: the last change of each wall or climb. */
  const todo = new Map(), save = (key, act) => {
    todo.set(key, act); said.textContent = 'Saving…'; clearTimeout(late);
    late = setTimeout(async () => { const all = [...todo.values()]; todo.clear(); try { await Promise.all(all.map((f) => f())); if (!todo.size) said.textContent = 'Saved'; } catch (e) { said.textContent = ''; oops(e); } }, 500);
  };
  const said = h('small', { class: 'muted', role: 'status' });
  function choose(i) { pick = i; climb = -1; g.pick(i); g.edit(i >= 0); panel(); }
  function panel() {
    stage.classList.toggle('moving', climb >= 0);
    if (pick < 0) {
      side.replaceChildren(h('h2', {}, gym.name), h('p', { class: 'muted' }, 'Climbers see this in the app. Turn it with the mouse, and pick a wall to change it.'), h('ul', { class: 'wallist' }, walls.map((w, i) => h('li', {}, h('button', { type: 'button', onclick: () => choose(i) }, h('b', {}, w.name), h('small', {}, count(w.climbs.length, 'climb'))),
        i ? h('button', { type: 'button', class: 'icon', 'aria-label': `Move ${w.name} before ${walls[i - 1].name}`, title: 'Move it one place back', onclick: () => { walls.splice(i - 1, 0, walls.splice(i, 1)[0]); g.set(walls); panel(); save('order', () => rpc('order_gym_walls', { p_gym: gym.id, p_ids: walls.map((x) => x.id) })); } }, '↑') : null))), h('a', { class: 'btn primary', href: '#/set?photo=1' }, 'New set from a photo'), said);
      return;
    }
    const w = walls[pick], s = g.stand(pick);
    const slide = (k, label, lo, hi, step, unit) => { const o = h('output', {}, `${s[k]}${unit}`); return h('label', { class: 'slide' }, h('span', {}, label, o), h('input', { type: 'range', min: lo, max: hi, step, value: s[k], oninput: (e) => { const v = Number(e.target.value); o.textContent = `${v}${unit}`; w.shape = { ...w.shape, [k]: v }; g.set(walls); save(w.id, () => { const n = g.stand(walls.indexOf(w)); return rpc('save_gym_wall_shape', { p_wall: w.id, p_shape: { w: n.w, h: n.h, a: n.a, ...(w.shape.t != null ? { t: w.shape.t } : {}) } }); }); } })); };
    s.w = Math.round(s.w * 2) / 2; s.h = Math.round(s.h * 2) / 2; s.a = Math.round(s.a); s.t = Math.round(s.t / 5) * 5;
    const placed = w.climbs.filter((c) => c.holds).length, c = w.climbs[climb];
    side.replaceChildren(h('button', { type: 'button', class: 'btn small', onclick: () => choose(-1) }, 'Whole gym'), h('h2', {}, w.name),
      h('div', { class: 'cl' }, w.climbs.map((x, j) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(j === climb), title: climbName(x), onclick: () => { climb = climb === j ? -1 : j; g.light(climb); panel(); } }, dot(x.color), gradeOf(x)))),
      h('p', { class: 'muted' }, c ? `${climbName(c)}. Drag it on the wall to move it.` : !w.climbs.length ? 'Nothing up right now.' : placed ? 'Pick a climb to light it up or move it.' : 'These climbs are drawn where they fit. With a photo they sit where they really are.'),
      h('a', { class: 'btn', href: `#/set?wall=${w.id}&photo=1` }, 'New set from a photo'),
      slide('w', 'Wide', 2, 30, .5, ' m'), slide('h', 'High', 2, 20, .5, ' m'), slide('a', 'Lean', -20, 60, 1, '°'), ...(pick ? [slide('t', 'Turn from the wall before', -90, 90, 5, '°')] : []), said);
  }
  if (g) { g.set(walls, true); panel(); } else side.replaceChildren(h('p', {}, 'This browser can’t show 3D.'));
  return h('div', { class: 'page' }, h('div', { class: 'head' }, h('h1', { class: 'wide-type' }, '3D gym')), h('div', { class: 'three' }, h('div', { class: 'hold3' }, stage, h('div', { class: 'zoom' }, h('button', { type: 'button', class: 'icon', 'aria-label': 'Closer', onclick: () => g?.zoom(.75) }, '+'), h('button', { type: 'button', class: 'icon', 'aria-label': 'Further away', onclick: () => g?.zoom(1.33) }, '−'))), side));
}
