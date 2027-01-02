// "I want this at my gym": find your gym, say it, and get the link to send on. Shared links (/?g=) of a gym that isn't here yet land here.
import { STORE } from '../config.mjs';
import { paper } from '../layout.mjs';

const myGym = () => ({
  path: '/my-gym/', title: 'I want this at my gym',
  description: 'See your gym’s walls in 3D and tap the climbs you did. Tell us which gym. When 10 climbers want it, we contact the gym.',
  script: '<script src="/assets/js/want.js" defer></script>',
  body: `<section class="want wrap">
  <figure id="want-pic"><img src="/assets/img/example-gym.jpg" width="1200" height="900" alt="A climbing gym in 3D, with coloured climbs on its walls"><figcaption>An example, not a real gym</figcaption></figure>
  <div class="party on-paper" id="want-party" hidden>${paper('layers', { colour: 'bone', play: 'view', outer: 0.62 })}<img src="/assets/mascots/sloth.png" alt="" width="512" height="512"></div>
  <div class="say">
    <h1 class="wide h2" id="want-h" tabindex="-1">I want this at my gym</h1>
    <p class="lead" id="want-sub">See your gym’s walls in 3D, and tap the climbs you did.</p>
    <div class="ask" id="want-find"><div class="field find-gym"><label for="wg">Your gym</label><input id="wg" type="search" autocomplete="off" spellcheck="false" placeholder="Start typing its name" maxlength="60"><ul class="found-gyms" id="wg-list" hidden></ul></div><p class="status" id="find-status" role="status"></p></div>
    <div id="want-gym" hidden>
      <div class="bar" id="want-bar" role="img"><i></i></div><p class="count" id="want-count"></p>
      <div id="want-start"><button class="btn primary" type="button" id="want-go">I want this at my gym</button></div>
      <form class="ask" id="want-mail" novalidate hidden>
        <label class="field"><span>Your email</span><input name="email" type="email" maxlength="120" autocomplete="email" autocapitalize="none" spellcheck="false"><small>We send you a code, so each climber counts once. It makes your ClimbPals account too.</small></label>
        <label class="none"><input type="checkbox" name="adult"><span>I’m 18 or older, and I agree to the <a class="link" href="/terms/" target="_blank">Terms</a> and <a class="link" href="/privacy/" target="_blank">Privacy</a>.</span></label>
        <p class="status" role="status"></p><button class="btn primary" type="submit">Send my code</button>
      </form>
      <form class="ask" id="want-code" novalidate hidden>
        <label class="field"><span>Code from your email</span><input name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="6 digits"><small id="code-to"></small></label>
        <p class="status" role="status"></p><button class="btn primary" type="submit">That’s me</button><button class="link" type="button" id="code-back">Use another email</button>
      </form>
      <div class="after" id="want-after" hidden><p class="lead">Now tell your gym to contact us. Then you log its own climbs with their real grades, and see it in 3D.</p><button class="btn primary" type="button" id="want-tell">Tell your gym</button><button class="btn secondary" type="button" id="want-share">Share with friends</button><a class="btn secondary" href="${STORE}">Get the app</a><p class="fine">Use the same email in the app. You’ll hear there when your gym joins. Free on iPhone, coming to Android.</p></div>
      <p class="fine ways"><a class="link" id="want-open" href="/">Open it in the app</a><a class="link" id="want-run" href="/for-gyms/">I run this gym</a><button class="link" type="button" id="want-other">Another gym</button></p>
    </div>
    <noscript><p>This page needs JavaScript. You can also do it in the app.</p></noscript>
  </div>
</section>`,
});
export default () => [myGym()];
