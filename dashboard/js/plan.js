// A gym's plan: 3 free months from the day we say yes, then ClimbPals Gym by the month. It's paid in the app, so here it only
// says how the gym stands. Seven days after the free or paid time the page is off until the gym subscribes (0110).
import { button, day, field, h, toast, dialog } from './ui.js';
import { rpc } from './api.js';

const long = (iso) => day(iso, { month: 'long' });
const HOW = 'In ClimbPals on your iPhone, open Settings, then Your gym’s plan.';

export function says(p) {
  if (p.paid_until) return ['On', `Paid until ${long(p.paid_until)}. It renews by itself until you cancel.`];
  if (!p.on) return ['Off', `Climbers don’t see your page now. We kept everything, and it’s all back the moment you subscribe. ${HOW}`];
  if (new Date(p.free_until) <= new Date()) return [`On until ${long(p.off_at)}`, `Subscribe before then and nothing changes: US$49.99 a month. ${HOW}`];
  return [`Free until ${long(p.free_until)}`, 'Nothing to pay now. After that it’s US$49.99 a month, and we write to you a week before.'];
}
/** A line over every page, only once there's something to do. */
export const nudge = (p) => (p && p.on && p.can_pay && !p.paid_until ? h('p', { class: 'nudge', role: 'status' }, h('b', {}, `${says(p)[0]}.`), ` ${new Date(p.free_until) > new Date() ? `To stay on ClimbPals, subscribe in the app. ${HOW}` : says(p)[1]}`) : null);
/** The gym's page is off: nothing else opens. */
export const off = (p) => h('div', { class: 'page narrow' }, h('h1', { class: 'wide-type' }, `${p.name} is off`), h('p', { class: 'lead' }, says(p)[1]));

/** Ours, for a founder: give a gym more time. */
export const moreTime = (g, again) => dialog(`Free time for ${g.gym}`, (close) => {
  const until = h('input', { type: 'date', value: new Date(g.free_until).toLocaleDateString('en-CA') });
  return [field('Free until', until, 'Its page stays on for 7 days after this day.'), h('div', { class: 'row end' }, button('Save', async () => { await rpc('give_gym_time', { p_gym: g.id, p_until: until.value }); close(); toast('Saved.'); await again(); }, { kind: 'primary' }))];
});
export const standing = (g) => (g.paid_until ? `Pays, until ${day(g.paid_until)}` : !g.on ? 'Off' : new Date(g.free_until) > new Date() ? `Free until ${day(g.free_until)}` : 'Has to subscribe');
