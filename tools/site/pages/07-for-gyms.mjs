// For gyms: what a gym gets, the plan, how it starts, and the form to apply and book a call.
// The form talks to the gym-request function (kinds: times, find, gym, apply). See assets/js/apply.js.
import { EMAIL } from '../config.mjs';
import { phone, paper, crumbs, attr } from '../layout.mjs';
import { faqList, faqSchema } from '../parts.mjs';

const apply = '<a class="btn primary" href="#apply">Apply for your gym</a>';
const chapter = ({ id, h, p, shot, alt, art, o = {}, side }) => `<article class="chapter"${id ? ` id="${id}"` : ''}>
    <div class="stage on-paper">${paper(art, o)}${side || phone({ shot, alt })}</div>
    <div class="words"><h2 class="wide h2">${h}</h2>${p.map((x) => `<p class="lead">${x}</p>`).join('')}</div>
  </article>`;
const screen = (name, w, h, alt) => `<img class="desk" src="/assets/gyms/${name}.webp" width="${w}" height="${h}" alt="${attr(alt)}" loading="lazy" decoding="async">`;

function forGyms() {
  const faq = [
    ['Why is my gym already in the app?', 'Climbers log where they climb, so the app knows the name and address of thousands of gyms from public maps. That’s all it has. Your page, your climbs and your news only start once you run it.'],
    ['So what am I applying for?', 'To run your gym’s page: to put up climbs, post news, and see your numbers. We talk first, so nobody else can speak for your gym.'],
    ['Is it really free?', 'The first 3 months are, for our first 20 gyms, with everything in it. We don’t ask for a card.'],
    ['What does it cost after that?', 'US$49.99 a month for each gym, plus tax. We write to you a week before your 3 months end, and you subscribe in the app if you want to stay. If you don’t, nothing is charged.'],
    ['Why only 20?', 'We set up each gym with you, and we’re a small team. When the places are gone you can still apply, and we write to you when we take more.'],
    ['Do climbers pay?', 'No. Joining your gym, picking your climbs and getting your news are free for every climber.'],
    ['Who on my team can use it?', 'One account runs the page. Sign in with it on as many phones and computers as you need.'],
    ['I have more than one gym', 'Apply for each one with the same email. You switch between them in one place.'],
    ['Can I see what one person climbed?', 'No. You see who joined your gym and who’s coming to an event. Everything about climbing is totals, and notes have no names.'],
    ['Do we need to change how we set?', 'No. Strip and set as you always do, then put the climbs up. It takes a few minutes.'],
    ['Do we have to take photos or use the 3D?', 'No. You say once what your tag colours mean, then tap your climbs in as a list. Climbers pick from that list when they log. You can add photos and the 3D later, or never.'],
    ['What if we stop?', 'Without a plan, your page and its climbs are hidden a week later. We keep them, so everything is back if you return. What climbers logged stays theirs.'],
    ['Does it work with Android?', 'The climbers’ app is on iPhone for now, and the Android version is on its way. You can run your gym from any computer.'],
  ];
  const give = [
    ['Your climbs', 'Every boulder and route, with colour, grade and setter. Tap them in, or let one photo of the wall find them.'],
    ['Your walls, on a photo and in 3D', 'Climbers tap a hold and see its climb, or look around your gym in 3D. When one climb changes, a new photo finds which.'],
    ['New sets on their phone', 'Get every wall ready first, then put it all live. Everyone who joined hears about it once.'],
    ['Events and offers', 'They show on your page and in your climbers’ feed. People tap “I’m going”.'],
    ['Ratings and notes', 'Stars, soft or hard, and short notes to your setters.'],
    ['Your numbers', 'How many people you reached, how many saw it, and how many climbed here. From your first day on.'],
    ['Posters and pictures', 'A poster with your code, and posts for Instagram, made for you.'],
    ['The blue tick', 'So climbers know it’s really you.'],
  ];
  return {
    path: '/for-gyms/', title: 'For climbing gyms', hero: true, description: 'Run your gym’s page in ClimbPals: your climbs on a photo of each wall, your gym in 3D, new sets on your climbers’ phones, and your numbers. We’re looking for our first 20 gyms, free for their first 3 months.',
    schema: [crumbs([['ClimbPals', '/'], ['For gyms', '/for-gyms/']]), faqSchema(faq)], script: '<script src="/assets/js/apply.js" defer></script>',
    body: `<section class="hero sub on-paper">
  ${paper('layers', { anchor: '#hero-phone', ay: 0.5, outer: 0.56, colour: 'blue', play: 'load' })}
  <div class="wrap">
    <div class="words"><h1 class="wide h1">Bring your climbers back</h1><p class="lead">Your new climbs, events and offers go straight to their phones. You already pay for new climbs. ClimbPals tells your climbers when they’re up.</p><div class="cta">${apply}<a class="btn quiet" href="#get">What you get</a></div><p class="fine" data-places>We’re looking for our first 20 gyms. Free for your first 3 months.</p></div>
    <div class="hero-phone" id="hero-phone">${phone({ shot: 'gym-page', alt: 'A gym’s page in ClimbPals, with a blue tick, its climbs, its walls and its new sets.', eager: true })}</div>
  </div>
</section>
<section class="story">
  ${chapter({ h: 'A photo puts up your new set', p: ['Set the wall as you always do. Take one photo, check the grades, done.', 'Everyone who joined your gym hears about it.'], art: 'stairs', o: { colour: 'green' }, side: screen('new-set', 960, 1111, 'A photo of a wall with every hold marked by its colour: ten climbs found.') })}
  ${chapter({ h: 'They walk in knowing what’s new', p: ['Your own walls, in their pocket. They tap a hold and the whole climb lights up. Then they log it, and tell you how it felt.'], shot: 'gym-wall', alt: 'A climbing wall in ClimbPals, with one climb’s holds lit.', art: 'domes', o: { colour: 'blue', density: 0.72 } })}
  ${chapter({ h: 'A reason to come back', p: ['A new wall, a comp night, a free friend pass. It lands on their phone and between their friends’ climbs.'], shot: 'gym-feed', alt: 'The home feed in ClimbPals with a gym’s new set between climbs from friends.', art: 'ridges', o: { colour: 'amber', top: 0.3 } })}
  ${chapter({ h: 'See what’s working', p: ['How many visits, which days are quiet, which climbs they love, and how many come back.'], art: 'tiles', o: { colour: 'plum' }, side: screen('numbers', 1212, 788, 'A gym’s numbers: people reached, who saw each notification, and how many came at least.') })}
</section>
<section class="flow loop wrap"><h2 class="wide h2">How it feeds itself</h2>
  <ol class="ring"><li><b>You set a wall</b><span>It’s up in a few minutes.</span></li><li><b>They hear about it</b><span>On their phone, the same day.</span></li><li><b>They come and log it</b><span>And rate it for your setters.</span></li><li><b>Their friends see it</b><span>And ask which gym that is.</span></li></ol>
</section>
<section class="facts wrap" id="get"><h2 class="wide h2">Everything you get</h2>
  <dl>${give.map(([t, d]) => `<div><dt>${t}</dt><dd>${d}</dd></div>`).join('')}</dl>
</section>
<section class="offer wrap" id="plan"><div class="card price-card"><div class="plan-head"><h2 class="wide h2">Our first 20 gyms</h2><p class="lead">We’re looking for 20 gyms to build this with. You get everything above, and we listen to what you need next.</p></div>
  <dl><div><dt class="wide">Free</dt><dd>for your first 3 months</dd></div><div><dt class="wide">$49.99</dt><dd>US dollars a month per gym after that, plus tax, if you stay</dd></div><div><dt class="wide" id="places-n">20</dt><dd id="places-t">places</dd></div></dl>
  <ul class="ticks"><li>No card, no contract</li><li>As many climbers, climbs and walls as you have</li><li>As many phones and computers as you need</li><li>We set up your first wall with you</li></ul></div></section>
<section class="also wrap" id="how"><h2 class="wide h2">How it starts</h2>
  <ol class="steps"><li><b>Apply, and book a call.</b> Find your gym below and choose when we talk. The invitation goes straight to your calendar.</li><li><b>We talk for 20 minutes.</b> On a video call, or at your gym if you’re in Toronto. You see it all, and we make sure it’s really your gym.</li><li><b>Your page opens.</b> You get an email. Sign in with the address you applied with. There’s no password.</li><li><b>We put up your first wall together.</b> From a photo you take. Then hang the poster, and climbers scan it to join.</li></ol>
</section>
<section class="apply" id="apply"><div class="wrap narrow">
  <div class="booked" id="call" hidden></div>
  <h2 class="wide h2">Apply for your gym</h2>
  <p class="lead" id="apply-asks" hidden></p>
  <form class="ask" id="apply-form" novalidate>
    <div class="field find-gym"><label for="ag">Your gym</label><input id="ag" type="search" autocomplete="off" spellcheck="false" placeholder="Start typing its name" maxlength="120"><ul class="found-gyms" id="ag-list" hidden></ul>
      <div class="picked" id="ag-picked" hidden><p><b></b><span></span></p><button class="link" type="button">Change</button></div></div>
    <label class="field" id="ag-city" hidden><span>City</span><input name="city" maxlength="80" autocomplete="address-level2"></label>
    <label class="field"><span>Your name</span><input name="name" maxlength="60" autocomplete="name"></label>
    <label class="field"><span>Your job there</span><input name="job" maxlength="60" autocomplete="organization-title" placeholder="Owner, manager, head setter"></label>
    <label class="field"><span>Email that will run the page</span><input name="email" type="email" maxlength="120" autocomplete="email" autocapitalize="none" spellcheck="false" placeholder="info@yourgym.com"><small>Best is the gym’s own email. It doesn’t have to be one you climb with.</small></label>
    <fieldset class="field" id="how-we-meet" hidden><legend>How do we meet?</legend><div class="picks"><label><input type="radio" name="how" value="video" checked><span>Video call</span></label><label><input type="radio" name="how" value="visit"><span>At your gym</span></label></div></fieldset>
    <fieldset class="field"><legend>Book a time to talk</legend><p class="hint" id="tz"></p>
      <label class="zone"><span>Your time zone</span><select id="zone"></select></label>
      <div class="picks days" id="days" role="group" aria-label="Day"></div><div class="picks" id="times" role="group" aria-label="Time"></div><p class="hint ours" id="ours" role="status" hidden></p>
      <label class="none"><input type="checkbox" id="no-time"><span>None of these work. Write to me.</span></label></fieldset>
    <label class="field"><span>Anything we should know? <em>optional</em></span><textarea name="note" maxlength="500" rows="3"></textarea></label>
    <div class="hp" aria-hidden="true"><label>Leave this empty <input name="trap" tabindex="-1" autocomplete="off"></label></div>
    <p class="fine">We use this to answer you, and for nothing else. <a class="link" href="/privacy/">Privacy</a></p>
    <p class="status" id="apply-status" role="status"></p>
    <button class="btn primary" type="submit">Send</button>
  </form>
  <div class="sent" id="apply-sent" tabindex="-1" hidden><h3 class="wide"></h3><p class="lead"></p><p></p></div>
  <noscript><p>To apply, write to <a class="link" href="mailto:${EMAIL}?subject=Our%20gym">${EMAIL}</a> with your gym’s name and city.</p></noscript>
</div></section>
<section class="offer wrap"><div class="card"><h2 class="wide h2">You climb there?</h2><p class="lead">Show your gym you want this.</p><a class="btn quiet" href="/my-gym/">I want this at my gym</a></div></section>
${faqList('Questions from gyms', faq)}
<section class="close wrap"><h2 class="wide h2">Try it with your next set</h2><p class="lead">We put it up with you.</p>${apply}</section>`,
  };
}
export default () => [forGyms()];
