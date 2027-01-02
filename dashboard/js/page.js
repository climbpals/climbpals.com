import { me, rpc } from './api.js';
import { button, chips, field, h, head, part, scales, toast } from './ui.js';
import { photoPick } from './posts.js';
import { says } from './plan.js';

/** What climbers see when they open the gym in the app. */
export async function page({ gym, again }) {
  const p = gym.page ?? {};
  const photo = photoPick(gym, p.photo_key, 'cover', 'Add a photo of your gym'), logo = photoPick(gym, p.logo_key, 'logo', 'Add your logo');
  const bio = h('textarea', { rows: 3, maxlength: 500, value: p.bio ?? '' }), hours = h('textarea', { rows: 3, maxlength: 300, value: p.hours ?? '', placeholder: 'Mon to Fri 7 AM to 11 PM' });
  const ig = h('input', { value: p.instagram ?? '', placeholder: 'yourgym', autocapitalize: 'none', spellcheck: 'false' }), web = h('input', { value: gym.website ?? '', placeholder: 'yourgym.com', inputmode: 'url', autocapitalize: 'none' });
  return h('div', { class: 'page mid' }, head('Your page'),
    part('Photos', 'The big photo is at the top of your page. The logo shows next to your name everywhere.', h('div', { class: 'row top' }, logo.el, h('div', { class: 'grow' }, photo.el))),
    part('About', 'What climbers read when they open your gym in the app.', field('About your gym', bio), field('Opening hours', hours)),
    part('Links', null, h('div', { class: 'row' }, field('Instagram', ig), field('Website', web))),
    part('Grades on this computer', 'In the app, each climber sees the scale they chose.', chips('How grades read here', [[false, 'V4 and 5.11a'], [true, '6B and 6c']], scales.european, (v) => { scales.european = v; localStorage.setItem('climbpals-gym-grades', v ? 'european' : 'american'); })),
    gym.plan ? part('Your plan', null, h('p', {}, h('b', {}, says(gym.plan)[0])), h('p', { class: 'muted' }, says(gym.plan)[1])) : null,
    part('Use it on more phones', null, h('p', { class: 'muted' }, `Sign in with ${me()?.email ?? 'the same email'} on any phone or computer, in the app or at climbpals.com/dashboard. The code comes to that email. Everyone works in the same account.`)),
    h('div', { class: 'row end savebar' }, button('Save', async () => {
      await rpc('save_gym_page', { p_gym: gym.id, p_bio: bio.value, p_hours: hours.value, p_instagram: ig.value, p_website: web.value, p_photo_key: photo.key, p_logo_key: logo.key });
      toast('Saved. It’s on your page in the app now.'); await again();
    }, { kind: 'primary' })));
}
