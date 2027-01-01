import { STORE, ORIGIN, INSTAGRAM, EMAIL } from '../config.mjs';
import { phone, paper, storeButton } from '../layout.mjs';
import { MARK, MARK_BOX } from '../mark.mjs';
import { FIRST, COUNT } from '../gyms.mjs';
import { plans } from '../parts.mjs';

// The title's letters arrive one by one, as in the app's film. The gaps are the font's own kerning, lost when letters are split.
const KERN = { 'Track.': [-13], 'Share.': [3, 10, 0, 0, -5], 'Climb.': [0, 0, 0, 0, -5] };
let at = 0;
const word = (w) => `<span class="line">${[...w].map((c, i) => { const k = KERN[w]?.[i - 1]; return `<i style="--n:${at++}${k ? `;margin-left:${k / 1000}em` : ''}">${c}</i>`; }).join('')}</span>`;

const chapters = [
  { id: 'log', clip: 'log', h: 'Log every climb', p: 'Tap a grade for each climb you did. Add your tries, the type of climb, or a video that stays on your phone.', a: ['How to log a session', '/guides/how-to-log-a-climbing-session/'], alt: 'A finished log: six climbs from V3 to V7 at Northside Walls, all sent.', art: ['stairs', { colour: 'plum' }] },
  { id: 'props', clip: 'props', h: 'Cheer each other on', p: 'Post your climb day to the feed. Give props, and leave a comment.', alt: 'The Home feed: Riley’s V7 climb day with 24 props.', art: ['layers', { colour: 'bone', outer: 0.62, hi: 0.5 }] },
  { id: 'progress', clip: 'progress', h: 'See your progress', p: 'Climb days, sends and your streak, counted from your own logs. Plus adds every grade and your skills.', a: ['What Plus adds', '/plus/'], alt: 'Skills: a graph of the types of climb you send, from slab to overhang.', art: ['tiles', { colour: 'green' }] },
  { id: 'people', clip: 'people', h: 'Find people to climb with', p: 'Sessions by grade and by day, from VB to V17. Join one, or host your own, and plan it in the group chat.', a: ['How to host a meetup', '/guides/how-to-host-a-climbing-meetup/'], alt: 'A session called Wednesday night boulders: five people going, and a group chat.', art: ['domes', { colour: 'purple', density: 0.72 }] },
  { id: 'year', clip: 'year', h: 'Look back on your year', p: 'A recap made from your own climbs, for every month and the whole year. Share it as a picture or a video. The full recap comes with Plus.', a: ['How to share your recap', '/guides/share-your-climbing-recap/'], alt: 'The last page of a year recap: 60 climb days, hardest send V7, 420 climbs sent, 35 pals.', art: ['ridges', { colour: 'amber', top: 0.3 }] },
];
// One hold for each grade, V0 to V9, on the wall where people make their own card.
const HOLDS = ['jug-green', 'jug-blue', 'pebble-green', 'block-pink', 'pinch-blue', 'sloper-yellow', 'pinch-yellow', 'crimp-pink', 'sloper-pink', 'crimp-blue'];
const more = [
  ['grades', 'Know your grades', 'Send and flash rate for each grade.', true, 'Grades: hardest send V7, a 75% send rate and a grade pyramid.'],
  ['skills', 'See your skills', 'Every type of climb on one graph.', true, 'Skills: a graph of eight types of climb, sent and tried.'],
  ['activities', 'Every day in one calendar', 'Open a day to see or change it.', false, 'Activities: a month calendar with the days climbed filled in.'],
  ['widgets', 'On your Home Screen', 'Your week, month and hardest climb.', false, 'ClimbPals widgets on an iPhone Home Screen.'],
  ['challenges', 'Monthly challenges', 'Three to join, a badge for each.', false, 'Challenges for December.'],
  ['share-templates', 'Stickers for your story', 'Your day over your own photo.', false, 'Share designs for a climb day.'],
  ['game', 'Remember the route', 'A game for the rest between climbs.', false, 'The game Remember the route: a board with lit holds.'],
  ['topout', 'TOP OUT', 'Our climbing anime, in the app.', false, 'TOP OUT, episode 8.'],
];
const faq = [
  ['Is ClimbPals free?', 'Yes, and what’s free stays free. Plus and Host only add extras.'],
  ['I’m new to climbing. Is it for me?', 'Yes. Log from your very first climb, and filter sessions by grade to find ones at your level.'],
  ['Can I use it for outdoor climbing?', 'Yes. Pick Outdoors or Hike instead of a gym, and drop a pin.'],
  ['Which phones does it work on?', 'iPhone, for now. The Android version is on its way.'],
  ['What if my gym isn’t in the app?', '<a class="link" href="/gym/">Tell us which one</a>, here or from the gym search in the app. We check it and add it.'],
  ['How do you keep it safe?', 'ClimbPals is for people 18 and older. You can block or report anyone at any time, and we review reports within 24 hours.'],
  ['Does ClimbPals tell me how to train?', 'No. Your stats show what you logged, as numbers. How hard and how often you climb is up to you.'],
];

export default function home({ v }) {
  const body = `
<div id="home">
<section class="hero on-paper">
  ${paper('layers', { colour: 'year', play: 'load', anchor: '#hero-phone', ay: 0.5, outer: 0.6, 'outer-small': 0.42 })}
  <div class="wrap">
    <div class="words">
      <h1 class="wide display"><span class="sr">Climb. Track. Share.</span><span class="letters" aria-hidden="true">${['Climb.', 'Track.', 'Share.'].map(word).join('')}</span></h1>
      <p class="lead">The app for climbers. Log every climb, see how you climb, and find people to climb with.</p>
      <div class="cta">${storeButton()}<button class="btn quiet" type="button" data-film="#hero-phone" hidden><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg><span>Watch the film</span></button></div>
      <div class="get"><img src="/assets/img/qr.svg" width="88" height="88" alt="QR code to ClimbPals on the App Store"><p class="fine">Free on iPhone. Coming to Android.<span> Scan to get it on your phone.</span></p></div>
    </div>
    <div class="hero-phone" id="hero-phone">${phone({ shot: 'track', eager: true, alt: 'Your climbing in ClimbPals: 2 climb days, 17 climbs and 16 sends this week, a 20-week streak and a calendar of every climb day.' })}</div>
  </div>
</section>

<section class="proof" aria-label="ClimbPals in numbers">
  <dl class="wrap">
    <div><dt>climbing gyms to pick from</dt><dd class="wide num">${COUNT.gyms}</dd></div>
    <div><dt>countries</dt><dd class="wide num">${COUNT.countries}</dd></div>
    <div><dt>follow us on <a class="link" href="${INSTAGRAM}" rel="noopener">Instagram</a></dt><dd class="wide num">20K+</dd></div>
    <div><dt>to log, post and host sessions</dt><dd class="wide num">FREE</dd></div>
  </dl>
</section>

<section class="try" aria-labelledby="try-title" data-card>
  <div class="wrap">
    <div class="words"><h2 class="wide h1" id="try-title">What did you climb today?</h2><p class="lead">Tap a hold for each climb. Every climb adds a sheet of paper to your card, like in the app.</p>
      <div class="wall" role="group" aria-label="Grades">${HOLDS.map((h, i) => `<button type="button" data-g="${i}" aria-label="Add a V${i}"><img src="/assets/holds/${h}.webp" width="200" height="200" alt="" loading="lazy"><span>V${i}</span></button>`).join('')}</div>
    </div>
    <div class="made"><canvas width="1080" height="1350" role="img" aria-label="Your climbing day as a paper card"></canvas>
      <div class="cta"><button class="btn primary" type="button" data-save>Save the picture</button><button class="btn quiet" type="button" data-clear>Start over</button></div></div>
  </div>
</section>

<section class="story" id="features" aria-label="What you can do">
  ${chapters.map((c) => `<article class="chapter" id="${c.id}">
    <div class="stage on-paper">${paper(c.art[0], c.art[1])}${phone({ clip: c.clip, alt: c.alt })}</div>
    <div class="words"><h2 class="wide h1">${c.h}</h2><p class="lead">${c.p}</p>${c.a ? `<a class="more" href="${c.a[1]}">${c.a[0]}</a>` : ''}</div>
  </article>`).join('\n  ')}
</section>

<section class="shelf" aria-labelledby="more-title">
  <div class="wrap"><h2 class="wide h2" id="more-title">More in the app</h2></div>
  <ul class="row">
    ${more.map(([s, h, p, plus, alt]) => `<li>${phone({ shot: s, alt, cls: 'flat', sizes: '(min-width: 1100px) 240px, 230px' })}<h3 class="h3">${h}${plus ? ' <span class="tag">Plus</span>' : ''}</h3><p>${p}</p></li>`).join('\n    ')}
  </ul>
</section>

<section class="story creators" aria-labelledby="creators-title"><article class="chapter">
  <div class="stage on-paper">${paper('layers', { colour: 'plum', outer: 0.62 })}${phone({ shot: 'creator-story', alt: 'An Instagram story of a climber, with their day from ClimbPals on it: hardest V4, 7 climbs, 7 sent.' })}</div>
  <div class="words"><h2 class="wide h1" id="creators-title">100 creators wanted</h2><p class="lead">Post your climbing day on your story and mention us. The first 100 get 3 months of Plus, free.</p><a class="btn primary" href="/creators/">See how to join</a></div>
</article></section>

<section class="story creators" aria-labelledby="gyms-title"><article class="chapter">
  <div class="stage on-paper">${paper('domes', { colour: 'blue', density: 0.72 })}${phone({ shot: 'gym-page', alt: 'A gym’s page in ClimbPals, with a blue tick, its climbs, its gym in 3D and an event coming up.' })}</div>
  <div class="words"><h2 class="wide h1" id="gyms-title">Now gyms can join</h2><p class="lead">Your climbs, your gym in 3D and your new sets, in the app your climbers already use. We’re looking for our first 20 gyms, free for their first year.</p><a class="btn primary" href="/for-gyms/">See what your gym gets</a></div>
</article></section>

<section class="places on-paper">
  ${paper('stacks', { colour: 'blue', lo: 0, hi: 0.86 })}
  <div class="wrap"><div class="card">
    <h2 class="wide h2">Find your gym</h2>
    <p class="lead">${COUNT.gyms} climbing gyms in ${COUNT.exactCountries} countries. Pick yours, or drop a pin outdoors.</p>
    <ul class="chips">${FIRST.slice(0, 12).map((c) => `<li><a href="${c.path}">${c.name}</a></li>`).join('')}</ul>
    <a class="btn secondary" href="/gyms/">Find your city</a>
  </div></div>
</section>

<section class="pricing wrap" id="pricing">
  <h2 class="wide h1">Free stays free</h2>
  <p class="lead">Plus and Host only add extras.</p>
  ${plans()}
</section>

<section class="faq wrap" id="faq">
  <h2 class="wide h1">Questions</h2>
  <div class="list">${faq.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}
  <p class="fine">Something else? <a class="link" href="mailto:${EMAIL}">${EMAIL}</a></p></div>
</section>

<section class="end on-paper">
  ${paper('rings', { colour: 'year', play: 'view', shape: MARK, box: MARK_BOX, size: 0.25, cy: 0.32, step: 62 })}
  <div class="wrap"><h2 class="wide h1">See you on the wall</h2>${storeButton()}<p class="fine">Free on iPhone. Coming to Android.</p></div>
</section>
</div>

<section class="invite" id="invite" hidden>
  <div class="card">
    <img id="invite-mascot" src="/assets/mascots/koala.png" alt="" width="112" height="112">
    <h1 class="wide h2" id="invite-title">Climb with me on ClimbPals</h1>
    <p id="invite-sub">Share your climbs and join sessions with other climbers.</p>
    <div class="cta">
      <a class="btn primary" id="open" href="climbpals://">Open in ClimbPals</a>
      <a class="btn secondary" href="${STORE}">Get ClimbPals</a>
    </div>
    <p class="fine">Already have the app? Tap “Open in ClimbPals”.</p>
    <p class="fine" id="invite-gym" hidden>Do you run this gym? <a href="/for-gyms/" style="color:inherit;text-decoration:underline">See what you get</a></p>
  </div>
</section>
<script>
  // Shared links look like ?s=<session id>, ?p=<person id>, ?g=<gym id> (a gym's poster, or a gym that isn't here yet) or ?w=<climbing together>. With the app installed, iOS opens them in the app
  // before this page loads; if not, show the invite and try the app once.
  (function () {
    var q = new URLSearchParams(location.search);
    var id = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    var s = q.get('s'), p = q.get('p'), g = q.get('g'), w = q.get('w'), deep = null;
    if (s && id.test(s)) {
      deep = 'climbpals://session/' + s.toLowerCase();
      document.getElementById('invite-title').textContent = 'You’re invited to climb';
      document.getElementById('invite-sub').textContent = 'Someone wants you at their climbing session. Open it in ClimbPals to see who’s going.';
    } else if (p && id.test(p)) {
      deep = 'climbpals://person/' + p.toLowerCase();
      document.getElementById('invite-title').textContent = 'Follow me on ClimbPals';
      document.getElementById('invite-mascot').src = '/assets/mascots/tree-frog.png';
    } else if (g && id.test(g)) {
      deep = 'climbpals://gym/' + g.toLowerCase();
      document.getElementById('invite-title').textContent = 'Your gym is on ClimbPals';
      document.getElementById('invite-sub').textContent = 'Get the app, then scan the code again. You’ll see what’s on the walls and hear about new climbs.';
      // A gym that isn't here yet: a friend shared "I want this at my gym". Climbers say it too in the app, the gym starts here.
      fetch((/^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? 'http://127.0.0.1:56321' : 'https://nhbdwcbptxvlyqjapabj.supabase.co') + '/functions/v1/gym-request',
        { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind: 'gym', gym: g }) }).then(function (r) { return r.json(); }).then(function (r) {
        var at = r.gym; if (!at || at.taken) return;
        document.getElementById('invite-title').textContent = 'I want ' + at.name + ' on ClimbPals';
        document.getElementById('invite-sub').textContent = (at.asks ? (at.asks === 1 ? '1 climber wants it so far. ' : at.asks + ' climbers want it so far. ') : '') + 'Get the app, open this link again, and tap I want this at my gym.';
        var run = document.getElementById('invite-gym'); run.hidden = false; run.querySelector('a').href = '/for-gyms/?gym=' + g.toLowerCase();
      }, function () {});
    } else if (w && id.test(w)) {
      deep = 'climbpals://together/' + w.toLowerCase();
      document.getElementById('invite-title').textContent = 'Climb with me';
      document.getElementById('invite-sub').textContent = 'A friend wants to climb regularly with you. Open it in ClimbPals to say yes.';
    }
    if (!deep) return;
    document.getElementById('home').hidden = true;
    document.getElementById('invite').hidden = false;
    document.getElementById('open').href = deep;
    document.title = 'ClimbPals';
    document.body.className = '';
    if (/iPhone|iPad|iPod/.test(navigator.userAgent)) location.href = deep;
  })();
</script>`;
  return [{
    path: '/', title: 'ClimbPals: Climb. Track. Share.', hero: 'intro', body,
    description: 'The app for climbers. Log every climb, see how you climb, and find people to climb with. Free on iPhone.',
    schema: [
      { '@context': 'https://schema.org', '@type': 'Organization', name: 'ClimbPals', url: ORIGIN + '/', logo: ORIGIN + '/assets/icon.png', sameAs: [INSTAGRAM, STORE], email: EMAIL },
      { '@context': 'https://schema.org', '@type': 'WebSite', name: 'ClimbPals', url: ORIGIN + '/' },
      { '@context': 'https://schema.org', '@type': 'MobileApplication', name: 'ClimbPals', operatingSystem: 'iOS', applicationCategory: 'SportsApplication', url: ORIGIN + '/', installUrl: STORE, image: ORIGIN + '/assets/icon.png', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' } },
      { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
    ],
  }];
}
