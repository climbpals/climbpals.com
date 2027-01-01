import { avatarUrl, me, rpc } from './api.js';
import { ago, button, card, chips, confirm, count, empty, face, field, h, menu, oops, people as many, toast } from './ui.js';

const ROLES = { owner: 'Owner', staff: 'Staff', setter: 'Setter' };

/** Everyone who joined the gym. Who they are and when they joined, never what they climb. */
export async function people({ gym, again }) {
  let removed = false, q = '', turn = 0;
  const list = h('div', {}), total = h('span', { class: 'muted' });
  async function draw() {
    const mine = ++turn;
    const got = await rpc('gym_people', { p_gym: gym.id, p_q: q || null, p_removed: removed });
    if (mine !== turn) return;
    total.textContent = got.length === 500 ? 'The newest 500' : many(got.length);
    list.replaceChildren(got.length ? h('ul', { class: 'folks' }, got.map((p) => h('li', {}, face(p, avatarUrl(p.avatar_key)), h('div', {}, h('b', {}, p.name), h('small', {}, `@${p.username ?? ''}`)),
      h('span', { class: 'muted' }, `Joined ${ago(p.joined_at).replace(/^(Today|Yesterday)/, (x) => x.toLowerCase())}`), h('span', { class: 'tag' }, p.alerts ? 'Notifications on' : 'Notifications off'),
      removed ? button('Let back in', async () => { await rpc('set_gym_person', { p_gym: gym.id, p_user: p.id, p_in: true }); toast(`${p.name} can join again`); await draw(); }, { kind: 'small' })
        : menu(`More about ${p.name}`, [['Remove from your gym', () => confirm(`Remove ${p.name}?`, 'They stop getting your notifications and can’t join again until you let them back in. They aren’t told.', 'Remove', async () => { await rpc('set_gym_person', { p_gym: gym.id, p_user: p.id, p_in: false }); toast(`${p.name} was removed`); await draw(); }), true]]))))
      : q ? empty('No one by that name', 'Try part of their name or username.') : removed ? empty('No one removed', 'People you remove show here.')
        : empty('No one has joined yet', 'Put the poster at your front desk. People scan it and join your gym in the app.', h('a', { class: 'btn primary', href: '#/pictures?make=join' }, 'Make the poster')));
  }
  let wait;
  const search = h('input', { type: 'search', placeholder: 'Find someone', 'aria-label': 'Find someone', oninput: (e) => { clearTimeout(wait); wait = setTimeout(() => { q = e.target.value.trim(); draw().catch(oops); }, 250); } });
  await draw();
  return h('div', { class: 'page' }, h('div', { class: 'head' }, h('h1', { class: 'wide-type' }, 'People'), h('a', { class: 'btn', href: '#/pictures?make=join' }, 'Poster to join')),
    h('div', { class: 'tools' }, search, chips('Show', [[false, 'Joined'], [true, 'Removed']], false, (v) => { removed = v; draw().catch(oops); }), total), card(null, null, list),
    h('p', { class: 'muted foot' }, 'You see who joined your gym. What each person climbs stays theirs: you only get totals.'));
}

export async function team({ gym, again }) {
  const owner = gym.role === 'owner', list = await rpc('gym_team', { p_gym: gym.id }), mine = me().id;
  const name = h('input', { placeholder: '@username', autocapitalize: 'none', autocomplete: 'off', spellcheck: 'false' });
  let role = 'setter';
  const put = async (u, r) => { await rpc('set_gym_team', { p_gym: gym.id, p_username: u, p_role: r }); };
  return h('div', { class: 'page narrow' }, h('div', { class: 'head' }, h('h1', { class: 'wide-type' }, 'Team')),
    card(null, null, h('ul', { class: 'folks' }, list.map((p) => h('li', {}, face(p, avatarUrl(p.avatar_key)), h('div', {}, h('b', {}, p.name, p.id === mine ? ' (you)' : ''), h('small', {}, `@${p.username}`)), h('span', { class: 'tag' }, ROLES[p.role]),
      owner || p.id === mine ? menu(`More about ${p.name}`, [...(owner ? Object.keys(ROLES).filter((r) => r !== p.role).map((r) => [`Make ${ROLES[r].toLowerCase()}`, async () => { try { await put(p.username, r); toast('Saved'); await again(); } catch (e) { toast(e.says, true); } }]) : []),
        [p.id === mine ? 'Leave the team' : 'Take off the team', () => confirm(p.id === mine ? 'Leave the team?' : `Take ${p.name} off the team?`, p.id === mine ? 'You won’t be able to open this gym here any more.' : 'They keep their own account and can still join your gym as a climber.', p.id === mine ? 'Leave' : 'Take off', async () => { await put(p.username, null); if (p.id === mine) location.reload(); else { toast('Done'); await again(); } }), true]]) : null)))),
    owner ? card('Add someone', null, h('div', { class: 'row' }, field('Their ClimbPals username', name)), chips('Role', Object.entries(ROLES).reverse(), role, (r) => { role = r; }),
      h('p', { class: 'muted' }, 'Setters put climbs up and post new sets. Staff also run events, news, people and the page. Owners also run the team.'),
      h('div', { class: 'row end' }, button('Add to the team', async () => { await put(name.value, role); toast('Added. They got a notification.'); await again(); }, { kind: 'primary', wait: 'Adding…' }))) : null);
}
