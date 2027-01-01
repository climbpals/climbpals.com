// The gym dashboard: signs a gym's team in and shows their pages. Runs on the same accounts and database as the app.
import { avatarUrl, checkCode, checkPassword, me, onSession, photoUrl, rpc, sendCode, signOut } from './api.js';
import { button, empty, face, field, h, icon, oops, scales, zone } from './ui.js';
import { home } from './home.js';
import { climbs, colours, newSet } from './climbs.js';
import { walls3d } from './walls3d.js';
import { posts } from './posts.js';
import { people, team } from './people.js';
import { pictures } from './pictures.js';
import { page } from './page.js';
import { claim } from './claim.js';

const root = document.getElementById('app');
const PAGES = [
  ['home', 'Home', 'home', home], ['set', 'New set', 'set', newSet], ['climbs', 'Climbs', 'climbs', climbs], ['3d', '3D gym', 'cube', walls3d], ['colours', 'Colours', 'colours', colours], ['posts', 'Events and news', 'events', posts, 'staff'],
  ['people', 'People', 'people', people, 'staff'], ['pictures', 'Pictures', 'pictures', pictures], ['team', 'Team', 'team', team], ['page', 'Your page', 'page', page, 'staff'],
];
const LAST = 'climbpals-gym-last';
let gyms = null, gym = null, turn = 0;

const brand = () => h('div', { class: 'brand' }, h('img', { src: 'assets/mark.svg', alt: '', width: 26, height: 28 }), h('span', {}, 'ClimbPals'), h('em', {}, 'for gyms'));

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
  const start = () => form('Run your gym', 'Sign in with the email of your ClimbPals account.', field('Email', mail()), 'Email me a code',
    async () => bad() ?? (await sendCode(email)) ?? (code(), null), h('button', { type: 'button', class: 'link', onclick: pass }, 'Use a password'));
  const code = () => {
    const n = h('input', { autocomplete: 'one-time-code', inputmode: 'numeric', maxlength: 7, class: 'code', oninput: () => { if (n.value.replace(/\D/g, '').length === 6) n.form.requestSubmit(); } });
    form('Check your email', `If ${email.trim()} has a ClimbPals account, a 6-digit code is on its way.`, field('Code', n), 'Sign in', () => checkCode(email, n.value),
      [h('button', { type: 'button', class: 'link', onclick: async () => { err.textContent = (await sendCode(email)) ?? 'Sent again.'; } }, 'Send it again'), h('button', { type: 'button', class: 'link', onclick: start }, 'Change the email')]);
  };
  const pass = () => {
    const p = h('input', { type: 'password', autocomplete: 'current-password' });
    form('Run your gym', 'Sign in with your ClimbPals email and password.', [field('Email', mail()), field('Password', p)], 'Sign in', async () => bad() ?? checkPassword(email, p.value), h('button', { type: 'button', class: 'link', onclick: start }, 'Email me a code instead'));
  };
  const art = h('div', { class: 'paper', 'data-paper': 'layers', 'data-colour': 'year', 'aria-hidden': 'true' });
  root.replaceChildren(h('main', { class: 'door' }, h('div', { class: 'art' }, art), box));
  window.ClimbPalsPaper?.mount(art);
  start();
}

async function load() {
  const mine = await rpc('my_gyms');
  gyms = (mine ?? []).filter((g) => g.role);
}
/** The gym as it stands: its page and your role. Pages call it after they change something the rest shows. */
async function choose(id) {
  const [g, walls] = await Promise.all([rpc('gym_page', { p_gym: id }), rpc('gym_climbs', { p_gym: id })]);
  if (!g?.role) throw Object.assign(new Error('role'), { says: 'You’re not on this gym’s team any more.' });
  gym = { ...g, walls: (walls ?? []).map((w) => ({ ...w, climbs: w.climbs ?? [] })) };
  zone.tz = g.timezone ?? undefined;
  const kept = localStorage.getItem('climbpals-gym-grades');
  scales.european = kept ? kept === 'european' : !/^(canada|united states|usa|mexico|australia|new zealand)/i.test(g.country ?? '');
  localStorage.setItem(LAST, id);
}

function shell(content, at) {
  const may = PAGES.filter((p) => p[4] !== 'staff' || gym.role !== 'setter');
  const pick = gyms.length > 1
    ? h('select', { 'aria-label': 'Gym', onchange: async (e) => { try { await choose(e.target.value); show(); } catch (x) { oops(x); } } }, gyms.map((g) => h('option', { value: g.id, selected: g.id === gym.id }, g.name)))
    : h('strong', {}, gym.name);
  root.replaceChildren(h('a', { class: 'skip', href: '#main', onclick: (e) => { e.preventDefault(); document.getElementById('main').focus(); } }, 'Skip to the page'), h('div', { class: 'shell' },
    h('aside', {},
      brand(),
      h('div', { class: 'who' }, face(gym, photoUrl(gym.page?.logo_key), 40), h('div', {}, pick, h('small', {}, gym.city ?? gym.country ?? ''))),
      h('nav', { 'aria-label': 'Pages' }, may.map(([id, name, ic]) => h('a', { href: `#/${id}`, class: id === 'set' ? 'do' : '', 'aria-current': id === at ? 'page' : null }, icon(ic), h('span', {}, name)))),
      h('div', { class: 'me' }, h('small', {}, me()?.email ?? ''), h('button', { type: 'button', class: 'link', onclick: signOut }, 'Sign out'))),
    h('main', { id: 'main', tabindex: -1 }, content)));
  root.querySelector('nav [aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
}

export async function show() {
  const mine = ++turn;
  if (!me()) return signIn();
  try {
    if (!gyms) await load();
    if (mine !== turn) return;
    const parts = location.hash.replace(/^#\/?/, '').split('?'), arg = Object.fromEntries(new URLSearchParams(parts[1] ?? ''));
    if (!gyms.length || parts[0] === 'claim') { document.title = 'Your gym · ClimbPals for gyms'; root.replaceChildren(h('main', { class: 'alone' }, h('div', { class: 'bar' }, brand(), h('button', { type: 'button', class: 'link', onclick: signOut }, 'Sign out')), await claim())); return; }
    if (!gym || !gyms.some((g) => g.id === gym.id)) { const last = localStorage.getItem(LAST); await choose(gyms.some((g) => g.id === last) ? last : gyms[0].id); }
    if (mine !== turn) return;
    let p = PAGES.find((x) => x[0] === parts[0]) ?? PAGES[0];
    if (p[4] === 'staff' && gym.role === 'setter') p = PAGES[0];
    document.title = `${p[1]} · ${gym.name}`;
    const api = { gym, arg, again: async () => { await choose(gym.id); await show(); }, reload: () => choose(gym.id).then(() => gym) };
    if (!root.querySelector('.shell')) shell(h('div', { class: 'boot' }), p[0]);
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
