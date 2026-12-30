// The gym list, grouped into countries and cities, with their web addresses.
import fs from 'node:fs';
const rows = JSON.parse(fs.readFileSync(new URL('./data/gyms.json', import.meta.url), 'utf8'));
// Old gym addresses that now show a casino, a domain for sale or someone else's page: no link, or the gym's new address.
const dead = JSON.parse(fs.readFileSync(new URL('./data/dead-links.json', import.meta.url), 'utf8'));
const live = (u) => { try { return dead[new URL(u).hostname.toLowerCase().replace(/^www\./, '')] ?? u; } catch { return u; } };
export const slug = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l').replace(/Ł/g, 'L').replace(/ø/g, 'o').replace(/Ø/g, 'O').replace(/ß/g, 'ss').replace(/æ/g, 'ae').replace(/đ/g, 'd').replace(/ı/g, 'i').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const km = (a, b) => { const r = Math.PI / 180, x = (b.lng - a.lng) * r * Math.cos((a.lat + b.lat) / 2 * r), y = (b.lat - a.lat) * r; return Math.hypot(x, y) * 6371; };
const med = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];

export const gyms = rows.map(([name, address, city, country, cc, lat, lng, b, web]) => ({ name, address, city, country, cc, lat, lng, b: !!b, web: live(web) }));
const byC = new Map();
for (const g of gyms) { if (!byC.has(g.cc)) byC.set(g.cc, { cc: g.cc, name: g.country, slug: slug(g.country), gyms: [], cities: new Map() }); const c = byC.get(g.cc); c.gyms.push(g); if (g.city) { if (!c.cities.has(g.city)) c.cities.set(g.city, []); c.cities.get(g.city).push(g); } }
export const countries = [...byC.values()].sort((a, b) => a.name.localeCompare(b.name, 'en'));
export const cities = [];
for (const c of countries) {
  c.pages = [];
  for (const [name, all] of c.cities) {
    // Two towns can share a name (Portland in Oregon and in Maine): the page is for the one with the most gyms.
    const placed = all.filter((g) => g.lat || g.lng), around = placed.map((g) => placed.filter((o) => km(g, o) < 60)).sort((a, b) => b.length - a.length)[0] || [];
    const list = all.filter((g) => !(g.lat || g.lng) || around.includes(g));
    // A city gets its own page from three gyms up, when its name can be written in Latin letters.
    if (list.length < 3 || /[^\u0000-\u024f\u1e00-\u1eff’]/.test(name)) continue;
    const on = around;
    const p = { name, slug: slug(name), country: c, gyms: list, lat: on.length ? med(on.map((g) => g.lat)) : 0, lng: on.length ? med(on.map((g) => g.lng)) : 0 };
    if (!p.slug || c.pages.some((o) => o.slug === p.slug)) continue;
    p.path = `/gyms/${c.slug}/${p.slug}/`; c.pages.push(p); cities.push(p);
  }
  c.path = `/gyms/${c.slug}/`; c.pages.sort((a, b) => b.gyms.length - a.gyms.length || a.name.localeCompare(b.name, 'en'));
}
export const near = (p, n = 6) => cities.filter((o) => o !== p && o.lat).map((o) => [km(p, o), o]).filter((x) => x[0] < 200).sort((a, b) => a[0] - b[0]).slice(0, n).map((x) => ({ km: Math.round(x[0]), city: x[1] }));
export const city = (c, s) => cities.find((p) => p.country.slug === c && p.slug === s);
const floor = (n, by) => (Math.floor(n / by) * by).toLocaleString('en-US') + '+';
export const COUNT = { gyms: floor(gyms.length, 100), countries: floor(countries.length, 50), exact: gyms.length, exactCountries: countries.length };
// Cities named first: where ClimbPals is starting, then the biggest climbing cities.
export const FIRST = [['canada', 'toronto'], ['canada', 'vancouver'], ['united-states', 'new-york'], ['philippines', 'manila'], ['united-kingdom', 'london'], ['singapore', 'singapore'], ['south-korea', 'seoul'], ['japan', 'tokyo'], ['australia', 'sydney'], ['australia', 'melbourne'], ['canada', 'montreal'], ['united-states', 'salt-lake-city'], ['germany', 'berlin'], ['france', 'paris'], ['spain', 'madrid'], ['china', 'hong-kong']].map(([c, s]) => city(c, s)).filter(Boolean);
