import { rpc } from './api.js';
import { button, card, chips, field, h, scales, toast } from './ui.js';
import { photoPick } from './posts.js';

/** What climbers see when they open the gym in the app. */
export async function page({ gym, again }) {
  const p = gym.page ?? {};
  const photo = photoPick(gym, p.photo_key, 'cover', 'Add a photo of your gym'), logo = photoPick(gym, p.logo_key, 'logo', 'Add your logo');
  const bio = h('textarea', { rows: 3, maxlength: 500, value: p.bio ?? '' }), hours = h('textarea', { rows: 3, maxlength: 300, value: p.hours ?? '', placeholder: 'Mon to Fri 7 AM to 11 PM' });
  const ig = h('input', { value: p.instagram ?? '', placeholder: 'yourgym', autocapitalize: 'none', spellcheck: 'false' }), web = h('input', { value: gym.website ?? '', placeholder: 'yourgym.com', inputmode: 'url', autocapitalize: 'none' });
  return h('div', { class: 'page narrow' }, h('div', { class: 'head' }, h('h1', { class: 'wide-type' }, 'Your page')),
    card(null, null, photo.el, h('div', { class: 'row top' }, logo.el, h('div', { class: 'grow' }, field('About', bio))), field('Opening hours', hours), h('div', { class: 'row' }, field('Instagram', ig), field('Website', web)),
      h('div', { class: 'row end' }, button('Save', async () => {
        await rpc('save_gym_page', { p_gym: gym.id, p_bio: bio.value, p_hours: hours.value, p_instagram: ig.value, p_website: web.value, p_photo_key: photo.key, p_logo_key: logo.key });
        toast('Saved. It’s on your page in the app now.'); await again();
      }, { kind: 'primary' }))),
    card('How grades read here', null, chips('How grades read here', [[false, 'V4 and 5.11a'], [true, '6B and 6c']], scales.european, (v) => { scales.european = v; localStorage.setItem('climbpals-gym-grades', v ? 'european' : 'american'); }), h('p', { class: 'muted' }, 'Only on this computer. In the app, each climber sees the scale they chose.')));
}
