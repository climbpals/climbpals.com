import { rpc } from './api.js';
import { ago, button, cap, card, chips, climbName, confirm, count, dialog, dot, empty, field, gradeOf, h, head, icon, menu, noGrade, spots, toast } from './ui.js';
import { climbPic } from './pics.js';
import { gradePick, holdsPick, mark, typePick } from './sets.js';

const FEELS = [['soft', 'Soft'], ['right', 'Right'], ['hard', 'Hard']];
/** Every climb that's up, wall by wall, with what climbers say about it. */
export async function climbs({ gym, again }) {
  const wallOf = new Map(gym.walls.map((w) => [w.id, w])), over = new Map(gym.walls.flatMap((w) => w.climbs).map((c) => [c.id, c])), list = ((await rpc('gym_climb_numbers', { p_gym: gym.id })) ?? []).map((c) => ({ ...c, onto: over.get(c.id)?.onto, onto_id: over.get(c.id)?.onto_id, spot: over.get(c.id)?.spot, holds: over.get(c.id)?.holds, pic: climbPic(wallOf.get(c.wall_id) ?? {}, over.get(c.id)?.holds, 'climbpic tiny') })), see = { q: '', wall: '', kind: '', by: 'wall' };
  const row = (c) => h('tr', { tabindex: 0, onclick: () => one(c), onkeydown: (e) => { if (e.key === 'Enter') one(c); } }, h('td', { class: 'pic' }, c.pic ?? dot(c.color)), h('td', { class: 'g' }, h('span', { class: 'key' }, mark(c), gradeOf(c))), h('td', {}, h('b', {}, climbName(c)), c.style || c.setter || c.onto ? h('small', {}, [c.onto && `Goes onto ${c.onto}.`, c.style && cap(c.style), c.setter && `by ${c.setter}`].filter(Boolean).join(' ')) : null),
    see.by === 'wall' ? null : h('td', { class: 'nowrap' }, c.wall), h('td', { class: 'num' }, c.climbers ?? ''), h('td', { class: 'num' }, c.sent ?? ''), h('td', { class: 'num' }, c.votes ? Number(c.stars).toFixed(1) : ''),
    h('td', {}, feel(c)), h('td', { class: 'num' }, c.notes.length || ''));
  function one(c) {
    const v = { grade: c.grade, grade_to: c.grade_to, color: c.color, tag: c.tag, style: c.style };
    const name = h('input', { value: c.name ?? '', maxlength: 40 }), setter = h('input', { value: c.setter ?? '', maxlength: 40 }), wall = h('select', {}, gym.walls.map((w) => h('option', { value: w.id, selected: w.id === c.wall_id }, w.name)));
    const onto = h('select', {}), fillOnto = () => { const was = onto.options.length ? onto.value : c.onto_id ?? ''; onto.replaceChildren(h('option', { value: '' }, 'Stays on this wall'), ...gym.walls.filter((w) => w.id !== wall.value).map((w) => h('option', { value: w.id, selected: w.id === was }, w.name))); };
    wall.addEventListener('change', fillOnto); fillOnto();
    dialog(`${gradeOf(c)} · ${climbName(c)}`, (close) => [
      climbPic(wallOf.get(c.wall_id) ?? {}, c.holds, 'climbpic big'),
      h('div', { class: 'stats small' }, [['Climbed it', c.climbers], ['Sent it', c.sent], ['Stars', c.votes ? `${Number(c.stars).toFixed(1)}` : '–']].map(([l, n]) => h('div', { class: 'stat' }, h('span', {}, l), h('strong', {}, String(n ?? '–'))))), c.climbers == null ? h('p', { class: 'muted' }, 'Numbers show once 5 people have climbed it.') : null,
      c.soft + c.right + c.hard ? h('p', { class: 'muted' }, `Feels: ${FEELS.map(([k, l]) => `${l.toLowerCase()} ${c[k]}`).join(', ')}`) : null,
      c.notes.length ? h('ul', { class: 'notes' }, c.notes.slice(0, 20).map((t) => { const li = h('li', { class: 'row mid' }, h('span', { class: 'grow' }, t), gym.role === 'setter' ? null : button('Remove', async () => { await rpc('remove_gym_note', { p_route: c.id, p_note: t }); c.notes = c.notes.filter((x) => x !== t); li.remove(); }, { kind: 'small' })); return li; })) : null,
      h('div', { class: 'field' }, h('span', { class: 'label' }, 'Grade'), gradePick(gym, c.kind, v)), h('div', { class: 'row' }, field('Holds', holdsPick(v)), field('Type', typePick(c.style, (t) => { v.style = t; }))), h('div', { class: 'row' }, field('Starts on', wall), gym.walls.length > 1 ? field('Goes onto', onto) : null),
      h('div', { class: 'row' }, field('Name', name), field('Setter', setter)),
      h('div', { class: 'row end' }, button('Take down', async () => { await rpc('take_down_gym_climbs', { p_gym: gym.id, p_ids: [c.id] }); close(); toast('Taken down. It stays in people’s logs.'); await again(); }, { kind: 'danger left', wait: 'Taking down…' }), h('a', { class: 'btn', href: `#/set?wall=${c.wall_id}&down=${c.id}`, onclick: close }, 'Replace it'),
        button('Save', async () => { await rpc('save_gym_climb', { p_id: c.id, p_grade: v.grade, p_grade_to: v.grade_to, p_color: v.color, p_style: v.style, p_name: name.value, p_setter: setter.value, p_wall: wall.value, p_onto: onto.value || null, p_tag: v.tag }); close(); toast('Saved'); await again(); }, { kind: 'primary' }))], { wide: true });
  }
  const rename = (w) => dialog('Rename the wall', (close) => { const n = h('input', { value: w.name, maxlength: 40 }); return [field('Name', n), h('div', { class: 'row end' }, button('Save', async () => { await rpc('save_gym_wall', { p_gym: gym.id, p_id: w.id, p_name: n.value }); close(); await again(); }, { kind: 'primary' }))]; });
  const group = (w, its) => h('tr', { class: 'group' }, h('td', { colspan: 8 }, h('div', { class: 'row mid' }, h('div', { class: 'grow' }, h('b', {}, w.name), h('small', { style: { display: 'inline' } }, `${count(its.length, 'climb')}${w.reset_on ? `, reset ${ago(w.reset_on).replace(/^(Today|Yesterday)/, (x) => x.toLowerCase())}` : ''}`)), h('a', { class: 'link in', href: `#/set?wall=${w.id}&some=1`, 'aria-label': `Change climbs on ${w.name}` }, 'Change'),
    menu(`More about ${w.name}`, [['Rename', () => rename(w)], its.length ? ['Take every climb down', () => confirm(`Reset ${w.name}?`, `${count(its.length, 'climb')} come down. They stay in people’s logs.`, 'Take them down', async () => { await rpc('reset_gym_wall', { p_wall: w.id }); toast(`${w.name} is empty`); await again(); }), true] : null,
      ['Delete the wall', () => confirm(`Delete ${w.name}?`, 'This only works while no one has logged a climb on it.', 'Delete', async () => { await rpc('delete_gym_wall', { p_wall: w.id }); await again(); }), true]]))));
  // By wall, as the gym is set. Or one long list, by any column.
  const NUM = { grade: (c) => (noGrade(c) ? 99 : c.grade), climbers: (c) => c.climbers ?? -1, sent: (c) => c.sent ?? -1, stars: (c) => (c.votes ? c.stars : -1), notes: (c) => c.notes.length };
  const body = h('div', {}), total = h('span', { class: 'muted' });
  function draw() {
    const q = see.q.toLowerCase(), its = list.filter((c) => (!see.kind || c.kind === see.kind) && (!see.wall || c.wall_id === see.wall) && (!q || [climbName(c), c.setter, c.wall, c.color, gradeOf(c), c.style].some((t) => (t ?? '').toLowerCase().includes(q))));
    total.textContent = count(its.length, 'climb');
    const col = (t, k, cls) => h('th', { class: cls, 'aria-sort': see.by === k ? (k === 'grade' ? 'ascending' : 'descending') : null }, h('button', { type: 'button', 'aria-pressed': String(see.by === k), title: see.by === k ? 'Back to wall by wall' : `Sort by ${t.toLowerCase()}`, onclick: () => { see.by = see.by === k ? 'wall' : k; draw(); } }, t, see.by === k ? icon('down', 12) : null));
    const filtered = q || see.kind, flat = see.by !== 'wall';
    const rows = flat ? [...its].sort((a, b) => (see.by === 'grade' ? 1 : -1) * (NUM[see.by](a) - NUM[see.by](b))).map(row)
      : gym.walls.filter((w) => !see.wall || w.id === see.wall).map((w) => [w, its.filter((c) => c.wall_id === w.id).sort((a, b) => noGrade(a) - noGrade(b))]).filter(([, l]) => l.length || !filtered).flatMap(([w, l]) => [group(w, l), ...l.map(row)]);
    body.replaceChildren(rows.length ? h('div', { class: 'card flush' }, h('div', { class: 'scroll' }, h('table', { class: 'list tap' }, h('thead', {}, h('tr', {}, h('th', { class: 'pic' }), col('Grade', 'grade'), h('th', {}, 'Climb'), flat ? h('th', {}, 'Wall') : null, col('Climbed', 'climbers', 'num'), col('Sent', 'sent', 'num'), col('Rating', 'stars', 'num'), h('th', {}, 'Feels'), col('Notes', 'notes', 'num'))), h('tbody', {}, rows)))) : empty('No climbs like that', 'Try another word, or show every wall.'));
  }
  const tools = h('div', { class: 'tools' }, h('input', { type: 'search', value: see.q, placeholder: 'Grade, colour, setter', 'aria-label': 'Find a climb', oninput: (e) => { see.q = e.target.value.trim(); draw(); } }),
    h('select', { 'aria-label': 'Wall', onchange: (e) => { see.wall = e.target.value; draw(); } }, h('option', { value: '' }, 'Every wall'), gym.walls.map((w) => h('option', { value: w.id, selected: w.id === see.wall }, w.name))),
    new Set(list.map((c) => c.kind)).size > 1 ? chips('Kind', [['', 'All'], ['boulder', 'Boulders'], ['route', 'Routes']], see.kind, (k) => { see.kind = k; draw(); }) : null, total);
  if (gym.walls.length) draw();
  return h('div', { class: 'page' }, head('Climbs', h('a', { class: 'btn primary', href: '#/set' }, 'New set')),
    gym.walls.length ? [tools, body, h('p', { class: 'muted' }, 'A climb’s numbers show once 5 people have climbed it, its rating once 3 people have voted.')] : card(null, null, empty('No walls yet', 'Put your first set up. Climbers pick your climbs from the list, with the grade and type filled in, and rate them.', h('a', { class: 'btn primary', href: '#/set' }, 'Put a set up'))));
}
/** What most people said, in a word. The counts are on hover. */
function feel(c) {
  if (!(c.soft + c.right + c.hard)) return '';
  return h('span', { title: FEELS.map(([k, l]) => `${l} ${c[k]}`).join(', ') }, FEELS.reduce((a, b) => (c[b[0]] > c[a[0]] ? b : a))[1]);
}
