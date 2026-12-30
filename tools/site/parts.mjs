// Pieces used on more than one page.
import { PLANS } from './config.mjs';
import { storeButton } from './layout.mjs';
const list = (a) => `<ul class="ticks">${a.map((x) => `<li>${x}</li>`).join('')}</ul>`;
export function plans() {
  return `<div class="plans">
    <div class="plan"><h3>Free</h3><p class="price wide">$0</p><p class="per">For every climber</p>
      ${list(['Log every climb and keep your calendar', 'Your week, your streak and your climbs per week', 'Find, join and host sessions', 'Group chats, the feed and comments', 'Monthly challenges', 'Widgets for your week, your month and your hardest climb', 'Ten mascots to earn'])}</div>
    <div class="plan"><h3>Plus</h3><p class="price wide">${PLANS.plus.month}</p><p class="per">a month, or ${PLANS.plus.year} a year</p><p class="note">First month free for new members</p>
      ${list(['Every grade, with send and flash rates', 'Your full skills graph', 'Every month compared', 'The full month and year recap', 'More share designs and three more widgets', 'Every mascot, and mascot app icons'])}
      <a class="more" href="/plus/">More about Plus</a></div>
    <div class="plan"><h3>Host</h3><p class="price wide">${PLANS.host.month}</p><p class="per">a month, or ${PLANS.host.year} a year</p><p class="note">In Canada only, for now</p>
      ${list(['Start a club', 'Sell tickets and cash out through Stripe', 'Check guests in at the door', 'Events of up to 100 people', 'Everything in Plus'])}
      <a class="more" href="/hosts/">More about hosting</a></div>
  </div>
  <p class="fine">Prices in US or Canadian dollars. The App Store shows the price in your country. You subscribe in the app, and can cancel any time in your Apple settings.</p>`;
}
export const faqSchema = (faq) => ({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
export const faqList = (title, faq) => `<section class="faq wrap"><h2 class="wide h2">${title}</h2><div class="list">${faq.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div></section>`;
export const closing = (h, p, cta) => `<section class="close wrap"><h2 class="wide h2">${h}</h2><p class="lead">${p}</p>${cta || storeButton()}</section>`;
