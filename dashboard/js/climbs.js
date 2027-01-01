import { rpc } from './api.js';
import { ALL, HOLD, TYPES, ago, button, cap, card, chips, climbName, confirm, count, day, dialog, dot, empty, field, grade, gradeOf, grades, h, head, icon, menu, noGrade, part, people, span, spots, toast } from './ui.js';
import { fromPhoto } from './photo.js';
import { photoPick, tell } from './posts.js';
import { partName, partsOf } from './walls3d.js';

const FEELS = [['soft', 'Soft'], ['right', 'Right'], ['hard', 'Hard']];
const meaning = (gym, kind, color) => gym.page?.colors?.find((x) => x.kind === kind && x.color === color);
/** Another colour. The grade goes along when it was only what the old one meant; one picked by hand stays. */
function recolor(gym, kind, v, color) {
  const was = meaning(gym, kind, v.color), now = meaning(gym, kind, color);
  v.color = color;
  if (was && now && v.grade === was.from && (v.grade_to ?? v.grade) === was.to) { v.grade = now.from; v.grade_to = now.to > now.from ? now.to : null; }
}
/** From one grade to another, for a climb the gym doesn't want to pin down: V1 to V3. */
function fewGrades(kind, v, done) {
  const whole = noGrade({ ...v, kind }), list = (at, label) => h('select', { 'aria-label': label }, grades(kind).map((g) => h('option', { value: g, selected: g === at }, grade(kind, g))));
  const base = whole ? (kind === 'route' ? 8 : 1) : v.grade, from = list(base, 'Easiest'), to = list(whole || v.grade_to == null ? base + 2 : v.grade_to, 'Hardest');
  dialog('A few grades', (close) => [h('p', { class: 'muted' }, 'Climbers see both. When they log it, they say which one it was for them.'), h('div', { class: 'row' }, field('From', from), field('To', to)),
    h('div', { class: 'row end' }, button('Save', () => { const [a, b] = [Number(from.value), Number(to.value)].sort((x, y) => x - y); close(); done(a, b); }, { kind: 'primary' }))]);
}
/** Which grade: what its colour means here, or one of its own. */
function gradePick(gym, kind, v, then) {
  const own = meaning(gym, kind, v.color), now = `${v.grade}:${v.grade_to ?? ''}`, few = new Map();
  [own && !noGrade({ kind, grade: own.from, grade_to: own.to }) ? own : null, v.grade_to != null && !noGrade({ ...v, kind }) ? { from: v.grade, to: v.grade_to } : null].forEach((x) => { if (x && x.to > x.from) few.set(`${x.from}:${x.to}`, span(kind, x.from, x.to)); });
  const none = ALL[kind].join(':');
  return h('select', { 'aria-label': 'Grade', onchange: (e) => { if (e.target.value === 'few') { e.target.value = now; return fewGrades(kind, v, (a, b) => { v.grade = a; v.grade_to = b > a ? b : null; const next = gradePick(gym, kind, v, then), at = next.value, el = e.target; el.replaceChildren(...next.children); el.value = at; then?.(); }); } const [a, b] = e.target.value.split(':'); v.grade = Number(a); v.grade_to = b ? Number(b) : null; then?.(); } },
    h('option', { value: 'few' }, 'A few grades…'), h('option', { value: none, selected: none === now }, 'No grade'),
    [...few].map(([id, t]) => h('option', { value: id, selected: id === now }, t)), [...new Set([...grades(kind), ...(v.grade_to == null ? [v.grade] : [])])].sort((a, b) => a - b).map((g) => h('option', { value: `${g}:`, selected: `${g}:` === now }, grade(kind, g))));
}
const typePick = (value, set) => h('select', { 'aria-label': 'Type', onchange: (e) => set(e.target.value || null) }, h('option', { value: '' }, 'Type'), TYPES.map((t) => h('option', { value: t, selected: t === value }, cap(t))));
function colorPick(value, set) {
  const box = h('div', { class: 'colors', role: 'radiogroup', 'aria-label': 'Colour of the holds' });
  Object.keys(HOLD).forEach((c) => box.append(h('button', { type: 'button', role: 'radio', 'aria-checked': String(c === value), 'aria-label': cap(c), title: cap(c), style: { '--hold': HOLD[c] }, onclick: (e) => { box.querySelectorAll('button').forEach((b) => b.setAttribute('aria-checked', String(b === e.currentTarget))); set(c); } })));
  return box;
}

/** Every climb that's up, wall by wall, with what climbers say about it. */
export async function climbs({ gym, again }) {
  const over = new Map(gym.walls.flatMap((w) => w.climbs).map((c) => [c.id, c])), list = ((await rpc('gym_climb_numbers', { p_gym: gym.id })) ?? []).map((c) => ({ ...c, onto: over.get(c.id)?.onto, onto_id: over.get(c.id)?.onto_id, spot: over.get(c.id)?.spot })), see = { q: '', wall: '', kind: '', by: 'wall' };
  const row = (c) => h('tr', { tabindex: 0, onclick: () => one(c), onkeydown: (e) => { if (e.key === 'Enter') one(c); } }, h('td', { class: 'g' }, dot(c.color), gradeOf(c)), h('td', {}, h('b', {}, climbName(c)), c.style || c.setter || c.onto ? h('small', {}, [c.onto && `Goes onto ${c.onto}.`, c.style && cap(c.style), c.setter && `by ${c.setter}`].filter(Boolean).join(' ')) : null),
    see.by === 'wall' ? null : h('td', { class: 'nowrap' }, c.wall), h('td', { class: 'num' }, c.climbers ?? ''), h('td', { class: 'num' }, c.sent ?? ''), h('td', { class: 'num' }, c.votes ? Number(c.stars).toFixed(1) : ''),
    h('td', {}, feel(c)), h('td', { class: 'num' }, c.notes.length || ''));
  function one(c) {
    const v = { grade: c.grade, grade_to: c.grade_to, color: c.color, style: c.style };
    const name = h('input', { value: c.name ?? '', maxlength: 40 }), setter = h('input', { value: c.setter ?? '', maxlength: 40 }), wall = h('select', {}, gym.walls.map((w) => h('option', { value: w.id, selected: w.id === c.wall_id }, w.name)));
    const onto = h('select', {}), fillOnto = () => { const was = onto.options.length ? onto.value : c.onto_id ?? ''; onto.replaceChildren(h('option', { value: '' }, 'Stays on this wall'), ...gym.walls.filter((w) => w.id !== wall.value).map((w) => h('option', { value: w.id, selected: w.id === was }, w.name))); };
    wall.addEventListener('change', fillOnto); fillOnto();
    let pick = gradePick(gym, c.kind, v);
    dialog(`${gradeOf(c)} · ${climbName(c)}`, (close) => [
      h('div', { class: 'stats small' }, [['Climbed it', c.climbers], ['Sent it', c.sent], ['Stars', c.votes ? `${Number(c.stars).toFixed(1)}` : '–']].map(([l, n]) => h('div', { class: 'stat' }, h('span', {}, l), h('strong', {}, String(n ?? '–'))))), c.climbers == null ? h('p', { class: 'muted' }, 'Numbers show once 5 people have climbed it.') : null,
      c.soft + c.right + c.hard ? h('p', { class: 'muted' }, `Feels: ${FEELS.map(([k, l]) => `${l.toLowerCase()} ${c[k]}`).join(', ')}`) : null,
      c.notes.length ? h('ul', { class: 'notes' }, c.notes.slice(0, 20).map((t) => { const li = h('li', { class: 'row mid' }, h('span', { class: 'grow' }, t), gym.role === 'setter' ? null : button('Remove', async () => { await rpc('remove_gym_note', { p_route: c.id, p_note: t }); c.notes = c.notes.filter((x) => x !== t); li.remove(); }, { kind: 'small' })); return li; })) : null,
      h('div', { class: 'row' }, field('Grade', pick), field('Starts on', wall), gym.walls.length > 1 ? field('Goes onto', onto) : null), h('div', { class: 'row' }, field('Type', typePick(c.style, (t) => { v.style = t; }))),
      colorPick(c.color, (x) => { recolor(gym, c.kind, v, x); const now = gradePick(gym, c.kind, v); pick.replaceWith(now); pick = now; }), h('div', { class: 'row' }, field('Name', name), field('Setter', setter)),
      h('div', { class: 'row end' }, button('Take down', async () => { await rpc('take_down_gym_climbs', { p_gym: gym.id, p_ids: [c.id] }); close(); toast('Taken down. It stays in people’s logs.'); await again(); }, { kind: 'danger left', wait: 'Taking down…' }),
        button('Save', async () => { await rpc('save_gym_climb', { p_id: c.id, p_grade: v.grade, p_grade_to: v.grade_to, p_color: v.color, p_style: v.style, p_name: name.value, p_setter: setter.value, p_wall: wall.value, p_onto: onto.value || null }); close(); toast('Saved'); await again(); }, { kind: 'primary' }))], { wide: true });
  }
  const rename = (w) => dialog('Rename the wall', (close) => { const n = h('input', { value: w.name, maxlength: 40 }); return [field('Name', n), h('div', { class: 'row end' }, button('Save', async () => { await rpc('save_gym_wall', { p_gym: gym.id, p_id: w.id, p_name: n.value }); close(); await again(); }, { kind: 'primary' }))]; });
  const group = (w, its) => h('tr', { class: 'group' }, h('td', { colspan: 7 }, h('div', { class: 'row mid' }, h('div', { class: 'grow' }, h('b', {}, w.name), h('small', { style: { display: 'inline' } }, `${count(its.length, 'climb')}${w.reset_on ? `, reset ${ago(w.reset_on).replace(/^(Today|Yesterday)/, (x) => x.toLowerCase())}` : ''}`)), h('a', { class: 'link in', href: `#/set?wall=${w.id}`, 'aria-label': `Add climbs to ${w.name}` }, 'Add climbs'),
    menu(`More about ${w.name}`, [['Rename', () => rename(w)], its.length ? ['Take every climb down', () => confirm(`Reset ${w.name}?`, `${count(its.length, 'climb')} come down. They stay in people’s logs.`, 'Take them down', async () => { await rpc('reset_gym_wall', { p_wall: w.id }); toast(`${w.name} is empty`); await again(); }), true] : null,
      ['Delete the wall', () => confirm(`Delete ${w.name}?`, 'This only works while no one has logged a climb on it.', 'Delete', async () => { await rpc('delete_gym_wall', { p_wall: w.id }); await again(); }), true]]))));
  // By wall, as the gym is set. Or one long list, by any column.
  const NUM = { grade: (c) => (noGrade(c) ? 99 : c.grade), climbers: (c) => c.climbers ?? -1, sent: (c) => c.sent ?? -1, stars: (c) => (c.votes ? c.stars : -1), notes: (c) => c.notes.length };
  const body = h('div', {}), total = h('span', { class: 'muted' });
  function draw() {
    const q = see.q.toLowerCase(), its = list.filter((c) => (!see.kind || c.kind === see.kind) && (!see.wall || c.wall_id === see.wall) && (!q || [climbName(c), c.setter, c.wall, c.color, gradeOf(c), c.style].some((t) => (t ?? '').toLowerCase().includes(q))));
    total.textContent = count(its.length, 'climb');
    const col = (t, k, cls) => h('th', { class: cls, 'aria-sort': see.by === k ? (k === 'grade' ? 'ascending' : 'descending') : null }, h('button', { type: 'button', 'aria-pressed': String(see.by === k), title: see.by === k ? 'Back to wall by wall' : `Sort by ${t.toLowerCase()}`, onclick: () => { see.by = see.by === k ? 'wall' : k; draw(); } }, t, see.by === k ? icon('down', 12) : null));
    const filtered = q || see.kind, flat = see.by !== 'wall';
    const rows = flat ? [...its].sort((a, b) => (see.by === 'grade' ? 1 : -1) * (NUM[see.by](a) - NUM[see.by](b))).map(row)
      : gym.walls.filter((w) => !see.wall || w.id === see.wall).map((w) => [w, its.filter((c) => c.wall_id === w.id).sort((a, b) => noGrade(a) - noGrade(b))]).filter(([, l]) => l.length || !filtered).flatMap(([w, l]) => [group(w, l), ...l.map(row)]);
    body.replaceChildren(rows.length ? h('div', { class: 'card flush' }, h('div', { class: 'scroll' }, h('table', { class: 'list tap' }, h('thead', {}, h('tr', {}, col('Grade', 'grade'), h('th', {}, 'Climb'), flat ? h('th', {}, 'Wall') : null, col('Climbed', 'climbers', 'num'), col('Sent', 'sent', 'num'), col('Rating', 'stars', 'num'), h('th', {}, 'Feels'), col('Notes', 'notes', 'num'))), h('tbody', {}, rows)))) : empty('No climbs like that', 'Try another word, or show every wall.'));
  }
  const tools = h('div', { class: 'tools' }, h('input', { type: 'search', value: see.q, placeholder: 'Grade, colour, setter', 'aria-label': 'Find a climb', oninput: (e) => { see.q = e.target.value.trim(); draw(); } }),
    h('select', { 'aria-label': 'Wall', onchange: (e) => { see.wall = e.target.value; draw(); } }, h('option', { value: '' }, 'Every wall'), gym.walls.map((w) => h('option', { value: w.id, selected: w.id === see.wall }, w.name))),
    new Set(list.map((c) => c.kind)).size > 1 ? chips('Kind', [['', 'All'], ['boulder', 'Boulders'], ['route', 'Routes']], see.kind, (k) => { see.kind = k; draw(); }) : null, total);
  if (gym.walls.length) draw();
  return h('div', { class: 'page' }, head('Climbs', h('a', { class: 'btn primary', href: '#/set' }, 'New set')),
    gym.walls.length ? [tools, body, h('p', { class: 'muted' }, 'A climb’s numbers show once 5 people have climbed it, its rating once 3 people have voted.')] : card(null, null, empty('No walls yet', 'Put your first set up. Climbers pick your climbs from the list, with the grade and type filled in, and rate them.', h('a', { class: 'btn primary', href: '#/set' }, 'Put a set up'))));
}
/** What most people said, in a word. The counts are on hover. */
function feel(c) {
  if (!(c.soft + c.right + c.hard)) return '';
  return h('span', { title: FEELS.map(([k, l]) => `${l} ${c[k]}`).join(', ') }, FEELS.reduce((a, b) => (c[b[0]] > c[a[0]] ? b : a))[1]);
}

/** A new set in one go: the wall, its climbs, and telling everyone. Kept on this computer until it's up. */
export async function newSet({ gym, arg, reload }) {
  const KEY = `climbpals-gym-set-${gym.id}`;
  let d; try { d = JSON.parse(localStorage.getItem(KEY)); } catch { /* starts empty */ }
  if (!d?.rows?.length) d = { wall: null, named: '', clear: true, kind: 'boulder', rows: [] };
  if (arg.wall && gym.walls.some((w) => w.id === arg.wall)) { if (d.wall !== arg.wall) d.clear = false; d.wall = arg.wall; }
  if (d.wall && d.wall !== 'new' && !gym.walls.some((w) => w.id === d.wall)) d.wall = null;
  if (!d.wall) d.wall = gym.walls.length ? null : 'new';
  d.rows.forEach((r) => { r.id ??= crypto.randomUUID(); });   // an id each, so sending them twice never puts them up twice
  const keep = () => localStorage.setItem(KEY, JSON.stringify(d));
  const [n, extra] = await Promise.all([rpc('gym_numbers', { p_gym: gym.id, p_days: 30 }), rpc('gym_3d', { p_gym: gym.id })]), shapes = new Map(extra.map((w) => [w.id, w.shape])), parts = partsOf(extra);
  const wallBox = h('div', {}), rowsBox = h('div', {}), pickBox = h('div', {}), fine = { on: localStorage.getItem('climbpals-gym-fine') === '1' };
  const its = () => gym.walls.find((w) => w.id === d.wall), wallName = () => (d.wall === 'new' ? d.named.trim() : its()?.name ?? '');
  const title = h('input', { maxlength: 80, oninput: () => { title.own = !!title.value; t.draw(); } }), body = h('textarea', { rows: 2, maxlength: 600, placeholder: 'You can leave this out.', oninput: () => t.draw() });
  const t = tell(gym, n, { title: () => title.value, body: () => body.value }), pic = photoPick(gym, null, 'post', 'Add a picture of the wall');
  const says = () => { if (!title.own) title.value = wallName() ? `New set: ${wallName()}` : 'New set'; t.draw(); };

  const pickWall = (id) => { d.wall = id; d.clear = true; keep(); walls(); says(); };
  function walls() {
    const up = its()?.climbs.length ?? 0;
    wallBox.replaceChildren(field('Wall', h('select', { onchange: (e) => pickWall(e.target.value) }, d.wall ? null : h('option', { value: '', selected: true, disabled: true }, 'Pick a wall'), [...gym.walls.map((w) => [w.id, w.name]), ['new', 'New wall']].map(([id, t]) => h('option', { value: id, selected: id === d.wall }, t)))),
      d.wall === 'new' ? field('What do you call it?', h('input', { value: d.named, maxlength: 40, placeholder: 'Cave, Slab, Comp wall…', oninput: (e) => { d.named = e.target.value; keep(); says(); } })) : '', d.wall === 'new' && gym.walls.length ? spot() : '',
      up ? h('label', { class: 'switch' }, h('input', { type: 'checkbox', role: 'switch', checked: d.clear, onchange: (e) => { d.clear = e.target.checked; keep(); } }), h('span', {}, h('b', {}, `Take down the ${count(up, 'climb')} there now`), h('small', {}, 'They stay in people’s logs.'))) : '');
  }
  /** A new wall: which part of the gym it's in, and how it stands there. */
  function spot() {
    const named = d.part === 'new', at = (v) => { d.part = v; d.place = 'row'; keep(); walls(); }, last = extra.filter((w) => (w.area ?? '') === (d.part ?? parts[0])).at(-1);
    if (!named && !parts.includes(d.part)) d.part = parts[0];
    return h('div', { class: 'stackup' }, h('div', { class: 'field' }, h('span', { class: 'label' }, 'Where is it?'), chips('Where is it?', [...parts.map((a) => [a, parts.length > 1 || a ? partName(a) : 'With the others']), ['new', 'Another part of the gym']], d.part, at)),
      named ? field('What do you call that part?', h('input', { value: d.partNamed ?? '', maxlength: 30, placeholder: 'New gym, Upstairs, Outside…', oninput: (e) => { d.partNamed = e.target.value; keep(); } })) : '',
      h('div', { class: 'field' }, h('span', { class: 'label' }, 'How does it stand?'), chips('How does it stand?', [['row', 'Along the room'], ['island', 'Island in the middle'], ...(!named && last && last.place !== 'row' ? [['side', `Next side of the island, after ${gym.walls.find((w) => w.id === last.id)?.name ?? 'the last wall'}`]] : [])], d.place ?? 'row', (v) => { d.place = v; keep(); })));
  }
  function picks() {
    const mine = (gym.page?.colors ?? []).filter((x) => x.kind === d.kind);
    pickBox.replaceChildren(chips('Boulders or routes', [['boulder', 'Boulders'], ['route', 'Routes']], d.kind, (k) => { d.kind = k; keep(); picks(); }),
      mine.length ? h('div', { class: 'gradepick wrap', 'aria-label': 'Tap a colour to add a climb' }, mine.map((x) => h('button', { type: 'button', 'aria-label': `Add a ${x.color} climb, ${span(d.kind, x.from, x.to)}`, onclick: () => add(x.from, x.to > x.from ? x.to : null, x.color) }, dot(x.color), span(d.kind, x.from, x.to)))) : '',
      h('div', { class: 'gradepick', 'aria-label': 'Tap a grade to add a climb' }, grades(d.kind).map((g) => h('button', { type: 'button', 'aria-label': `Add a ${grade(d.kind, g)}`, onclick: () => add(g) }, grade(d.kind, g))), h('button', { type: 'button', 'aria-label': 'Add a climb without a grade', onclick: () => add(...ALL[d.kind]) }, 'No grade')),
      h('p', { class: 'muted' }, mine.length ? 'Tap a colour for its grades here, or a grade for one that’s exact. ' : 'Does a colour mean a grade at your gym? ', h('a', { class: 'link in', href: '#/colours' }, mine.length ? 'Change your colours' : 'Set your colours once')),
      h('div', { class: 'fromphoto' }, h('button', { type: 'button', class: 'btn', onclick: photo }, 'Use a photo instead'), h('small', { class: 'muted' }, 'It finds the climbs by colour and builds the wall in 3D. You don’t need it: the list works on its own.')));
  }
  /** One photo: each climb it finds becomes a line below, with the grade its colour has here. */
  function photo() {
    const s = shapes.get(d.wall) ?? {};
    fromPhoto({ name: wallName(), w: s.w, h: s.h ?? (d.kind === 'route' ? 12 : undefined) }, (got) => {
      const last = d.rows.at(-1), room = 100 - d.rows.length;
      d.rows = d.rows.filter((x) => !x.holds);   // the same wall again: the new photo counts
      got.climbs.slice(0, room).forEach((c) => { const m = meaning(gym, d.kind, c.color); d.rows.push({ id: crypto.randomUUID(), kind: d.kind, grade: m?.from ?? ALL[d.kind][0], grade_to: m ? (m.to > m.from ? m.to : null) : ALL[d.kind][1], color: c.color, style: null, name: '', setter: last?.setter ?? '', holds: c.holds, check: !m }); });
      d.shape = { w: got.w, h: got.h, vols: got.vols }; keep(); rows(); if (!pic.key) pic.take(got.file);
      toast(`${count(got.climbs.length, 'climb')} added. Check the grades.`); rowsBox.scrollIntoView({ block: 'center', behavior: 'smooth' });
    });
  }
  function add(g, to = null, color) {
    if (d.rows.length >= 100) return toast('100 climbs at a time. Put these up first.', true);
    const last = d.rows.at(-1);
    d.rows.push({ id: crypto.randomUUID(), kind: d.kind, grade: g, grade_to: to, color: color ?? last?.color ?? 'blue', style: null, name: '', setter: last?.setter ?? '' });
    keep(); rows(); rowsBox.lastElementChild?.scrollIntoView({ block: 'nearest' });
  }
  const twins = h('div', { role: 'status' }), across = (r) => (r.holds?.length ? r.holds.reduce((n, o) => n + o[0], 0) / r.holds.length : null);
  /** Two climbs nobody could tell apart: same colour and grade, no name, and no photo to say which is where. */
  function alike() {
    const by = new Map();
    d.rows.forEach((r) => { if (r.name.trim() || r.holds) return; const k = `${r.kind} ${r.color} ${r.grade} ${r.grade_to}`; by.set(k, [...(by.get(k) ?? []), r]); });
    const two = [...by.values()].find((l) => l.length > 1);
    twins.replaceChildren(...(two ? [h('p', {}, h('b', {}, `${two.length} ${two[0].color} climbs ${noGrade(two[0]) ? 'without a grade' : `at ${gradeOf(two[0])}`}.`), ' Give each a name, or use a photo, so climbers know which is which.', fine.on ? '' : [' ', h('button', { type: 'button', class: 'link in', onclick: () => { fine.on = true; rows(); } }, 'Give names')])] : []));
  }
  function rows() {
    const said = spots(d.rows, across);
    rowsBox.replaceChildren(...(d.rows.length ? [h('label', { class: 'switch' }, h('input', { type: 'checkbox', role: 'switch', checked: fine.on, onchange: (e) => { fine.on = e.target.checked; localStorage.setItem('climbpals-gym-fine', fine.on ? '1' : '0'); rows(); } }), h('span', {}, 'Also give types, names and setters')), h('div', { class: `climbrow names${fine.on ? '' : ' lean'}`, 'aria-hidden': 'true' }, (fine.on ? ['Grade', 'Colour', 'Type', 'Name', 'Setter', ''] : ['Grade', 'Colour', '']).map((t) => h('span', {}, t))), ...d.rows.map((r, i) => h('div', { class: `climbrow${r.check ? ' check' : ''}${fine.on ? '' : ' lean'}` },
      gradePick(gym, r.kind, r, () => { if (r.check) { r.check = false; keep(); rows(); } else keep(); }), colorPick(r.color, (c) => { recolor(gym, r.kind, r, c); keep(); rows(); }), ...(fine.on ? [typePick(r.style, (s) => { r.style = s; keep(); }),
      h('input', { value: r.name, maxlength: 40, placeholder: said.has(r) ? climbName({ color: r.color, spot: said.get(r) }) : 'Name', 'aria-label': 'Name', oninput: (e) => { r.name = e.target.value; keep(); alike(); } }), h('input', { value: r.setter, maxlength: 40, placeholder: 'Setter', 'aria-label': 'Setter', oninput: (e) => { r.setter = e.target.value; keep(); } })] : []),
      h('button', { type: 'button', class: 'icon', 'aria-label': `Remove this ${gradeOf(r)}`, onclick: () => { d.rows.splice(i, 1); keep(); rows(); } }, icon('close', 16)))), twins] : [h('p', { class: 'muted' }, 'Tap a grade for each climb. The next one keeps the last colour and setter.')]));
    alike(); left.textContent = d.rows.length ? count(d.rows.length, 'climb') : 'No climbs yet';
  }
  const left = h('span', { class: 'muted' }), words = h('details', { class: 'morenumbers' }, h('summary', {}, icon('next', 16), 'Change the words or add a picture'), h('div', { class: 'more' }, field('Title', title), field('Details', body), pic.el));
  const page = h('div', { class: 'page' }, h('div', { class: 'head' }, h('div', { class: 'title' }, h('a', { class: 'back', href: '#/climbs' }, 'Climbs'), h('h1', {}, 'New set'))),
    part('Wall', 'Where the new climbs go.', wallBox), part('Climbs', 'One tap for each climb. Climbers get them as a list.', pickBox, rowsBox),
    part('Tell your climbers', 'The new set shows on your gym’s page by itself.', t.el, words),
    h('div', { class: 'row end savebar' }, left, button('Put it up', async () => {
      if (!d.wall || (d.wall === 'new' && !d.named.trim())) { wallBox.scrollIntoView({ block: 'center', behavior: 'smooth' }); return toast(d.wall ? 'Name the wall.' : 'Pick the wall.', true); }
      if (d.wall === 'new' && d.part === 'new' && !d.partNamed?.trim()) { wallBox.scrollIntoView({ block: 'center', behavior: 'smooth' }); return toast('Name that part of the gym.', true); }
      if (!d.rows.length) return toast('Add at least one climb.', true);
      if (title.value.trim().length < 2) return toast('Give the post a title.', true);
      // Each step is remembered, so trying again after one fails never does an earlier one twice.
      if (d.wall === 'new') { d.wall = await rpc('save_gym_wall', { p_gym: gym.id, p_id: null, p_name: d.named }); d.clear = false; d.put = { id: d.wall, area: (d.part === 'new' ? d.partNamed.trim() : d.part) ?? '', place: d.place ?? 'row' }; keep(); gym.walls.push({ id: d.wall, name: d.named.trim(), climbs: [] }); }
      if (d.put) { await rpc('place_gym_walls', { p_gym: gym.id, p_walls: [d.put] }).catch(() => toast('The wall is up. Set where it stands under 3D gym.', true)); d.put = null; keep(); }
      if (!d.up) {
        if (d.clear && its()?.climbs.length) { await rpc('reset_gym_wall', { p_wall: d.wall }); d.clear = false; keep(); }
        await rpc('add_gym_climbs', { p_wall: d.wall, p_climbs: d.rows.map(({ holds, check, ...x }) => x) });
        // Where they are on the wall is for the 3D view only: a set is never held up by it.
        const placed = d.rows.filter((x) => x.holds).map((x) => ({ id: x.id, holds: x.holds }));
        if (placed.length) await Promise.all([rpc('place_gym_climbs', { p_gym: gym.id, p_climbs: placed }), d.shape && rpc('save_gym_wall_shape', { p_wall: d.wall, p_shape: d.shape })]).catch(() => toast('The climbs are up. The 3D view didn’t save.', true));
        // They're up. What's left is telling people, so the wall and the climbs can't change any more.
        d.up = true; localStorage.removeItem(KEY); [wallBox, pickBox, rowsBox].forEach((b) => { b.inert = true; b.style.opacity = 0.5; });
      }
      const name = wallName(), size = d.rows.length;
      const p = await rpc('save_gym_post', { p_gym: gym.id, p_kind: 'set', p_title: title.value, p_body: body.value, p_photo_key: pic.key, p_wall: d.wall, p_notify: t.to.notify });
      localStorage.removeItem(KEY);
      await reload().catch(() => {});   // the other pages show it too; it's up either way
      done(name, size, p);
    }, { kind: 'primary', wait: 'Putting it up…' })));
  function done(name, size, p) {
    const art = h('div', { class: 'paper', 'data-paper': 'layers', 'data-colour': 'green', 'data-play': 'load', 'aria-hidden': 'true' });
    page.replaceChildren(h('section', { class: 'done' }, art, h('div', {}, h('h1', { class: 'wide-type' }, `${name} is up`), h('p', { class: 'lead' }, `${count(size, 'climb')} to try${p?.notified ? `. ${people(p.notified)} just got told.` : '.'}`),
      h('div', { class: 'row' }, h('a', { class: 'btn primary', href: `#/pictures?make=set${p ? `&post=${p.id}` : ''}` }, 'Make a picture for Instagram'), d.rows.some((r) => r.holds) ? h('a', { class: 'btn', href: '#/3d' }, 'See it in 3D') : null))));
    window.ClimbPalsPaper?.mount(art); scrollTo(0, 0);
  }
  walls(); picks(); rows(); says();
  if (arg.photo) setTimeout(photo);
  return page;
}

/** What each colour means here, for gyms that grade by colour. A colour can be a few grades. */
export async function colours({ gym, again }) {
  let kind = 'boulder';
  const v = new Map((gym.page?.colors ?? []).map((x) => [`${x.kind} ${x.color}`, { ...x }]));
  const box = h('div', {}), see = h('div', { class: 'ladder' });
  const mine = (k) => [...v.values()].filter((x) => x.kind === k).sort((a, b) => a.from - b.from || a.to - b.to);
  /** The colours along the grades, easiest on the left: gaps and overlaps show at once. */
  function ladder() {
    const its = mine(kind);
    see.hidden = !its.length;
    if (!its.length) return see.replaceChildren();
    const lo = Math.min(...its.map((x) => x.from)), hi = Math.max(...its.map((x) => x.to)), n = hi - lo + 1, step = Math.ceil(n / 12);
    see.style.setProperty('--n', n);
    see.replaceChildren(...its.map((x, i) => h('i', { style: { gridColumn: `${x.from - lo + 1} / ${x.to - lo + 2}`, gridRow: String(i + 1), background: HOLD[x.color] }, title: `${cap(x.color)}: ${span(kind, x.from, x.to)}` })),
      ...Array.from({ length: n }, (_, i) => (i % step ? null : h('small', { style: { gridColumn: `${i + 1}`, gridRow: String(its.length + 1) } }, grade(kind, lo + i)))).filter(Boolean));
  }
  function draw() {
    const all = grades(kind);
    const pick = (label, value, none, set) => h('select', { 'aria-label': label, onchange: (e) => set(e.target.value === '' ? null : Number(e.target.value)) }, none ? h('option', { value: '', selected: value == null }, none) : null,
      [...new Set([...all, ...(value == null ? [] : [value])])].sort((a, b) => a - b).map((g) => h('option', { value: g, selected: g === value }, grade(kind, g))));
    box.replaceChildren(...Object.keys(HOLD).map((c) => {
      const id = `${kind} ${c}`, x = v.get(id);
      return h('div', { class: `colourrow${x ? '' : ' off'}` }, dot(c), h('b', {}, cap(c)),
        pick(`${cap(c)}, easiest grade`, x?.from, 'Not used', (g) => { if (g == null) v.delete(id); else v.set(id, { kind, color: c, from: g, to: Math.max(g, x?.to ?? g) }); draw(); }),
        x ? h('span', { class: 'muted' }, 'to') : h('span', {}), x ? pick(`${cap(c)}, hardest grade`, x.to, null, (g) => { v.set(id, { ...x, to: g, from: Math.min(x.from, g) }); draw(); }) : h('span', {}));
    }));
    ladder();
  }
  draw();
  return h('div', { class: 'page mid' }, head('Colours'),
    part('What a colour means here', 'Pick the grades each colour stands for. One colour can be a few grades. Leave out the ones you don’t use, or all of them if your colours don’t say the grade.',
      chips('Boulders or routes', [['boulder', 'Boulders'], ['route', 'Routes']], kind, (k) => { kind = k; draw(); }), see, box),
    h('div', { class: 'row end savebar' }, button('Save', async () => {
        const n = await rpc('save_gym_colors', { p_gym: gym.id, p_colors: [...v.values()] });
        toast(n ? `Saved. ${count(n, 'climb')} on your walls changed with it.` : 'Saved. Climbers see it on your page in the app.'); await again();
      }, { kind: 'primary' })));
}
