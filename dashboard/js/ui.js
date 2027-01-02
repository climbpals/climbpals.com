// Small pieces every page uses. Everything people typed goes in as text, never as HTML.
export function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'style') for (const [p, x] of Object.entries(v)) (p.startsWith('--') ? el.style.setProperty(p, x) : (el.style[p] = x));
    else if (k === 'value' || k === 'checked' || k === 'disabled') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat(9).filter((x) => x != null && x !== false && x !== ''));
  return el;
}
const ICONS = {
  home: 'M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z', set: 'M12 5v14M5 12h14', climbs: 'M3 20 9 7l4 7 2.5-4L21 20z', events: 'M4 6h16v15H4zM4 10.5h16M8.5 3v5M15.5 3v5', people: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c0-4 3-6.5 7-6.5s7 2.5 7 6.5M16 3.6a4 4 0 0 1 0 7M18.5 15c2.2.9 3.5 2.9 3.5 6',
  numbers: 'M5 21V11M12 21V4M19 21v-7', post: 'M4 20h16M6 16l1-4L16.5 2.5l3 3L10 15z',
  cube: 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9',
  colours: 'M8 14a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM16 14a5 5 0 1 0 0-10 5 5 0 0 0-4 2M12 21a5 5 0 0 0 4.9-6M12 21a5 5 0 0 1-4.9-6',
  pictures: 'M4 4h16v16H4zM4 16l5-5 4 4 3-3 4 4M15.5 8.5h.01', team: 'M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zM4 21c0-4.4 3.5-7 8-7s8 2.6 8 7', page: 'M5 3h14v18H5zM9 8h6M9 12h6M9 16h3', more: 'M5 12h.01M12 12h.01M19 12h.01', close: 'M6 6l12 12M18 6 6 18', next: 'M9 5l7 7-7 7', down: 'M5 9l7 7 7-7', star: '', check: 'M5 12.5l4.5 4.5L19 7.5', out: 'M10 4H4v16h6M15 8l4 4-4 4M19 12H9', bell: 'M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 21h4',
};
export function icon(name, size = 20) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS(s.namespaceURI, 'path');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('width', size); s.setAttribute('height', size); s.setAttribute('aria-hidden', 'true');
  p.setAttribute('fill', name === 'star' ? 'currentColor' : 'none');
  if (name === 'star') p.setAttribute('d', 'M12 2.8l2.8 5.9 6.4.8-4.7 4.5 1.2 6.4L12 17.3l-5.7 3.1 1.2-6.4L2.8 9.5l6.4-.8z');
  else { p.setAttribute('d', ICONS[name]); p.setAttribute('stroke', 'currentColor'); p.setAttribute('stroke-width', name === 'more' ? 3 : 1.8); p.setAttribute('stroke-linecap', 'round'); p.setAttribute('stroke-linejoin', 'round'); }
  s.append(p);
  return s;
}
export function toast(text, bad) {
  const t = h('div', { class: `toast${bad ? ' bad' : ''}` }, text);
  document.getElementById('toasts').append(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 200); }, bad ? 6000 : 3500);
}
export const oops = (e) => { if (e.message !== 'signed out') { if (!e.says) console.error(e); toast(e.says ?? 'That didn’t work. Try again.', true); } };

/** A button that waits for what it does: off while it runs, "Saving…" only when that takes a moment. */
export function button(label, act, { kind = '', wait = 'Saving…', ...props } = {}) {
  const b = h('button', { type: 'button', class: `btn ${kind}`, ...props }, label);
  b.addEventListener('click', async (e) => {
    if (b.getAttribute('aria-busy')) return;
    b.setAttribute('aria-busy', 'true');
    const slow = setTimeout(() => { b.textContent = wait; }, 300);
    try { await act(e); } catch (x) { oops(x); } finally { clearTimeout(slow); b.removeAttribute('aria-busy'); if (b.textContent === wait) b.replaceChildren(label); }
  });
  return b;
}
/** A dialog. `body` gets a function that closes it. */
export function dialog(title, body, { wide } = {}) {
  const d = h('dialog', { class: wide ? 'wide' : '', 'aria-label': title });
  const close = () => d.close();
  d.append(h('header', {}, h('h2', {}, title), h('button', { type: 'button', class: 'icon', 'aria-label': 'Close', onclick: close }, icon('close'))), h('div', { class: 'body' }, body(close)));
  d.addEventListener('close', () => d.remove());
  d.addEventListener('mousedown', (e) => { if (e.target === d) close(); });
  document.body.append(d); d.showModal();
  return d;
}
/** Asks before something that can't be undone. The button says what it does. */
export const confirm = (title, text, yes, act, kind = 'danger') => dialog(title, (close) => [h('p', { class: 'muted' }, text),
  h('div', { class: 'row end' }, h('button', { type: 'button', class: 'btn', autofocus: true, onclick: close }, 'Cancel'), button(yes, async () => { await act(); close(); }, { kind }))]);
export function menu(label, items) {
  const wrap = h('div', { class: 'menu' });
  const shut = (e) => { if (!wrap.contains(e?.target) || e.type === 'click' && e.target.closest('[role=menuitem]')) close(); };
  const close = () => { list.hidden = true; b.setAttribute('aria-expanded', 'false'); document.removeEventListener('click', shut, true); };
  const b = h('button', { type: 'button', class: 'icon', 'aria-label': label, 'aria-haspopup': 'menu', 'aria-expanded': 'false', onclick: () => {
    if (!list.hidden) return close();
    list.hidden = false; b.setAttribute('aria-expanded', 'true'); setTimeout(() => document.addEventListener('click', shut, true)); list.querySelector('button')?.focus();
  } }, icon('more'));
  const list = h('div', { role: 'menu', hidden: true }, items.filter(Boolean).map(([t, act, bad]) => h('button', { type: 'button', role: 'menuitem', class: bad ? 'bad' : '', onclick: () => { close(); act(); } }, t)));
  wrap.addEventListener('keydown', (e) => {
    const all = [...list.querySelectorAll('button')], i = all.indexOf(document.activeElement);
    if (e.key === 'Escape' && !list.hidden) { e.stopPropagation(); close(); b.focus(); }
    if (!list.hidden && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); all[(i + (e.key === 'ArrowDown' ? 1 : -1) + all.length) % all.length].focus(); }
  });
  wrap.append(b, list);
  return wrap;
}
let ids = 0;
/** A label over its field, with a line of help under it. */
export function field(label, input, help) {
  const id = `f${++ids}`;
  input.id = id;
  if (help) input.setAttribute('aria-describedby', `${id}h`);
  return h('div', { class: 'field' }, h('label', { for: id }, label), input, help ? h('small', { id: `${id}h` }, help) : null);
}
/** Pick one of a few, side by side. A lot of them, or long ones, go in a list that opens. */
export function chips(label, options, value, pick) {
  if (options.length > 6 || options.reduce((n, [, t]) => n + t.length, 0) > 72) {
    const at = options.findIndex(([id]) => id === value);
    return h('select', { 'aria-label': label, onchange: (e) => { const i = Number(e.target.value); if (i >= 0) pick(options[i][0]); } },
      at < 0 ? h('option', { value: -1, selected: true, disabled: true }, 'Pick one') : null, options.map(([, t, extra], i) => h('option', { value: i, selected: i === at }, extra != null ? `${t} (${extra})` : t)));
  }
  const box = h('div', { class: 'chips', role: 'radiogroup', 'aria-label': label });
  options.forEach(([id, text, extra]) => box.append(h('button', { type: 'button', class: 'chip', role: 'radio', 'aria-checked': String(id === value), onclick: (e) => {
    box.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-checked', String(c === e.currentTarget))); pick(id);
  } }, text, extra != null ? h('span', { class: 'n' }, String(extra)) : null)));
  return box;
}
/** The top of a page: what it is, and what you can do here. */
/** Which of the three places a page is in (main.js sets it): then the page wears that place's name, with its parts under it. */
export const place = { now: null };
export const head = (title, ...acts) => {
  const p = place.now, top = h('div', { class: 'head' }, h('h1', {}, p?.title ?? title), acts.length ? h('div', { class: 'row' }, acts) : null);
  return p?.parts.length > 1 ? [top, h('div', { class: 'tabs', role: 'navigation', 'aria-label': p.title }, p.parts.map(([id, t]) => h('a', { href: `#/${id}`, 'aria-current': id === p.at ? 'page' : null }, t)))] : top;
};
/** One part of a form: what it's for on the left, its fields on the right. */
export const part = (title, about, ...kids) => h('section', { class: 'set' }, h('div', { class: 'about' }, h('h2', {}, title), about ? h('p', { class: 'muted' }, about) : null), h('div', {}, kids));
/** A table, edge to edge in its box. Columns: [label, class]. */
export const table = (cols, rows, kind = '') => h('div', { class: 'scroll' }, h('table', { class: `list ${kind}` }, h('thead', {}, h('tr', {}, cols.map(([t, c]) => h('th', { class: c }, t || h('span', { class: 'sr' }, 'More'))))), h('tbody', {}, rows)));
export const box = (title, side, ...kids) => { const c = card(title, side, ...kids); c.classList.add('flush'); return c; };
export const card = (title, side, ...kids) => h('section', { class: 'card' }, title ? h('header', {}, h('h2', {}, title), side) : null, kids);
export const empty = (title, text, act) => h('div', { class: 'empty' }, h('h3', {}, title), h('p', { class: 'muted' }, text), act);
export function face(p, url, size = 40) {
  const el = h('span', { class: 'face', style: { width: `${size}px`, height: `${size}px` } }, (p.name ?? '?').trim().charAt(0).toUpperCase());
  if (url) { const i = h('img', { src: url, alt: '', loading: 'lazy' }); i.addEventListener('error', () => i.remove()); el.append(i); }
  return el;
}
export const people = (n) => `${n.toLocaleString('en')} ${n === 1 ? 'person' : 'people'}`;
export const count = (n, one, many = `${one}s`) => `${n.toLocaleString('en')} ${n === 1 ? one : many}`;

// Grades, as in the app (lib/settings, lib/routeGrades): one number, read in two scales.
const FONT = ['3', '4', '5', '5+', '6A', '6B', '6C', '7A', '7A+', '7B', '7C', '7C+', '8A', '8A+', '8B', '8B+', '8C', '8C+', '9A'];
const YDS = '5.4 5.5 5.6 5.7 5.8 5.9 5.10a 5.10b 5.10c 5.10d 5.11a 5.11b 5.11c 5.11d 5.12a 5.12b 5.12c 5.12d 5.13a 5.13b 5.13c 5.13d 5.14a 5.14b 5.14c 5.14d 5.15a 5.15b 5.15c 5.15d'.split(' ');
const FR = '4a 4b 4c 5a 5b 5c 6a 6a+ 6b 6b+ 6c 6c 6c+ 7a 7a+ 7b 7b+ 7c 7c+ 8a 8a+ 8b 8b+ 8c 8c+ 9a 9a+ 9b 9b+ 9c'.split(' ');
const V = Array.from({ length: 19 }, (_, i) => (i ? `V${i - 1}` : 'VB'));
export const scales = { european: false };
export const grade = (kind, n) => (kind === 'route' ? (scales.european ? FR : YDS)[n] : (scales.european ? FONT : V)[n + 1]);
/** A gym's climb or colour: V3, or V2–V4 where a colour is a few grades. */
export const span = (kind, from, to) => [...new Set([grade(kind, from), grade(kind, to ?? from)])].join('–');
export const gradeOf = (c) => (noGrade(c) ? 'No grade' : span(c.kind, c.grade, c.grade_to));
/** A climb without a grade is stored as all of them, easiest to hardest: who climbs it says what it was. */
export const ALL = { boulder: [-1, 17], route: [0, 29] }, noGrade = (c) => c.grade_to != null && c.grade_to - c.grade >= ALL[c.kind][1] - ALL[c.kind][0];
/** From the easiest to the hardest of these climbs, boulders and routes apart. */
export const reach = (l) => { const t = ['boulder', 'route'].map((k) => { const g = l.filter((c) => c.kind === k && !noGrade(c)).flatMap((c) => [c.grade, c.grade_to ?? c.grade]); return g.length ? [...new Set([grade(k, Math.min(...g)), grade(k, Math.max(...g))])].join(' to ') : null; }).filter(Boolean).join(', '); return t || (l.length ? 'No grades' : ''); };
/** Easiest first, the ones without a grade at the end. */
export const byGrade = (a, b) => Number(noGrade(a)) - Number(noGrade(b)) || a.grade - b.grade;
export const grades = (kind) => (kind === 'route' ? Array.from({ length: 30 }, (_, i) => i).filter((i) => !scales.european || FR[i] !== FR[i - 1]) : Array.from({ length: 18 }, (_, i) => i - 1));
export const HOLD = { black: '#111113', white: '#F5F5F6', grey: '#8E8E93', red: '#E5484D', orange: '#F08A3C', yellow: '#F5D131', green: '#3DBE72', mint: '#7FE0C3', blue: '#3E8BF0', purple: '#A271F5', pink: '#F07BB4', brown: '#8A5A3C' };
export const TYPES = ['slab', 'vertical', 'overhang', 'crimpy', 'dyno', 'powerful', 'technical'];
export const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export const dot = (color) => h('i', { class: 'dot', style: { background: HOLD[color] }, title: cap(color) });
/** The tag a gym hangs on a climb: its colour is the grade. Flat like a tag, so nobody takes it for a hold. */
export const tagDot = (color) => h('i', { class: 'tagdot', style: { background: HOLD[color] }, title: `${cap(color)} tag` });
export const climbName = (r) => r.name || `${cap(r.color)}${r.tag ? ' holds' : ''}${r.spot ? `, ${r.spot}` : ''}`;
/** Climbs of one colour on a wall, told apart by where they are, as in the app: gives each its `spot`. `across`: 0 left to 1 right, or null. */
export function spots(climbs, across = (c) => c.across) {
  const by = new Map(), said = new Map();
  climbs.forEach((c) => { const k = `${c.kind} ${c.color}`; by.set(k, [...(by.get(k) ?? []), c]); });
  by.forEach((same) => {
    if (same.length < 2 || same.some((c) => across(c) == null)) return;
    const row = [...same].sort((a, b) => across(a) - across(b)), words = row.length === 2 ? ['left', 'right'] : row.length === 3 ? ['left', 'middle', 'right'] : row.map((_, i) => `${i + 1} from the left`);
    row.forEach((c, i) => said.set(c, words[i]));
  });
  return said;
}

// Dates, in the gym's own time.
export const zone = { tz: undefined };
export const day = (iso, o = {}) => new Date(iso.length === 10 ? `${iso}T12:00:00Z` : iso).toLocaleDateString('en-CA', { timeZone: iso.length === 10 ? 'UTC' : zone.tz, month: 'short', day: 'numeric', ...o });
export const when = (iso) => `${day(iso, { weekday: 'short' })}, ${new Date(iso).toLocaleTimeString('en-US', { timeZone: zone.tz, hour: 'numeric', minute: '2-digit' })}`;
/** What the clock at the gym says, as a moment. */
export function atGym(date, time) {
  const guess = Date.parse(`${date}T${time}:00Z`);
  const off = (t) => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: zone.tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(t).map((x) => [x.type, x.value])); return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - t; };
  const t = guess - off(guess);
  return new Date(guess - off(t)).toISOString();
}
export const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: zone.tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
export function ago(iso) {
  const d = Math.floor(((iso.length === 10 ? Date.parse(today()) : Date.now()) - Date.parse(iso)) / 864e5);   // a day is counted in the gym's own days
  return d < 1 ? 'Today' : d < 2 ? 'Yesterday' : d < 14 ? `${d} days ago` : day(iso, new Date(iso).getFullYear() === new Date().getFullYear() ? {} : { year: 'numeric' });
}

/** Bars, one measure. Each has its number on hover and for a screen reader. */
export function bars(list, { color, tall = 180, label, every = 1, max, unit = '' }) {
  const most = Math.max(1, ...list.map((x) => x.n)), top = max ?? (most <= 4 ? most : Math.ceil(most / 2) * 2);
  return h('div', { class: 'bars', role: 'img', 'aria-label': `${label}: ${list.filter((x) => x.n).map((x) => `${x.full ?? x.t} ${x.n}${unit}`).join(', ')}` },
    h('div', { class: 'plot', style: { height: `${tall}px`, '--c': color } }, h('span', { class: 'top' }, `${top}${unit}`), top % 2 === 0 ? h('span', { class: 'mid' }, `${top / 2}${unit}`) : null,
      list.map((x) => h('div', { class: 'slot', 'data-tip': x.tip ?? `${x.full ?? x.t} · ${x.n}${unit}` }, h('i', { style: { height: `${(x.n / top) * 100}%` } })))),
    h('div', { class: 'ticks' }, list.map((x, i) => h('span', {}, i % every === 0 ? x.t : ''))));
}
