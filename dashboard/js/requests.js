// Only for us (is_founder): the calendar of calls with gyms, and what waits for an answer.
import { rpc } from './api.js';
import { box, button, card, chips, confirm, count, dialog, empty, field, h, head, icon, oops, table, toast } from './ui.js';

// Our own time zone, saved with our hours. Every time on these pages is in it, whatever the computer says.
let HOME = 'America/Toronto';
const gmt = (z, d = new Date()) => { const p = new Intl.DateTimeFormat('en-US', { timeZone: z, timeZoneName: 'shortOffset' }).formatToParts(d).find((x) => x.type === 'timeZoneName').value; return p === 'GMT' || p === 'UTC' ? 'GMT+0' : p; };
const place = (z) => z.split('/').pop().replace(/_/g, ' ');
const named = (d) => `${place(HOME)} time (${gmt(HOME, d)})`;
const mine = (iso) => new Date(iso).toLocaleString('en-US', { timeZone: HOME, weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
const WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/** What we can do with a gym that applied: its card, with the buttons. Used by To answer and by the calendar. */
function calls(hours, again) {
  HOME = hours.tz;
  const yes = (c) => dialog(c.status === 'confirmed' ? `Move ${c.gym}` : `Confirm ${c.gym}`, (close) => {
    const link = h('input', { type: 'url', value: '', placeholder: 'https://meet.google.com/…' }), at = h('input', { type: 'datetime-local', value: c.at ? local(c.at) : '' });
    return [h('p', { class: 'muted' }, `${c.name} gets a new calendar invitation${c.how === 'visit' ? '' : ' with the link'}.`), field(`In ${named(c.at ? new Date(c.at) : undefined)}`, at, c.their_time ? `For them: ${c.their_time}` : 'They picked none. Agree on one first.'),
      c.how === 'visit' ? null : field('Another link, only for this call', link, hours.link ? `Leave it empty for ${hours.link.replace('https://', '')}` : 'Save yours once under Your hours, and every call has it.'),
      h('div', { class: 'row end' }, button(c.status === 'confirmed' ? 'Move it' : 'Confirm', async () => { await rpc('answer_gym_call', { p_id: c.id, p_ok: true, p_link: c.how === 'visit' ? null : link.value, p_at: at.value ? utc(at.value) : null }); close(); toast(`${c.name} has the invitation.`); await again(); }, { kind: 'primary', wait: 'Sending…' }))];
  });
  const give = (c) => (c.gym_id ? confirm(`Give ${c.gym} its page?`, `It opens for ${c.email}, and for nobody else. Only do this once you’re sure they work there.`, 'Give them the page', () => open(c, null), 'primary') : dialog(`Which gym is ${c.gym}?`, (close) => {
    const list = h('ul', { class: 'found' }); let t;
    return [h('p', { class: 'muted' }, 'They typed it in, so it isn’t linked to a gym in the app yet. If it’s missing there, add it first.'), h('input', { type: 'search', value: '', placeholder: c.gym, 'aria-label': 'Find the gym', oninput: (e) => { clearTimeout(t); const q = e.target.value.trim(); t = setTimeout(async () => {
      if (q.length < 3) return list.replaceChildren();
      try { list.replaceChildren(...(await rpc('search_gyms', { p_q: q, p_country: null, p_city: null })).slice(0, 6).map((g) => h('li', {}, button(`${g.name}, ${g.city ?? g.country}`, async () => { await open(c, g.id); close(); }, { wait: 'Opening…' })))); } catch (x) { oops(x); }
    }, 250); } }), list];
  }));
  async function open(c, gym) { const how = await rpc('give_gym', { p_id: c.id, p_gym: gym }); toast(how === 'open' ? `${c.gym} is open for ${c.email}` : `Ready. It opens when ${c.email} signs in the first time.`); await again(); }
  const one = (c) => h('section', { class: 'card' }, h('header', {}, h('h2', {}, c.gym), h('span', { class: 'muted' }, c.granted_at ? 'Has its page' : c.status === 'confirmed' ? (Date.parse(c.at) < Date.now() ? 'You talked' : 'Booked') : c.at ? 'Wants a visit' : 'No time yet')),
    h('div', { class: 'stats small' }, [[c.at ? `When, ${place(HOME)} time` : 'When', c.at ? mine(c.at) : 'No time yet'], ['How', c.how === 'visit' ? 'At their gym' : 'Video call'], ['Climbers asking', String(c.asks)]].map(([l, n]) => h('div', { class: 'stat' }, h('span', {}, l), h('strong', { style: { fontSize: '16px' } }, n)))),
    h('p', {}, h('b', {}, `${c.name}, ${c.job}`), h('br'), h('a', { class: 'link in', href: `mailto:${c.email}` }, c.email), h('br'), h('span', { class: 'muted' }, [c.city, c.country].filter(Boolean).join(', ')), c.website && /^https?:/.test(c.website) ? [' · ', h('a', { class: 'link in', href: c.website, target: '_blank', rel: 'noopener noreferrer' }, 'Their website')] : null),
    c.their_time ? h('p', { class: 'muted' }, `For them: ${c.their_time}`) : null, c.note ? h('p', {}, `“${c.note}”`) : null,
    c.granted_at ? null : h('div', { class: 'row end' }, c.how === 'video' && c.at && (c.link ?? hours.link) ? h('a', { class: `btn${Date.parse(c.at) + c.minutes * 6e4 > Date.now() ? ' primary' : ''}`, href: c.link ?? hours.link, target: '_blank', rel: 'noopener noreferrer' }, 'Join') : null, button(c.status === 'confirmed' ? 'Cancel' : 'Decline', () => confirm(c.status === 'confirmed' ? `Cancel the call with ${c.gym}?` : `Decline ${c.gym}?`, `${c.name} gets an email${c.status === 'confirmed' ? ', and it goes from their calendar' : ''}. The time is free again.`, c.status === 'confirmed' ? 'Cancel the call' : 'Decline', async () => { await rpc('answer_gym_call', { p_id: c.id, p_ok: false }); await again(); }), { kind: 'danger left' }),
      button(c.status === 'confirmed' ? 'Move it' : c.at ? 'Confirm the visit' : 'Set a time', () => yes(c), { kind: c.status === 'confirmed' ? '' : 'primary' }), button('Give them the page', () => give(c), { kind: c.status === 'confirmed' && Date.parse(c.at) + c.minutes * 6e4 < Date.now() ? 'primary' : '' })));
  return one;
}

const waits = (c) => !c.granted_at && (c.status === 'new' || (c.at && Date.parse(c.at) < Date.now()));
/** What waits for a yes or a no: gyms without a time, visits, calls that are over, and people who asked in the app. */
export async function requests(again) {
  const r = await rpc('gym_requests_to_answer'), one = calls(r.hours, again), todo = r.calls.filter(waits), next = r.calls.filter((c) => !c.granted_at && !waits(c)).length;
  return h('div', { class: 'page' }, head('To answer'),
    todo.length ? todo.map(one) : card(null, null, empty('Nothing to answer', next ? `${count(next, 'call')} booked. They’re in your calendar.` : 'When a gym books a call, it’s in your calendar at once. What needs a yes from you shows up here.')),
    r.claims.length ? box('Asked in the app, without a call', null, table([['Gym'], ['Who'], ['']], r.claims.map((c) => h('tr', {}, h('td', {}, h('b', {}, c.gym), h('small', {}, c.city ?? '')), h('td', {}, c.job, h('small', {}, c.email)), h('td', { class: 'num' }, h('div', { class: 'row end' },
      button('No', async () => { await rpc('answer_gym_claim', { p_id: c.id, p_ok: false }); await again(); }, { kind: 'small' }), button('Yes', async () => { await rpc('answer_gym_claim', { p_id: c.id, p_ok: true }); await again(); }, { kind: 'small primary' }))))))) : null);
}

/** The week: when you take calls, and who's booked. Tap a day's name to block it. */
let week = null;
export async function calendar(again) {
  const r = await rpc('gym_requests_to_answer'), hours = r.hours, one = calls(hours, async () => { document.querySelector('dialog[open]')?.close(); await again(); });
  const box = h('div', {}), name = h('b', { class: 'grow' }), TZ = HOME, key = (d) => d.toLocaleDateString('en-CA', { timeZone: TZ }), mins = (d) => { const [a, b] = d.toLocaleTimeString('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit' }).split(':'); return a * 60 + Number(b); };
  const of = (t) => { const [a, b] = t.split(':'); return a * 60 + Number(b); }, today = key(new Date()), booked = r.calls.filter((c) => c.status === 'confirmed' && c.at && Date.parse(c.at) > Date.now());
  const save = async (to) => { await rpc('save_gym_call_hours', { p: { hours: hours.hours, minutes: hours.minutes, link: hours.link, open: hours.open, off: hours.off ?? [], ...to } }); await again(); };
  const block = (d, off) => dialog(new Date(`${d}T12:00:00`).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }), (close) => [h('p', { class: 'muted' }, off ? 'You take no calls this day.' : 'Nobody can book a call on this day. Calls that are booked already stay.'),
    h('div', { class: 'row end' }, button(off ? 'Take calls again' : 'Block this day', async () => { await save({ off: off ? hours.off.filter((x) => x !== d) : [...(hours.off ?? []), d] }); close(); }, { kind: 'primary' }))]);
  function draw() {
    const now = new Date(`${today}T12:00:00`), mon = new Date(now); mon.setDate(now.getDate() - ((now.getDay() + 6) % 7) + week * 7);
    const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(mon); d.setDate(mon.getDate() + i); return d; }), ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const its = r.calls.filter((c) => c.at && days.some((d) => ymd(d) === key(new Date(c.at))));
    const all = [...hours.hours.flatMap(([, a, b]) => [of(a), of(b)]), ...its.flatMap((c) => [mins(new Date(c.at)), mins(new Date(c.at)) + c.minutes])], lo = Math.floor(Math.min(9 * 60, ...all) / 60), hi = Math.ceil(Math.max(17 * 60, ...all) / 60), H = 64, y = (m) => `${(m - lo * 60) / 60 * H}px`;
    name.textContent = `${days[0].toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} to ${days[6].toLocaleDateString('en-US', { month: days[6].getMonth() === days[0].getMonth() ? undefined : 'short', day: 'numeric' })}`;
    box.replaceChildren(h('div', { class: 'week', style: { '--h': `${H}px`, '--n': hi - lo } }, h('div', { class: 'hrs', 'aria-hidden': 'true' }, Array.from({ length: hi - lo }, (_, i) => h('small', { style: { top: `${i * H}px` } }, new Date(2026, 0, 1, lo + i).toLocaleTimeString('en-US', { hour: 'numeric' })))),
      days.map((d, i) => { const k = ymd(d), off = (hours.off ?? []).includes(k), mine = its.filter((c) => key(new Date(c.at)) === k);
        return h('section', { class: `day${k === today ? ' now' : ''}${off ? ' off' : ''}${mine.length ? '' : ' free'}` }, h('button', { type: 'button', class: 'name', onclick: () => block(k, off), 'aria-label': `${WEEK[i]} ${d.getDate()}${off ? ', blocked' : ''}. ${off ? 'Take calls again' : 'Block this day'}` }, h('small', {}, WEEK[i].slice(0, 3)), h('b', {}, String(d.getDate())), off ? h('small', {}, 'Blocked') : null),
          h('div', { class: 'slots' }, off || !hours.open ? null : hours.hours.filter(([w]) => w === i + 1).map(([, a, b]) => h('i', { style: { top: y(of(a)), height: y(of(b) - of(a) + lo * 60) } })),
            mine.map((c) => { const m = mins(new Date(c.at)); return h('button', { type: 'button', class: `call${c.status === 'new' ? ' asks' : ''}${Date.parse(c.at) + c.minutes * 6e4 < Date.now() ? ' past' : ''}`, style: { top: y(m), '--mins': c.minutes }, onclick: () => dialog(c.gym, () => [one(c)], { wide: true }) },
              h('b', {}, c.gym), h('small', {}, `${new Date(c.at).toLocaleTimeString('en-US', { timeZone: TZ, hour: 'numeric', minute: '2-digit' })}${c.how === 'visit' ? ', at their gym' : ''}`)); }))); })));
  }
  // Nothing left this week: it opens on the next one.
  if (week === null) { const d = new Date(`${today}T00:00:00`), left = new Date(d); left.setDate(d.getDate() + 7 - ((d.getDay() + 6) % 7)); week = d.getDay() % 6 === 0 || d.getDay() === 5 ? (r.calls.some((c) => c.at && Date.parse(c.at) > Date.now() && new Date(c.at) < left) ? 0 : 1) : 0; }
  const go = (n) => { week = n; draw(); };
  draw();
  return h('div', { class: 'page' }, head('Calendar', button('Your hours', () => edit(hours, again))),
    hours.link ? null : h('div', { class: 'card note' }, h('div', { class: 'row mid' }, h('p', { class: 'grow' }, h('b', {}, 'Add your call link.'), ' Make one Google Meet link and save it here. It goes into every invitation by itself.'), button('Add it', () => edit(hours, again), { kind: 'primary' }))),
    hours.open ? null : h('p', { class: 'muted' }, 'You’re not taking calls now. Gyms can still apply, without a time.'),
    h('div', { class: 'row mid' }, name, h('span', { class: 'muted' }, `${count(booked.length, 'call')} booked`), h('button', { type: 'button', class: 'icon', 'aria-label': 'The week before', onclick: () => go(week - 1) }, back()), h('button', { type: 'button', class: 'btn small', onclick: () => go(0) }, 'This week'), h('button', { type: 'button', class: 'icon', 'aria-label': 'The week after', onclick: () => go(week + 1) }, icon('next', 18))), box,
    h('small', {}, `All times are ${named()}. Grey is when gyms can book. Tap a day to block it.`));
}
const back = () => { const i = icon('next', 18); i.style.transform = 'scaleX(-1)'; return i; };
/** A moment as our clock shows it, for a date field, and back again. */
const local = (iso) => new Date(iso).toLocaleString('sv-SE', { timeZone: HOME }).replace(' ', 'T').slice(0, 16);
function utc(clock) { const want = Date.parse(`${clock}Z`); let t = want; for (let i = 0; i < 2; i += 1) t += want - Date.parse(`${local(new Date(t).toISOString())}Z`); return new Date(t).toISOString(); }

/** When we take calls. */
function edit(now, again) {
  const list = now.hours.map(([d, a, b]) => [d, a.slice(0, 5), b.slice(0, 5)]);
  let open = now.open;
  dialog('Your hours', (close) => {
    const rows = h('div', { class: 'stackup' }), link = h('input', { type: 'url', value: now.link ?? '', placeholder: 'https://meet.google.com/…' }), zone = h('select', {}, [...new Set([now.tz, ...(Intl.supportedValuesOf?.('timeZone') ?? [])])].sort((a, b) => place(a).localeCompare(place(b))).map((z) => h('option', { value: z, selected: z === now.tz }, `${place(z)}, ${gmt(z)}`))), mins = h('select', {}, [15, 20, 30, 45, 60].map((m) => h('option', { value: m, selected: m === now.minutes }, `${m} minutes`)));
    const draw = () => rows.replaceChildren(...list.map((x, i) => h('div', { class: `row times${i ? ' again' : ''}` }, field('Day', h('select', { onchange: (e) => { x[0] = Number(e.target.value); } }, WEEK.map((w, k) => h('option', { value: k + 1, selected: k + 1 === x[0] }, w)))), field('From', h('input', { type: 'time', value: x[1], onchange: (e) => { x[1] = e.target.value; } })), field('To', h('input', { type: 'time', value: x[2], onchange: (e) => { x[2] = e.target.value; } })),
      button('Remove', () => { list.splice(i, 1); draw(); }))), h('div', {}, button('Add a time', () => { list.push([list.at(-1)?.[0] ?? 1, '10:00', '12:00']); draw(); })));
    draw();
    return [h('p', { class: 'muted' }, 'Gyms see these hours in their own time zone, from tomorrow to three weeks ahead.'), field('Your time zone', zone, 'Travelling? Change it, and the hours below are in your new time. Booked calls stay where they are.'), chips('Calls', [[true, 'Taking calls'], [false, 'Paused']], open, (v) => { open = v; }), rows, h('div', { class: 'row' }, field('Each call', mins), field('Your call link', link, 'One Google Meet link you use each time. Everyone who’s booked gets it.')),
      h('div', { class: 'row end' }, button('Save', async () => { await rpc('save_gym_call_hours', { p: { off: now.off ?? [], hours: list, minutes: Number(mins.value), link: link.value, open } }); if (zone.value !== now.tz) await rpc('save_gym_call_zone', { p_tz: zone.value }); close(); toast('Saved'); await again(); }, { kind: 'primary' }))];
  }, { wide: true });
}
