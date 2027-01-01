#!/usr/bin/env node
// Guide pictures in ClimbPals' own look: the guide's subject on top in white, and sheets of paper stepping out from it,
// the way a grade does on the app's share card. Rules and the list of subjects: marketing/seo/PICTURES.md in the app repo.
//   node tools/covers/covers.mjs                 every cover in covers.json
//   node tools/covers/covers.mjs <slug> [...]    only these
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile, execFileSync } from 'node:child_process';
import { promisify } from 'node:util';
const run = promisify(execFile);
const HERE = path.dirname(new URL(import.meta.url).pathname), ROOT = path.join(HERE, '../..');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
// The same colours as the app: each one always means the same subject.
export const RAMP = {
  green: ['#0C1410', '#103322', '#1D7A49', '#4CC97F', '#BDF3CF'], pink: ['#140C11', '#34142A', '#8C2C5E', '#E5709F', '#FFC9DF'],
  amber: ['#13100A', '#35240B', '#9A6114', '#FFBC50', '#FFE5B5'], teal: ['#0A1214', '#0E2C32', '#1B6D78', '#46C0CD', '#C0F0F5'],
  purple: ['#100C18', '#2A1650', '#6233B8', '#A271F5', '#DCC8FF'], blue: ['#0A0F16', '#10253F', '#255C9B', '#6FB1F2', '#CBE4FF'],
  bone: ['#121213', '#28282B', '#66666C', '#C4C4CA', '#ECECEF'],
  year: ['#0C1410', '#103322', '#1D7A49', '#4CC97F', '#FFC560', '#F0779F', '#A271F5', '#CDEBF5'] };
const STOPS = [0, 0.2, 0.45, 0.74, 1];
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export function mix(name, t) { const c = RAMP[name], at = c.length === 5 ? STOPS : c.map((_, i) => i / (c.length - 1)); let i = 0; while (i < c.length - 2 && t > at[i + 1]) i++; const k = Math.max(0, Math.min(1, (t - at[i]) / (at[i + 1] - at[i]))), a = hex(c[i]), b = hex(c[i + 1]); return '#' + a.map((v, j) => Math.round(v + (b[j] - v) * k).toString(16).padStart(2, '0')).join(''); }
export const uri = (f) => `data:image/${f.endsWith('png') ? 'png' : 'webp'};base64,${fs.readFileSync(path.join(ROOT, f)).toString('base64')}`;
const W = 1200, H = 800, r1 = (n) => Math.round(n * 10) / 10;
const dot = (x, y, r) => `M${r1(x - r)},${r1(y)}a${r},${r} 0 1 0 ${2 * r},0a${r},${r} 0 1 0 ${-2 * r},0Z`;
const rect = (x, y, w, h, r) => `M${x + r},${y}h${w - 2 * r}a${r},${r} 0 0 1 ${r},${r}v${h - 2 * r}a${r},${r} 0 0 1 ${-r},${r}h${-(w - 2 * r)}a${r},${r} 0 0 1 ${-r},${-r}v${-(h - 2 * r)}a${r},${r} 0 0 1 ${r},${-r}Z`;

// A subject is a shape (what the sheets step out from) and what lies on top of it.
const SUBJECT = {
  word: ({ text, size = 330, y = 0 }) => { const lines = [].concat(text), lead = size * 0.86, top = H / 2 + size * 0.36 - ((lines.length - 1) * lead) / 2 + y; const t = lines.map((l, i) => `<tspan x="${W / 2}" y="${r1(top + i * lead)}">${l}</tspan>`).join(''); return { el: (a) => `<text class="w" font-size="${size}" text-anchor="middle" ${a}>${t}</text>`, on: `<text class="w" font-size="${size}" text-anchor="middle" fill="#fff">${t}</text>` }; },
  screens: ({ shots, w = 268 }) => { const h = w * 2622 / 1206, gap = 54, x0 = (W - shots.length * w - (shots.length - 1) * gap) / 2, y = 118, d = shots.map((_, i) => rect(x0 + i * (w + gap), y, w, h + 300, 40)).join(''); return { el: (a) => `<path d="${d}" ${a}/>`, on: shots.map((s, i) => { const x = x0 + i * (w + gap); return `<clipPath id="s${i}"><path d="${rect(x, y, w, h, 40)}"/></clipPath><path d="${rect(x - 8, y - 8, w + 16, h + 16, 48)}" fill="#0b0b0c" filter="url(#lift)"/><image href="${uri(`assets/app/${s}.webp`)}" x="${x}" y="${y}" width="${w}" height="${h}" clip-path="url(#s${i})" preserveAspectRatio="xMidYMin slice"/>`; }).join('') }; },
  steps: ({ rows }) => { const n = rows.length, w = 132, gap = 0, x0 = (W - n * w) / 2, base = 690, d = rows.map((_, i) => rect(x0 + i * w, base - 120 - i * 62, w + (i < n - 1 ? 40 : 0), 120 + i * 62 + 300, 18)).join(''); return { el: (a) => `<path d="${d}" ${a}/>`, on: `<path d="${d}" fill="#fff"/>` + rows.map(([a, b], i) => `<text class="w" x="${x0 + i * w + w / 2}" y="${base - 58 - i * 62}" font-size="42" text-anchor="middle" fill="#0f0f10">${a}</text><text class="b" x="${x0 + i * w + w / 2}" y="${base - 22 - i * 62}" font-size="27" text-anchor="middle" fill="#6b6b72">${b}</text>`).join('') }; },
};
export function svg(c) {
  const s = SUBJECT[c.kind](c), n = c.sheets || 11, first = c.first || 34, reach = c.reach || 1500, dark = c.dark ?? 0.1, light = c.light ?? 0.86; let rings = '';
  for (let i = 0; i < n; i++) { const t = i / (n - 1), sw = first + (reach - first) * Math.pow(1 - t, 1.55), col = mix(c.colour, dark + (light - dark) * Math.pow(t, 1.12)), a = `fill="${col}" stroke="${col}" stroke-width="${r1(sw)}" stroke-linejoin="round" stroke-linecap="round"`; rings += `<g filter="url(#${i ? 'lift' : 'none'})"><g filter="url(#cut${Math.min(3, Math.floor((1 - t) * 4))})">${s.el(a)}</g></g>`; }
  const cut = [0, 14, 34, 60].map((k, i) => `<filter id="cut${i}" filterUnits="userSpaceOnUse" x="-200" y="-200" width="1600" height="1200">${k ? `<feTurbulence type="fractalNoise" baseFrequency="0.0032" numOctaves="1" seed="${c.seed || 7}"/><feDisplacementMap in="SourceGraphic" scale="${k * 2}" xChannelSelector="R" yChannelSelector="G"/>` : '<feOffset/>'}</filter>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><defs>${cut}<filter id="none"><feOffset/></filter><filter id="lift" filterUnits="userSpaceOnUse" x="-200" y="-200" width="1600" height="1200"><feDropShadow dx="0" dy="9" stdDeviation="9" flood-color="#000" flood-opacity=".42"/></filter><filter id="soft"><feDropShadow dx="0" dy="6" stdDeviation="6" flood-opacity=".25"/></filter></defs><rect width="${W}" height="${H}" fill="${mix(c.colour, dark)}"/>${rings}${s.over || ''}<g filter="url(#lift)">${s.on}</g></svg>`;
}
export function page(body, w, h) { return `<!doctype html><meta charset="utf-8"><style>@font-face{font-family:"Climbpals Wide";src:url(data:font/woff2;base64,${fs.readFileSync(path.join(ROOT, 'assets/fonts/wide-black.woff2')).toString('base64')})}*{margin:0}html{padding-top:100px;background:#0f0f10}body{width:${w}px;height:${h}px;overflow:hidden;background:#0f0f10;position:relative}svg{width:${w}px;height:${h}px;display:block}.w{font-family:"Climbpals Wide";letter-spacing:-.005em}.b{font-family:-apple-system,system-ui;font-weight:600}i{position:absolute;inset:0;opacity:.17;mix-blend-mode:overlay;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='240'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2'/%3E%3CfeColorMatrix values='0 0 0 0 .5 0 0 0 0 .5 0 0 0 0 .5 1.5 0 0 0 -.3'/%3E%3C/filter%3E%3Crect width='240' height='240' filter='url(%23g)'/%3E%3C/svg%3E")}</style>${body}<i></i>`; }
// A place: its paper map from assets/maps, with the pins or numbers the gym page shows. `place` is the page's address.
const { cityMap, worldMap } = await import('../site/papermap.mjs'), { cities } = await import('../site/gyms.mjs');
const mapCss = fs.readFileSync(path.join(ROOT, 'tools/site/css/05-map.css'), 'utf8');
function mapPage(c, w, h) {
  const src = `file://${ROOT.replace(/\/$/, '')}/assets/maps/${c.place}.svg`, city = cities.find((p) => `${p.country.slug}/${p.slug}` === c.place);
  const map = c.place === 'world' ? worldMap(JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/site/data/world.json'), 'utf8')), () => '#', '', src) : cityMap(c.place, city.gyms, '', src);
  return page(`<style>:root{--sans:-apple-system,system-ui,sans-serif;--line:transparent;--pad:0px}${mapCss} .map-box,.is-world{position:absolute;width:${w}px;height:${h}px!important;max-height:none;border-radius:0;--h:${h}px} .map-stage,.is-world .map-stage{width:${Math.max(w, Math.ceil(h * 14 / 9))}px!important} .pin svg{width:46px;height:63px;margin:-20px 0 0 -7px} a{text-decoration:none}</style>${map}<small style="position:absolute;right:14px;bottom:10px;font:500 15px system-ui,sans-serif;color:#D5D8DE;text-shadow:0 0 4px #000">© OpenStreetMap contributors</small>`, w, h);
}
export async function draw(html, w, h, png, k = 0) { const f = png.replace(/\.png$/, '.html'); fs.writeFileSync(f, html); await run(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', `--user-data-dir=${path.join(os.tmpdir(), 'climbpals-covers-' + k)}`, `--window-size=${w},${h + 200}`, '--force-device-scale-factor=2', `--screenshot=${png}`, '--virtual-time-budget=1500', 'file://' + f], { timeout: 40000 });
  // Chrome sometimes leaves the last few lines of a window blank, so the window is taller and only its middle is kept.
  execFileSync('sips', ['-c', String(h * 2), String(w * 2), png], { stdio: 'ignore' }); }
if (process.argv[1] === new URL(import.meta.url).pathname) {
  const all = JSON.parse(fs.readFileSync(path.join(HERE, 'covers.json'), 'utf8')), pick = process.argv.slice(2).filter((a) => !a.startsWith('--')), out = (process.argv.find((a) => a.startsWith('--out=')) || '').slice(6) || path.join(ROOT, 'assets/guides'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'covers-'));
  const jobs = Object.entries(all).filter(([slug]) => !pick.length || pick.includes(slug)), wanted = pick.find((x) => !all[x]);
  if (wanted) throw new Error(`"${wanted}" isn't in covers.json`);
  await Promise.all([0, 1, 2].map(async (k) => {
    for (let job; (job = jobs.shift());) {
      const [slug, c] = job, map = c.kind === 'map', art = (w, h) => (map ? mapPage(c, w, h) : page(svg(c), w, h)), png = path.join(tmp, k + '.png');
      await draw(art(1200, 800), 1200, 800, png, k); execFileSync('cwebp', ['-quiet', '-q', '84', '-resize', '1200', '800', png, '-o', path.join(out, slug + '.webp')]);
      await draw(art(1200, 630), 1200, 630, png, k); execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '84', '-z', '630', '1200', png, '--out', path.join(out, slug + '.jpg')], { stdio: 'ignore' });
      console.log(slug);
    }
  }));
  fs.rmSync(tmp, { recursive: true });
}
