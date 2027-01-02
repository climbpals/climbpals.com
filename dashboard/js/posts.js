import { avatarUrl, dropPhoto, photoUrl, rpc, upload } from './api.js';
import { ago, atGym, box, button, chips, confirm, day, dialog, empty, face, field, h, head, icon, menu, part, people, table, today, toast, when } from './ui.js';

export const KINDS = { event: 'Event', offer: 'Offer', news: 'News', set: 'New set' };

/** Everyone who joined hears about a post, or nobody: one switch, and how it looks on their phone. */
export function tell(gym, n, { on = true, title, body }) {
  const done = !!n.told_at || n.told.some((t) => Date.now() - Date.parse(t.at) < 72e6);   // the day's one has gone out
  const to = { notify: on && !done && n.alerts_on > 0 }, sw = h('input', { type: 'checkbox', role: 'switch', checked: to.notify, disabled: done || !n.alerts_on, onchange: () => { to.notify = sw.checked; draw(); } });
  const see = h('div', { class: 'buzz', 'aria-hidden': 'true' });
  const draw = () => {
    see.hidden = !to.notify;
    see.replaceChildren(h('img', { src: 'assets/favicon.png', alt: '' }), h('div', {}, h('b', {}, gym.name), h('span', {}, title().trim() || 'Your title'), body().trim() ? h('p', {}, body().trim().slice(0, 120)) : null), h('small', {}, 'now'));
  };
  const el = h('div', { class: 'tell' }, h('label', { class: 'switch' }, sw, h('span', {}, h('b', {}, n.alerts_on ? `Notify the ${people(n.alerts_on)} who joined` : 'Notify everyone who joined'), h('small', {}, done ? 'You already did in the last day. This one just shows on your page.' : n.alerts_on ? 'Once a day at most.' : 'No one has joined yet.'))), see);
  draw();
  return { el, to, draw };
}
/** Pick a picture, see it, take it off again. */
export function photoPick(gym, key, name, label, change) {
  let at = key;
  const spot = h('div', { class: `drop ${name}` });
  const input = h('input', { type: 'file', accept: 'image/jpeg,image/png,image/heic,image/webp', 'aria-label': label });
  const take = async (file) => {
    if (!file) return;
    spot.setAttribute('aria-busy', 'true');
    try { at = await upload(gym.id, file, name); change?.(at); draw(); } catch (e) { toast(e.says ?? 'The picture didn’t upload. Try again.', true); } finally { spot.removeAttribute('aria-busy'); input.value = ''; }
  };
  input.addEventListener('change', () => take(input.files[0]));
  spot.addEventListener('dragover', (e) => { e.preventDefault(); spot.classList.add('over'); });
  spot.addEventListener('dragleave', () => spot.classList.remove('over'));
  spot.addEventListener('drop', (e) => { e.preventDefault(); spot.classList.remove('over'); take(e.dataTransfer.files[0]); });
  const draw = () => spot.replaceChildren(h('label', {}, at ? h('img', { src: photoUrl(at), alt: '' }) : h('span', {}, icon('pictures', 22), label), input),
    at ? h('button', { type: 'button', class: 'btn small', onclick: () => { at = null; change?.(null); draw(); } }, 'Remove') : '');
  draw();
  return { el: spot, take, get key() { return at; } };
}

export async function posts({ gym, arg, again }) {
  if (arg.new && KINDS[arg.new]) return write(gym, arg, again);
  const event = (p) => p.kind === 'event';
  const row = (p) => h('tr', {}, h('td', { class: 'post' }, p.photo_key ? h('img', { src: photoUrl(p.photo_key), alt: '', loading: 'lazy' }) : h('span', { class: 'ph' }, icon(event(p) ? 'events' : p.kind === 'set' ? 'climbs' : 'bell', 18)), h('div', {}, h('b', {}, p.title), p.body ? h('small', {}, p.body) : null)),
    event(p) ? null : h('td', {}, KINDS[p.kind]), h('td', { class: 'nowrap' }, event(p) ? when(p.starts_at) : ago(p.created_at), p.until ? h('small', {}, `Until ${day(p.until)}`) : null),
    event(p) ? h('td', { class: 'num' }, h('button', { type: 'button', class: 'link', 'aria-label': `${p.going} going. See who`, onclick: () => going(p) }, String(p.going))) : h('td', { class: 'num' }, String(p.notified ?? 0)),
    h('td', { class: 'act' }, menu(`More about ${p.title}`, [event(p) ? ['See who’s going', () => going(p)] : null, event(p) || p.kind === 'set' ? ['Make a picture', () => { location.hash = `#/pictures?make=${p.kind}&post=${p.id}`; }] : null,
      ['Delete', () => confirm(`Delete “${p.title}”?`, p.going ? `${people(p.going)} said they’re going. They won’t be told it’s off.` : 'It goes from your page and from people’s notifications.', 'Delete', async () => { await rpc('delete_gym_post', { p_post: p.id }); await dropPhoto(p.photo_key); toast('Deleted'); await again(); }), true]])));
  return h('div', { class: 'page' }, head('Post', h('a', { class: 'btn primary', href: '#/posts?new=set' }, 'New post')),
    gym.events.length ? box('Coming up', null, table([['Event'], ['When'], ['Going', 'num'], ['', 'act']], gym.events.map(row), 'long')) : null,
    box('Posted', null, gym.posts.length ? table([['Post'], ['Type'], ['Posted'], ['Notified', 'num'], ['', 'act']], gym.posts.map(row), 'long') : empty('Nothing posted yet', 'A new set, news, an event or an offer. It shows on your gym’s page, and you can notify everyone who joined.')));
}
const going = (p) => dialog(p.title, () => { const box = h('div', { class: 'boot small' }); rpc('gym_event_people', { p_post: p.id }).then((list) => { box.className = ''; box.replaceChildren(list.length ? h('ul', { class: 'folks' }, list.map((x) => h('li', {}, face(x, avatarUrl(x.avatar_key)), h('div', {}, h('b', {}, x.name), h('small', {}, `@${x.username}`))))) : h('p', { class: 'muted' }, 'No one yet.')); }).catch((e) => { box.className = ''; box.replaceChildren(h('p', { class: 'muted' }, e.says ?? 'This didn’t load.')); }); return box; });

/** One form for everything a gym says. An event also has a day, an offer can have an end. */
async function write(gym, arg, again) {
  let kind = KINDS[arg.new] ? arg.new : 'set';
  const n = await rpc('gym_numbers', { p_gym: gym.id, p_days: 30 });
  const title = h('input', { maxlength: 80, oninput: () => t.draw() }), body = h('textarea', { maxlength: 600, rows: 3, oninput: () => t.draw() });
  const t = tell(gym, n, { title: () => title.value, body: () => body.value }), pic = photoPick(gym, null, 'post', 'Add a picture');
  const d = h('input', { type: 'date', min: today() }), from = h('input', { type: 'time', value: '18:00' }), to = h('input', { type: 'time', value: '21:00' }), until = h('input', { type: 'date', min: today() });
  const when = h('div', { hidden: true }, h('div', { class: 'row' }, field('Day', d), field('From', from), field('To', to))), ends = h('div', { hidden: true }, field('Until (optional)', until, 'It leaves your page after this day.'));
  const list = h('p', { class: 'muted' }, 'You don’t need to list any climbs for this. If you want people to see and log each one, ', h('a', { class: 'link', href: '#/set' }, 'list them'), ' and this post is made for you.');
  const as = (k) => { kind = k; list.hidden = k !== 'set'; when.hidden = k !== 'event'; ends.hidden = k !== 'offer'; title.placeholder = { set: 'New set on the Comp wall', event: 'Friday comp night', offer: 'Bring a friend free this week', news: 'We open at 7 now' }[k]; };
  as(kind);
  return h('div', { class: 'page narrow' }, h('div', { class: 'head' }, h('div', { class: 'title' }, h('a', { class: 'back', href: '#/posts' }, 'Post'), h('h1', {}, 'New post'))),
    chips('What is it?', [['set', 'New set'], ['news', 'News'], ['event', 'Event'], ['offer', 'Offer']], kind, as), list,
    field('Title', title), when, ends, field('Details (optional)', body), pic.el, t.el,
    h('div', { class: 'row end savebar' }, h('a', { class: 'btn', href: '#/posts' }, 'Cancel'), button('Post it', async () => {
      if (title.value.trim().length < 2) { title.focus(); return toast('Give it a title.', true); }
      if (kind === 'event' && !d.value) { d.focus(); return toast('Pick the day.', true); }
      let end = null;
      if (kind === 'event' && to.value) { end = atGym(d.value, to.value); if (end <= atGym(d.value, from.value)) end = new Date(Date.parse(end) + 864e5).toISOString(); }   // past midnight
      const p = await rpc('save_gym_post', { p_gym: gym.id, p_kind: kind, p_title: title.value, p_body: body.value, p_photo_key: pic.key, p_starts: kind === 'event' ? atGym(d.value, from.value || '18:00') : null, p_ends: end, p_until: kind === 'offer' ? until.value || null : null, p_notify: t.to.notify });
      toast(p.notified ? `Posted. ${people(p.notified)} notified.` : 'Posted');
      history.replaceState(null, '', '#/posts'); await again();
    }, { kind: 'primary', wait: 'Posting…' })));
}
