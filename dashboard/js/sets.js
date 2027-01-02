// A new set: what a grade looks like at this gym (once), then wall by wall, then everything live at once.
import { dropPhoto, photoUrl, rpc, upload } from './api.js';
import { ALL, HOLD, TYPES, ago, button, cap, chips, climbName, confirm, count, dialog, dot, empty, field, grade, gradeOf, grades, h, head, icon, noGrade, oops, part, people, span, tagDot, toast } from './ui.js';
import { fromPhoto } from './photo.js';
import { climbPic, wallPic } from './pics.js';
import { stillThere } from './holds.js';
import { tell } from './posts.js';

/** How climbers see a grade here: 'tag', 'hold' or 'written'. Null until the gym has said so. */
export const gradeBy = (gym) => gym.page?.grade_by ?? null;
export const meaning = (gym, kind, color) => gym.page?.colors?.find((x) => x.kind === kind && x.color === color);
const coloursOf = (gym, kind) => (gradeBy(gym) === 'written' ? [] : (gym.page?.colors ?? []).filter((x) => x.kind === kind));
/** The gym's own mark for a grade: its tag, when it hangs tags. */
export const mark = (c) => (c.tag ? tagDot(c.tag) : null);

/** From one grade to another, for a climb the gym doesn't want to pin down: V1 to V3. */
function fewGrades(kind, v, done) {
  const whole = v.grade == null || noGrade({ ...v, kind }), list = (at, label) => h('select', { 'aria-label': label }, grades(kind).map((g) => h('option', { value: g, selected: g === at }, grade(kind, g))));
  const base = whole ? (kind === 'route' ? 8 : 1) : v.grade, from = list(base, 'Easiest'), to = list(whole || v.grade_to == null ? base + 2 : v.grade_to, 'Hardest');
  dialog('A few grades', (close) => [h('p', { class: 'muted' }, 'Climbers see both. When they log it, they say which one it was for them.'), h('div', { class: 'row' }, field('From', from), field('To', to)),
    h('div', { class: 'row end' }, button('Save', () => { const [a, b] = [Number(from.value), Number(to.value)].sort((x, y) => x - y); close(); done(a, b); }, { kind: 'primary' }))]);
}
/** What grade a climb is: one tap on the gym's own colours. A gym that writes its grades down picks one from a list. */
export function gradePick(gym, kind, v, then) {
  const by = gradeBy(gym), mine = coloursOf(gym, kind), box = h('div', { class: 'tags', role: 'radiogroup', 'aria-label': 'Its grade' });
  const draw = () => {
    if (!mine.length) {
      const now = v.grade == null ? '' : `${v.grade}:${v.grade_to ?? ''}`, none = ALL[kind].join(':'), few = v.grade_to != null && !noGrade({ ...v, kind });
      return box.replaceChildren(h('select', { 'aria-label': 'Grade', onchange: (e) => { if (e.target.value === 'few') { e.target.value = now; return fewGrades(kind, v, (a, b) => { v.grade = a; v.grade_to = b > a ? b : null; draw(); then?.(); }); } const [a, b] = e.target.value.split(':'); v.grade = Number(a); v.grade_to = b ? Number(b) : null; draw(); then?.(); } },
        v.grade == null ? h('option', { value: '', selected: true, disabled: true }, 'Grade') : null, few ? h('option', { value: now, selected: true }, span(kind, v.grade, v.grade_to)) : null, grades(kind).map((g) => h('option', { value: `${g}:`, selected: `${g}:` === now }, grade(kind, g))), h('option', { value: 'few' }, 'A few grades…'), h('option', { value: none, selected: none === now }, 'No grade')));
    }
    const on = (x) => v.grade === x.from && (v.grade_to ?? v.grade) === x.to && (by !== 'tag' || v.tag === x.color);
    box.replaceChildren(...mine.map((x) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(on(x)), 'aria-label': `${cap(x.color)}, ${span(kind, x.from, x.to)}`, onclick: () => { v.grade = x.from; v.grade_to = x.to > x.from ? x.to : null; if (by === 'tag') v.tag = x.color; else v.color = x.color; draw(); then?.(); } }, by === 'tag' ? tagDot(x.color) : dot(x.color), span(kind, x.from, x.to))),
      h('button', { type: 'button', role: 'radio', 'aria-checked': String(v.grade != null && noGrade({ ...v, kind })), onclick: () => { [v.grade, v.grade_to] = ALL[kind]; v.tag = null; draw(); then?.(); } }, 'No grade'));
  };
  draw();
  return box;
}
export const holdsPick = (v, then) => h('select', { 'aria-label': 'Colour of its holds', onchange: (e) => { v.color = e.target.value; then?.(); } }, v.color ? null : h('option', { value: '', selected: true, disabled: true }, 'Holds'), Object.keys(HOLD).map((c) => h('option', { value: c, selected: c === v.color }, `${cap(c)} holds`)));
export const typePick = (value, set) => h('select', { 'aria-label': 'Type', onchange: (e) => set(e.target.value || null) }, h('option', { value: '' }, 'Type'), TYPES.map((t) => h('option', { value: t, selected: t === value }, cap(t))));

/** What each colour stands for at this gym. Asked before the first climb, for every gym, and changed later under Colours. */
export function gradesForm(gym, saved) {
  let kind = 'boulder', by = gradeBy(gym);
  const v = new Map((gym.page?.colors ?? []).map((x) => [`${x.kind} ${x.color}`, { ...x }])), box = h('div', { class: 'stackup' }), rows = h('div', {}), rest = h('div', { class: 'stackup' });
  const WAYS = [['tag', 'A coloured tag', 'The tag’s colour is the grade. The holds can be any colour.'], ['hold', 'The colour of the holds', 'All yellow holds are one grade, all green ones another.'], ['written', 'It’s written down', 'The tag says V4. You pick the grade of each climb.']];
  function draw() {
    const pick = (label, value, none, set, from = null) => h('select', { 'aria-label': label, onchange: (e) => set(e.target.value === '' ? null : Number(e.target.value)) }, none ? h('option', { value: '', selected: value == null }, none) : null,
      [...new Set([...grades(kind), ...(value == null ? [] : [value])])].sort((a, b) => a - b).map((g) => h('option', { value: g, selected: g === value }, g === from ? `Only ${grade(kind, g)}` : grade(kind, g))).slice(from == null ? 0 : grades(kind).indexOf(from)));
    rest.hidden = !by || by === 'written';
    const what = by === 'tag' ? 'tag' : 'hold', is = by === 'tag' ? tagDot : dot;
    rows.replaceChildren(...Object.keys(HOLD).map((c) => {
      const id = `${kind} ${c}`, x = v.get(id);
      return h('div', { class: `colourrow${x ? '' : ' off'}` }, is(c), h('b', {}, cap(c)),
        pick(`${cap(c)} ${what}, easiest grade`, x?.from, 'Not used', (g) => { if (g == null) v.delete(id); else v.set(id, { kind, color: c, from: g, to: x && x.to > x.from ? Math.max(g, x.to) : g }); draw(); }),
        x ? h('span', { class: 'muted' }, x.to > x.from ? 'to' : '') : h('span', {}), x ? pick(`${cap(c)} ${what}, hardest grade`, x.to, null, (g) => { v.set(id, { ...x, to: g, from: Math.min(x.from, g) }); draw(); }, x.from) : h('span', {}));
    }));
  }
  rest.append(chips('Boulders or routes', [['boulder', 'Boulders'], ['route', 'Routes']], kind, (k) => { kind = k; draw(); }), rows);
  box.append(h('div', { class: 'ways big', role: 'radiogroup', 'aria-label': 'How do climbers see a grade?' }, WAYS.map(([id, t, s]) => h('label', {}, h('input', { type: 'radio', name: 'by', checked: id === by, onchange: () => { by = id; draw(); } }), h('span', {}, h('b', {}, t), h('small', {}, s))))), rest);
  draw();
  const save = button(gradeBy(gym) ? 'Save' : 'Save and start', async () => {
    if (!by) return toast('Pick how climbers see a grade.', true);
    if (by !== 'written' && !v.size) return toast('Give at least one colour a grade.', true);
    const n = await rpc('save_gym_colors', { p_gym: gym.id, p_colors: [...v.values()], p_by: by });
    toast(n ? `Saved. ${count(n, 'climb')} on your walls changed with it.` : 'Saved.'); await saved();
  }, { kind: 'primary' });
  return { box, save };
}
export async function colours({ gym, again }) {
  const f = gradesForm(gym, again);
  return h('div', { class: 'page mid' }, head('Colours'), part('How do climbers see a grade?', 'You set this once. After that, adding a climb is one tap.', f.box), h('div', { class: 'row end savebar' }, f.save));
}

const need = (r) => r.grade == null || !r.color;
/** What's still missing before it can go live, in words. */
const missing = (l) => { const n = l.filter((r) => r.grade == null).length, m = l.filter(need).length; return n ? `${n} without a grade` : `${m} without the colour of ${m === 1 ? 'its' : 'their'} holds`; };
/** What a wall gets when it goes live, in words. */
const says = (d, w) => { const n = d.add?.length ?? 0, m = d.all ? w.climbs.length : d.down?.length ?? 0; return [n && `${n} new`, m && `${m} ${m === 1 ? 'comes' : 'come'} down`].filter(Boolean).join(', ') || 'New photo'; };
const idle = (d) => !d.add?.length && !d.pic && !(d.all || d.down?.length);

export async function newSet(api) {
  const { gym, arg, again } = api;
  if (!gradeBy(gym)) {
    const f = gradesForm(gym, again);
    return h('div', { class: 'page mid' }, h('div', { class: 'head' }, h('div', { class: 'title' }, h('a', { class: 'back', href: '#/climbs' }, 'Climbs'), h('h1', {}, 'First, your grades'))),
      part('How do climbers see a grade?', 'You set this once. After that, adding a climb is one tap.', f.box), h('div', { class: 'row end savebar' }, f.save));
  }
  const drafts = await rpc('gym_drafts_of', { p_gym: gym.id }), w = gym.walls.find((x) => x.id === arg.wall);
  return w ? wallSet(api, w, drafts[w.id]) : allWalls(api, drafts);
}

/** Every wall, what's ready on it, and one button that puts all of it live. */
async function allWalls({ gym, again, reload }, drafts) {
  const ready = gym.walls.filter((w) => drafts[w.id] && !idle(drafts[w.id])), left = ready.filter((w) => drafts[w.id].add?.some(need)), total = ready.reduce((n, w) => n + (drafts[w.id].add?.length ?? 0), 0);
  const addWall = () => dialog('Add a wall', (close) => { const n = h('input', { maxlength: 40, placeholder: 'Cave, Slab, Comp wall…' }); return [field('What do you call it?', n, 'An island with several sides? Add each side as its own wall: Island front, Island back.'), h('div', { class: 'row end' }, button('Add it', async () => { if (!n.value.trim()) { n.focus(); return toast('Give the wall a name.', true); } const id = await rpc('save_gym_wall', { p_gym: gym.id, p_id: null, p_name: n.value }); close(); await reload(); location.hash = `#/set?wall=${id}`; }, { kind: 'primary' }))]; });
  const tile = (w) => {
    const d = drafts[w.id], on = ready.includes(w), pic = d?.pic ?? w.pic, last = w.climbs.map((c) => c.set_on).filter(Boolean).sort().at(-1);
    return h('li', { class: on ? 'on' : null }, h('a', { href: `#/set?wall=${w.id}` }, pic ? h('img', { src: photoUrl(pic), alt: '', loading: 'lazy' }) : h('span', { class: 'ph' }, icon('climbs', 22)),
      h('span', { class: 'grow' }, h('b', {}, w.name), h('small', {}, w.climbs.length ? `${count(w.climbs.length, 'climb')}${last ? `, set ${ago(last).replace(/^(Today|Yesterday)/, (x) => x.toLowerCase())}` : ''}` : 'Nothing up yet')),
      on ? h('span', { class: `ready${left.includes(w) ? ' wait' : ''}` }, left.includes(w) ? missing(drafts[w.id].add) : says(d, w)) : h('span', { class: 'go' }, 'Change')),
      on ? h('button', { type: 'button', class: 'icon', 'aria-label': `Throw away what’s ready on ${w.name}`, onclick: () => confirm(`Throw away the changes on ${w.name}?`, 'What’s up now stays as it is.', 'Throw away', async () => { await rpc('save_gym_draft', { p_wall: w.id, p_what: null }); await dropPhoto(d.pic).catch(() => {}); await again(); }) }, icon('close', 16)) : null);
  };
  async function live() {
    const n = await rpc('gym_numbers', { p_gym: gym.id, p_days: 30 }), names = ready.map((w) => w.name), list = names.length < 4 ? names.join(', ').replace(/, ([^,]*)$/, ' and $1') : `${names.slice(0, 2).join(', ')} and ${names.length - 2} more walls`;
    const title = h('input', { maxlength: 80, value: `New set: ${list}`.slice(0, 80), oninput: () => t.draw() }), body = h('input', { maxlength: 200, value: total ? count(total, 'new climb') : '', oninput: () => t.draw() });
    const t = tell(gym, n, { title: () => title.value, body: () => body.value });
    dialog('Put it all live', (close) => [h('ul', { class: 'sum' }, ready.map((w) => h('li', {}, h('b', {}, w.name), h('span', { class: 'muted' }, says(drafts[w.id], w))))), field('Title', title), field('Details', body), t.el,
      h('div', { class: 'row end' }, button('Put it live', async () => {
        if (title.value.trim().length < 2) { title.focus(); return toast('Give it a title.', true); }
        const old = ready.filter((w) => w.pic && (drafts[w.id].pic || drafts[w.id].all)).map((w) => w.pic);
        const p = await rpc('publish_gym_set', { p_gym: gym.id, p_walls: ready.map((w) => w.id), p_title: title.value, p_body: body.value, p_notify: t.to.notify });
        close(); old.forEach((k) => dropPhoto(k).catch(() => {})); await reload().catch(() => {}); done(p);
      }, { kind: 'primary', wait: 'Putting it live…' }))]);
  }
  const page = h('div', { class: 'page mid' }, h('div', { class: 'head' }, h('div', { class: 'title' }, h('a', { class: 'back', href: '#/climbs' }, 'Climbs'), h('h1', {}, 'New set')), h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn', onclick: addWall }, 'Add a wall'))),
    gym.walls.length ? [h('p', { class: 'muted' }, 'Change each wall you reset. Climbers see nothing until you put it all live.'), h('ul', { class: 'wallpick' }, gym.walls.map(tile)),
      h('div', { class: 'row end savebar' }, h('span', { class: 'muted' }, ready.length ? `${count(ready.length, 'wall')} ready, ${count(total, 'new climb')}` : 'Nothing ready yet'),
        button('Put it all live', async () => { if (left.length) { toast(`${left[0].name}: ${missing(drafts[left[0].id].add)}.`, true); location.hash = `#/set?wall=${left[0].id}`; return; } await live(); }, { kind: 'primary', disabled: !ready.length }))]
      : h('section', { class: 'card' }, empty('Add your first wall', 'Name it the way your climbers do. Then take a photo of it, or list its climbs.', h('button', { type: 'button', class: 'btn primary', onclick: addWall }, 'Add a wall'))));
  function done(p) {
    const art = h('div', { class: 'paper', 'data-paper': 'layers', 'data-colour': 'green', 'data-play': 'load', 'aria-hidden': 'true' });
    page.replaceChildren(h('section', { class: 'done' }, art, h('div', {}, h('h1', { class: 'wide-type' }, 'It’s live'), h('p', { class: 'lead' }, `${total ? `${count(total, 'new climb')} on ${count(ready.length, 'wall')}` : count(ready.length, 'wall')}${p.notified ? `. ${people(p.notified)} got one notification.` : '.'}`),
      h('div', { class: 'row' }, h('a', { class: 'btn primary', href: `#/pictures?make=set&post=${p.id}` }, 'Make a picture for Instagram'), h('a', { class: 'btn', href: '#/climbs' }, 'See your climbs')))));
    window.ClimbPalsPaper?.mount(art); scrollTo(0, 0);
  }
  return page;
}

/** One wall: what's new on it and what comes down. Saves by itself, for every phone and computer that's signed in. */
function wallSet({ gym, arg }, w, was) {
  const old = w.climbs, d = was && !(was.add == null && was.down == null) ? { keep: {}, down: [], add: [], ...was } : { all: old.length > 0 && !arg.some && !arg.down, pic: null, shape: null, keep: {}, down: [], add: [] };
  if (arg.down && old.some((c) => c.id === arg.down) && !d.all && !d.down.includes(arg.down)) d.down.push(arg.down);
  delete d.at; d.kind ??= old[0]?.kind ?? 'boulder';
  let lit = null, more = localStorage.getItem('climbpals-gym-fine') === '1', late, first = true, seen = was?.at ?? null, dirty = false, line = Promise.resolve();
  const pics = h('div', {}), news = h('div', {}), stays = h('div', {}), foot = h('span', { class: 'muted', role: 'status' });
  const wall = () => ({ pic: d.pic ?? (d.all ? null : w.pic), w: d.shape?.w ?? w.w, h: d.shape?.h ?? w.h }), up = () => (d.all ? [] : old.filter((c) => !d.down.includes(c.id)).map((c) => ({ ...c, holds: d.pic ? d.keep[c.id] ?? null : c.holds })));
  // One save after the other, each on top of the version this page has open: what another phone did in between is never saved over.
  const send = () => { dirty = false; const go = line.then(async () => { seen = await rpc('save_gym_draft', { p_wall: w.id, p_what: idle({ ...d, all: d.all && !!d.add.length }) ? null : d, p_seen: seen, p_check: true }); }); line = go.catch(() => { dirty = true; }); return go; };
  const keep = () => { dirty = true; foot.textContent = 'Saving…'; clearTimeout(late); late = setTimeout(async () => { late = null; try { await send(); if (!late) foot.textContent = says2(); } catch (e) { foot.textContent = 'Not saved'; oops(e); } }, 500); };
  const says2 = () => (d.add.some(need) ? `${missing(d.add)}. Saved.` : idle({ ...d, all: d.all && !!d.add.length }) ? '' : `${says(d, w)}. Saved, not live yet.`);

  /** Boulders or routes: the climbs a photo found that have no grade of their own yet turn with it. */
  function turn(k) {
    const from = d.kind; d.kind = k;
    for (const r of d.add) {
      const own = r.holds && gradeBy(gym) === 'hold' ? meaning(gym, from, r.color) : null;
      if (r.kind !== from || !(r.grade == null || (own && r.grade === own.from))) continue;
      const m = r.holds && gradeBy(gym) === 'hold' ? meaning(gym, k, r.color) : null;
      Object.assign(r, { kind: k, grade: m?.from ?? null, grade_to: m && m.to > m.from ? m.to : null, tag: null });
    }
    if (d.add.length) keep();
  }
  function photo() {
    const s = wall();
    fromPhoto({ name: w.name, w: s.w ?? undefined, h: s.h ?? (d.kind === 'route' ? 12 : undefined) }, async (got) => {
      const key = await upload(gym.id, got.pic, 'wall'), last = d.add.at(-1), before = d.pic;
      // Gone in the photo before this one: this photo decides again. What you ticked yourself stays ticked.
      d.down = d.down.filter((x) => !d.gone?.includes(x));
      const pairs = d.all ? [] : stillThere(old.filter((c) => !d.down.includes(c.id)), got.climbs, got.w, got.h), kept = new Map(pairs.map(([a, b]) => [b, a]));
      // What was already sorted from an earlier photo keeps its grade.
      const mine = new Map(stillThere(d.add, got.climbs.filter((c) => !kept.has(c)), got.w, got.h).map(([a, b]) => [b, a]));
      d.keep = Object.fromEntries(pairs.map(([a, b]) => [a.id, b.holds]));
      if (!d.all) { d.gone = old.filter((c) => c.holds?.length && !d.keep[c.id] && !d.down.includes(c.id)).map((c) => c.id); d.down = [...d.down, ...d.gone]; }
      d.add = [...got.climbs.filter((c) => !kept.has(c)).slice(0, 100).map((c) => { const a = mine.get(c); if (a) return { ...a, holds: c.holds, color: c.color }; const m = gradeBy(gym) === 'hold' ? meaning(gym, d.kind, c.color) : null; return { id: crypto.randomUUID(), kind: d.kind, grade: m?.from ?? null, grade_to: m && m.to > m.from ? m.to : null, color: c.color, tag: null, style: null, name: '', setter: last?.setter ?? '', holds: c.holds }; }), ...d.add.filter((r) => !r.holds)].slice(0, 100);
      d.pic = key; d.shape = { w: got.w, h: got.h, vols: got.vols }; lit = null;
      // The photo before this one goes only once the new one is saved.
      clearTimeout(late); await send(); if (before) dropPhoto(before).catch(() => {});
      foot.textContent = says2(); draw(); toast(d.all || !old.length ? `${count(got.climbs.length, 'climb')} found.` : `${pairs.length} still there, ${got.climbs.length - pairs.length} new, ${d.down.length} gone.`);
    });
  }
  function draw() {
    const s = wall(), all = [...d.add, ...up()], see = wallPic(s, all, lit, (id) => { lit = id; draw(); if (id) news.querySelector(`[data-id="${id}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); });
    pics.replaceChildren(see ? h('div', { class: 'stackup' }, see, h('div', { class: 'row mid' }, h('button', { type: 'button', class: 'btn small', onclick: photo }, d.pic || d.all ? 'Another photo' : 'Take a new photo'), h('small', { class: 'muted grow' }, d.pic || !old.length ? 'Tap a hold to see its climb.' : 'This is the wall as it was. A new photo finds what changed.')))
      : h('div', { class: 'snap' }, h('button', { type: 'button', class: 'btn primary', onclick: photo }, 'Take or pick a photo'), h('p', { class: 'muted' }, 'It finds the climbs, and climbers see where each one is. Or skip it and list them below.')));
    news.replaceChildren(h('div', { class: 'row mid' }, h('h2', { class: 'grow' }, d.add.length ? count(d.add.length, 'new climb') : 'New climbs'), d.add.length ? h('label', { class: 'tick' }, h('input', { type: 'checkbox', checked: more, onchange: (e) => { more = e.target.checked; localStorage.setItem('climbpals-gym-fine', more ? '1' : '0'); draw(); } }), 'Names, types, setters') : null),
      h('ul', { class: 'cards' }, d.add.map(one)), adder());
    const rest = d.all ? [] : old;
    stays.replaceChildren(...(rest.length ? [h('h2', {}, 'On the wall now'), h('ul', { class: 'cards' }, rest.map((c) => { const gone = d.down.includes(c.id), holds = d.pic ? d.keep[c.id] ?? null : c.holds; return h('li', { class: gone ? 'gone' : null }, climbPic(gone ? { pic: w.pic, w: w.w, h: w.h } : s, gone && !d.pic ? c.holds : gone ? c.holds : holds) ?? h('span', { class: 'ph' }, dot(c.color)),
      h('div', { class: 'grow row mid' }, h('span', { class: 'grow' }, h('b', { class: 'key' }, mark(c), gradeOf(c)), h('small', {}, climbName(c))), h('label', { class: 'tick' }, h('input', { type: 'checkbox', checked: gone, onchange: (e) => { d.gone = d.gone?.filter((x) => x !== c.id); d.down = e.target.checked ? [...d.down, c.id] : d.down.filter((x) => x !== c.id); keep(); draw(); } }), 'Comes down'))); }))] : []));
    if (first) { first = false; foot.textContent = was ? says2() : ''; if (arg.down) keep(); }
  }
  /** A new climb: its picture, its grade in one tap, and nothing else it doesn't need. */
  function one(r) {
    // Where the holds' colour is the grade, picking the grade picked the colour too.
    const then = () => { keep(); draw(); }, own = gradeBy(gym) === 'hold' && r.grade != null && !noGrade(r) && meaning(gym, r.kind, r.color);
    return h('li', { 'data-id': r.id, class: [need(r) ? 'need' : '', r.id === lit ? 'lit' : ''].join(' ').trim() || null }, r.holds ? h('button', { type: 'button', class: 'see', 'aria-label': `Show it on the wall: ${climbName(r)}`, onclick: () => { lit = lit === r.id ? null : r.id; draw(); pics.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } }, climbPic(wall(), r.holds)) : h('span', { class: 'ph' }, r.color ? dot(r.color) : icon('climbs', 20)),
      h('div', { class: 'grow stackup tight' }, gradePick(gym, r.kind, r, then), !own || r.holds ? h('div', { class: 'row mid' }, r.holds ? h('small', { class: 'key' }, dot(r.color), `${cap(r.color)} holds`) : holdsPick(r, then)) : null,
        more ? h('div', { class: 'row' }, h('input', { value: r.name, maxlength: 40, placeholder: 'Name', 'aria-label': 'Name', oninput: (e) => { r.name = e.target.value; keep(); } }), typePick(r.style, (t) => { r.style = t; keep(); }), h('input', { value: r.setter, maxlength: 40, placeholder: 'Setter', 'aria-label': 'Setter', oninput: (e) => { r.setter = e.target.value; keep(); } })) : null),
      h('button', { type: 'button', class: 'icon', 'aria-label': `Remove this climb: ${climbName({ ...r, color: r.color ?? 'grey' })}`, onclick: () => { d.add = d.add.filter((x) => x !== r); if (lit === r.id) lit = null; keep(); draw(); } }, icon('close', 16)));
  }
  /** By hand: a tap on a grade adds a climb. */
  function adder() {
    const v = { grade: null, grade_to: null, tag: null, color: null }, last = d.add.at(-1);
    return h('div', { class: 'adder' }, h('small', { class: 'muted' }, d.add.length ? 'Add one more by hand' : 'Or tap a grade for each climb'), gradePick(gym, d.kind, v, () => {
      if (d.add.length >= 100) return toast('100 climbs on a wall at most.', true);
      d.add.push({ id: crypto.randomUUID(), kind: d.kind, grade: v.grade, grade_to: v.grade_to, tag: v.tag, color: v.color, style: null, name: '', setter: last?.setter ?? '' }); keep(); draw();
    }));
  }
  draw();
  return h('div', { class: 'page' }, h('div', { class: 'head' }, h('div', { class: 'title' }, h('a', { class: 'back', href: '#/set' }, 'New set'), h('h1', {}, w.name)), chips('Boulders or routes', [['boulder', 'Boulders'], ['route', 'Routes']], d.kind, (k) => { turn(k); draw(); })),
    old.length ? h('div', { class: 'field' }, h('span', { class: 'label' }, 'What changed?'), chips('What changed?', [[1, `The whole wall`], [0, 'Only some climbs']], d.all ? 1 : 0, (v) => { d.all = !!v; d.down = []; d.gone = []; d.keep = {}; keep(); draw(); })) : null,
    h('div', { class: 'wallset' }, pics, h('div', { class: 'stackup' }, news, stays)),
    h('div', { class: 'row end savebar' }, foot, button('Done with this wall', async () => { clearTimeout(late); if (late || dirty) await send(); location.hash = '#/set'; }, { kind: 'primary' })));
}
