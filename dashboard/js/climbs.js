import { rpc } from './api.js';
import { HOLD, TYPES, ago, button, cap, card, chips, climbName, confirm, count, day, dialog, dot, empty, field, grade, gradeOf, grades, h, icon, menu, people, span, toast } from './ui.js';
import { fromPhoto } from './photo.js';
import { photoPick, tell } from './posts.js';

const FEELS = [['soft', 'Soft'], ['right', 'Right'], ['hard', 'Hard']];
const meaning = (gym, kind, color) => gym.page?.colors?.find((x) => x.kind === kind && x.color === color);
/** Another colour. The grade goes along when it was only what the old one meant; one picked by hand stays. */
function recolor(gym, kind, v, color) {
  const was = meaning(gym, kind, v.color), now = meaning(gym, kind, color);
  v.color = color;
  if (was && now && v.grade === was.from && (v.grade_to ?? v.grade) === was.to) { v.grade = now.from; v.grade_to = now.to > now.from ? now.to : null; }
}
/** Which grade: what its colour means here, or one of its own. */
function gradePick(gym, kind, v, then) {
  const own = meaning(gym, kind, v.color), now = `${v.grade}:${v.grade_to ?? ''}`, few = new Map();
  [own, v.grade_to != null ? { from: v.grade, to: v.grade_to } : null].forEach((x) => { if (x && x.to > x.from) few.set(`${x.from}:${x.to}`, span(kind, x.from, x.to)); });
  return h('select', { 'aria-label': 'Grade', onchange: (e) => { const [a, b] = e.target.value.split(':'); v.grade = Number(a); v.grade_to = b ? Number(b) : null; then?.(); } },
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
  const list = await rpc('gym_climb_numbers', { p_gym: gym.id });
  const row = (c) => h('tr', { tabindex: 0, onclick: () => one(c), onkeydown: (e) => { if (e.key === 'Enter') one(c); } }, h('td', {}, dot(c.color)), h('td', { class: 'g' }, gradeOf(c)), h('td', {}, h('b', {}, climbName(c)), h('small', {}, [c.style && cap(c.style), c.setter && `by ${c.setter}`].filter(Boolean).join(' · '))),
    h('td', { class: 'num' }, String(c.climbers ?? '–')), h('td', { class: 'num' }, String(c.sent ?? '–')), h('td', { class: 'num' }, c.votes ? h('span', { class: 'star' }, icon('star', 15), Number(c.stars).toFixed(1)) : '–'),
    h('td', { class: 'fe' }, feel(c)), h('td', { class: 'num' }, c.notes.length ? count(c.notes.length, 'note') : ''));
  function one(c) {
    const v = { grade: c.grade, grade_to: c.grade_to, color: c.color, style: c.style };
    const name = h('input', { value: c.name ?? '', maxlength: 40 }), setter = h('input', { value: c.setter ?? '', maxlength: 40 }), wall = h('select', {}, gym.walls.map((w) => h('option', { value: w.id, selected: w.id === c.wall_id }, w.name)));
    let pick = gradePick(gym, c.kind, v);
    dialog(`${gradeOf(c)} · ${climbName(c)}`, (close) => [
      h('div', { class: 'stats small' }, [['Climbed it', c.climbers], ['Sent it', c.sent], ['Stars', c.votes ? `${Number(c.stars).toFixed(1)}` : '–']].map(([l, n]) => h('div', { class: 'stat' }, h('span', {}, l), h('strong', {}, String(n ?? '–'))))), c.climbers == null ? h('p', { class: 'muted' }, 'Numbers show once 5 people have climbed it.') : null,
      c.soft + c.right + c.hard ? h('p', { class: 'muted' }, `Feels: ${FEELS.map(([k, l]) => `${l.toLowerCase()} ${c[k]}`).join(', ')}`) : null,
      c.notes.length ? h('ul', { class: 'notes' }, c.notes.slice(0, 20).map((t) => h('li', {}, t))) : null,
      h('div', { class: 'row' }, field('Grade', pick), field('Wall', wall), field('Type', typePick(c.style, (t) => { v.style = t; }))),
      colorPick(c.color, (x) => { recolor(gym, c.kind, v, x); const now = gradePick(gym, c.kind, v); pick.replaceWith(now); pick = now; }), h('div', { class: 'row' }, field('Name', name), field('Setter', setter)),
      h('div', { class: 'row end' }, button('Take down', async () => { await rpc('take_down_gym_climbs', { p_gym: gym.id, p_ids: [c.id] }); close(); toast('Taken down. It stays in people’s logs.'); await again(); }, { kind: 'danger left', wait: 'Taking down…' }),
        button('Save', async () => { await rpc('save_gym_climb', { p_id: c.id, p_grade: v.grade, p_grade_to: v.grade_to, p_color: v.color, p_style: v.style, p_name: name.value, p_setter: setter.value, p_wall: wall.value }); close(); toast('Saved'); await again(); }, { kind: 'primary' }))], { wide: true });
  }
  const rename = (w) => dialog('Rename the wall', (close) => { const n = h('input', { value: w.name, maxlength: 40 }); return [field('Name', n), h('div', { class: 'row end' }, button('Save', async () => { await rpc('save_gym_wall', { p_gym: gym.id, p_id: w.id, p_name: n.value }); close(); await again(); }, { kind: 'primary' }))]; });
  const wall = (w) => {
    const its = list.filter((c) => c.wall_id === w.id);
    return card(w.name, h('div', { class: 'row' }, h('span', { class: 'muted' }, `${count(its.length, 'climb')}${w.reset_on ? ` · reset ${ago(w.reset_on).replace(/^(Today|Yesterday)/, (x) => x.toLowerCase())}` : ''}`), h('a', { class: 'btn small', href: `#/set?wall=${w.id}` }, 'Add climbs'),
      menu(`More about ${w.name}`, [['Rename', () => rename(w)], its.length ? ['Take every climb down', () => confirm(`Reset ${w.name}?`, `${count(its.length, 'climb')} come down. They stay in people’s logs.`, 'Take them down', async () => { await rpc('reset_gym_wall', { p_wall: w.id }); toast(`${w.name} is empty`); await again(); }), true] : null,
        ['Delete the wall', () => confirm(`Delete ${w.name}?`, 'This only works while no one has logged a climb on it.', 'Delete', async () => { await rpc('delete_gym_wall', { p_wall: w.id }); await again(); }), true]])),
    its.length ? h('div', { class: 'scroll' }, h('table', { class: 'list tap' }, h('thead', {}, h('tr', {}, h('th', {}, h('span', { class: 'sr' }, 'Colour')), h('th', {}, 'Grade'), h('th', {}, 'Climb'), h('th', { class: 'num' }, 'Climbed'), h('th', { class: 'num' }, 'Sent'), h('th', { class: 'num' }, 'Stars'), h('th', {}, 'Feels'), h('th', {}))), h('tbody', {}, its.map(row)))) : h('p', { class: 'muted' }, 'Nothing up right now.'));
  };
  return h('div', { class: 'page' }, h('div', { class: 'head' }, h('h1', { class: 'wide-type' }, 'Climbs'), h('div', { class: 'row' }, h('a', { class: 'btn', href: '#/colours' }, 'Colours'), h('a', { class: 'btn primary', href: '#/set' }, 'New set'))),
    gym.walls.length ? gym.walls.map(wall) : card(null, null, empty('No walls yet', 'Put your first set up. Climbers pick your climbs from the list, with the grade and type filled in, and rate them.', h('a', { class: 'btn primary', href: '#/set' }, 'Put a set up'))));
}
/** Soft, right, hard: as one bar with its words, so it never rests on colour alone. */
function feel(c) {
  const all = c.soft + c.right + c.hard;
  if (!all) return '–';
  const top = FEELS.reduce((a, b) => (c[b[0]] > c[a[0]] ? b : a));
  return h('span', { class: 'feel', title: FEELS.map(([k, l]) => `${l} ${c[k]}`).join(', ') }, h('i', {}, FEELS.map(([k]) => (c[k] ? h('b', { class: k, style: { flex: c[k] } }) : null))), h('small', {}, top[1]));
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
  const [n, extra] = await Promise.all([rpc('gym_numbers', { p_gym: gym.id, p_days: 30 }), rpc('gym_3d', { p_gym: gym.id })]), shapes = new Map(extra.map((w) => [w.id, w.shape]));
  const wallBox = h('div', {}), rowsBox = h('div', {}), pickBox = h('div', {}), post = h('input', { type: 'checkbox', checked: true, role: 'switch' });
  const its = () => gym.walls.find((w) => w.id === d.wall), wallName = () => (d.wall === 'new' ? d.named.trim() : its()?.name ?? '');
  const title = h('input', { maxlength: 80, oninput: () => { title.own = !!title.value; t.draw(); } }), body = h('textarea', { rows: 2, maxlength: 600, placeholder: 'You can leave this out.', oninput: () => t.draw() });
  const t = tell(gym, n, { title: () => title.value, body: () => body.value }), pic = photoPick(gym, null, 'post', 'Add a picture of the wall');
  const says = () => { if (!title.own) title.value = wallName() ? `New set: ${wallName()}` : 'New set'; t.draw(); };

  function walls() {
    const up = its()?.climbs.length ?? 0;
    wallBox.replaceChildren(chips('Wall', [...gym.walls.map((w) => [w.id, w.name]), ['new', 'New wall']], d.wall, (id) => { d.wall = id; d.clear = true; keep(); walls(); says(); }),
      d.wall === 'new' ? field('What do you call it?', h('input', { value: d.named, maxlength: 40, placeholder: 'Cave, Slab, Comp wall…', oninput: (e) => { d.named = e.target.value; keep(); says(); } })) : '',
      up ? h('label', { class: 'switch' }, h('input', { type: 'checkbox', role: 'switch', checked: d.clear, onchange: (e) => { d.clear = e.target.checked; keep(); } }), h('span', {}, h('b', {}, `Take down the ${count(up, 'climb')} there now`), h('small', {}, 'They stay in people’s logs.'))) : '');
  }
  function picks() {
    const mine = (gym.page?.colors ?? []).filter((x) => x.kind === d.kind);
    pickBox.replaceChildren(h('div', { class: 'fromphoto' }, h('button', { type: 'button', class: 'btn primary', onclick: photo }, icon('pictures', 20), 'From a photo of the wall'), h('small', { class: 'muted' }, 'It finds the climbs by colour and builds the wall in 3D. Or tap them in here.')),
      chips('Boulders or routes', [['boulder', 'Boulders'], ['route', 'Routes']], d.kind, (k) => { d.kind = k; keep(); picks(); }),
      mine.length ? h('div', { class: 'gradepick wrap', 'aria-label': 'Tap a colour to add a climb' }, mine.map((x) => h('button', { type: 'button', 'aria-label': `Add a ${x.color} climb, ${span(d.kind, x.from, x.to)}`, onclick: () => add(x.from, x.to > x.from ? x.to : null, x.color) }, dot(x.color), span(d.kind, x.from, x.to)))) : '',
      h('div', { class: 'gradepick', 'aria-label': 'Tap a grade to add a climb' }, grades(d.kind).map((g) => h('button', { type: 'button', 'aria-label': `Add a ${grade(d.kind, g)}`, onclick: () => add(g) }, grade(d.kind, g)))),
      h('p', { class: 'muted' }, mine.length ? 'Tap a colour for its grades here, or a grade for one that’s exact. ' : 'Does a colour mean a grade at your gym? ', h('a', { class: 'link', href: '#/colours' }, mine.length ? 'Change your colours' : 'Set your colours once')));
  }
  /** One photo: each climb it finds becomes a line below, with the grade its colour has here. */
  function photo() {
    const s = shapes.get(d.wall) ?? {};
    fromPhoto({ name: wallName(), w: s.w, h: s.h ?? (d.kind === 'route' ? 12 : undefined) }, (got) => {
      const last = d.rows.at(-1), room = 100 - d.rows.length;
      d.rows = d.rows.filter((x) => !x.holds);   // the same wall again: the new photo counts
      got.climbs.slice(0, room).forEach((c) => { const m = meaning(gym, d.kind, c.color); d.rows.push({ id: crypto.randomUUID(), kind: d.kind, grade: m?.from ?? (d.kind === 'route' ? 8 : 3), grade_to: m && m.to > m.from ? m.to : null, color: c.color, style: null, name: '', setter: last?.setter ?? '', holds: c.holds, check: !m }); });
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
  function rows() {
    rowsBox.replaceChildren(...(d.rows.length ? d.rows.map((r, i) => h('div', { class: `climbrow${r.check ? ' check' : ''}` },
      gradePick(gym, r.kind, r, () => { if (r.check) { r.check = false; keep(); rows(); } else keep(); }), colorPick(r.color, (c) => { recolor(gym, r.kind, r, c); keep(); rows(); }), typePick(r.style, (s) => { r.style = s; keep(); }),
      h('input', { value: r.name, maxlength: 40, placeholder: 'Name', 'aria-label': 'Name', oninput: (e) => { r.name = e.target.value; keep(); } }), h('input', { value: r.setter, maxlength: 40, placeholder: 'Setter', 'aria-label': 'Setter', oninput: (e) => { r.setter = e.target.value; keep(); } }),
      h('button', { type: 'button', class: 'icon', 'aria-label': `Remove this ${gradeOf(r)}`, onclick: () => { d.rows.splice(i, 1); keep(); rows(); } }, icon('close', 18)))) : [h('p', { class: 'muted' }, 'Tap a grade for each climb. The next one keeps the last colour and setter.')]));
    left.textContent = d.rows.length ? count(d.rows.length, 'climb') : '';
  }
  const left = h('span', { class: 'muted' }), more = h('div', { class: 'more' }, field('Title', title), field('Details', body), pic.el, t.el);
  post.addEventListener('change', () => { more.hidden = !post.checked; });
  const page = h('div', { class: 'page mid' }, h('div', { class: 'head' }, h('h1', { class: 'wide-type' }, 'New set')),
    card('Where', null, wallBox), card('Climbs', left, pickBox, rowsBox),
    card('Tell your climbers', h('label', { class: 'switch' }, post, h('span', { class: 'sr' }, 'Post it on your page')), more),
    h('div', { class: 'row end' }, button('Put it up', async () => {
      if (!d.wall || (d.wall === 'new' && !d.named.trim())) { wallBox.scrollIntoView({ block: 'center', behavior: 'smooth' }); return toast(d.wall ? 'Name the wall.' : 'Pick the wall.', true); }
      if (!d.rows.length) return toast('Add at least one climb.', true);
      if (post.checked && title.value.trim().length < 2) return toast('Give the post a title.', true);
      // Each step is remembered, so trying again after one fails never does an earlier one twice.
      if (d.wall === 'new') { d.wall = await rpc('save_gym_wall', { p_gym: gym.id, p_id: null, p_name: d.named }); d.clear = false; keep(); gym.walls.push({ id: d.wall, name: d.named.trim(), climbs: [] }); }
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
      let p = null;
      if (post.checked) p = await rpc('save_gym_post', { p_gym: gym.id, p_kind: 'set', p_title: title.value, p_body: body.value, p_photo_key: pic.key, p_wall: d.wall, p_notify: t.to.notify, p_away: t.to.away });
      localStorage.removeItem(KEY);
      await reload().catch(() => {});   // the other pages show it too; it's up either way
      done(name, size, p);
    }, { kind: 'primary big', wait: 'Putting it up…' })));
  function done(name, size, p) {
    const art = h('div', { class: 'paper', 'data-paper': 'layers', 'data-colour': 'green', 'data-play': 'load', 'aria-hidden': 'true' });
    page.replaceChildren(h('section', { class: 'done' }, art, h('div', {}, h('h1', { class: 'wide-type' }, `${name} is up`), h('p', { class: 'lead' }, `${count(size, 'climb')} to try${p?.notified ? `. ${people(p.notified)} just got told.` : '.'}`),
      h('div', { class: 'row' }, h('a', { class: 'btn primary', href: `#/pictures?make=set${p ? `&post=${p.id}` : ''}` }, 'Make a picture for Instagram'), h('a', { class: 'btn', href: '#/3d' }, 'See it in 3D')))));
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
  return h('div', { class: 'page narrow' }, h('div', { class: 'head' }, h('h1', { class: 'wide-type' }, 'Colours')),
    card('What a colour means at your gym', null, h('p', { class: 'muted' }, 'Pick the grades each colour stands for. One colour can be a few grades. Leave out the ones you don’t use, or all of them if your colours don’t say the grade.'),
      chips('Boulders or routes', [['boulder', 'Boulders'], ['route', 'Routes']], kind, (k) => { kind = k; draw(); }), see, box,
      h('div', { class: 'row end' }, button('Save', async () => {
        const n = await rpc('save_gym_colors', { p_gym: gym.id, p_colors: [...v.values()] });
        toast(n ? `Saved. ${count(n, 'climb')} on your walls changed with it.` : 'Saved. Climbers see it on your page in the app.'); await again();
      }, { kind: 'primary' }))));
}
