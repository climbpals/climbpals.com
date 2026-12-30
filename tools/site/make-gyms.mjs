#!/usr/bin/env node
// Makes tools/site/data/gyms.json, the gym list behind /gyms/. Input: a JSON array exported from the app's gyms table, one row each:
// [name, address, city, country, country_code, lat, lng, bouldering 0/1, website, checked 0/1]   (kind = 'gym' and active only, never people's own spots)
// checked = source 'manual': a person or our own research looked at it, so it is listed whatever it is called.
//   node tools/site/make-gyms.mjs <export.json>
// The app's list also holds crags, school halls and playgrounds. Only places that look like a real gym are listed on the web.
import fs from 'node:fs';
const rows = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const OUTDOOR = /climbing area|falesia|falaise|falaises|sektor|\bsector\b|site d.escalade|carri[eè]re|plezali[sš][cč]e|buttress|klettergarten|kletterpark|klettersteig|via ferrata|adventure park|parc (aventure|acrobranche)|accro|crag|cliff|quarry|\bcava\b|\bparete\b|\brocca\b|rocher|cave trail|gymnase|salle multisports|sporthalle|turnhalle|playground|spielplatz|school of|high school|\bcorde\b|ropes course|hochseil|kletterwald|zipline|guides?\b|p[eé]tanque|карьер|скал[аы]\b|trampolin|eisklett|ice climb|\bcamping\b|sports? hall|hala sportowa|widowiskowo/i;
const GYMNAME = /climb|boulder|bloc|block|kletter|escalad|arrampic|rocodrom|rocódrom|lezeck|wspinacz|wspinak|скалодром|болдер|ボルダ|クライミング|클라이밍|볼더|攀|岩馆|岩館|gym\b|klatre|kl[aä]ttr|kiipeily|klim|falmász|plezal|tırmanış/i;
const CHAIN = /^curves\b|anytime fitness|planet fitness|crossfit|\byoga\b|24 hour fitness|la fitness|gold's gym|life ?time fitness|\bymca\b|\bywca\b/i;
const NAMES = { // the name people search for in English
  'Wien': 'Vienna', 'München': 'Munich', 'Roma': 'Rome', 'Praha': 'Prague', 'Warszawa': 'Warsaw', 'Köln': 'Cologne', 'Milano': 'Milan', 'Torino': 'Turin', 'Firenze': 'Florence', 'Napoli': 'Naples', 'Venezia': 'Venice', 'Genova': 'Genoa', 'Lisboa': 'Lisbon', 'København': 'Copenhagen', 'Göteborg': 'Gothenburg', 'Sevilla': 'Seville', 'Genève': 'Geneva', 'București': 'Bucharest', 'Kraków': 'Krakow', 'Wrocław': 'Wroclaw', 'Poznań': 'Poznan', 'Łódź': 'Lodz', 'Gdańsk': 'Gdansk', 'Nürnberg': 'Nuremberg', 'Hannover': 'Hanover', 'Gent': 'Ghent', 'Antwerpen': 'Antwerp', 'Bruxelles': 'Brussels', 'Brussel': 'Brussels', 'Den Haag': 'The Hague', "'s-Gravenhage": 'The Hague', 'Zaragoza': 'Zaragoza', 'Montréal': 'Montreal', 'Québec': 'Quebec City', 'Luzern': 'Lucerne', 'Frankfurt am Main': 'Frankfurt', 'Ciudad de México': 'Mexico City', 'Palma': 'Palma de Mallorca',
  'Москва': 'Moscow', 'Санкт-Петербург': 'Saint Petersburg', 'Екатеринбург': 'Yekaterinburg', 'Владивосток': 'Vladivostok', 'Новосибирск': 'Novosibirsk', 'Казань': 'Kazan', 'Мінск': 'Minsk', 'Минск': 'Minsk', 'Београд': 'Belgrade', 'Beograd': 'Belgrade', 'Київ': 'Kyiv', 'Львів': 'Lviv', 'София': 'Sofia', 'Երեւան': 'Yerevan', 'Երևան': 'Yerevan', 'ქუთაისი': 'Kutaisi', 'თბილისი': 'Tbilisi', 'Θεσσαλονίκη': 'Thessaloniki', 'Αθήνα': 'Athens', 'ירושלים': 'Jerusalem', 'תל אביב-יפו': 'Tel Aviv',
  '台北市': 'Taipei', '臺北市': 'Taipei', '新北市': 'New Taipei', '桃園市': 'Taoyuan', '台中市': 'Taichung', '臺中市': 'Taichung', '台南市': 'Tainan', '臺南市': 'Tainan', '高雄市': 'Kaohsiung', '新竹市': 'Hsinchu', '서울특별시': 'Seoul', '서울': 'Seoul', '부산광역시': 'Busan', '대구광역시': 'Daegu', '인천광역시': 'Incheon', '대전광역시': 'Daejeon', '광주광역시': 'Gwangju', 'กรุงเทพมหานคร': 'Bangkok', 'Алматы': 'Almaty', '上海': 'Shanghai', '上海市': 'Shanghai', '北京': 'Beijing', '北京市': 'Beijing', '成都市': 'Chengdu', '深圳市': 'Shenzhen', '广州市': 'Guangzhou', '杭州市': 'Hangzhou',
  'Brooklyn': 'New York', 'Long Island City': 'New York', 'Queens': 'New York', 'Bronx': 'New York', 'Manhattan': 'New York', 'Staten Island': 'New York', 'New York City': 'New York',
  'Kowloon': 'Hong Kong', 'New Territories': 'Hong Kong',
  'Красноярск': 'Krasnoyarsk', 'Челябинск': 'Chelyabinsk', 'دبي': 'Dubai', 'أبو ظبي': 'Abu Dhabi', 'วัฒนา': 'Bangkok', 'บางละมุง': 'Pattaya', 'Quận Tây Hồ': 'Hanoi', 'Hà Nội': 'Hanoi', '단원구': 'Ansan', '영통구': 'Suwon' };
const JP = { '札幌': 'Sapporo', '仙台': 'Sendai', '千葉': 'Chiba', 'さいたま': 'Saitama', '横浜': 'Yokohama', '川崎': 'Kawasaki', '名古屋': 'Nagoya', '京都': 'Kyoto', '大阪': 'Osaka', '堺': 'Sakai', '神戸': 'Kobe', '広島': 'Hiroshima', '福岡': 'Fukuoka', '北九州': 'Kitakyushu', '静岡': 'Shizuoka', '浜松': 'Hamamatsu', '新潟': 'Niigata', '岡山': 'Okayama', '熊本': 'Kumamoto', '相模原': 'Sagamihara', '宇都宮': 'Utsunomiya', '松山': 'Matsuyama', '厚木': 'Atsugi', '八王子': 'Hachioji', '金沢': 'Kanazawa', '長野': 'Nagano', '那覇': 'Naha', '岐阜': 'Gifu', '高崎': 'Takasaki', '前橋': 'Maebashi', '水戸': 'Mito', 'つくば': 'Tsukuba', '伊勢崎': 'Isesaki', '伊那': 'Ina', '倉敷': 'Kurashiki', '函館': 'Hakodate', '加古川': 'Kakogawa', '姫路': 'Himeji', '小田原': 'Odawara', '川口': 'Kawaguchi', '新座': 'Niiza', '春日部': 'Kasukabe', '立川': 'Tachikawa', '船橋': 'Funabashi', '越谷': 'Koshigaya', '高松': 'Takamatsu' };
const WARDS = /^(千代田|中央|港|新宿|文京|台東|墨田|江東|品川|目黒|大田|世田谷|渋谷|中野|杉並|豊島|北|荒川|板橋|練馬|足立|葛飾|江戸川)区$/; // Tokyo
const COUNTRY = { 'Kingdom of the Netherlands': 'Netherlands', 'Kingdom of Denmark': 'Denmark', 'Republic of Ireland': 'Ireland', 'Republic of Cyprus': 'Cyprus' };
// Big cities whose gyms are filed under many suburbs: everything this close (km) counts as the city.
const METRO = [['PH', 'Manila', 14.6, 121.04, 21], ['AU', 'Sydney', -33.87, 151.15, 26], ['AU', 'Melbourne', -37.82, 145.0, 26], ['JP', 'Tokyo', 35.69, 139.72, 13], ['SG', 'Singapore', 1.35, 103.82, 40], ['CN', 'Hong Kong', 22.36, 114.13, 30], ['KR', 'Seoul', 37.56, 126.99, 15]];
const km = (a, b, c, d) => { const r = Math.PI / 180, x = (d - b) * r * Math.cos((a + c) / 2 * r), y = (c - a) * r; return Math.hypot(x, y) * 6371; };
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]+/gu, '');

let list = rows.map(([name, address, city, country, cc, lat, lng, b, web, ok]) => ({ name: name.replace(/\s+/g, ' ').trim(), address: address.replace(/\s+/g, ' ').trim(), city: city.trim(), country: COUNTRY[country] || country, cc, lat: +lat, lng: +lng, b: +b, web: web.trim(), ok: !!ok }))
  .filter((g) => g.name.length > 1 && (g.ok || !OUTDOOR.test(g.name) && !CHAIN.test(g.name) && (g.web || ((g.b || g.address) && GYMNAME.test(g.name)))));
// A few rows have no country: take it from another gym in the same city, when only one country has that city.
const where = {}; for (const g of list) if (g.cc && g.city) (where[g.city] ||= new Set()).add(g.cc + '|' + g.country);
list = list.filter((g) => { if (g.cc) return true; const s = where[g.city]; if (s?.size !== 1) return false; [g.cc, g.country] = [...s][0].split('|'); return true; });
for (const g of list) {
  g.local = g.city;
  let c = g.city; const jp = g.cc === 'JP' && c.match(/^(.+?)市/); if (jp && JP[jp[1]]) c = JP[jp[1]];
  if (g.cc === 'JP' && WARDS.test(c) && (!g.lat || g.lat > 35.4 && g.lat < 35.9 && g.lng > 139.5 && g.lng < 140)) c = 'Tokyo';
  c = NAMES[c] || c; if (c && c === c.toUpperCase() && /^[A-Z .'-]+$/.test(c) && c.length > 3) c = c.toLowerCase().replace(/(^|[ '-])([a-z])/g, (m, a, x) => a + x.toUpperCase());
  if (/^[a-z]/.test(c)) c = c[0].toUpperCase() + c.slice(1);
  if (g.lat || g.lng) for (const [cc, n, la, ln, r] of METRO) if (cc === g.cc && km(g.lat, g.lng, la, ln) < r) c = n;
  g.city = c;
}
// The same gym twice: same name and city, and either the same address or close by.
const kept = []; const byKey = {};
for (const g of list.sort((a, b) => (b.web ? 2 : 0) + (b.address ? 1 : 0) + b.b - ((a.web ? 2 : 0) + (a.address ? 1 : 0) + a.b))) {
  const k = g.cc + norm(g.name); const twin = (byKey[k] ||= []).find((o) => (o.city === g.city && (norm(o.address) === norm(g.address) || !g.address || !o.address)) || ((g.lat || g.lng) && km(o.lat, o.lng, g.lat, g.lng) < 1.5));
  if (twin) { twin.b ||= g.b; if (!twin.city) twin.city = g.city; if (!twin.address) twin.address = g.address; continue; }
  byKey[k].push(g); kept.push(g);
}
// No city given: the nearest city that has at least three gyms, within 6 km.
const cities = {}; for (const g of kept) if (g.city && (g.lat || g.lng)) (cities[g.cc + '|' + g.city] ||= []).push(g);
const med = (a) => a.sort((x, y) => x - y)[a.length >> 1];
const centres = Object.entries(cities).filter(([, l]) => l.length >= 3).map(([k, l]) => ({ k, lat: med(l.map((g) => g.lat)), lng: med(l.map((g) => g.lng)) }));
let placed = 0; for (const g of kept) if (!g.city && (g.lat || g.lng)) { const n = centres.filter((c) => c.k.startsWith(g.cc + '|')).map((c) => [km(c.lat, c.lng, g.lat, g.lng), c]).sort((a, b) => a[0] - b[0])[0]; if (n && n[0] < 6) { g.city = n[1].k.slice(3); placed++; } }
const web = (u) => { try { const x = new URL(/^https?:/.test(u) ? u : 'https://' + u); for (const k of [...x.searchParams.keys()]) if (/^utm_|fbclid|gclid/.test(k)) x.searchParams.delete(k); return x.href.replace(/\?$/, ''); } catch { return ''; } };
const out = kept.sort((a, b) => a.country.localeCompare(b.country, 'en') || a.city.localeCompare(b.city, 'en') || a.name.localeCompare(b.name, 'en')).map((g) => [g.name, g.address, g.city, g.country, g.cc, g.lat, g.lng, g.b, web(g.web)]);
fs.writeFileSync(new URL('./data/gyms.json', import.meta.url), '[\n' + out.map((r) => JSON.stringify(r)).join(',\n') + '\n]\n');
console.log(`${rows.length} rows in, ${out.length} gyms out, ${new Set(out.map((g) => g[4])).size} countries, ${placed} placed by map`);
const n = {}; for (const g of out) if (g[2]) n[g[4] + ' ' + g[2]] = (n[g[4] + ' ' + g[2]] || 0) + 1; const top = Object.entries(n).sort((a, b) => b[1] - a[1]); console.log(top.filter((x) => x[1] >= 3).length, 'cities with 3+'); console.log(top.slice(0, 70).map((x) => x.join(' ')).join(', '));
console.log('not latin, 3+:', top.filter((x) => x[1] >= 3 && /[^\u0000-\u024f]/.test(x[0])).map((x) => x.join(' ')).join(', '));
