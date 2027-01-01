import { me, rpc } from './api.js';
import { button, empty, field, h, icon, oops } from './ui.js';

const ASKED = 'climbpals-gym-asked';
/** For someone who doesn't run a gym here yet: find it, ask for it, and wait for us to check. */
export async function claim() {
  const box = h('div', { class: 'page narrow' });
  const wait = (g) => box.replaceChildren(h('h1', { class: 'wide-type' }, 'We’re checking'), h('p', { class: 'lead' }, `You asked to run ${g.name}. We make sure each request comes from the gym, then you get a notification in the app and this page opens.`), h('button', { type: 'button', class: 'link', onclick: find }, 'Ask for another gym'));
  const ask = (g) => {
    const job = h('input', { placeholder: 'Manager, owner, head setter…', maxlength: 60 }), mail = h('input', { type: 'email', value: me()?.email ?? '' }), note = h('textarea', { rows: 3, maxlength: 300 });
    box.replaceChildren(h('button', { type: 'button', class: 'back', onclick: find }, 'Find another gym'), h('h1', { class: 'wide-type' }, g.name), h('p', { class: 'lead' }, 'Tell us who you are. We check that each request comes from the gym.'),
      h('section', { class: 'card' }, field('Your job there', job), field('Your work email', mail), field('Anything else', note, 'You can leave this out.'), h('div', { class: 'row end' }, button('Ask to run this gym', async () => {
        await rpc('claim_gym', { p_gym: g.id, p_job: job.value, p_email: mail.value, p_note: note.value });
        localStorage.setItem(ASKED, g.id); wait(g);
      }, { kind: 'primary', wait: 'Sending…' }))));
    job.focus();
  };
  function find() {
    const list = h('ul', { class: 'found' });
    let t, turn = 0;
    const q = h('input', { type: 'search', placeholder: 'Your gym’s name', 'aria-label': 'Your gym’s name', oninput: () => { clearTimeout(t); t = setTimeout(async () => {
      const mine = ++turn, s = q.value.trim();
      if (s.length < 3) return list.replaceChildren();
      try {
        const got = await rpc('search_gyms', { p_q: s, p_country: null, p_city: null });
        if (mine !== turn) return;
        list.replaceChildren(...(got.length ? got.slice(0, 8).map((g) => h('li', {}, h('button', { type: 'button', onclick: () => ask(g) }, h('span', {}, h('b', {}, g.name), h('small', {}, [g.city, g.country].filter(Boolean).join(', '))), icon('next')))) : [h('li', { class: 'muted' }, 'No gym by that name yet. Add it at climbpals.com/gyms, then come back.')]));
      } catch (e) { oops(e); }
    }, 250); } });
    box.replaceChildren(h('h1', { class: 'wide-type' }, 'Which gym is yours?'), h('p', { class: 'lead' }, 'Find it, tell us who you are, and run its page, climbs and events from here.'), q, list);
    q.focus();
  }
  const asked = localStorage.getItem(ASKED), g = asked ? await rpc('gym_page', { p_gym: asked }).catch(() => null) : null;
  if (g?.claim === 'open' || g?.claim === 'pending') wait(g); else find();
  return box;
}
