import { avatarUrl, dropPhoto, photoUrl, rpc, upload } from './api.js';
import { ago, atGym, button, card, chips, confirm, count, day, dialog, empty, face, field, h, icon, menu, people, today, toast, when } from './ui.js';

export const KINDS = { event: 'Event', offer: 'Offer', news: 'News', set: 'New set' };

/** Who hears about a post, and how it looks on their phone. */
export function tell(gym, n, { away = false, on = true, title, body }) {
  const to = { notify: on, away: on && away };
  const see = h('div', { class: 'buzz', 'aria-hidden': 'true' });
  const draw = () => {
    see.hidden = !to.notify;
    see.replaceChildren(h('img', { src: 'assets/favicon.png', alt: '' }), h('div', {}, h('b', {}, gym.name), h('span', {}, title().trim() || 'Your title'), body().trim() ? h('p', {}, body().trim().slice(0, 120)) : null), h('small', {}, 'now'));
  };
  const el = h('div', { class: 'tell' }, h('h3', {}, 'Who gets a notification'),
    chips('Who gets a notification', [['all', 'Everyone who joined', n.alerts_on], ['away', 'No log here in 30 days', n.away ?? 'under 5'], ['none', 'No one']], !on ? 'none' : away ? 'away' : 'all', (v) => { to.notify = v !== 'none'; to.away = v === 'away'; draw(); }), see,
    h('small', { class: 'muted' }, 'It shows on your page either way. You can notify people twice a day. People can turn a gym’s notifications off.'));
  draw();
  return { el, to, draw };
}
/** Pick a picture, see it, take it off again. */
export function photoPick(gym, key, name, label, change) {
  let at = key;
  const box = h('div', { class: `drop ${name}` });
  const input = h('input', { type: 'file', accept: 'image/jpeg,image/png,image/heic,image/webp', 'aria-label': label });
  const take = async (file) => {
    if (!file) return;
    box.setAttribute('aria-busy', 'true');
    try { at = await upload(gym.id, file, name); change?.(at); draw(); } catch (e) { toast(e.says ?? 'The picture didn’t upload. Try again.', true); } finally { box.removeAttribute('aria-busy'); input.value = ''; }
  };
  input.addEventListener('change', () => take(input.files[0]));
  box.addEventListener('dragover', (e) => { e.preventDefault(); box.classList.add('over'); });
  box.addEventListener('dragleave', () => box.classList.remove('over'));
  box.addEventListener('drop', (e) => { e.preventDefault(); box.classList.remove('over'); take(e.dataTransfer.files[0]); });
  const draw = () => box.replaceChildren(h('label', {}, at ? h('img', { src: photoUrl(at), alt: '' }) : h('span', {}, icon('pictures', 22), label), input),
    at ? h('button', { type: 'button', class: 'btn small', onclick: () => { at = null; change?.(null); draw(); } }, 'Remove') : '');
  draw();
  return { el: box, take, get key() { return at; } };
}

export async function posts({ gym, arg, again }) {
  if (arg.new && KINDS[arg.new]) return write(gym, arg, again);
  const row = (p) => h('li', {}, p.photo_key ? h('img', { src: photoUrl(p.photo_key), alt: '', loading: 'lazy' }) : h('span', { class: 'ph' }, icon(p.kind === 'event' ? 'events' : p.kind === 'set' ? 'climbs' : 'bell', 22)),
    h('div', {}, h('small', {}, p.kind === 'event' ? when(p.starts_at) : `${KINDS[p.kind]} · ${ago(p.created_at)}`), h('b', {}, p.title), p.body ? h('p', { class: 'muted' }, p.body) : null,
      h('small', {}, [p.kind === 'event' ? null : p.notified ? `${people(p.notified)} notified` : 'No one notified', p.until ? `Until ${day(p.until)}` : null].filter(Boolean).join(' · '))),
    p.kind === 'event' ? h('button', { type: 'button', class: 'btn small', onclick: () => going(p) }, `${p.going} going`) : null,
    menu(`More about ${p.title}`, [p.kind === 'event' || p.kind === 'set' ? ['Make a picture', () => { location.hash = `#/pictures?make=${p.kind}&post=${p.id}`; }] : null,
      ['Delete', () => confirm(`Delete “${p.title}”?`, p.going ? `${people(p.going)} said they’re going. They won’t be told it’s off.` : 'It goes from your page and from people’s notifications.', 'Delete', async () => { await rpc('delete_gym_post', { p_post: p.id }); await dropPhoto(p.photo_key); toast('Deleted'); await again(); }), true]]));
  return h('div', { class: 'page' }, h('div', { class: 'head' }, h('h1', { class: 'wide-type' }, 'Events and news')),
    h('div', { class: 'pick' }, [['event', 'Event', 'A comp, a class, a social night'], ['offer', 'Offer', 'A discount or a free visit'], ['news', 'News', 'Hours, changes, anything else']].map(([k, t, s]) => h('a', { href: `#/posts?new=${k}` }, h('b', {}, t), h('small', {}, s), icon('set', 20)))),
    card('Coming up', null, gym.events.length ? h('ul', { class: 'posts' }, gym.events.map(row)) : empty('No events yet', 'People who joined can say they’re going, and you see who.')),
    card('Posted', null, gym.posts.length ? h('ul', { class: 'posts' }, gym.posts.map(row)) : empty('Nothing posted yet', 'What you post shows on your gym’s page in the app.')));
}
const going = (p) => dialog(p.title, () => { const box = h('div', { class: 'boot small' }); rpc('gym_event_people', { p_post: p.id }).then((list) => { box.className = ''; box.replaceChildren(list.length ? h('ul', { class: 'folks' }, list.map((x) => h('li', {}, face(x, avatarUrl(x.avatar_key)), h('div', {}, h('b', {}, x.name), h('small', {}, `@${x.username}`))))) : h('p', { class: 'muted' }, 'No one yet.')); }).catch((e) => { box.className = ''; box.replaceChildren(h('p', { class: 'muted' }, e.says ?? 'This didn’t load.')); }); return box; });

async function write(gym, arg, again) {
  const kind = arg.new === 'set' ? 'news' : arg.new, n = await rpc('gym_numbers', { p_gym: gym.id, p_days: 30 });
  const title = h('input', { maxlength: 80, placeholder: { event: 'Friday comp night', offer: 'Bring a friend free this week', news: 'We open at 7 now' }[kind], oninput: () => t.draw() });
  const body = h('textarea', { maxlength: 600, rows: 4, placeholder: 'A line or two', oninput: () => t.draw() });
  const t = tell(gym, n, { away: arg.to === 'away', title: () => title.value, body: () => body.value });
  const pic = photoPick(gym, null, 'post', 'Add a picture');
  const d = h('input', { type: 'date', min: today() }), from = h('input', { type: 'time', value: '18:00' }), to = h('input', { type: 'time', value: '21:00' }), until = h('input', { type: 'date', min: today() });
  return h('div', { class: 'page narrow' }, h('a', { class: 'back', href: '#/posts' }, 'Events and news'), h('h1', { class: 'wide-type' }, { event: 'New event', offer: 'New offer', news: arg.to === 'away' ? 'Bring them back' : 'Post news' }[kind]),
    card(null, null, field('Title', title), field('Details', body, 'You can leave this out.'),
      kind === 'event' ? h('div', { class: 'row' }, field('Day', d), field('From', from), field('To', to)) : null,
      kind === 'offer' ? field('Until', until, 'It leaves your page after this day. You can leave this out.') : null, pic.el),
    card(null, null, t.el),
    h('div', { class: 'row end' }, h('a', { class: 'btn', href: '#/posts' }, 'Cancel'), button('Post it', async () => {
      if (kind === 'event' && !d.value) { d.focus(); return toast('Pick the day.', true); }
      let ends = null;
      if (kind === 'event' && to.value) { ends = atGym(d.value, to.value); if (ends <= atGym(d.value, from.value)) ends = new Date(Date.parse(ends) + 864e5).toISOString(); }   // past midnight
      const p = await rpc('save_gym_post', { p_gym: gym.id, p_kind: kind, p_title: title.value, p_body: body.value, p_photo_key: pic.key, p_starts: kind === 'event' ? atGym(d.value, from.value || '18:00') : null, p_ends: ends, p_until: until.value || null, p_notify: t.to.notify, p_away: t.to.away });
      toast(p.notified ? `Posted. ${people(p.notified)} notified.` : 'Posted');
      history.replaceState(null, '', '#/posts'); await again();
    }, { kind: 'primary', wait: 'Posting…' })));
}
