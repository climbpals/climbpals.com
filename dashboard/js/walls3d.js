import { rpc } from './api.js';
import { button, chips, climbName, count, dialog, dot, empty, field, gradeOf, h, head, oops, toast } from './ui.js';
import { gym3d } from './gym3d.js';

/** The gym's parts, in the order of their first wall. '' is the part without a name. */
export const partsOf = (walls) => [...new Set(walls.map((w) => w.area ?? ''))];
export const partName = (a) => a || 'Main part';

/** The gym as climbers see it in the app, in 3D. Pick a wall to set its size and lean, or to move a climb. */
export async function walls3d({ gym }) {
  const [drawn, on] = await Promise.all([rpc('gym_3d', { p_gym: gym.id }), rpc('gym_has_3d', { p_gym: gym.id })]), extra = new Map(drawn.map((w) => [w.id, w]));
  let shown = !!on;
  const walls = gym.walls.map((w) => ({ id: w.id, name: w.name, area: extra.get(w.id)?.area ?? null, place: extra.get(w.id)?.place ?? 'row', shape: extra.get(w.id)?.shape ?? null, climbs: w.climbs.map((c) => ({ ...c, holds: extra.get(w.id)?.holds?.[c.id] ?? null })) }));
  if (!walls.length) return h('div', { class: 'page' }, head('3D gym'), h('section', { class: 'card' }, empty('No walls yet', 'Put a set up from one photo of the wall. It becomes the first wall of your 3D gym.', h('a', { class: 'btn primary', href: '#/set?photo=1' }, 'New set from a photo'))));
  const stage = h('div', { class: 'world' }), side = h('div', { class: 'card side' });
  const tabs = h('div', {});
  let pick = -1, climb = -1, late = null, part = partsOf(walls)[0], here = [];
  /** Another part of the gym, or this one with other walls in it. */
  function enter(a) {
    const all = partsOf(walls); part = all.includes(a) ? a : all[0]; here = walls.filter((w) => (w.area ?? '') === part); pick = climb = -1;
    tabs.replaceChildren(all.length > 1 ? chips('Part of the gym', all.map((x) => [x, partName(x)]), part, enter) : ''); g.set(here, true); g.edit(false); panel();
  }
  const g = gym3d(stage, { bg: '#EDEDF0', onWall: (i) => choose(i), onClimb: (j) => { climb = j; g.light(j); panel(); }, onMove: (i, j, holds) => { const id = here[i].climbs[j].id; save(id, () => rpc('place_gym_climbs', { p_gym: gym.id, p_climbs: [{ id, holds }] })); } });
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
      side.replaceChildren(h('h2', {}, partsOf(walls).length > 1 ? partName(part) : gym.name), h('label', { class: 'switch' }, h('input', { type: 'checkbox', role: 'switch', checked: shown, onchange: async (e) => { const el = e.target; try { shown = await rpc('show_gym_3d', { p_gym: gym.id, p_on: el.checked }); toast(shown ? 'Climbers can see your gym in 3D.' : 'Climbers only get the list now.'); } catch (x) { oops(x); } el.checked = shown; } }), h('span', {}, h('b', {}, 'Show it to climbers'), h('small', {}, 'Off: they only get the list.'))), h('p', { class: 'muted' }, 'Turn it, and pick a wall to change it.'), h('ul', { class: 'wallist' }, here.map((w, i) => h('li', {}, h('button', { type: 'button', onclick: () => choose(i) }, h('b', {}, w.name), h('small', {}, count(w.climbs.length, 'climb'))),
        i ? h('button', { type: 'button', class: 'icon', 'aria-label': `Move ${w.name} before ${here[i - 1].name}`, title: 'Move it one place back', onclick: () => { const a = walls.indexOf(here[i - 1]), b = walls.indexOf(w); [walls[a], walls[b]] = [walls[b], walls[a]]; here = walls.filter((x) => (x.area ?? '') === part); g.set(here); panel(); save('order', () => rpc('order_gym_walls', { p_gym: gym.id, p_ids: walls.map((x) => x.id) })); } }, '↑') : null))), h('a', { class: 'btn primary', href: '#/set?photo=1' }, 'New set from a photo'),
        partsOf(walls).length > 1 || part ? h('button', { type: 'button', class: 'btn', onclick: () => split(part) }, part ? 'Change this part' : 'Name this part') : '', h('button', { type: 'button', class: 'btn', onclick: () => split(null) }, 'Add a part of the gym'), said);
      return;
    }
    const w = here[pick], s = g.stand(pick), before = pick ? g.stand(pick - 1).place : 'row', place = (v) => { w.place = v; w.shape = { ...w.shape, t: 0 }; g.set(here); panel(); save(`${w.id} place`, () => rpc('place_gym_walls', { p_gym: gym.id, p_walls: [{ id: w.id, place: v }] })); shaped(); };
    const shaped = () => save(w.id, () => { const n = g.stand(here.indexOf(w)); return rpc('save_gym_wall_shape', { p_wall: w.id, p_shape: { w: n.w, h: n.h, a: n.a, ...(w.shape.t != null ? { t: w.shape.t } : {}) } }); });
    const slide = (k, label, lo, hi, step, unit) => { const o = h('output', {}, `${s[k]}${unit}`); return h('label', { class: 'slide' }, h('span', {}, label, o), h('input', { type: 'range', min: lo, max: hi, step, value: s[k], oninput: (e) => { const v = Number(e.target.value); o.textContent = `${v}${unit}`; w.shape = { ...w.shape, [k]: v }; g.set(here); shaped(); } })); };
    s.w = Math.round(s.w * 2) / 2; s.h = Math.round(s.h * 2) / 2; s.a = Math.round(s.a); s.t = Math.round(s.t / 5) * 5;
    const placed = w.climbs.filter((c) => c.holds).length, c = w.climbs[climb];
    side.replaceChildren(h('button', { type: 'button', class: 'btn small', onclick: () => choose(-1) }, 'All walls'), h('h2', {}, w.name),
      h('div', { class: 'cl' }, w.climbs.map((x, j) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(j === climb), title: climbName(x), onclick: () => { climb = climb === j ? -1 : j; g.light(climb); panel(); } }, dot(x.color), gradeOf(x)))),
      h('p', { class: 'muted' }, c ? `${climbName(c)}. Drag it on the wall to move it.` : !w.climbs.length ? 'Nothing up right now.' : placed ? 'Pick a climb to light it up or move it.' : 'These climbs are drawn where they fit. With a photo they sit where they really are.'),
      h('a', { class: 'btn', href: `#/set?wall=${w.id}&photo=1` }, 'New set from a photo'),
      h('div', { class: 'field' }, h('span', { class: 'label' }, 'How it stands'), chips('How it stands', [['row', 'Along the room'], ['island', 'Island'], ...(before !== 'row' ? [['side', 'Next side of the island']] : [])], s.place, place)),
      slide('w', 'Wide', 2, 30, .5, ' m'), slide('h', 'High', 2, 20, .5, ' m'), slide('a', 'Lean', -20, 60, 1, '°'), ...(s.place === 'island' ? [slide('t', 'Turn', -90, 90, 5, '°')] : s.place === 'row' && here.slice(0, pick).some((_, i) => g.stand(i).place === 'row') ? [slide('t', 'Turn from the wall before', -90, 90, 5, '°')] : []), said);
  }
  /** Names a part and says which walls are in it. `a` null: a new one. */
  function split(a) {
    const own = (w) => a !== null && (w.area ?? '') === a, name = h('input', { maxlength: 30, value: a ?? '', placeholder: 'New gym, Upstairs, Outside…' }), rest = h('input', { maxlength: 30, placeholder: 'Old gym, Ground floor…' });
    const ticks = walls.map((w) => h('input', { type: 'checkbox', checked: own(w), onchange: () => left() }));
    const loose = () => walls.filter((w, i) => !ticks[i].checked && (!w.area || own(w))), restBox = field('What do you call the rest?', rest), left = () => { restBox.hidden = !loose().length; };
    dialog(a === null ? 'Add a part of the gym' : a ? 'Change this part' : 'Name this part', (close) => [h('p', { class: 'muted' }, 'Two halls, another floor or an outside wall: each part gets its own view.'), field('Name', name),
      h('div', { class: 'field' }, h('span', { class: 'label' }, 'Walls in it'), h('div', { class: 'ticks' }, walls.map((w, i) => h('label', {}, ticks[i], w.name)))), restBox,
      h('div', { class: 'row end' }, button('Save', async () => {
        const to = name.value.trim(), inn = walls.filter((_, i) => ticks[i].checked), out = loose();
        if (!to) { name.focus(); return toast('Give it a name.', true); }
        if (!inn.length) return toast('Tick the walls that are in it. A new wall comes with its first set.', true);
        const next = [...inn.map((w) => [w, to]), ...out.map((w) => [w, rest.value.trim() || null])];
        await rpc('place_gym_walls', { p_gym: gym.id, p_walls: next.map(([w, v]) => ({ id: w.id, area: v ?? '' })) });
        next.forEach(([w, v]) => { w.area = v; }); close(); enter(to); toast('Saved.');
      }, { kind: 'primary' }))]);
    left();
  }
  if (g) enter(part); else side.replaceChildren(h('p', {}, 'This browser can’t show 3D.'));
  return h('div', { class: 'page' }, head('3D gym'), tabs, h('div', { class: 'three' }, h('div', { class: 'hold3' }, stage, h('div', { class: 'zoom' }, h('button', { type: 'button', class: 'icon', 'aria-label': 'Closer', onclick: () => g?.zoom(.75) }, '+'), h('button', { type: 'button', class: 'icon', 'aria-label': 'Further away', onclick: () => g?.zoom(1.33) }, '−'))), side));
}
