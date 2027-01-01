// Pictures a gym posts or prints: drawn here on a canvas, in the gym's own photo and logo. Nothing is sent anywhere.
import { photoUrl, rpc } from './api.js';
import { HOLD, button, cap, card, chips, climbName, count, day, field, grade, gradeOf, h, toast, when, zone } from './ui.js';
import { toQR } from './qr.js';

const SIZES = { story: [1080, 1920, 'Story'], post: [1080, 1350, 'Post'], poster: [2550, 3300, 'Poster, 8.5 × 11 in'] };
const COLOURS = [['bone', 'Black and white'], ['green', 'Green'], ['purple', 'Purple'], ['amber', 'Amber'], ['plum', 'Pink'], ['blue', 'Blue']];
const WIDE = '"Climbpals Wide", "Arial Black", system-ui, sans-serif', SANS = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const JOIN = 'https://climbpals.com/?g=';

const load = (src) => new Promise((ok, no) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = no; i.src = src; });

export async function pictures({ gym, arg }) {
  await document.fonts.load(`40px ${WIDE}`);
  const [numbers, list] = await Promise.all([rpc('gym_numbers', { p_gym: gym.id, p_days: 30 }), rpc('gym_climb_numbers', { p_gym: gym.id })]);
  const sets = gym.posts.filter((p) => p.kind === 'set' && p.wall), rated = list.filter((c) => c.votes >= 3).sort((a, b) => b.stars - a.stars || b.votes - a.votes);
  const KINDS = [['set', 'New set', list.length], ['event', 'Event', gym.events.length], ['top', 'Best rated', rated.length], ['month', 'Your month', numbers.enough], ['join', 'Join our gym', true]].filter((k) => k[2]).map((k) => k.slice(0, 2));
  const s = { kind: KINDS.some((k) => k[0] === arg.make) ? arg.make : KINDS[0][0], size: arg.make === 'join' ? 'poster' : 'story', colour: 'green', photo: gym.page?.photo_key ? 'page' : 'none', own: null, id: arg.post ?? null, title: '', line: '' };
  const logo = gym.page?.logo_key ? await load(photoUrl(gym.page.logo_key)).catch(() => null) : null, cover = gym.page?.photo_key ? await load(photoUrl(gym.page.photo_key)).catch(() => null) : null, mark = await load('assets/mark.svg').catch(() => null);
  if (!cover) s.photo = 'none';
  const cv = h('canvas', { 'aria-label': 'Your picture', role: 'img' }), opts = h('div', { class: 'opts' });
  const title = h('input', { maxlength: 60, oninput: (e) => { s.title = e.target.value; draw(); } }), line = h('input', { maxlength: 90, oninput: (e) => { s.line = e.target.value; draw(); } });

  const wallOf = () => sets.find((p) => p.id === s.id)?.wall ?? sets[0]?.wall ?? [...list].sort((a, b) => b.set_on.localeCompare(a.set_on))[0]?.wall;
  const on = () => list.filter((c) => c.wall === s.wall);
  const range = (l) => ['boulder', 'route'].map((k) => { const g = l.filter((c) => c.kind === k).flatMap((c) => [c.grade, c.grade_to ?? c.grade]); return g.length ? [...new Set([grade(k, Math.min(...g)), grade(k, Math.max(...g))])].join(' to ') : null; }).filter(Boolean).join(', ');
  function fill() {
    const e = gym.events.find((p) => p.id === s.id) ?? gym.events[0];
    if (s.kind === 'set') { s.wall ??= wallOf(); s.title = `New set: ${s.wall}`; s.line = `${count(on().length, 'climb')}, ${range(on())}`; }
    if (s.kind === 'event') { s.id = e.id; s.title = e.title; s.line = when(e.starts_at); }
    if (s.kind === 'top') { s.title = 'Best rated right now'; s.line = 'By the people who climbed them'; }
    if (s.kind === 'month') { s.title = new Date().toLocaleDateString('en', { month: 'long', timeZone: zone.tz }); s.line = 'The last 30 days, thanks to you'; }
    if (s.kind === 'join') { s.title = 'Join us on ClimbPals'; s.line = 'New sets, events and offers on your phone. Log and rate every climb here.'; }
    title.value = s.title; line.value = s.line;
  }
  function side() {
    const file = h('input', { type: 'file', accept: 'image/*', class: 'sr', 'aria-label': 'Pick a photo', onchange: async (e) => { const f = e.target.files[0]; if (!f) return; try { s.own = await createImageBitmap(f, { imageOrientation: 'from-image' }); s.photo = 'own'; side(); draw(); } catch { toast('That picture can’t be opened here. Use a JPEG or PNG.', true); } } });
    opts.replaceChildren(
      group('What', chips('What', KINDS, s.kind, (k) => { s.kind = k; if (k === 'join') s.size = 'poster'; else if (s.size === 'poster' && k !== 'event') s.size = 'story'; fill(); side(); draw(); })),
      s.kind === 'set' && gym.walls.filter((w) => w.climbs.length).length > 1 ? field('Wall', h('select', { onchange: (e) => { s.wall = e.target.value; fill(); draw(); } }, gym.walls.filter((w) => w.climbs.length).map((w) => h('option', { selected: w.name === s.wall }, w.name)))) : '',
      s.kind === 'event' && gym.events.length > 1 ? field('Event', h('select', { onchange: (e) => { s.id = e.target.value; fill(); draw(); } }, gym.events.map((p) => h('option', { value: p.id, selected: p.id === s.id }, p.title)))) : '',
      group('Size', chips('Size', Object.entries(SIZES).map(([k, v]) => [k, v[2]]), s.size, (k) => { s.size = k; draw(); })),
      group('Behind it', chips('Behind it', [...(cover ? [['page', 'Your page’s photo']] : []), ...(s.own ? [['own', 'Your photo']] : []), ['none', 'Paper']], s.photo, (k) => { s.photo = k; side(); draw(); }), h('label', { class: 'btn small' }, s.own ? 'Pick another photo' : 'Use a photo', file)),
      s.photo === 'none' ? group('Colour', chips('Colour', COLOURS, s.colour, (k) => { s.colour = k; draw(); })) : '',
      field('Title', title), field('Line under it', line),
      h('div', { class: 'row' }, button('Save the picture', save, { kind: 'primary big', wait: 'Saving…' })));
  }
  let turn = 0;
  async function draw() {
    const mine = ++turn, [W, H] = SIZES[s.size];
    const back = s.photo === 'none' ? await paper(s.colour, W, H) : null;
    if (mine !== turn) return;
    cv.width = W; cv.height = H; cv.style.aspectRatio = `${W}/${H}`;
    // Twice: first to find how high the words reach, then with the shade starting just above them.
    paint(cv.getContext('2d'), W, H, back, paint(cv.getContext('2d'), W, H, back, H * .6));
  }
  function paint(c, W, H, back, words) {
    const u = W / 1080, m = 72 * u, wide = W - m * 2, print = s.size === 'poster';
    const pic = s.photo === 'own' ? s.own : s.photo === 'page' ? cover : null;
    c.fillStyle = '#0F0F10'; c.fillRect(0, 0, W, H);
    if (pic) {
      const k = Math.max(W / pic.width, H / pic.height); c.drawImage(pic, (W - pic.width * k) / 2, (H - pic.height * k) / 2, pic.width * k, pic.height * k);
    } else if (back) c.drawImage(back, 0, 0, W, H);
    // Dark enough under the words for any photo, clear in the middle.
    const g = c.createLinearGradient(0, 0, 0, H), a = Math.max(.02, (words - 200 * u) / H), b = Math.min(.96, Math.max(a + .02, words / H)), deep = pic ? .74 : .5;
    g.addColorStop(0, 'rgba(11,11,12,.72)'); if (a > .24) g.addColorStop(.24, 'rgba(11,11,12,.08)'); g.addColorStop(a, a > .24 ? 'rgba(11,11,12,.1)' : 'rgba(11,11,12,.6)'); g.addColorStop(b, `rgba(11,11,12,${deep})`); g.addColorStop(Math.min(.98, b + .22), 'rgba(11,11,12,.9)'); g.addColorStop(1, 'rgba(11,11,12,.97)');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.textBaseline = 'alphabetic'; c.fillStyle = '#F5F5F6';
    // Instagram's own buttons cover the top and bottom of a story.
    const top = s.size === 'story' ? 250 * u : m, foot = s.size === 'story' ? H - 270 * u : H - m;
    const L = 88 * u;
    if (logo) { c.save(); round(c, m, top, L, L, 20 * u); c.clip(); c.fillStyle = '#1A1A1D'; c.fillRect(m, top, L, L); const k = Math.min(L / logo.width, L / logo.height); c.drawImage(logo, m + (L - logo.width * k) / 2, top + (L - logo.height * k) / 2, logo.width * k, logo.height * k); c.restore(); }
    c.fillStyle = '#F5F5F6'; const left = logo ? m + L + 24 * u : m;
    fit(c, gym.name, left, top + L / 2 + 13 * u, W - m - left, 38 * u, `700 {}px ${SANS}`);
    // The bottom first: everything stacks up from it.
    let y = foot;
    c.fillStyle = '#CFCFD4'; c.font = `600 ${28 * u}px ${SANS}`;
    if (mark) { c.save(); c.filter = 'none'; c.drawImage(mark, m, y - 34 * u, 34 * u, 36 * u); c.restore(); }
    c.fillText({ join: 'Free on iPhone', event: 'Say you’re going on ClimbPals', month: 'Log your climbs on ClimbPals' }[s.kind] ?? 'Log it and rate it on ClimbPals', m + 48 * u, y - 6 * u);
    y -= 92 * u;
    if (s.kind === 'join') {
      const Q = Math.min(wide, 420 * u); y -= Q; qr(c, `${JOIN}${gym.id}`, m, y, Q);
      c.fillStyle = '#F5F5F6'; c.font = `700 ${40 * u}px ${SANS}`;
      ['Point your camera here,', 'get the app, tap Join.'].forEach((t, i) => c.fillText(t, m + Q + 40 * u, y + Q / 2 - 8 * u + i * 52 * u, wide - Q - 40 * u));
      y -= 64 * u;
    } else if (s.kind === 'set') y = dots(c, on(), m, y, wide, u);
    else if (s.kind === 'top') y = best(c, rated.slice(0, 5), m, y, wide, u);
    else if (s.kind === 'month') y = month(c, m, y, wide, u);
    c.fillStyle = '#CFCFD4'; y = up(c, s.line, m, y, wide, 40 * u, `500 {}px ${SANS}`, 1.3) - 28 * u;
    c.fillStyle = '#F5F5F6'; const start = up(c, s.title, m, y, wide, (print ? 118 : 112) * u, `900 {}px ${WIDE}`, .98, -.025);
    cv.setAttribute('aria-label', `${s.title}. ${s.line}`);
    return start;
  }
  function dots(c, l, x, y, wide, u) {
    const r = 22 * u, gap = 16 * u, per = Math.floor((wide + gap) / (r * 2 + gap)), rows = Math.min(3, Math.ceil(l.length / per)), all = [...l].sort((a, b) => a.grade - b.grade).slice(0, per * rows);
    all.forEach((k, i) => { const cx = x + r + (i % per) * (r * 2 + gap), cy = y - r - (rows - 1 - Math.floor(i / per)) * (r * 2 + gap); c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fillStyle = HOLD[k.color]; c.fill(); if (k.color === 'black') { c.lineWidth = 2 * u; c.strokeStyle = 'rgba(245,245,246,.5)'; c.stroke(); } });
    return y - rows * (r * 2 + gap) - 28 * u;
  }
  function best(c, l, x, y, wide, u) {
    const hgt = 84 * u;
    l.forEach((k, i) => {
      const b = y - (l.length - 1 - i) * hgt, mid = b - 30 * u;
      c.beginPath(); c.arc(x + 20 * u, mid, 20 * u, 0, 7); c.fillStyle = HOLD[k.color]; c.fill(); if (k.color === 'black') { c.lineWidth = 2 * u; c.strokeStyle = 'rgba(245,245,246,.5)'; c.stroke(); }
      c.fillStyle = '#F5F5F6'; c.font = `700 ${38 * u}px ${SANS}`; const g = gradeOf(k); c.fillText(g, x + 64 * u, mid + 13 * u);
      const at = x + 64 * u + Math.max(c.measureText('5.12a').width, c.measureText(g).width) + 28 * u, stars = `★ ${Number(k.stars).toFixed(1)}`, sw = c.measureText(stars).width;
      c.fillText(stars, x + wide - sw, mid + 13 * u); c.fillStyle = '#CFCFD4'; fit(c, `${climbName(k)}, ${k.wall}`, at, mid + 13 * u, x + wide - sw - 24 * u - at, 38 * u, `500 {}px ${SANS}`);
    });
    return y - l.length * hgt - 24 * u;
  }
  function month(c, x, y, wide, u) {
    const sends = numbers.sends.reduce((n, k) => n + k.n, 0), cols = [[numbers.climbers, 'climbers'], [numbers.visits, 'visits'], [sends, 'sends']], w = wide / 3;
    cols.forEach(([n, t], i) => { c.fillStyle = '#F5F5F6'; fit(c, n.toLocaleString('en'), x + i * w, y - 48 * u, w - 24 * u, 92 * u, `900 {}px ${WIDE}`); c.fillStyle = '#CFCFD4'; c.font = `500 ${34 * u}px ${SANS}`; c.fillText(t, x + i * w, y); });
    return y - 190 * u;
  }
  async function save() {
    await draw();
    const blob = await new Promise((r) => cv.toBlob(r, 'image/png')), a = h('a', { href: URL.createObjectURL(blob), download: `${gym.name} - ${s.title}.png`.replace(/[\\/:*?"<>|]/g, '') });
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    toast('Saved to your downloads');
  }
  fill(); side(); await draw();
  return h('div', { class: 'page' }, h('div', { class: 'head' }, h('h1', { class: 'wide-type' }, 'Pictures')), h('div', { class: 'studio' }, card(null, null, opts), h('div', { class: 'stage' }, cv)));
}
const group = (label, ...kids) => h('div', { class: 'field' }, h('span', { class: 'label' }, label), kids);

function round(c, x, y, w, hh, r) { c.beginPath(); c.roundRect(x, y, w, hh, r); }
/** One line, smaller until it fits. */
function fit(c, text, x, y, wide, size, font) {
  let n = size; do { c.font = font.replace('{}', n); n *= .94; } while (c.measureText(text).width > wide && n > size * .5);
  while (c.measureText(text).width > wide && text.length > 2) text = `${text.replace(/…$/, '').slice(0, -1).trimEnd()}…`;
  c.fillText(text, x, y);
}
/** Lines that end at y, at most four, smaller until they fit. Gives back where the first one starts. */
function up(c, text, x, y, wide, size, font, lead, track = 0) {
  if (!text.trim()) return y;
  let n = size, lines;
  for (;;) {
    c.font = font.replace('{}', n); c.letterSpacing = `${track * n}px`; lines = [];
    for (const w of text.trim().split(/\s+/)) { const l = lines.at(-1); if (l != null && c.measureText(`${l} ${w}`).width <= wide) lines[lines.length - 1] = `${l} ${w}`; else lines.push(w); }
    if ((lines.length <= 4 && lines.every((l) => c.measureText(l).width <= wide)) || n < size * .3) break;
    n *= .94;
  }
  lines.forEach((l, i) => c.fillText(l, x, y - (lines.length - 1 - i) * n * lead)); c.letterSpacing = '0px';
  return y - (lines.length - 1) * n * lead - n;
}
function qr(c, text, x, y, size) {
  const code = toQR(text), n = Math.sqrt(code.length), quiet = 4, k = size / (n + quiet * 2);
  c.fillStyle = '#FFFFFF'; round(c, x, y, size, size, size * .06); c.fill(); c.fillStyle = '#0B0B0C';
  for (let i = 0; i < code.length; i++) if (code[i]) c.fillRect(x + (quiet + (i % n)) * k, y + (quiet + Math.floor(i / n)) * k, k + .6, k + .6);
}
/** The app's cut paper, as a picture. */
const papers = new Map();
async function paper(colour, W, H) {
  const id = `${colour}${W}x${H}`;
  if (papers.has(id)) return papers.get(id);
  const el = h('div', { class: 'paper', 'data-paper': 'layers', 'data-colour': colour, style: { position: 'fixed', inset: 'auto', left: '-9999px', top: '0', width: `${W / 3}px`, height: `${H / 3}px` } });
  document.body.append(el); window.ClimbPalsPaper.mount(el);
  const out = document.createElement('canvas'); out.width = W; out.height = H; const c = out.getContext('2d');
  for (const svg of el.querySelectorAll('svg')) {
    const copy = svg.cloneNode(true); copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); copy.setAttribute('width', W); copy.setAttribute('height', H);
    const src = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(copy)], { type: 'image/svg+xml' }));
    try { c.drawImage(await load(src), 0, 0, W, H); } finally { URL.revokeObjectURL(src); }
  }
  el.remove();
  const grain = await load('assets/grain.webp').catch(() => null);
  if (grain) { c.fillStyle = c.createPattern(grain, 'repeat'); c.fillRect(0, 0, W, H); }
  papers.set(id, out);
  return out;
}
