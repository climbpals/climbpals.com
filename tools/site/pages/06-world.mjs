// The climbing gym map: our own numbers, from tools/world.py. The page other sites can link to.
import fs from 'node:fs';
import { ORIGIN } from '../config.mjs';
import { crumbs, esc, attr } from '../layout.mjs';
import { countries as listed, cities as pages, COUNT } from '../gyms.mjs';
import { worldMap } from '../papermap.mjs';
import { closing, faqList, faqSchema } from '../parts.mjs';

export default function ({ ROOT }) {
  const w = JSON.parse(fs.readFileSync(ROOT + '/tools/site/data/world.json', 'utf8'));
  const link = Object.fromEntries(listed.map((c) => [c.cc, c.path])), cityLink = (c) => pages.find((p) => p.name === c.name && p.country.cc === c.cc)?.path || link[c.cc];
  const top = w.cities.slice(0, 15), per = w.countries.filter((c) => c.n >= 20 && c.people).map((c) => ({ ...c, per: c.n / c.people * 1e6 })).sort((a, b) => b.per - a.per), of = (n) => w.cities.find((c) => c.name === n) || {};
  const land = (n) => w.countries.find((c) => c.name === n)?.n;
  const bars = (rows, max) => `<ol class="bars">${rows.map((r) => `<li style="--v:${(r.v / max).toFixed(3)}"><a href="${r.url}"><b>${esc(r.name)}</b><i aria-hidden="true"></i><span class="wide num">${r.text}</span></a></li>`).join('')}</ol>`;
  const faq = [
    ['How many climbing gyms are there in the world?', `We know of more than ${COUNT.gyms.replace('+', '')}, in ${COUNT.exactCountries} countries. The real number is higher, because no list has them all.`],
    ['Which city has the most climbing gyms?', `${top[0].name}, with ${top[0].n} inside a 15 km circle. ${top[1].name} is next with ${top[1].n}, then ${top[2].name} with ${top[2].n}.`],
    ['How many climbing gyms are there in the United States?', `Our list has ${land('United States')}, more than in any other country.`],
    ['How many climbing gyms are there in Canada?', `Our list has ${land('Canada')}. Toronto and the towns around it have ${of('Toronto').n || pages.find((p) => p.name === 'Toronto').gyms.length} of them.`],
  ];
  const title = 'The world’s climbing gyms, mapped', description = `${top[0].name} has the most climbing gyms, ${per[0].name} and ${per[1].name} the most per person. ${COUNT.gyms} gyms in ${COUNT.exactCountries} countries, counted the same way everywhere.`;
  return [{
    path: '/climbing-gym-map/', title: 'How many climbing gyms are there? The world map', hero: true, description, type: 'article', updated: w.made, image: '/assets/guides/climbing-gym-map.jpg', imageAlt: 'A world map with the number of climbing gyms in ten cities',
    schema: [crumbs([['ClimbPals', '/'], ['Gyms', '/gyms/'], ['Climbing gym map', '/climbing-gym-map/']]), faqSchema(faq), { '@context': 'https://schema.org', '@type': 'Article', headline: title, description, datePublished: w.made, dateModified: w.made, image: ORIGIN + '/assets/guides/climbing-gym-map.jpg', mainEntityOfPage: ORIGIN + '/climbing-gym-map/', author: { '@type': 'Organization', name: 'ClimbPals', url: ORIGIN + '/' }, publisher: { '@type': 'Organization', name: 'ClimbPals' } }],
    body: `<section class="world"><div class="wrap"><h1 class="wide h1">The world’s climbing gyms</h1><p class="lead">More than ${COUNT.gyms.replace('+', '')} gyms in our list. Here are ten climbing cities, with the number of gyms in and around each one.</p>
  ${worldMap(w, cityLink, 'Map of the world with ten climbing cities')}</div></section>
<section class="rank wrap"><div class="say"><h2 class="wide h2">${esc(top[0].name)} has the most</h2><p class="lead">${top[0].n} gyms in a 15 km circle. We drew the same circle around every city, so where a city officially ends doesn’t matter.</p></div>
  ${bars(top.map((c) => ({ name: c.name === 'Tokyo' ? 'Tokyo and Yokohama' : c.name, v: c.n, text: c.n, url: cityLink(c) })), top[0].n)}</section>
<section class="rank wrap"><div class="say"><h2 class="wide h2">${esc(per[0].name)} and ${esc(per[1].name)} lead per person</h2><p class="lead">Climbing gyms for every million people.${per[0].per / per[1].per < 1.1 ? ' The two are almost level.' : ''} The United States has the most gyms of all, ${land('United States')}, but only ${per.find((c) => c.cc === 'US').per.toFixed(1)} per million.</p></div>
  ${bars(per.slice(0, 12).map((c) => ({ name: c.name, v: c.per, text: c.per.toFixed(1), url: link[c.cc] })), per[0].per)}</section>
<section class="table wrap narrow"><h2 class="wide h2">Every country</h2>
  <div class="scroll"><table class="grades all"><thead><tr><th scope="col">Country</th><th scope="col">Gyms</th><th scope="col">Per million people</th></tr></thead><tbody>${w.countries.map((c) => `<tr><th scope="row"><a href="${link[c.cc]}">${esc(c.name)}</a></th><td>${c.n}</td><td>${c.people && c.n >= 20 ? (c.n / c.people * 1e6).toFixed(1) : ''}</td></tr>`).join('')}</tbody></table></div>
  <p class="fine">Per person only where we know 20 gyms or more. The World Bank has no number for Taiwan.</p></section>
${faqList('Questions', faq)}
<section class="how wrap narrow" id="how"><h2 class="wide h2">How we counted</h2>
  <ul><li>The gyms come from the list in the ClimbPals app, made from <a class="link" href="https://www.openstreetmap.org/copyright" rel="noopener">© OpenStreetMap contributors</a>, <a class="link" href="https://github.com/aNorrah/OpenClimbingDatasets" rel="noopener">OpenClimbingDatasets</a>, <a class="link" href="https://overturemaps.org" rel="noopener">Overture Maps</a> and our own search, country by country. It includes public and club walls.</li>
  <li>Gyms listed twice count once. Walls without a name of their own are left out here.</li>
  <li>A city is a circle of 15 km, placed where it holds the most gyms.</li>
  <li>The list is better for some places than for others, so a city can have more gyms than we know. It’s most likely missing some in Asia and South America.</li>
  <li>People per country: <a class="link" href="https://data.worldbank.org/indicator/SP.POP.TOTL" rel="noopener">World Bank</a>, ${w.people_year}.</li></ul>
  <h3>Writing about climbing?</h3><p>You can use the maps and the numbers. Please link to this page and keep “© OpenStreetMap contributors”. <a class="link" href="/assets/guides/climbing-gym-map.jpg" download>Download the world map</a></p></section>
${closing('Your city should be higher?', 'Then a gym is missing. Tell us which one, and we add it.', '<div class="pair"><a class="btn primary" href="/gym/">Add a gym</a><a class="btn quiet" href="/gyms/">Find a gym</a></div>')}`,
  }];
}
