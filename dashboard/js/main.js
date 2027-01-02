// The gym dashboard: signs a gym's team in and shows their pages. Runs on the same accounts and database as the app.
import { avatarUrl, checkCode, checkPassword, me, onSession, photoUrl, rpc, sendCode, signOut } from './api.js';
import { button, empty, face, field, h, icon, oops, place, scales, spots, zone } from './ui.js';
import { home } from './home.js';
import { climbs } from './climbs.js';
import { colours, newSet } from './sets.js';
import { walls3d } from './walls3d.js';
import { posts } from './posts.js';
import { people, team } from './people.js';
import { pictures } from './pictures.js';
import { page } from './page.js';
import { noGym, setUp } from './claim.js';
import { calendar, requests } from './requests.js';
import { adminGyms, adminHome } from './admin.js';
import { nudge, off } from './plan.js';

const root = document.getElementById('app');
// One account runs a gym, signed in on as many phones and computers as they like. A team of several accounts works too
// (people.js, set_gym_team), but isn't offered for now.
const TEAM_ON = false;
const PAGES = [
  ['home', 'Home', 'home', home], ['set', 'New set', 'set', newSet], ['climbs', 'Climbs', 'climbs', climbs], ['3d', '3D gym', 'cube', walls3d], ['colours', 'Colours', 'colours', colours], ['posts', 'Events and news', 'events', posts, 'staff'],
  ['people', 'People', 'people', people, 'staff'], ['pictures', 'Pictures', 'pictures', pictures], ['team', 'Team', 'team', team], ['page', 'Your page', 'page', page, 'staff'],
];
// Ours, for a founder: #/admin. The same frame as a gym's.
const ADMIN = [['admin', 'Home', 'home', adminHome], ['calendar', 'Calendar', 'events', calendar], ['requests', 'To answer', 'check', requests], ['gyms', 'Gyms', 'climbs', adminGyms]];
// A gym has three places: what it says, what's on its walls, and how it's going. Each opens on its first part.
const PLACES = [['Post', 'post', [['posts', 'Posts'], ['pictures', 'Pictures']]], ['Climbs', 'climbs', [['climbs', 'List'], ['3d', '3D'], ['colours', 'Colours']]], ['Numbers', 'numbers', [['home', 'Your gym'], ['people', 'People']]]];
const SETUP = [['page', 'Your page', 'page'], ['team', 'Team', 'team']];
const LAST = 'climbpals-gym-last';
let gyms = null, plans = [], gym = null, turn = 0, founder = false, newHere = false;

const brand = (what = 'for gyms') => h('div', { class: 'brand' }, h('img', { src: 'assets/mark.svg', alt: '', width: 26, height: 28 }), h('span', {}, 'ClimbPals'), h('em', {}, what));

function signIn() {
  document.title = 'Sign in · ClimbPals for gyms';
  let email = '';
  const box = h('div', { class: 'signin' }), err = h('p', { class: 'err', role: 'alert' });
  const form = (title, text, fields, label, act, links) => {
    err.textContent = '';
    const go = button(label, () => f.requestSubmit(), { kind: 'primary wide', wait: 'One moment…' });
    go.type = 'submit';
    const f = h('form', { novalidate: true, onsubmit: async (e) => {
      e.preventDefault();
      if (f.busy) return;
      f.busy = true; go.disabled = true;
      try { err.textContent = (await act()) ?? ''; } finally { f.busy = false; go.disabled = false; }
    } }, h('h1', { class: 'wide-type' }, title), h('p', { class: 'muted' }, text), fields, err, go, links);
    box.replaceChildren(brand(), f);
    f.querySelector('input')?.focus();
  };
  const mail = () => h('input', { type: 'email', autocomplete: 'email', inputmode: 'email', placeholder: 'you@yourgym.com', value: email, oninput: (e) => { email = e.target.value; } });
  const bad = () => (/^\S+@\S+\.\S+$/.test(email.trim()) ? null : 'Type your email first.');
  let first = location.hash.startsWith('#/start');   // from our "your gym is ready" email
  const start = () => form(first ? 'Open your gym' : 'Run your gym', first ? 'Sign in with the email you applied with. No password needed.' : 'Sign in with the email that runs your gym.', field('Email', mail()), 'Email me a code',
    async () => bad() ?? (await sendCode(email, first)) ?? (code(), null), [h('button', { type: 'button', class: 'link', onclick: pass }, 'Use a password'), first ? null : h('button', { type: 'button', class: 'link', onclick: () => { first = true; start(); } }, 'First time here?')]);
  const code = () => {
    const n = h('input', { autocomplete: 'one-time-code', inputmode: 'numeric', maxlength: 7, class: 'code', oninput: () => { if (n.value.replace(/\D/g, '').length === 6) n.form.requestSubmit(); } });
    form('Check your email', first ? `A 6-digit code is on its way to ${email.trim()}.` : `If ${email.trim()} has a ClimbPals account, a 6-digit code is on its way.`, field('Code', n), 'Sign in', () => checkCode(email, n.value),
      [h('button', { type: 'button', class: 'link', onclick: async () => { err.textContent = (await sendCode(email, first)) ?? 'Sent again.'; } }, 'Send it again'), h('button', { type: 'button', class: 'link', onclick: start }, 'Change the email')]);
  };
  const pass = () => {
    const p = h('input', { type: 'password', autocomplete: 'current-password' });
    form('Run your gym', 'Sign in with your ClimbPals email and password.', [field('Email', mail()), field('Password', p)], 'Sign in', async () => bad() ?? checkPassword(email, p.value), h('button', { type: 'button', class: 'link', onclick: start }, 'Email me a code instead'));
  };
  const art = h('div', { class: 'paper', 'data-paper': 'layers', 'data-colour': 'bone', 'aria-hidden': 'true' });
  root.replaceChildren(h('main', { class: 'door' }, h('div', { class: 'art' }, art), box));
  window.ClimbPalsPaper?.mount(art);
  start();
}

async function load() {
  // A gym we said yes to opens the first time its email signs in.
  newHere = false;
  await rpc('take_my_gyms').catch((e) => { if (e.message !== 'setup_required') throw e; newHere = true; });
  const [mine, f, p] = await Promise.all([rpc('my_gyms'), rpc('is_founder'), rpc('my_gym_plan').catch(() => [])]);
  plans = (p ?? []).filter((x) => x.id);
  founder = f;
  gyms = (mine ?? []).filter((g) => g.role);
}
/** The gym as it stands: its page and your role. Pages call it after they change something the rest shows. */
async function choose(id) {
  const [g, walls] = await Promise.all([rpc('gym_page', { p_gym: id }), rpc('gym_climbs', { p_gym: id })]);
  if (!g?.role) throw Object.assign(new Error('role'), { says: 'You’re not on this gym’s team any more.' });
  gym = { ...g, plan: plans.find((x) => x.id === id), walls: (walls ?? []).map((w) => { const said = spots(w.climbs ?? []); return { ...w, climbs: (w.climbs ?? []).map((c) => ({ ...c, spot: said.get(c) })) }; }) };
  zone.tz = g.timezone ?? undefined;
  const kept = localStorage.getItem('climbpals-gym-grades');
  scales.european = kept ? kept === 'european' : !/^(canada|united states|usa|mexico|australia|new zealand)/i.test(g.country ?? '');
  localStorage.setItem(LAST, id);
}

function shell(content, at) {
  const may = PAGES.filter((p) => (p[4] !== 'staff' || gym.role !== 'setter') && (TEAM_ON || p[0] !== 'team'));
  const pick = gyms.length > 1
    ? h('select', { 'aria-label': 'Gym', onchange: async (e) => { try { await choose(e.target.value); show(); } catch (x) { oops(x); } } }, gyms.map((g) => h('option', { value: g.id, selected: g.id === gym.id }, g.name)))
    : h('strong', {}, gym.name);
  frame(h('div', { class: 'who' }, face(gym, photoUrl(gym.page?.logo_key), 32), h('div', {}, pick, h('small', {}, gym.city ?? gym.country ?? ''))),
    [...PLACES.map(([t, ic, parts]) => { const mine = parts.filter(([id]) => may.some((p) => p[0] === id)); return mine.length ? link([mine[0][0], t, ic], mine.some(([id]) => id === at) || (at === 'set' && t === 'Climbs') ? mine[0][0] : at) : null; }),
      h('span', { class: 'sec', 'aria-hidden': 'true' }, ''), ...SETUP.filter(([id]) => may.some((p) => p[0] === id)).map((p) => link(p, at))],
    founder ? h('a', { class: 'link', href: '#/admin' }, 'ClimbPals admin') : null, content);
}
const link = ([id, name, ic], at) => h('a', { href: `#/${id}`, 'aria-current': id === at ? 'page' : null }, icon(ic, 18), h('span', {}, name));
function adminShell(content, at) {
  frame(h('div', { class: 'who' }, h('img', { src: 'assets/mark.svg', alt: '', width: 32, height: 32, style: { filter: 'brightness(0)' } }), h('div', {}, h('strong', {}, 'ClimbPals'), h('small', {}, 'Founder'))), ADMIN.map((p) => link(p, at)), gyms.length ? h('a', { class: 'link', href: '#/home' }, 'Your gyms') : null, content, 'admin');
}
function frame(who, nav, extra, content, what) {
  root.replaceChildren(h('a', { class: 'skip', href: '#main', onclick: (e) => { e.preventDefault(); document.getElementById('main').focus(); } }, 'Skip to the page'), h('div', { class: 'shell' },
    h('aside', {},
      brand(what),
      who, h('nav', { 'aria-label': 'Pages' }, nav), h('div', { class: 'me' }, extra, h('small', {}, me()?.email ?? ''), h('button', { type: 'button', class: 'link', onclick: signOut }, 'Sign out'))),
    h('main', { id: 'main', tabindex: -1 }, what ? null : nudge(gym?.plan), content)));
  root.querySelector('nav [aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
}

export async function show() {
  const mine = ++turn;
  if (!me()) return signIn();
  try {
    if (!gyms) await load();
    if (mine !== turn) return;
    const parts = location.hash.replace(/^#\/?/, '').split('?'), arg = Object.fromEntries(new URLSearchParams(parts[1] ?? ''));
    const alone = (title, ...kids) => { document.title = `${title} · ClimbPals for gyms`; root.replaceChildren(h('main', { class: 'alone' }, h('div', { class: 'bar' }, brand(), h('button', { type: 'button', class: 'link', onclick: signOut }, 'Sign out')), ...kids)); };
    if (newHere) return alone('One thing first', await setUp(() => { gyms = null; location.hash = '#/home'; return show(); }));
    if (founder && (ADMIN.some((p) => p[0] === parts[0]) || !gyms.length)) {
      const p = ADMIN.find((x) => x[0] === parts[0]) ?? ADMIN[0];
      document.title = `${p[1]} · ClimbPals admin`; zone.tz = undefined;
      if (!root.querySelector('.shell')) adminShell(h('div', { class: 'boot' }), p[0]);
      place.now = null;
      const content = await p[3](show);
      if (mine !== turn) return;
      adminShell(content, p[0]); scrollTo(0, 0); return;
    }
    if (!gyms.length) return alone('Your gym', plans[0] && !plans[0].on ? off(plans[0]) : noGym());
    if (!gym || !gyms.some((g) => g.id === gym.id)) { const last = localStorage.getItem(LAST); await choose(gyms.some((g) => g.id === last) ? last : gyms[0].id); }
    if (mine !== turn) return;
    let p = PAGES.find((x) => x[0] === parts[0]) ?? PAGES[0];
    if ((p[4] === 'staff' && gym.role === 'setter') || (!TEAM_ON && p[0] === 'team')) p = PAGES[0];
    document.title = `${p[1]} · ${gym.name}`;
    const api = { gym, arg, again: async () => { await choose(gym.id); await show(); }, reload: () => choose(gym.id).then(() => gym) };
    if (!root.querySelector('.shell')) shell(h('div', { class: 'boot' }), p[0]);
    const at = PLACES.find(([, , parts]) => parts.some(([id]) => id === p[0]));
    place.now = at && !arg.new ? { title: at[0], at: p[0], parts: at[2].filter(([id]) => PAGES.some((x) => x[0] === id && (x[4] !== 'staff' || gym.role !== 'setter'))) } : null;
    const content = await p[3](api);
    if (mine !== turn) return;
    shell(content, p[0]);
    scrollTo(0, 0);
  } catch (e) {
    if (mine !== turn) return;
    if (e.message === 'signed out') return signIn();
    if (!e.says) console.error(e);
    root.replaceChildren(h('main', { class: 'alone' }, empty('This didn’t load', e.says ?? 'Something went wrong.', button('Try again', () => { gyms = null; gym = null; return show(); }, { kind: 'primary', wait: 'Loading…' })),
      h('button', { type: 'button', class: 'link', onclick: signOut }, 'Sign out')));
  }
}
addEventListener('hashchange', show);
onSession(() => { gyms = null; gym = null; show(); });
show();
