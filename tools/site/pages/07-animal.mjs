// The climbing style test: eight questions on technique, a six-part profile that takes shape as you answer, and a page for each
// of the ten styles, which is what people share. The questions and styles are the app's own (app/src/lib/animals.json in the app
// repo): change both together. The pictures for links: node tools/covers/animals.mjs
import fs from 'node:fs';
import path from 'node:path';
import { paper, storeButton, crumbs } from '../layout.mjs';
import { closing } from '../parts.mjs';
import { BRIGHT, shapeOf, plot, mini } from '../style-shape.mjs';

const PAPER = { pink: 'plum' };   // the paper's own name for it
const ART = { shape: '', box: '512 512', play: 'load', anchor: '#pal', fit: 1, step: 96 };
const EVEN = [5, 5, 5, 5, 5, 5];

export default function ({ ROOT }) {
  const { axes, questions, animals } = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/site/data/animals.json'), 'utf8'));
  const by = Object.fromEntries(animals.map((a) => [a.key, a])), url = (a) => `/climbing-style/${a.key}/`;
  const face = (a, n) => `<img src="/assets/mascots/${a.key}.png" width="${n}" height="${n}" alt="" loading="lazy" decoding="async">`;
  const all = (skip) => `<ul class="ten">${animals.filter((a) => a !== skip).map((a) => `<li><a href="${url(a)}">${mini(a.profile, a.colour)}<b>${a.style}</b><span>${face(a, 24)}${a.name}</span></a></li>`).join('')}</ul>`;
  const quiz = {
    path: '/climbing-style/', title: 'Climbing style test', hero: true, image: '/assets/style/quiz.jpg', imageAlt: 'What’s your climbing style?',
    description: 'Eight questions on technique: crimps or slopers, lock-offs or dynos, slab or roof. See your power, fingers, endurance, footwork, mobility and tactics, and which of ten climbing styles is yours.',
    schema: [crumbs([['ClimbPals', '/'], ['Climbing style test', '/climbing-style/']])],
    body: `<section class="animal on-paper is-quiz" id="quiz" data-styles='${JSON.stringify(Object.fromEntries(animals.map((a) => [a.key, a.profile])))}'>
  ${paper('rings', { ...ART, colour: 'year', shape: shapeOf(EVEN) })}
  <div class="wrap"><div class="pal-box">${plot(axes, EVEN)}</div>
    <div class="ask-one"><h1 class="wide h2">What’s your climbing style?</h1>
      <div class="pal-steps" aria-hidden="true">${questions.map((_, i) => `<i${i ? '' : ' class="on"'}></i>`).join('')}</div>
      ${questions.map((q, i) => `<fieldset class="q"${i ? ' hidden' : ''}><legend tabindex="-1"><span class="sr">Question ${i + 1} of ${questions.length}. </span>${q.q}</legend>${q.a.map((a) => `<button type="button" data-to="${a.to.join(' ')}">${a.t}</button>`).join('')}</fieldset>`).join('\n      ')}
      <button class="back-one" type="button" hidden>Back</button>
      <noscript><p class="fine">The test needs JavaScript. All ten styles are below.</p></noscript></div></div>
</section>
<section class="wrap ten-part"><h2 class="wide h2">The ten styles</h2>${all()}</section>
${closing('See how you really climb', 'Log your climbs in ClimbPals, free. Your grades and skills come from what you climbed, not from a test.')}`,
  };
  const one = (a) => ({
    path: url(a), title: `${a.style}: climbing style`, hero: true, noindex: true, image: `/assets/style/${a.key}.jpg`, imageAlt: `I climb like a ${a.name}: ${a.style.toLowerCase()}. What’s your climbing style?`,
    description: `${a.line} Eight questions on technique tell you which of ten climbing styles is yours.`,
    body: `<section class="animal on-paper is-one" id="animal" data-name="${a.name}" data-style="${a.style}" data-key="${a.key}" data-colour="${PAPER[a.colour] ?? a.colour}">
  ${paper('rings', { ...ART, colour: PAPER[a.colour] ?? a.colour, shape: a.d })}
  <div class="wrap"><div class="pal-box"><img id="pal" src="/assets/style/art/${a.key}.webp" width="512" height="512" alt="${a.name}" fetchpriority="high"></div>
    <div class="who"><p class="like">Climbs like a</p><h1 class="wide h1">${a.name}</h1><p class="kind">${a.style}</p><p class="lead">${a.line}</p>
      <div class="acts for-you" hidden><button class="btn primary" type="button" id="send">Send the test to a friend</button><button class="btn quiet" type="button" id="story">Story picture</button></div>
      <div class="acts for-them"><a class="btn primary" href="/climbing-style/">What’s your style?</a></div></div></div>
</section>
<section class="wrap pal-facts" id="facts"><div class="pal-plot" style="--own:${BRIGHT[a.colour]}">${plot(axes, a.profile, 'plot')}</div><div><dl><div><dt>Holds</dt><dd>${a.grips}</dd></div><div><dt>Moves</dt><dd>${a.moves}</dd></div><div><dt>Terrain</dt><dd>${a.terrain}</dd></div><div><dt>Opposite style</dt><dd><a href="${url(by[a.opposite])}">${by[a.opposite].style}</a></dd></div></dl>
  <p class="fine for-you" hidden>Your profile comes from your eight answers. It isn’t a measurement.</p>
  <p class="fine for-them">A typical profile for this style, out of 10.</p>
  <a class="more for-you" href="/climbing-style/" hidden>Take it again</a></div></section>
${closing('See how you really climb', 'Log your climbs in ClimbPals, free. Your grades and skills come from what you climbed, not from a test.', storeButton())}
<section class="wrap ten-part"><h2 class="wide h2">The other nine</h2>${all(a)}</section>`,
  });
  return [quiz, ...animals.map(one)];
}
