// Gyms: all countries, one page a country, one page a city with three gyms or more. And the grade converter.
import { EMAIL } from '../config.mjs';
import { paper, storeButton, crumbs, esc, attr } from '../layout.mjs';
import { countries, cities, near, FIRST, COUNT } from '../gyms.mjs';
import { closing, faqList, faqSchema } from '../parts.mjs';

const n = (x, one, many) => `${x.toLocaleString('en-US')} ${x === 1 ? one : many}`;
const the = (name) => (/^(United|Netherlands|Philippines|Czech Republic|Bahamas|Maldives)/.test(name) ? 'the ' : '') + name;
const top = ({ trail, h, p, extra = '' }) => `<section class="page-top on-paper">
  ${paper('stacks', { colour: 'blue', hi: 0.42 })}
  <div class="wrap">${trail ? `<nav class="trail" aria-label="Where you are">${trail.map(([t, u]) => `<a href="${u}">${esc(t)}</a>`).join('')}</nav>` : ''}<h1 class="wide h1">${h}</h1><p class="lead">${p}</p>${extra}</div>
</section>`;
const map = (g) => `https://maps.apple.com/?q=${encodeURIComponent(g.name)}${g.lat || g.lng ? `&amp;ll=${g.lat},${g.lng}` : `&amp;near=${encodeURIComponent(g.city || g.country)}`}`;
const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return 'Website'; } };
const row = (g, withCity) => `<li><h3>${esc(g.name)}</h3><p>${esc([g.address, withCity && !g.address.includes(g.city) ? g.city : ''].filter(Boolean).join(', ')) || (g.city ? esc(g.city) : 'See the map for the place')}</p><p class="act">${g.b ? '<span class="tag">Bouldering</span>' : ''}${g.web ? `<a class="link" href="${attr(g.web)}" rel="nofollow noopener">${esc(host(g.web))}</a>` : ''}<a class="link" href="${map(g)}" rel="nofollow noopener" aria-label="Map of ${attr(g.name)}">Map</a></p></li>`;
const credit = `<p class="fine credit">The list is made from <a class="link" href="https://www.openstreetmap.org/copyright" rel="noopener">© OpenStreetMap contributors</a>, <a class="link" href="https://github.com/aNorrah/OpenClimbingDatasets" rel="noopener">OpenClimbingDatasets</a> and <a class="link" href="https://overturemaps.org" rel="noopener">Overture Maps</a>, and can be out of date. Check the gym’s own website before you go. Something wrong or missing? Write to <a class="link" href="mailto:${EMAIL}">${EMAIL}</a>.</p>`;
const PALS = ['koala', 'red-panda', 'sloth', 'snow-leopard', 'tree-frog', 'squirrel', 'giant-panda', 'monkey', 'gecko', 'bighorn-sheep'];
const get = (where) => `<section class="get-app wrap"><div class="card"><img class="sit" src="/assets/mascots/${PALS[[...where].reduce((a, c) => a + c.charCodeAt(0), 0) % PALS.length]}.png" width="160" height="160" alt="" loading="lazy"><h2 class="wide h2">Climbing in ${esc(where)}?</h2><p class="lead">Log your climbs at any of these gyms, and find or host a session there.</p>${storeButton()}</div></section>`;
const list = (gyms, path) => ({ '@context': 'https://schema.org', '@type': 'ItemList', numberOfItems: gyms.length, itemListElement: gyms.slice(0, 60).map((g, i) => ({ '@type': 'ListItem', position: i + 1, item: { '@type': 'ExerciseGym', name: g.name, ...(g.web ? { url: g.web } : {}), address: { '@type': 'PostalAddress', ...(g.address ? { streetAddress: g.address } : {}), ...(g.city ? { addressLocality: g.city } : {}), addressCountry: g.cc }, ...(g.lat || g.lng ? { geo: { '@type': 'GeoCoordinates', latitude: g.lat, longitude: g.lng } } : {}) } })) });

function index() {
  const big = [...cities].sort((a, b) => b.gyms.length - a.gyms.length || a.name.localeCompare(b.name, 'en'));
  const firsts = new Set(FIRST);
  return {
    path: '/gyms/', title: 'Climbing gyms by city', hero: true, description: `Find a climbing gym near you: ${COUNT.gyms} gyms in ${COUNT.exactCountries} countries, by city, with addresses and websites.`,
    schema: [crumbs([['ClimbPals', '/'], ['Gyms', '/gyms/']])],
    body: `${top({ h: 'Climbing gyms by city', p: `${COUNT.exact.toLocaleString('en-US')} gyms in ${COUNT.exactCountries} countries.`, extra: '<form class="find" data-find="#cities" hidden role="search"><label class="sr" for="city">City or country</label><input id="city" type="search" placeholder="City or country" autocomplete="off" enterkeyhint="go"></form>' })}
<section class="cities wrap" id="cities"><h2 class="wide h2">Cities</h2>
  <ul class="grid-links">${[...FIRST, ...big.filter((c) => !firsts.has(c))].map((c, i) => `<li data-name="${attr(c.name + '|' + c.country.name)}"${i >= 48 ? ' data-more="1"' : ''}><a href="${c.path}"><b>${esc(c.name)}</b><span>${n(c.gyms.length, 'gym', 'gyms')}${(firsts.has(c) && !['Hong Kong', c.country.name].includes(c.name)) || cities.some((o) => o !== c && o.name === c.name) ? ` · ${esc(c.country.name)}` : ''}</span></a></li>`).join('')}
  <li class="none" hidden>No city page with that name yet. Look under its country below.</li></ul>
</section>
<section class="cities wrap"><h2 class="wide h2">Countries</h2>
  <ul class="grid-links">${countries.map((c) => `<li><a href="${c.path}"><b>${esc(c.name)}</b><span>${n(c.gyms.length, 'gym', 'gyms')}</span></a></li>`).join('')}</ul>
  ${credit}
</section>
${closing('Yours isn’t here?', 'Tell us from the gym search in the app, and we’ll add it.')}`,
  };
}
function country(c) {
  const groups = [...c.cities.entries()].sort((a, b) => a[0].localeCompare(b[0], 'en')), rest = c.gyms.filter((g) => !g.city), page = new Map(c.pages.map((p) => [p.name, p]));
  // Cities with their own page are linked, not repeated here.
  const small = groups.filter(([name]) => !page.has(name));
  const thin = c.gyms.length < 3;
  return {
    path: c.path, title: `Climbing gyms in ${the(c.name)}`, hero: true, noindex: thin, description: `${n(c.gyms.length, 'climbing gym', 'climbing gyms')} in ${the(c.name)}${c.pages.length ? `, including ${c.pages.slice(0, 3).map((p) => p.name).join(', ')}` : ''}. Addresses, websites and which ones have bouldering.`,
    schema: [crumbs([['ClimbPals', '/'], ['Gyms', '/gyms/'], [c.name, c.path]])],
    body: `${top({ trail: [['Gyms', '/gyms/']], h: `Climbing gyms in ${esc(the(c.name))}`, p: `${n(c.gyms.length, 'gym', 'gyms')}.` })}
${c.pages.length ? `<section class="cities wrap"><h2 class="wide h2">Cities</h2><ul class="grid-links">${c.pages.map((p) => `<li><a href="${p.path}"><b>${esc(p.name)}</b><span>${n(p.gyms.length, 'gym', 'gyms')}</span></a></li>`).join('')}</ul></section>` : ''}
<section class="gyms wrap"><h2 class="wide h2">${c.pages.length ? 'Everywhere else' : 'All gyms'}</h2>
  ${small.length ? `<ul class="gym-list">${small.flatMap(([, l]) => l.map((g) => row(g, true))).join('')}${rest.map((g) => row(g, true)).join('')}</ul>` : rest.length ? `<ul class="gym-list">${rest.map((g) => row(g, true)).join('')}</ul>` : '<p class="lead">Every gym we know here is in one of the cities above.</p>'}
  ${credit}
</section>
${get(the(c.name))}`,
  };
}
function cityPage(p) {
  const close = near(p);
  return {
    path: p.path, title: `Climbing gyms in ${p.name}${p.name === p.country.name ? '' : `, ${p.country.name}`}`, hero: true, description: `${p.gyms.length} climbing gyms in ${p.name}: ${p.gyms.slice(0, 3).map((g) => g.name).join(', ')} and more. Addresses, websites and bouldering.`.slice(0, 200),
    schema: [crumbs([['ClimbPals', '/'], ['Gyms', '/gyms/'], [p.country.name, p.country.path], [p.name, p.path]]), list(p.gyms, p.path)],
    body: `${top({ trail: [['Gyms', '/gyms/'], [p.country.name, p.country.path]], h: `Climbing gyms in ${esc(p.name)}`, p: `${p.gyms.length} gyms.` })}
<section class="gyms wrap"><h2 class="sr">All gyms in ${esc(p.name)}</h2><ul class="gym-list">${p.gyms.map((g) => row(g)).join('')}</ul>${credit}</section>
${get(p.name)}
${close.length ? `<section class="cities wrap"><h2 class="wide h2">Close by</h2><ul class="grid-links">${close.map((x) => `<li><a href="${x.city.path}"><b>${esc(x.city.name)}</b><span>${n(x.city.gyms.length, 'gym', 'gyms')} · ${x.km} km</span></a></li>`).join('')}</ul></section>` : ''}`,
  };
}

// Wikipedia, "Grade (climbing)", bouldering comparison (read December 29, 2026). ClimbPals shows the first of each pair.
export const GRADES = [['VB', '3'], ['V0', '4'], ['V1', '5'], ['V2', '5+'], ['V3', '6A', '6A+'], ['V4', '6B', '6B+'], ['V5', '6C', '6C+'], ['V6', '7A'], ['V7', '7A+'], ['V8', '7B', '7B+'], ['V9', '7C'], ['V10', '7C+'], ['V11', '8A'], ['V12', '8A+'], ['V13', '8B'], ['V14', '8B+'], ['V15', '8C'], ['V16', '8C+'], ['V17', '9A']];
const font = (g) => g.slice(1).join(' / ');
function converter() {
  const faq = [
    ['What is V4 in Font grades?', 'V4 is 6B or 6B+ in Font.'], ['What is 7A in V grades?', '7A in Font is V6.'],
    ['Do V grades and Font grades match exactly?', 'From V9 (7C) up, one V grade is one Font grade. Below that, some V grades cover two Font grades, so take those as close, not exact.'],
    ['Is 6B in Font the same as 6b on a route?', 'No. Font grades are for boulders and are written with a capital letter. French route grades use small letters and are a different scale.'],
    ['Which one does ClimbPals use?', 'Both. Open your profile, tap the gear, then Grade scale, and choose V scale or Font.'],
  ];
  return {
    path: '/grade-converter/', title: 'Grade converter: V scale and Font', hero: true, description: 'Convert bouldering grades between the V scale and Font, from VB to V17 and from 3 to 9A. With the full table.',
    schema: [crumbs([['ClimbPals', '/'], ['Grade converter', '/grade-converter/']]), faqSchema(faq)],
    body: `<section class="convert on-paper" data-convert>
  ${paper('layers', { colour: 'plum', play: 'load', anchor: '#answer', ay: 0.5, outer: 0.5 })}
  <div class="wrap"><div class="words"><h1 class="wide h1">Grade converter</h1><p class="lead">Tap the grade you know.</p>
    <div class="from" role="group" aria-label="The scale you know"><button type="button" data-from="v" aria-pressed="true">V scale</button><button type="button" data-from="f" aria-pressed="false">Font</button></div>
    <div class="keys">${GRADES.map((g) => `<button type="button" data-v="${g[0]}" data-f="${font(g)}" aria-pressed="${g[0] === 'V4'}">${g[0]}</button>`).join('')}</div>
    <div class="keys" hidden>${GRADES.flatMap((g) => g.slice(1).map((f) => `<button type="button" data-v="${g[0]}" data-f="${f}" data-font="1" aria-pressed="false">${f}</button>`)).join('')}</div></div>
    <div class="answer card" id="answer" aria-live="polite"><p><span>V scale</span><b class="wide big-v">V4</b></p><p><span>Font</span><b class="wide big-f">6B / 6B+</b></p></div></div>
</section>
<section class="table wrap narrow"><h2 class="wide h2">The whole table</h2>
  <table class="grades"><thead><tr><th scope="col">V scale</th><th scope="col">Font</th></tr></thead><tbody>${GRADES.map((g) => `<tr data-v="${g[0]}"${g[0] === 'V4' ? ' class="on"' : ''}><th scope="row">${g[0]}</th><td>${font(g)}</td></tr>`).join('')}</tbody></table>
  <p class="fine">Comparison from <a class="link" href="https://en.wikipedia.org/wiki/Grade_(climbing)" rel="noopener">Wikipedia’s table of bouldering grades</a>. Grades are opinions: the same number can feel different from gym to gym.</p>
  <a class="more" href="/guides/v-grades-and-font-grades-compared/">Where the two scales come from</a>
</section>
${faqList('Questions about grades', faq)}
${closing('Log it in the grade you know', 'ClimbPals shows your climbs in V grades or Font.')}`,
  };
}
export default () => [index(), ...countries.map(country), ...cities.map(cityPage), converter()];
