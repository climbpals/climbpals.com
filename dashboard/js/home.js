import { rpc } from './api.js';
import { ago, bars, card, chips, climbName, count, day, dot, empty, grade, gradeOf, h, icon, people, toast } from './ui.js';

const KINDS = { set: 'New set', offer: 'Offer', news: 'News', event: 'Event' };
let days = 30, turn = 0;

/** How the gym is doing, and the few things to do next. Numbers only. */
export async function home({ gym }) {
  const box = h('div', { class: 'page' });
  const staff = gym.role !== 'setter';
  async function draw() {
    const mine = ++turn;
    const [n, climbs] = await Promise.all([rpc('gym_numbers', { p_gym: gym.id, p_days: days }), rpc('gym_climb_numbers', { p_gym: gym.id })]);
    if (mine !== turn) return;
    const by = (now, was) => (was == null ? null : now === was ? `Same as the ${days} days before` : `${Math.abs(now - was)} ${now > was ? 'more' : 'fewer'} than the ${days} days before`);
    const best = (climbs ?? []).filter((c) => c.votes >= 3).sort((a, b) => b.stars - a.stars || b.votes - a.votes).slice(0, 5);
    const todo = [
      [!!(gym.page?.photo_key && gym.page?.logo_key), 'Add your photo and logo', '#/page'], [!!gym.page?.hours, 'Add your opening hours', '#/page'],
      [gym.climbs_up > 0, 'Put your first set up', '#/set'], [n.members > 0, 'Print the poster people join from', '#/pictures?make=join'],
    ];
    const left = staff ? todo.filter((t) => !t[0]) : [];
    box.replaceChildren(...[
      h('div', { class: 'head' }, h('h1', { class: 'wide-type' }, gym.name), chips('Time', [[7, '7 days'], [30, '30 days'], [90, '90 days']], days, (d) => { days = d; draw().catch((e) => toast(e.says ?? 'That didn’t load. Try again.', true)); })),
      left.length ? h('section', { class: 'card start' }, h('header', {}, h('h2', {}, 'Get your page ready'), h('span', { class: 'muted' }, `${4 - left.length} of 4 done`)),
        h('div', { class: 'meter' }, h('i', { style: { transform: `scaleX(${(4 - left.length) / 4})` } })),
        h('ul', {}, left.map(([, text, to]) => h('li', {}, h('a', { href: to }, text, icon('next', 18)))))) : null,
      h('div', { class: 'stats' },
        stat('Climbers', n.enough ? n.climbers : null, by(n.climbers, n.before?.climbers)), stat('Visits', n.enough ? n.visits : null, by(n.visits, n.before?.visits)),
        stat('Joined your gym', n.members, n.joined ? `+${n.joined} in ${days} days` : `None new in ${days} days`), stat('New climbers', n.enough ? n.first_timers.n : null, n.enough && n.first_timers.n ? `${n.first_timers.back} came again` : null)),
      n.enough ? h('div', { class: 'two wide-left' },
        card('Visits', h('span', { class: 'muted' }, 'Logged in ClimbPals'), bars(n.by_day.map((d) => ({ t: day(d.d), full: day(d.d, { weekday: 'long' }), n: d.n })), { color: 'var(--green)', label: 'Visits by day', every: days === 7 ? 1 : days === 30 ? 7 : 21 })),
        card('Day of the week', null, bars(n.by_weekday.map((d) => ({ t: 'MTWTFSS'[d.w - 1], full: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][d.w - 1], n: d.n })), { color: 'var(--green)', label: 'Visits by day of the week' })))
        : card('Visits', null, empty('Not enough climbing yet', `Once 5 people log a climb here in ${days} days, you’ll see visits, busy days and grades. We hide smaller numbers so no one can be picked out.`)),
      h('div', { class: 'two' },
        card('Came back within a month', null, returned(n.returns ?? [])),
        staff ? card('Bring them back', null, n.away ? [h('p', { class: 'figure' }, people(n.away)), h('p', { class: 'muted' }, 'used to log climbs here, and haven’t in 30 days.'), h('a', { class: 'btn primary', href: '#/posts?new=news&to=away' }, 'Send them something')]
          : h('p', { class: 'muted' }, 'When 5 people or more who used to log climbs here haven’t in 30 days, you can send them something from here.')) : null),
      h('div', { class: 'two' },
        card('Came back after a notification', null, n.told.length ? h('table', { class: 'list' }, h('thead', {}, h('tr', {}, h('th', {}, 'Sent'), h('th', { class: 'num' }, 'People'), h('th', { class: 'num' }, 'Climbed here within a week'))),
          h('tbody', {}, n.told.slice(0, 5).map((t) => h('tr', {}, h('td', {}, h('b', {}, t.title), h('small', {}, `${KINDS[t.kind]} · ${ago(t.at)}`)), h('td', { class: 'num' }, String(t.notified)), h('td', { class: 'num' }, t.came == null ? '–' : String(t.came))))))
          : h('p', { class: 'muted' }, 'Each time you notify people, you’ll see how many of them climbed here in the week after.')),
        card('Best rated', h('a', { class: 'link', href: '#/climbs' }, 'All climbs'), best.length ? h('ol', { class: 'climbs' }, best.map((c) => h('li', {}, dot(c.color), h('b', {}, gradeOf(c)), h('span', {}, climbName(c), h('small', {}, c.wall)), h('span', { class: 'star' }, icon('star', 15), Number(c.stars).toFixed(1), h('small', {}, `(${c.votes})`)))))
          : h('p', { class: 'muted' }, 'Climbs show here once 3 people have rated them.'))),
      card('What’s up, and what gets sent', null, n.climbs_up || n.sends?.length ? spread(n, climbs ?? []) : h('p', { class: 'muted' }, 'Put your first set up to see it by grade.'))].filter(Boolean));
  }
  await draw();
  return box;
}
const stat = (label, n, note) => h('div', { class: 'stat' }, h('span', {}, label), h('strong', {}, n == null ? '–' : n.toLocaleString('en')), h('small', {}, note ?? ''));

const MONTH = (d, how = 'long') => new Date(`${d}T12:00:00`).toLocaleDateString('en-US', { month: how });
/** Of the people who climbed here in a month, how many came again within 30 days. The last month that's far enough back, and the ones before. */
function returned(all) {
  const known = all.filter((x) => x.n), last = all.at(-1)?.n ? all.at(-1) : null, share = (x) => Math.round((x.back / x.n) * 100);
  if (!known.length) return h('p', { class: 'muted' }, 'Once 5 people have climbed here in a month, you’ll see how many came again within 30 days.');
  return [last ? h('p', { class: 'figure' }, `${share(last)}%`) : null,
    h('p', { class: 'muted' }, last ? `${last.back} of the ${last.n} people who climbed here in ${MONTH(last.month)} came again within 30 days.` : 'Fewer than 5 people climbed here in the last month we can count.'),
    known.length > 1 ? bars(all.slice(all.indexOf(known[0])).map((x) => ({ t: MONTH(x.month, 'short'), full: MONTH(x.month), n: x.n ? share(x) : 0, tip: x.n ? `${MONTH(x.month)} · ${share(x)}% · ${x.back} of ${x.n}` : `${MONTH(x.month)} · fewer than 5 climbers` })), { color: 'var(--green)', label: 'Came back within a month', tall: 120, max: 100, unit: '%' }) : null].filter(Boolean);
}

/** Grade by grade: how many climbs you have up beside how many sends. Two measures, so two columns, each to its own scale. */
function spread(n, climbs) {
  const kinds = ['boulder', 'route'].filter((k) => n.up_by_grade.some((x) => x.kind === k) || n.sends?.some((x) => x.kind === k));
  return kinds.map((k) => {
    // Where a colour is a few grades, those by colour: that's how the wall reads. The rest by grade.
    const its = climbs.filter((c) => c.kind === k);
    if (its.some((c) => c.grade_to != null)) {
      const by = new Map();
      its.forEach((c) => { const id = c.grade_to == null ? gradeOf(c) : `${c.color} ${gradeOf(c)}`, r = by.get(id) ?? { c, up: 0, sent: null }; by.set(id, { c, up: r.up + 1, sent: c.sent == null ? r.sent : (r.sent ?? 0) + c.sent }); });
      const rows = [...by.values()].sort((a, b) => a.c.grade - b.c.grade || (a.c.grade_to ?? a.c.grade) - (b.c.grade_to ?? b.c.grade)), a = Math.max(1, ...rows.map((r) => r.up)), b = Math.max(1, ...rows.map((r) => r.sent ?? 0));
      return h('table', { class: 'spread colour' }, h('caption', {}, k === 'route' ? 'Routes' : 'Boulders'), h('thead', {}, h('tr', {}, h('th', {}, 'Grade'), h('th', {}, 'Up now'), h('th', {}, 'Sent, since it went up'))),
        h('tbody', {}, rows.map((r) => h('tr', {}, h('th', {}, h('span', { class: 'key' }, r.c.grade_to == null ? null : dot(r.c.color), gradeOf(r.c))), bar(r.up, a, 'var(--muted)'), n.enough && r.sent != null ? bar(r.sent, b, 'var(--pink)') : h('td', {}, '–')))));
    }
    const up = new Map(n.up_by_grade.filter((x) => x.kind === k).map((x) => [x.grade, x.n])), sent = new Map((n.sends ?? []).filter((x) => x.kind === k).map((x) => [x.grade, x.n]));
    const all = [...up.keys(), ...sent.keys()], from = Math.min(...all), to = Math.max(...all), a = Math.max(1, ...up.values()), b = Math.max(1, ...sent.values());
    const rows = new Map();   // two numbers that read the same are one grade
    for (let g = from; g <= to; g++) { const t = grade(k, g), r = rows.get(t) ?? { up: 0, sent: 0 }; rows.set(t, { up: r.up + (up.get(g) ?? 0), sent: r.sent + (sent.get(g) ?? 0) }); }
    return h('table', { class: 'spread' }, h('caption', {}, k === 'route' ? 'Routes' : 'Boulders'), h('thead', {}, h('tr', {}, h('th', {}, 'Grade'), h('th', {}, 'Up now'), h('th', {}, `Sends, ${n.days} days`))),
      h('tbody', {}, [...rows].map(([g, r]) => h('tr', {}, h('th', {}, g), bar(r.up, a, 'var(--muted)'), n.enough ? bar(r.sent, b, 'var(--pink)') : h('td', {}, '–')))));
  });
}
const bar = (n, most, color) => h('td', {}, h('div', { class: 'hbar' }, h('i', { style: { width: `calc((100% - 56px) * ${n / most})`, background: color } }), h('span', {}, String(n))));
