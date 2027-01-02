// Only for us (is_founder): how ClimbPals is doing, and the gyms on it. Totals only.
import { rpc } from './api.js';
import { moreTime, standing } from './plan.js';
import { ago, bars, box, button, card, chips, count, day, empty, h, head, icon, table } from './ui.js';

const at = (iso) => new Date(iso).toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
const small = (t) => t.replace(/^(Today|Yesterday)/, (x) => x.toLowerCase());
const stat = (label, n, note) => h('div', { class: 'stat' }, h('span', {}, label), h('strong', {}, n.toLocaleString('en')), h('small', {}, note));
const than = (a, b) => (a === b ? 'Same as the week before' : `${Math.abs(a - b)} ${a > b ? 'more' : 'fewer'} than the week before`);

export async function adminHome() {
  const n = await rpc('admin_home'), chart = h('div', {});
  const draw = (k) => chart.replaceChildren(bars(n.by_day.map((d) => ({ t: day(d.d), full: day(d.d, { weekday: 'long' }), n: d[k] })), { color: 'var(--bar)', label: k === 'days' ? 'Climbing days logged, by day' : 'New accounts by day', tall: 208, every: 7 }));
  draw('accounts');
  const a = n.answer, todo = [[a.calls, (x) => count(x, 'gym waits', 'gyms wait') + ' for an answer', '#/requests'], [a.page, (x) => `You talked to ${count(x, 'gym')}. Give the page?`, '#/requests'], [a.claims, (x) => `${count(x, 'person', 'people')} asked to run a page`, '#/requests'],
    [n.link ? 0 : 1, () => 'Add your call link, so invitations have it', '#/calendar']].filter(([x]) => x);
  return h('div', { class: 'page' }, head('Home'),
    h('div', { class: 'stats' }, stat('Accounts', n.accounts, `${n.new} new in 7 days. ${than(n.new, n.new_before)}`), stat('Logged a climb', n.loggers, `In 7 days. ${than(n.loggers, n.loggers_before)}`), stat('Opened the app', n.opened, 'In 7 days'), stat('Plus', n.plus, 'With Plus now, gifts too')),
    h('div', { class: 'two wide-left' }, card('30 days', chips('Chart', [['accounts', 'Accounts'], ['days', 'Climbing days']], 'accounts', draw), chart),
      h('section', { class: 'card flush' }, h('header', {}, h('h2', {}, 'To do')), todo.length ? h('div', { class: 'next' }, todo.map(([x, t, to]) => h('a', { href: to }, h('span', {}, h('b', {}, t(x))), icon('next', 16)))) : h('p', { class: 'muted' }, 'Nothing waits for you.'))),
    h('div', { class: 'two wide-left' },
      box('Next calls', h('a', { class: 'link in', href: '#/calendar' }, 'Calendar'), n.next.length ? table([['When'], ['Gym'], ['', 'num']], n.next.map((c) => h('tr', {}, h('td', { class: 'nowrap' }, at(c.at)), h('td', {}, h('b', {}, c.gym), h('small', {}, `${c.name}, ${c.how === 'visit' ? 'at their gym' : 'video call'}${c.status === 'new' ? ', not confirmed' : ''}`)), h('td', { class: 'num' }, c.link ? h('a', { class: 'btn small', href: c.link, target: '_blank', rel: 'noopener noreferrer' }, 'Join') : null)))) : h('p', { class: 'muted' }, 'No calls booked. They show up here when a gym picks a time.')),
      card('Gyms', h('a', { class: 'link in', href: '#/gyms' }, 'All gyms'), h('div', {}, h('p', { class: 'figure' }, `${n.places.places - n.places.left} of ${n.places.places}`), h('p', { class: 'muted', style: { marginTop: '4px' } }, `places taken. ${count(n.joined, 'climber')} joined a gym, ${count(n.asks, 'time')} a climber asked for theirs.`)))),
    h('div', { class: 'two' },
      box('Gyms to add to the map', h('span', { class: 'muted' }, String(a.adds)), n.adds.length ? table([['Gym'], ['Asked', 'num']], n.adds.map((g) => h('tr', {}, h('td', {}, h('b', {}, g.name), h('small', {}, [g.city, g.country].filter(Boolean).join(', '))), h('td', { class: 'num nowrap' }, ago(g.at))))) : h('p', { class: 'muted' }, 'Nobody is missing a gym.')),
      box('Reports', h('span', { class: 'muted' }, String(a.reports)), n.reports.length ? table([['What'], ['When', 'num']], n.reports.map((r) => h('tr', {}, h('td', {}, h('b', {}, `A ${r.type.replace('_', ' ')}`), h('small', {}, r.reason ?? '')), h('td', { class: 'num nowrap' }, ago(r.at))))) : h('p', { class: 'muted' }, 'Nothing reported.'))));
}

export async function adminGyms(again) {
  const [on, r, places] = await Promise.all([rpc('admin_gyms'), rpc('gym_requests_to_answer'), rpc('gym_places')]), wait = r.calls.filter((c) => c.granted_at && !c.open);
  return h('div', { class: 'page' }, head('Gyms', h('span', { class: 'muted' }, `${places.places - places.left} of the first ${places.places} places taken`)),
    box('On ClimbPals', null, on.length ? table([['Gym'], ['Joined', 'num'], ['Visits, 30 days', 'num'], ['Climbs up', 'num'], ['Last set', 'num'], ['Posts, 30 days', 'num'], ['Plan', 'num']], on.map((g) => h('tr', {}, h('td', {}, h('b', {}, g.gym), h('small', {}, [g.city, g.owner ?? 'nobody signed in yet'].filter(Boolean).join(', '))), h('td', { class: 'num' }, String(g.members)), h('td', { class: 'num' }, String(g.visits)), h('td', { class: 'num' }, String(g.climbs)), h('td', { class: 'num nowrap' }, g.last_set ? ago(g.last_set) : 'None yet'), h('td', { class: 'num' }, String(g.posts)), h('td', { class: 'num nowrap' }, h('button', { type: 'button', class: 'link in', onclick: () => moreTime(g, again) }, standing(g))))))
      : card(null, null, empty('No gyms yet', 'After a call, give the gym its page from the calendar. It shows up here.'))),
    wait.length ? box('Has its page, hasn’t signed in yet', null, table([['Gym'], ['Email'], ['Since', 'num']], wait.map((c) => h('tr', {}, h('td', {}, h('b', {}, c.gym)), h('td', {}, c.email), h('td', { class: 'num nowrap' }, small(ago(c.granted_at))))))) : null,
    box('Gyms climbers want', null, r.wanted.length ? table([['Gym'], ['Website'], ['Climbers', 'num']], r.wanted.map((g) => h('tr', {}, h('td', {}, h('b', {}, g.gym), h('small', {}, [g.city, g.country].filter(Boolean).join(', '))), h('td', {}, g.website && /^https?:/.test(g.website) ? h('a', { class: 'link in', href: g.website, target: '_blank', rel: 'noopener noreferrer' }, g.website.replace(/^https?:\/\/(www\.)?|\/$/g, '')) : ''), h('td', { class: 'num nowrap' }, String(g.asks), g.asks >= 10 ? h('small', {}, 'Contact them') : null)))) : h('p', { class: 'muted' }, 'When climbers tap “I want this at my gym”, the gym shows up here with how many did.')));
}
