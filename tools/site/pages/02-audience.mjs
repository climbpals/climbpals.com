// Plus, Creators and Hosts.
import { EMAIL, INSTAGRAM, PLANS } from '../config.mjs';
import { phone, paper, storeButton, crumbs } from '../layout.mjs';
import { closing, faqList, faqSchema } from '../parts.mjs';

const mail = (subject) => `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}`;
const hero = ({ h, p, cta, fine = '', art, shot, alt }) => `<section class="hero sub on-paper">
  ${paper(art, { anchor: '#hero-phone', ay: 0.5, outer: 0.56, colour: 'teal', play: 'load' })}
  <div class="wrap">
    <div class="words"><h1 class="wide h1">${h}</h1><p class="lead">${p}</p><div class="cta">${cta}</div>${fine ? `<p class="fine">${fine}</p>` : ''}</div>
    <div class="hero-phone" id="hero-phone">${phone({ shot, alt, eager: true })}</div>
  </div>
</section>`;
const chapter = ({ id, h, p, shot, alt, art, o = {}, more }) => `<article class="chapter"${id ? ` id="${id}"` : ''}>
    <div class="stage on-paper">${paper(art, o)}${phone({ shot, alt })}</div>
    <div class="words"><h2 class="wide h2">${h}</h2><p class="lead">${p}</p>${more ? `<a class="more" href="${more[1]}">${more[0]}</a>` : ''}</div>
  </article>`;

function plus() {
  const faq = [
    ['How does the free month work?', 'New members get the first month of Plus free, on the monthly or the yearly plan. You pay when that month ends, unless you cancel before.'],
    ['How do I cancel?', 'On your iPhone, open Settings, tap your name, then Subscriptions. You keep Plus until the end of what you paid for.'],
    ['Do I lose my climbs if I stop Plus?', 'No. Everything you logged stays, and what’s free stays free.'],
    ['Is anything free moving to Plus?', 'No. Plus only adds things.'],
  ];
  return {
    path: '/plus/', title: 'ClimbPals Plus', hero: true, description: `See every grade, your skills and your full year in climbing. ClimbPals Plus is ${PLANS.plus.month} a month or ${PLANS.plus.year} a year, with the first month free.`,
    schema: [crumbs([['ClimbPals', '/'], ['Plus', '/plus/']]), faqSchema(faq)],
    body: hero({ art: 'layers', h: 'See all of your climbing', p: 'Plus turns the climbs you log into every grade, every skill and your whole year.', cta: storeButton(), fine: `${PLANS.plus.month} a month or ${PLANS.plus.year} a year. First month free for new members.`, shot: 'skills', alt: 'Skills in ClimbPals Plus: a graph of eight types of climb, sent and tried.' }) + `
<section class="story">
  ${chapter({ h: 'Every grade', p: 'Your hardest send, your hardest flash, and how often you send each grade.', shot: 'grades', alt: 'Grades: hardest send V7, a 75% send rate, a grade pyramid and a table grade by grade.', art: 'stairs', o: { colour: 'plum' } })}
  ${chapter({ h: 'The full recap', p: 'Every page of your month and your year: your climbing days, your best month, your style and who you climbed with.', shot: 'share-month', alt: 'The cover of a month recap: Your December, in purple paper layers.', art: 'ridges', o: { colour: 'amber', top: 0.3 }, more: ['How to share it', '/guides/share-your-climbing-recap/'] })}
  ${chapter({ h: 'More ways to share', p: 'Five more designs to put over your own photo or video, made from the climbs you logged that day.', shot: 'share-templates', alt: 'Share designs: a day at the gym as stickers.', art: 'tiles', o: { colour: 'green' } })}
  ${chapter({ h: 'On your Home Screen', p: 'Three more widgets: your grades, your skills, and your months side by side.', shot: 'widgets', alt: 'ClimbPals widgets on a Home Screen.', art: 'domes', o: { colour: 'blue', density: 0.72 } })}
</section>
<section class="also wrap"><h2 class="wide h2">Also in Plus</h2>
  <ul class="ticks two"><li>Every month compared with the one before</li><li>All ten mascots right away</li><li>Mascot app icons</li><li>A tick next to your name</li></ul>
</section>
${faqList('Questions about Plus', faq)}
${closing('Try it for a month', 'Get ClimbPals, then open Plus from your profile.')}`,
  };
}

/** The creator program. SPOTS is how many get the free months; change FULL to true once they're gone. */
const SPOTS = 100, FULL = false;
function creators() {
  const faq = [
    ['Do I need a lot of followers?', 'No. If you climb and post about it, you’re who we’re looking for. Your account only has to be public, so we can see your story.'],
    ['What does my story need?', 'A real climbing day you logged, one of the share designs on it, and a mention of @climbpals.app. It stays up for its full 24 hours.'],
    ['Do I have to say I get Plus for it?', 'Yes, in your own words. “Thanks ClimbPals for the Plus” is enough.'],
    ['Do I have to say nice things?', 'No. Post your day as it was. If something in the app annoys you, tell us.'],
    ['What happens after the 3 months?', 'Plus turns off by itself. We never ask for a card, and everything you logged stays.'],
    ['I already pay for Plus. Can I join?', 'Yes. Cancel your plan in your Apple settings first, so you don’t pay for the months you get from us.'],
    ['Can I join with Android?', 'Not yet. ClimbPals is on iPhone for now, and the Android version is on its way.'],
    ['Where can I ask something else?', `Send us a message on <a class="link" href="${INSTAGRAM}" rel="noopener">Instagram</a>, or write to <a class="link" href="${mail('ClimbPals creators')}">${EMAIL}</a>.`],
  ];
  const step = (n, h, p, shot, alt) => `<li><div class="stage on-paper">${paper(['tiles', 'ridges', 'layers', 'domes'][n - 1], [{ colour: 'plum' }, { colour: 'plum', top: 0.3 }, { colour: 'plum', outer: 0.62 }, { colour: 'plum', density: 0.72 }][n - 1])}${phone({ shot, alt })}</div><h3><span class="wide">${n}</span>${h}</h3><p>${p}</p></li>`;
  return {
    path: '/creators/', title: `Creators: the first ${SPOTS}`, hero: true, description: `Post your climbing day on your Instagram story and mention @climbpals.app. The first ${SPOTS} climbing creators get 3 months of ClimbPals Plus, free.`,
    schema: [crumbs([['ClimbPals', '/'], ['Creators', '/creators/']]), faqSchema(faq.map(([q, a]) => [q, a.replace(/<[^>]+>/g, '')]))],
    body: hero({ art: 'layers', h: `${SPOTS} creators wanted`, p: `Post your climbing day on your story. ${FULL ? 'All the spots are taken for now.' : `The first ${SPOTS} get 3 months of Plus, free.`}`, cta: `<a class="btn primary" href="#how">See how it works</a><a class="btn quiet" href="${INSTAGRAM}" rel="noopener">Message us on Instagram</a>`, shot: 'creator-story', alt: 'An Instagram story of a climber on an overhang, with their day from ClimbPals on it: hardest V4, 7 climbs, 7 sent, 18 tries.' }).replace('data-colour="teal"', 'data-colour="plum"') + `
<section class="flow wrap" id="how"><h2 class="wide h2">How to join</h2>
  <ol>
    ${step(1, 'Log, then tap Share', 'The Share button is at the top of your log.', 'creator-log', 'A finished log in ClimbPals, with the Share button at the top right made bigger.')}
    ${step(2, 'Pick a design', 'Tap Story to open Instagram with it, or Copy to paste it yourself.', 'share-templates', 'The Share page in ClimbPals, with a choice of designs for the day.')}
    ${step(3, 'Add it to your story', 'Put it over your own photo or video, and mention @climbpals.app.', 'creator-editor', 'Making a story in Instagram: the day’s numbers over a climbing photo, with a mention of @climbpals.app.')}
    ${step(4, 'Get your Plus', 'DM us your ClimbPals username. We turn on 3 months of Plus.', 'creator-ticket', 'A story with the ticket design from ClimbPals Plus: Wednesday, December 30, climb day, 7 climbs.')}
  </ol>
  <div class="cta">${storeButton()}</div>
</section>
<section class="facts three wrap"><h2 class="wide h2">What you get</h2>
  <dl><div><dt>3 months of Plus</dt><dd>Five more share designs like the ticket, every grade, your skills and the full recap. Normally ${PLANS.plus.month} a month.</dd></div>
  <div><dt>Our story</dt><dd>We share the stories we love with everyone who follows <a class="link" href="${INSTAGRAM}" rel="noopener">@climbpals.app</a>.</dd></div>
  <div><dt>A say in the app</dt><dd>You talk to the person who builds it. Tell us what’s missing.</dd></div></dl>
</section>
<section class="offer wrap"><div class="card"><h2 class="wide h2">10,000 followers or more? Get a year</h2><p class="lead">Post a reel about ClimbPals and send it to us. You get a year of Plus, or a year of Host if you’re in Canada.</p><a class="btn primary" href="${INSTAGRAM}" rel="noopener">Message us on Instagram</a></div></section>
<section class="also wrap"><h2 class="wide h2">Ideas that work well</h2>
  <ol class="steps"><li><b>One session, start to finish.</b> Warm up, project, send, and your day’s numbers at the end.</li><li><b>The climb that won.</b> Your tries on it, and what you’ll change next time.</li><li><b>Climb with someone new.</b> Join a session through the app and film who you meet, if they’re happy to be filmed.</li><li><b>A month in review.</b> Your recap, with the climbs behind the numbers.</li></ol>
  <a class="more" href="/guides/how-to-become-a-climbpals-creator/">Read the full guide</a>
</section>
${faqList('Questions from creators', faq)}
${closing('Your next climb counts', 'Log it, post it, and mention us.')}`,
  };
}

function hosts() {
  const faq = [
    ['Does hosting cost anything?', 'No. Anyone can host a session for up to 10 people, for free. The Host plan is for clubs and paid events.'],
    ['Why is the Host plan only in Canada?', 'Ticket money can only be paid out to Canadian bank accounts for now. We would rather not sell it where you can’t cash out.'],
    ['What do you take from tickets?', 'Nothing from your price. The buyer pays a 3.5% service fee plus the card fee on top, and sees it before paying. On a $10 ticket the buyer pays $10.97 and your club gets $10.'],
    ['What if I cancel an event?', 'Everyone who bought a ticket gets all of their money back.'],
    ['What if a guest wants a refund?', 'They ask for it in the app, and you choose Refund or Deny.'],
  ];
  return {
    path: '/hosts/', title: 'For hosts and climbing clubs', hero: true, description: 'Host climbing sessions for free, or run your whole club in ClimbPals: members, events, tickets and check-in at the door.',
    schema: [crumbs([['ClimbPals', '/'], ['Hosts', '/hosts/']]), faqSchema(faq)],
    body: hero({ art: 'layers', h: 'Bring people to the wall', p: 'Host a session at your gym tonight. Run a club when it grows.', cta: storeButton(), fine: 'Hosting sessions is free for everyone.', shot: 'session', alt: 'A session page in ClimbPals: the time, the gym, the group chat and who’s going.' }).replace('data-colour="teal"', 'data-colour="purple"') + `
<section class="also wrap"><h2 class="wide h2">Host your first session</h2>
  <ol class="steps"><li><b>Pick the place and time.</b> A gym, an outdoor spot, or a hike.</li><li><b>Say who it’s for.</b> All levels, or a grade range, and 2 to 10 spots.</li><li><b>Choose how people join.</b> Anyone, or only the people you approve.</li><li><b>Send it to your group chat.</b> Everyone who joins gets the session’s own chat.</li></ol>
  <a class="more" href="/guides/how-to-host-a-climbing-meetup/">Read the full guide</a>
</section>
<section class="table wrap"><h2 class="wide h2">Free, or the Host plan</h2>
  <div class="scroll"><table><thead><tr><th scope="col"><span class="sr">What you can do</span></th><th scope="col">Free</th><th scope="col">Host, ${PLANS.host.month} a month</th></tr></thead><tbody>
  ${[['Host sessions', 'Up to 10 people', 'Up to 100 people'], ['Group chat for every session', 'Yes', 'Yes'], ['A club page with members and admins', 'No', 'Yes'], ['Sell tickets', 'No', 'Yes'], ['Cash out to your bank through Stripe', 'No', 'Yes'], ['Check guests in at the door', 'No', 'Yes'], ['Everything in Plus', 'No', 'Yes'], ['Where', 'Everywhere', 'Canada']].map(([a, b, c]) => `<tr><th scope="row">${a}</th><td>${b}</td><td>${c}</td></tr>`).join('')}
  </tbody></table></div>
  <p class="fine">Host is ${PLANS.host.month} a month or ${PLANS.host.year} a year. People from any country can buy a ticket and join your club.</p>
</section>
<section class="offer wrap"><div class="card"><h2 class="wide h2">Run a club? Start with three months free</h2><p class="lead">Write to us with your club’s name and city. We’ll turn on the Host plan for three months, and we’d love to hear what would make your events easier.</p><a class="btn primary" href="${mail('Our climbing club')}">Write to us</a></div></section>
${faqList('Questions from hosts', faq)}
${closing('See you on the wall', 'Free on iPhone. Coming to Android.')}`,
  };
}
export default () => [plus(), creators(), hosts()];
