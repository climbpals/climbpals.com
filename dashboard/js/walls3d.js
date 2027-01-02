import { rpc } from './api.js';
import { button, chips, climbName, confirm, count, dialog, dot, empty, field, gradeOf, h, head, oops, toast } from './ui.js';
import { gym3d } from './gym3d.js';

/** The gym's parts, in the order of their first wall. '' is the part without a name. */
export const partsOf = (walls) => [...new Set(walls.map((w) => w.area ?? ''))];
export const partName = (a) => a || 'Main part';

/** A wall without a photo, and where it stands. Its climbs come later, with its first set. `done` gets the wall. */
export function addWall({ gym, walls, part = null, done }) {
  const all = partsOf(walls), name = h('input', { maxlength: 40, placeholder: 'Comp wall' }), called = h('input', { maxlength: 30, placeholder: 'Upstairs, New hall, Outside…' }), box = h('div', { class: 'parts' });
  let where = part, how;
  const draw = () => {
    const near = walls.filter((w) => where !== null && (w.area ?? '') === where), rows = near.filter((w) => w.place === 'row'), last = near.at(-1), row = rows.at(-1);
    const ways = !near.length ? [] : [...(row ? [['row', `In line with ${row.name}`], ['corner', `Around the corner from ${row.name}`]] : [['row', 'Along the room']]), ...(last.place !== 'row' ? [['side', 'Next side of the island']] : []), ['island', 'New island in the middle']];
    how = !near.length ? 'row' : last.place !== 'row' ? 'side' : 'row';
    box.replaceChildren(...[walls.length && h('div', { class: 'field' }, h('span', { class: 'label' }, 'Floor or hall'), chips('Floor or hall', [...all.map((a) => [a, partName(a)]), [null, 'A new one']], where, (v) => { where = v; draw(); if (v === null) called.focus(); })),
      where === null && walls.length && field('What do you call it?', called), ways.length && h('div', { class: 'field' }, h('span', { class: 'label' }, 'Where it stands'), h('div', { class: 'ways', role: 'radiogroup', 'aria-label': 'Where it stands' }, ways.map(([id, t]) => h('label', {}, h('input', { type: 'radio', name: 'way', checked: id === how, onchange: () => { how = id; } }), t))))].filter(Boolean));
  };
  if (!walls.length) where = '';
  dialog('Add a wall', (close) => [field('Name', name), box, h('div', { class: 'row end' }, button('Add the wall', async () => {
    const n = name.value.trim(), area = where ?? called.value.trim();
    if (!n) { name.focus(); return toast('Give the wall a name.', true); }
    if (where === null && !area) { called.focus(); return toast('Give the floor or hall a name.', true); }
    const near = walls.filter((w) => (w.area ?? '') === area), isle = how === 'side' ? near.at(-1)?.shape : null;
    const place = how === 'corner' ? 'row' : how, shape = { w: isle?.w ?? (place === 'row' ? 8 : 4), h: isle?.h ?? 4.5, a: 0, ...(place === 'row' ? { t: how === 'corner' ? 90 : 0 } : {}) };
    const id = await rpc('save_gym_wall', { p_gym: gym.id, p_id: null, p_name: n }), w = { id, name: n, area: area || null, place, shape, climbs: [] };
    walls.push(w); gym.walls.push({ id, name: n, climbs: [] });
    await rpc('place_gym_walls', { p_gym: gym.id, p_walls: [{ id, area, place }] }); await rpc('save_gym_wall_shape', { p_wall: id, p_shape: shape });
    close(); done(w); toast(`${n} is up. Pick it to change its size.`);
  }, { kind: 'primary' }))]);
  draw();
}

/** The gym as climbers see it in the app, in 3D. Pick a wall to set its size and lean, or to move a climb. */
export async function walls3d({ gym, again }) {
  const [drawn, on] = await Promise.all([rpc('gym_3d', { p_gym: gym.id }), rpc('gym_has_3d', { p_gym: gym.id })]), extra = new Map(drawn.map((w) => [w.id, w]));
  let shown = !!on;
  const walls = gym.walls.map((w) => ({ id: w.id, name: w.name, area: extra.get(w.id)?.area ?? null, place: extra.get(w.id)?.place ?? 'row', shape: extra.get(w.id)?.shape ?? null, climbs: w.climbs.map((c) => ({ ...c, holds: extra.get(w.id)?.holds?.[c.id] ?? null })) }));
  if (!walls.length) return h('div', { class: 'page' }, head('3D gym'), h('section', { class: 'card' }, empty('No walls yet', 'Build your gym wall by wall, or start with a photo of one wall.', h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn primary', onclick: () => addWall({ gym, walls, done: again }) }, 'Add a wall'), h('a', { class: 'btn', href: '#/set?photo=1' }, 'New set from a photo')))));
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
        i ? h('button', { type: 'button', class: 'icon', 'aria-label': `Move ${w.name} before ${here[i - 1].name}`, title: 'Move it one place back', onclick: () => { const a = walls.indexOf(here[i - 1]), b = walls.indexOf(w); [walls[a], walls[b]] = [walls[b], walls[a]]; here = walls.filter((x) => (x.area ?? '') === part); g.set(here); panel(); save('order', () => rpc('order_gym_walls', { p_gym: gym.id, p_ids: walls.map((x) => x.id) })); } }, '↑') : null))), h('button', { type: 'button', class: 'btn primary', onclick: () => addWall({ gym, walls, part, done: (w) => enter(w.area ?? '') }) }, 'Add a wall'), h('a', { class: 'btn', href: '#/set?photo=1' }, 'New set from a photo'),
        partsOf(walls).length > 1 || part ? h('button', { type: 'button', class: 'btn', onclick: () => split(part) }, part ? 'Change this part' : 'Name this part') : '', h('button', { type: 'button', class: 'btn', onclick: () => split(null) }, 'Split into floors or halls'), said);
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
      slide('w', 'Wide', 2, 30, .5, ' m'), slide('h', 'High', 2, 20, .5, ' m'), slide('a', 'Lean', -20, 60, 1, '°'), ...(s.place === 'island' ? [slide('t', 'Turn', -90, 90, 5, '°')] : s.place === 'row' && here.slice(0, pick).some((_, i) => g.stand(i).place === 'row') ? [slide('t', 'Turn from the wall before', -90, 90, 5, '°')] : []),
      w.climbs.length ? '' : h('button', { type: 'button', class: 'btn', onclick: () => confirm(`Remove ${w.name}?`, 'It goes from your 3D gym and your list of walls.', 'Remove', async () => { todo.clear(); await rpc('delete_gym_wall', { p_wall: w.id }); walls.splice(walls.indexOf(w), 1); gym.walls.splice(gym.walls.findIndex((x) => x.id === w.id), 1); if (walls.length) enter(part); else await again(); }) }, 'Remove this wall'), said);
  }
  /** Names a part and says which walls are in it. `a` null: a new one. */
  function split(a) {
    const own = (w) => a !== null && (w.area ?? '') === a, name = h('input', { maxlength: 30, value: a ?? '', placeholder: 'New gym, Upstairs, Outside…' }), rest = h('input', { maxlength: 30, placeholder: 'Old gym, Ground floor…' });
    const ticks = walls.map((w) => h('input', { type: 'checkbox', checked: own(w), onchange: () => left() }));
    const loose = () => walls.filter((w, i) => !ticks[i].checked && (!w.area || own(w))), restBox = field('What do you call the rest?', rest), left = () => { restBox.hidden = !loose().length; };
    dialog(a === null ? 'Split into floors or halls' : a ? 'Change this part' : 'Name this part', (close) => [h('p', { class: 'muted' }, 'Two halls, another floor or an outside wall: each part gets its own view.'), field('Name', name),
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
