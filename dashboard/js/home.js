import { rpc } from './api.js';
import { ago, bars, box, byGrade, card, chips, climbName, count, day, dot, empty, grade, gradeOf, h, head, icon, noGrade, people, reach, table, toast, when } from './ui.js';

const KINDS = { set: 'New set', offer: 'Offer', news: 'News', event: 'Event' };
let days = 30, turn = 0;
const SPAN = { 7: '7 days', 30: '30 days', 90: '90 days', 365: 'a year' }, BEFORE = { 7: 'the 7 days', 30: 'the 30 days', 90: 'the 90 days', 365: 'the year' };
const STEP = { day: (d) => day(d, { weekday: 'long' }), week: (d) => `Week of ${day(d)}`, month: (d) => day(d, { month: 'long', day: undefined, year: 'numeric' }) };

/** How the gym is doing, what's next, and how each wall stands. Numbers only. */
export async function home({ gym }) {
  const page = h('div', { class: 'page' });
  const staff = gym.role !== 'setter';
  async function draw() {
    const mine = ++turn;
    const [n, all] = await Promise.all([rpc('gym_numbers', { p_gym: gym.id, p_days: days }), rpc('gym_climb_numbers', { p_gym: gym.id })]), climbs = all ?? [];
    if (mine !== turn) return;
    const by = (now, was) => (was == null ? null : now === was ? `Same as ${BEFORE[days]} before` : `${Math.abs(now - was)} ${now > was ? 'more' : 'fewer'} than ${BEFORE[days]} before`);
    const best = climbs.filter((c) => c.votes >= 3).sort((a, b) => b.stars - a.stars || b.votes - a.votes).slice(0, 5);
    const period = chips('Time', [[7, '7 days'], [30, '30 days'], [90, '90 days'], [365, 'Year'], [0, 'All time']], days, (d) => { days = d; draw().catch((e) => toast(e.says ?? 'That didn’t load. Try again.', true)); });
    const daily = () => bars(n.by_day.map((d) => ({ t: n.step === 'month' ? day(d.d, { month: 'short', day: undefined, year: '2-digit' }) : day(d.d), full: STEP[n.step](d.d), n: d.n })), { color: 'var(--bar)', label: `Visits by ${n.step}`, tall: 208, every: n.step === 'day' ? (days === 7 ? 1 : days === 30 ? 7 : 21) : Math.max(1, Math.ceil(n.by_day.length / 7)) });
    const weekly = () => bars(n.by_weekday.map((d) => ({ t: WEEK[d.w - 1].slice(0, 3), full: WEEK[d.w - 1], n: d.n })), { color: 'var(--bar)', label: 'Visits by day of the week', tall: 208 });
    const chart = h('div', {}, n.enough ? daily() : empty('Not enough climbing yet', `Once 5 people log a climb here${days ? ` in ${SPAN[days]}` : ''}, you’ll see visits, busy days and grades. We hide smaller numbers so no one can be picked out.`));
    page.replaceChildren(...[
      head('Numbers', period),
      h('div', { class: 'stats' },
        stat('People reached', n.reached, 'Notified, opened your page, or climbed here'), stat('Opened your page', n.opened, days ? `In ${SPAN[days]}` : `Since ${day(n.since, { year: 'numeric' })}`),
        stat('Joined your gym', n.members, days ? (n.joined ? `${n.joined} new in ${SPAN[days]}` : `None new in ${SPAN[days]}`) : null), stat('Logged a climb here', n.enough ? n.climbers : null, by(n.climbers, n.before?.climbers))),
      h('div', { class: 'two wide-left' }, card('What each notification did', null, n.told.length ? [h('div', { class: 'steps' }, n.told.slice(0, 4).map(step)), h('small', {}, 'Not everyone who comes logs their climbs, so “came” is the least we can be sure of.')] : h('p', { class: 'muted' }, 'Each time you notify people, you’ll see how many saw it, and how many climbed here in the week after.')), next(gym, n, climbs, staff)),
      card('Logged visits', n.enough ? chips('Logged visits', [[0, n.step === 'day' ? 'Each day' : n.step === 'week' ? 'Each week' : 'Each month'], [1, 'Weekdays']], 0, (v) => chart.replaceChildren(v ? weekly() : daily())) : null, chart,
        n.enough ? h('small', {}, [`${n.visits.toLocaleString('en')} visits from people who log their climbs in ClimbPals. Visits without a log aren’t in here.`, n.first_timers.n ? `${n.first_timers.n} people were new, ${n.first_timers.back} of them came again.` : null].filter(Boolean).join(' ')) : null),
      more(gym.walls.length ? walls(gym, climbs) : null,
      card('Came back within a month', null, returned(n.returns ?? [])),
      h('div', { class: 'two wide-left' },
        card('Grades', h('span', { class: 'muted' }, 'What’s up, and what gets sent, to last Sunday'), n.climbs_up || n.sends?.length ? spread(n, climbs) : h('p', { class: 'muted' }, 'List your climbs to see them by grade.')),
        box('Best rated', h('a', { class: 'link in', href: '#/climbs' }, 'All climbs'), best.length ? table([['Climb'], ['Rating', 'num']], best.map((c) => h('tr', {}, h('td', {}, h('span', { class: 'key' }, dot(c.color), h('b', {}, `${gradeOf(c)} ${climbName(c)}`)), h('small', {}, c.wall)), h('td', { class: 'num' }, Number(c.stars).toFixed(1), h('small', {}, count(c.votes, 'vote'))))))
          : h('p', { class: 'muted' }, 'Climbs show here once 3 people have rated them.')))),
    ].flat().filter(Boolean));
  }
  await draw();
  return page;
}
let wide = false;
/** What only some gyms look at: closed until it's asked for, and it stays as it was left. */
const more = (...kids) => { const d = h('details', { class: 'morenumbers', open: wide }, h('summary', {}, icon('next', 16), 'More numbers'), h('div', { class: 'page' }, kids)); d.addEventListener('toggle', () => { wide = d.open; }); return d; };
/** One notification, step by step: who got it, who saw it, and who we know came. */
const step = (t) => h('div', { class: 'step' }, h('div', {}, h('b', {}, t.title), h('small', {}, `${KINDS[t.kind]}, ${ago(t.at).replace(/^(Today|Yesterday)/, (x) => x.toLowerCase())}`)),
  h('dl', {}, [['Notified', t.notified], ['Saw it', t.seen], ['Came', t.came]].map(([l, x], i) => h('div', {}, h('dt', {}, l), h('dd', {}, h('i', { style: { width: `${x == null ? 0 : Math.max(1, x / t.notified * 100)}%`, background: i ? 'var(--bar)' : 'var(--bar2)' } }), h('span', {}, x == null ? 'Shows from 5' : i === 2 ? `at least ${x}` : `${x}`))))));
const WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const stat = (label, n, note) => h('div', { class: 'stat' }, h('span', {}, label), h('strong', {}, n == null ? '–' : n.toLocaleString('en')), h('small', {}, n == null ? 'Shows from 5 people' : note ?? ''));
/** The day a wall last got new climbs. */
const lastSet = (w, its) => its.map((c) => c.set_on).filter(Boolean).sort().at(-1) ?? w.reset_on ?? null;
const old = (w, climbs) => lastSet(w, climbs.filter((c) => c.wall_id === w.id)) ?? '';

/** What's worth doing now: what the page still misses, the next event, the wall that's been up longest, people to win back. */
function next(gym, n, climbs, staff) {
  const up = gym.walls.filter((w) => w.climbs.length).sort((a, b) => old(a, climbs).localeCompare(old(b, climbs)))[0], e = gym.events[0];
  const its = [
    ...(staff ? [[!(gym.page?.photo_key && gym.page?.logo_key), 'Add your photo and logo', 'Climbers see them on your page', '#/page'], [!gym.page?.hours, 'Add your opening hours', null, '#/page']] : []),
    ...(staff ? [[n.members < 20, 'Print the poster people join from', 'Everyone who joins hears about your next set', '#/pictures?make=join'], [!gym.posts.length, 'Tell people about your next set', 'One post, and everyone who joined can hear about it', '#/posts?new=set']] : []),
    [!gym.climbs_up, 'List your climbs, if you want', 'People can then see and log each one', '#/set'],
    [!!e && staff, e?.title, e && `${when(e.starts_at)}, ${e.going} going`, '#/posts'],
    [!!up && !!old(up, climbs) && Date.now() - Date.parse(old(up, climbs)) > 21 * 864e5, `${up?.name} is your oldest set`, up && old(up, climbs) ? `Last set ${ago(old(up, climbs)).replace(/^(Today|Yesterday)/, (x) => x.toLowerCase())}` : null, `#/set?wall=${up?.id}`],
  ].filter((x) => x[0]).slice(0, 5);
  return box('Next', null, its.length ? h('ul', { class: 'next' }, its.map(([, t, s, to]) => h('li', {}, h('a', { href: to }, h('span', {}, h('b', {}, t), s ? h('small', {}, s) : null), icon('next', 16))))) : h('p', { class: 'muted' }, 'Nothing waiting.'));
}

/** Every wall in one look: the climbs on it in their own colours, easiest first, and how long they've been up. */
function walls(gym, climbs) {
  const rows = gym.walls.map((w) => { const its = climbs.filter((c) => c.wall_id === w.id).sort(byGrade), r = its.filter((c) => c.votes >= 3), votes = r.reduce((x, c) => x + c.votes, 0); return { w, its, last: lastSet(w, its), stars: votes ? r.reduce((x, c) => x + c.stars * c.votes, 0) / votes : null }; })
    .sort((a, b) => (a.its.length ? 0 : 1) - (b.its.length ? 0 : 1) || (a.last ?? '').localeCompare(b.last ?? ''));
  return box('Walls', h('span', { class: 'muted' }, 'Oldest set first'), table([['Wall'], ['On it now'], ['Grades'], ['Rating', 'num'], ['Last set'], ['', 'act']], rows.map(({ w, its, last, stars }) => h('tr', {}, h('td', { class: 'nowrap' }, h('b', {}, w.name)),
    h('td', {}, its.length ? h('div', { class: 'holds', role: 'img', 'aria-label': count(its.length, 'climb') }, its.slice(0, 24).map((c) => dot(c.color)), its.length > 24 ? h('small', {}, `+${its.length - 24}`) : null) : h('span', { class: 'muted' }, 'Empty')),
    h('td', { class: 'nowrap' }, reach(its)), h('td', { class: 'num' }, stars == null ? '' : stars.toFixed(1)), h('td', { class: 'nowrap' }, last ? ago(last) : ''), h('td', { class: 'act' }, h('a', { class: 'link in', href: `#/set?wall=${w.id}`, 'aria-label': `New set on ${w.name}` }, 'New set')))), 'long'));
}

const MONTH = (d, how = 'long') => new Date(`${d}T12:00:00`).toLocaleDateString('en-US', { month: how });
/** Of the people who climbed here in a month, how many came again within 30 days. The last month that's far enough back, and the ones before. */
function returned(all) {
  const known = all.filter((x) => x.n), last = all.at(-1)?.n ? all.at(-1) : null, share = (x) => Math.round((x.back / x.n) * 100);
  if (!known.length) return h('p', { class: 'muted' }, 'Once 5 people have climbed here in a month, you’ll see how many came again within 30 days.');
  return [last ? h('p', { class: 'figure' }, `${share(last)}%`) : null,
    h('p', { class: 'muted' }, last ? `${last.back} of the ${last.n} people who climbed here in ${MONTH(last.month)} came again within 30 days.` : 'Fewer than 5 people climbed here in the last month we can count.'),
    known.length > 1 ? bars(all.slice(all.indexOf(known[0])).map((x) => ({ t: MONTH(x.month, 'short'), full: MONTH(x.month), n: x.n ? share(x) : 0, tip: x.n ? `${MONTH(x.month)} · ${share(x)}% · ${x.back} of ${x.n}` : `${MONTH(x.month)} · fewer than 5 climbers` })), { color: 'var(--bar)', label: 'Came back within a month', tall: 120, max: 100, unit: '%' }) : null].filter(Boolean);
}

/** Grade by grade: how many climbs you have up beside how many sends. Two measures, so two columns, each to its own scale. */
function spread(n, climbs) {
  const kinds = ['boulder', 'route'].filter((k) => n.up_by_grade.some((x) => x.kind === k) || n.sends?.some((x) => x.kind === k));
  return kinds.map((k) => {
    // Where a colour is a few grades, those by colour: that's how the wall reads. The rest by grade.
    const its = climbs.filter((c) => c.kind === k);
    if (its.some((c) => c.grade_to != null)) {
      const by = new Map();
      its.forEach((c) => { const id = c.grade_to == null || noGrade(c) ? gradeOf(c) : `${c.color} ${gradeOf(c)}`, r = by.get(id) ?? { c, up: 0, sent: null }; by.set(id, { c, up: r.up + 1, sent: c.sent == null ? r.sent : (r.sent ?? 0) + c.sent }); });
      const rows = [...by.values()].sort((a, b) => byGrade(a.c, b.c) || (a.c.grade_to ?? a.c.grade) - (b.c.grade_to ?? b.c.grade)), a = Math.max(1, ...rows.map((r) => r.up)), b = Math.max(1, ...rows.map((r) => r.sent ?? 0));
      return h('table', { class: 'spread colour' }, h('caption', {}, k === 'route' ? 'Routes' : 'Boulders'), h('thead', {}, h('tr', {}, h('th', {}, 'Grade'), h('th', {}, 'Up now'), h('th', {}, 'Sent, since it went up'))),
        h('tbody', {}, rows.map((r) => h('tr', {}, h('th', {}, h('span', { class: 'key' }, r.c.grade_to == null || noGrade(r.c) ? null : dot(r.c.color), gradeOf(r.c))), bar(r.up, a, 'var(--bar2)'), n.enough && r.sent != null ? bar(r.sent, b, 'var(--bar)') : h('td', {}, '–')))));
    }
    const up = new Map(n.up_by_grade.filter((x) => x.kind === k).map((x) => [x.grade, x.n])), sent = new Map((n.sends ?? []).filter((x) => x.kind === k).map((x) => [x.grade, x.n]));
    const all = [...up.keys(), ...sent.keys()], from = Math.min(...all), to = Math.max(...all), a = Math.max(1, ...up.values()), b = Math.max(1, ...sent.values());
    const rows = new Map();   // two numbers that read the same are one grade
    for (let g = from; g <= to; g++) { const t = grade(k, g), r = rows.get(t) ?? { up: 0, sent: null }; rows.set(t, { up: r.up + (up.get(g) ?? 0), sent: sent.has(g) ? (r.sent ?? 0) + sent.get(g) : r.sent }); }
    return h('table', { class: 'spread' }, h('caption', {}, k === 'route' ? 'Routes' : 'Boulders'), h('thead', {}, h('tr', {}, h('th', {}, 'Grade'), h('th', {}, 'Up now'), h('th', {}, `Sends, ${n.days} days`))),
      h('tbody', {}, [...rows].map(([g, r]) => h('tr', {}, h('th', {}, g), bar(r.up, a, 'var(--bar2)'), r.sent != null ? bar(r.sent, b, 'var(--bar)') : h('td', { class: 'muted' }, '–')))));
  }).concat(h('small', {}, 'A grade’s sends show once 5 people have sent it.'));
}
const bar = (n, most, color) => h('td', {}, h('div', { class: 'hbar' }, h('i', { style: { width: `calc((100% - 56px) * ${n / most})`, background: color } }), h('span', {}, String(n))));
