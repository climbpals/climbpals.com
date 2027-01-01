import { me, rpc, signOut } from './api.js';
import { button, field, h } from './ui.js';

/** Signed in, and no gym opens for this email: say why, and where to go. */
export const noGym = () => h('div', { class: 'page narrow' }, h('h1', { class: 'wide-type' }, 'No gym here yet'),
  h('p', { class: 'lead' }, `You’re signed in as ${me()?.email ?? 'this account'}, and it doesn’t run a gym.`),
  h('ul', { class: 'found' },
    h('li', {}, h('a', { class: 'card', href: '/for-gyms/#apply' }, h('b', {}, 'Apply for your gym'), h('small', {}, 'Tell us which gym, and pick a time to talk.'))),
    h('li', {}, h('button', { type: 'button', class: 'card', onclick: signOut }, h('b', {}, 'Sign in with another email'), h('small', {}, 'Your gym opens with the email you applied with.')))));

/** A gym's first sign-in, when it never used the app: a name, and that whoever runs it is an adult. */
export async function setUp(then) {
  const gym = await rpc('my_waiting_gym').catch(() => null);
  const name = h('input', { maxlength: 40, autocomplete: 'organization', value: (gym ?? '').slice(0, 40) }), born = h('input', { type: 'date', max: new Date().toISOString().slice(0, 10), autocomplete: 'bday' }), err = h('p', { class: 'err', role: 'alert' });
  const handle = (n) => name.value.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '').slice(0, n ? 15 : 20).padEnd(3, '0') + (n ? Math.floor(Math.random() * 9e4 + 1e4) : '');
  async function save() {
    err.textContent = '';
    if (name.value.trim().length < 2) { err.textContent = 'Add a name.'; return; }
    if (!born.value) { err.textContent = 'Add your birthday.'; return; }
    for (let n = 0; n < 4; n++) {
      try {
        const r = await rpc('finish_profile_setup', { p_name: name.value, p_username: handle(n), p_birthday: born.value, p_gender: null, p_show_age: false, p_show_gender: false });
        if (r === 'too_young') { err.replaceChildren('ClimbPals is for people 18 and over. Typed it wrong? ', h('a', { class: 'link in', href: '/support/' }, 'Write to us'), ' and we fix it.'); return; }
        return await then();
      } catch (e) { if (!/duplicate|unique|username/.test(e.message) || n === 3) { err.textContent = e.says ?? 'That didn’t work. Try again.'; return; } }
    }
  }
  return h('div', { class: 'page narrow' }, h('h1', { class: 'wide-type' }, 'One thing first'), h('p', { class: 'lead' }, 'This email is new here. Two answers, and your gym opens.'),
    h('section', { class: 'card' }, field('Name climbers see', name, 'Your gym’s name is best.'), field('Your birthday', born, 'Whoever signs in has to be 18 or older. Nobody sees it.'), err,
      h('p', { class: 'muted' }, 'By going on you agree to the ', h('a', { class: 'link in', href: '/terms/' }, 'Terms'), ' and the ', h('a', { class: 'link in', href: '/privacy/' }, 'Privacy Policy'), '.'),
      h('div', { class: 'row end' }, button('Open my gym', save, { kind: 'primary', wait: 'Opening…' }))));
}
