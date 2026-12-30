// Gyms: all countries, one page a country, one page a city with three gyms or more. And the grade converter.
import { EMAIL } from '../config.mjs';
import { paper, storeButton, crumbs, esc, attr } from '../layout.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { gyms, slug, countries, cities, near, FIRST, COUNT } from '../gyms.mjs';
import { cityMap, countryMap, mapScript } from '../papermap.mjs';
import { closing, faqList, faqSchema } from '../parts.mjs';

const n = (x, one, many) => `${x.toLocaleString('en-US')} ${x === 1 ? one : many}`;
const the = (name) => (/^(United|Netherlands|Philippines|Czech Republic|Bahamas|Maldives)/.test(name) ? 'the ' : '') + name;
const top = ({ trail, h, p, extra = '', real }) => `<section class="page-top ${real ? ' with-map' : ' on-paper'}">
  ${real ? '' : paper('stacks', { colour: 'blue', hi: 0.42 })}
  <div class="wrap">${trail ? `<nav class="trail" aria-label="Where you are">${trail.map(([t, u]) => `<a href="${u}">${esc(t)}</a>`).join('')}</nav>` : ''}<h1 class="wide h1">${h}</h1><p class="lead">${p}</p>${extra}</div>
  ${real ? `<div class="wrap">${real}</div>` : ''}
</section>`;
const map = (g) => `https://maps.apple.com/?q=${encodeURIComponent(g.name)}${g.lat || g.lng ? `&amp;ll=${g.lat},${g.lng}` : `&amp;near=${encodeURIComponent(g.city || g.country)}`}`;
const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return 'Website'; } };
// Every gym has its own spot on its page (#g-name), so search can take people straight to it.
const taken = new Set();
for (const g of gyms) { const base = `g-${slug(g.name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'gym'}`; let id = base, i = 2; while (taken.has(g.cc + id)) id = `${base}-${i++}`; taken.add(g.cc + id); g.id = id; }
const row = (g, withCity) => `<li id="${g.id}"><h3>${esc(g.name)}</h3><p>${esc([g.address, withCity && !g.address.includes(g.city) ? g.city : ''].filter(Boolean).join(', ')) || (g.city ? esc(g.city) : 'See the map for the place')}</p><p class="act">${g.b ? '<span class="tag">Bouldering</span>' : ''}${g.web ? `<a class="link" href="${attr(g.web)}" rel="nofollow noopener">${esc(host(g.web))}</a>` : ''}<a class="link" href="${map(g)}" rel="nofollow noopener" aria-label="Map of ${attr(g.name)}">Map</a></p></li>`;
const credit = `<p class="fine credit">The list is made from <a class="link" href="https://www.openstreetmap.org/copyright" rel="noopener">© OpenStreetMap contributors</a>, <a class="link" href="https://github.com/aNorrah/OpenClimbingDatasets" rel="noopener">OpenClimbingDatasets</a>, <a class="link" href="https://overturemaps.org" rel="noopener">Overture Maps</a> and our own search, and can be out of date. Check the gym’s own website before you go. A gym missing? <a class="link" href="/gym/">Tell us</a>. Something wrong? Write to <a class="link" href="mailto:${EMAIL}">${EMAIL}</a>.</p>`;
const PALS = ['koala', 'red-panda', 'sloth', 'snow-leopard', 'tree-frog', 'squirrel', 'giant-panda', 'monkey', 'gecko', 'bighorn-sheep'];
const get = (where) => `<section class="get-app wrap"><div class="card"><img class="sit" src="/assets/mascots/${PALS[[...where].reduce((a, c) => a + c.charCodeAt(0), 0) % PALS.length]}.png" width="160" height="160" alt="" loading="lazy"><h2 class="wide h2">Climbing in ${esc(where)}?</h2><p class="lead">Log your climbs at any of these gyms, and find or host a session there.</p>${storeButton()}</div></section>`;
const list = (gyms, path) => ({ '@context': 'https://schema.org', '@type': 'ItemList', numberOfItems: gyms.length, itemListElement: gyms.slice(0, 60).map((g, i) => ({ '@type': 'ListItem', position: i + 1, item: { '@type': 'ExerciseGym', name: g.name, ...(g.web ? { url: g.web } : {}), address: { '@type': 'PostalAddress', ...(g.address ? { streetAddress: g.address } : {}), ...(g.city ? { addressLocality: g.city } : {}), addressCountry: g.cc }, ...(g.lat || g.lng ? { geo: { '@type': 'GeoCoordinates', latitude: g.lat, longitude: g.lng } } : {}) } })) });

function index() {
  const big = [...cities].sort((a, b) => b.gyms.length - a.gyms.length || a.name.localeCompare(b.name, 'en'));
  const firsts = new Set(FIRST);
  return {
    path: '/gyms/', title: 'Climbing gyms by city', hero: true, description: `Find a climbing gym near you: ${COUNT.gyms} gyms in ${COUNT.exactCountries} countries, by city, with addresses and websites.`,
    schema: [crumbs([['ClimbPals', '/'], ['Gyms', '/gyms/']])],
    body: `${top({ h: 'Find your climbing gym', p: `${COUNT.exact.toLocaleString('en-US')} gyms in ${COUNT.exactCountries} countries.`, extra: `<form class="find gym-find" id="gym-find" hidden role="search"><label class="sr" for="q">Gym, city or country</label><input id="q" type="search" placeholder="Gym, city or country" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"><button class="btn quiet" type="button" id="near" aria-pressed="false"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M21 3 3 10.5l7.5 3L13.5 21z"/></svg>Near me</button></form>` })}
<section class="gyms wrap" id="found" hidden><p class="lead" id="found-say" role="status"></p><ul class="grid-links" id="found-cities"></ul><ul class="gym-list" id="found-gyms"></ul>
  <div class="missing"><p class="lead">Can’t find your gym?</p><a class="btn quiet" id="found-add" href="/gym/">Tell us</a></div>
  <p class="fine">© <a class="link" href="https://www.openstreetmap.org/copyright" rel="noopener">OpenStreetMap contributors</a>, OpenClimbingDatasets and Overture Maps.</p></section>
<div id="browse"><section class="cities wrap" id="cities"><h2 class="wide h2">Cities</h2>
  <ul class="grid-links">${[...FIRST, ...big.filter((c) => !firsts.has(c))].map((c, i) => `<li ${i >= 48 ? ' class="more-city"' : ''}><a href="${c.path}"><b>${esc(c.name)}</b><span>${n(c.gyms.length, 'gym', 'gyms')}${(firsts.has(c) && !['Hong Kong', c.country.name].includes(c.name)) || cities.some((o) => o !== c && o.name === c.name) ? ` · ${esc(c.country.name)}` : ''}</span></a></li>`).join('')}</ul>
  <button class="btn quiet" type="button" id="all-cities" hidden>All ${cities.length} cities</button>
  <a class="more" href="/climbing-gym-map/">See the world map</a>
</section>
<section class="cities wrap"><h2 class="wide h2">Countries</h2>
  <ul class="grid-links">${countries.map((c) => `<li><a href="${c.path}"><b>${esc(c.name)}</b><span>${n(c.gyms.length, 'gym', 'gyms')}</span></a></li>`).join('')}</ul>
  ${credit}
</section></div>
${closing('Yours isn’t here?', 'Tell us which gym is missing. We check it, then add it.', '<a class="btn primary" href="/gym/">Add your gym</a>')}`,
  };
}
function country(c) {
  const groups = [...c.cities.entries()].sort((a, b) => a[0].localeCompare(b[0], 'en')), rest = c.gyms.filter((g) => !g.city), paged = new Set(c.pages.flatMap((p) => p.gyms));
  // Cities with their own page are linked, not repeated here.
  const small = groups.map(([name, l]) => [name, l.filter((g) => !paged.has(g))]).filter(([, l]) => l.length);
  const thin = c.gyms.length < 3;
  return {
    path: c.path, title: `Climbing gyms in ${the(c.name)}`, hero: true, noindex: thin, description: `${n(c.gyms.length, 'climbing gym', 'climbing gyms')} in ${the(c.name)}${c.pages.length ? `, including ${c.pages.slice(0, 3).map((p) => p.name).join(', ')}` : ''}. Addresses, websites and which ones have bouldering.`,
    schema: [crumbs([['ClimbPals', '/'], ['Gyms', '/gyms/'], [c.name, c.path]])],
    body: `${top({ trail: [['Gyms', '/gyms/']], h: `Climbing gyms in ${esc(the(c.name))}`, p: `${n(c.gyms.length, 'gym', 'gyms')}.`, real: countryMap(c, `Map of the climbing gyms in ${the(c.name)}`) })}
${c.pages.length ? `<section class="cities wrap"><h2 class="wide h2">Cities</h2><ul class="grid-links">${c.pages.map((p) => `<li><a href="${p.path}"><b>${esc(p.name)}</b><span>${n(p.gyms.length, 'gym', 'gyms')}</span></a></li>`).join('')}</ul></section>` : ''}
<section class="gyms wrap"><h2 class="wide h2">${c.pages.length ? 'Everywhere else' : 'All gyms'}</h2>
  ${small.length ? `<ul class="gym-list">${small.flatMap(([, l]) => l.map((g) => row(g, true))).join('')}${rest.map((g) => row(g, true)).join('')}</ul>` : rest.length ? `<ul class="gym-list">${rest.map((g) => row(g, true)).join('')}</ul>` : '<p class="lead">Every gym we know here is in one of the cities above.</p>'}
  ${credit}
</section>
${get(the(c.name))}`,
  };
}
// Two short facts from the list itself.
const facts = (p) => { const b = p.gyms.filter((g) => g.b).length; return `${p.gyms.length} gyms${b > 1 ? `, ${b} with bouldering listed` : ''}.`; };
function cityPage(p) {
  const close = near(p);
  return {
    path: p.path, title: `Climbing gyms in ${p.name}${p.name === p.country.name ? '' : `, ${p.country.name}`}`, hero: true, description: `${p.gyms.length} climbing gyms in ${p.name}: ${p.gyms.slice(0, 3).map((g) => g.name).join(', ')} and more. Addresses, websites and bouldering.`.slice(0, 200),
    schema: [crumbs([['ClimbPals', '/'], ['Gyms', '/gyms/'], [p.country.name, p.country.path], [p.name, p.path]]), list(p.gyms, p.path)],
    body: `${top({ trail: [['Gyms', '/gyms/'], [p.country.name, p.country.path]], h: `Climbing gyms in ${esc(p.name)}`, p: facts(p), real: cityMap(`${p.country.slug}/${p.slug}`, p.gyms, `Map of the climbing gyms in ${p.name}`) })}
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
// "Can't find your gym?": the same questions as in the app, sent to the same list (gym-request function, docs/gym-requests.md in the app repo).
const add = () => ({
  path: '/gym/', title: 'Can’t find your gym?', description: 'Tell us which climbing gym is missing. We check each one, then add it to ClimbPals and this website.', main: 'class="doc"',
  schema: [crumbs([['ClimbPals', '/'], ['Gyms', '/gyms/'], ['Add a gym', '/gym/']])],
  body: `  <div class="wrap"><a class="back" href="/gyms/">← Gyms</a>
    <h1>Can’t find your gym?</h1>
    <p class="intro">Tell us which one is missing. We check it, then add it.</p>
    <form class="ask" id="ask" novalidate>
      <label class="field"><span>Gym name</span><input name="name" maxlength="120" autocomplete="off" autocapitalize="words" spellcheck="false" required></label>
      <label class="field"><span>City</span><input name="city" maxlength="80" autocomplete="address-level2" autocapitalize="words" required></label>
      <label class="field"><span>Address or website <em>optional</em></span><input name="details" maxlength="500" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="Street, or a link to the gym"></label>
      <label class="field"><span>Note <em>optional</em></span><textarea name="note" maxlength="500" rows="3" placeholder="Anything that helps us find it"></textarea></label>
      <div class="hp" aria-hidden="true"><label>Leave this empty <input name="trap" tabindex="-1" autocomplete="off"></label></div>
      <p class="status" id="ask-status" role="status"></p>
      <button class="btn primary" type="submit">Send</button>
    </form>
    <div class="sent" id="sent" tabindex="-1" hidden><img src="/assets/mascots/gecko.png" width="160" height="160" alt=""><h2>Thanks. We’ll check it.</h2><p id="sent-text">Then it shows up in the app’s gym search and here.</p><button class="btn quiet" type="button" id="again">Add another gym</button></div>
  </div>`,
});
// What the search on /gyms/ looks through: [name, city, country number, page number, spot, lat, lng, bouldering].
function searchData(ROOT) {
  const pages = [], at = new Map(), cs = countries.map((c) => c.name), no = new Map(countries.map((c, i) => [c.cc, i])), ofCity = new Map(cities.flatMap((c) => c.gyms.map((g) => [g, c])));
  const g = gyms.map((x) => { const p = (ofCity.get(x) || countries[no.get(x.cc)]).path; if (!at.has(p)) { at.set(p, pages.length); pages.push(p); } return [x.name, x.city, no.get(x.cc), at.get(p), x.id, +(+x.lat).toFixed(3), +(+x.lng).toFixed(3), x.b ? 1 : 0]; });
  const file = path.join(ROOT, 'assets/data/gyms.json'), text = JSON.stringify({ countries: cs.map((n, i) => [n, countries[i].path, countries[i].gyms.length]), cities: cities.map((c) => [c.name, no.get(c.country.cc), c.path, c.gyms.length]), pages, gyms: g });
  fs.mkdirSync(path.dirname(file), { recursive: true });
  if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== text) fs.writeFileSync(file, text);
}
export default ({ ROOT, v }) => (searchData(ROOT), [index(), add(), ...[...countries.map(country), ...cities.map(cityPage)].map((p) => ({ ...p, paper: false, script: mapScript(v) })), converter()]);
