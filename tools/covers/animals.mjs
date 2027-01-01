#!/usr/bin/env node
// The climbing style test's pictures for links (1200 x 630): each animal's own outline cut out of paper with the sheets
// stepping out from it, and the test's own with a profile. The story picture is drawn on the page (assets/js/site.js).
//   node tools/covers/animals.mjs [key ...]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { draw, mix, page, uri } from './covers.mjs';
import { shapeOf, spot, web } from '../site/style-shape.mjs';
import { MARK_BOX } from '../site/mark.mjs';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..'), OUT = path.join(ROOT, 'assets/style');
const { animals, axes } = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/site/data/animals.json'), 'utf8'));
const MARK = fs.readFileSync(path.join(ROOT, 'assets/img/mark.svg'), 'utf8').match(/<symbol[\s\S]*<\/symbol>|<path[\s\S]*?\/>/)[0], [MW, MH] = MARK_BOX.split(' ').map(Number);
const mark = (h) => `<svg style="width:${h * MW / MH}px;height:${h}px;color:#fff" viewBox="0 0 ${MW} ${MH}" fill="currentColor"><defs>${MARK}</defs><use href="#m"/></svg>`;
/** The sheets. `cx`, `cy`: the animal's middle; `k`: its size; `reach`: how far the last sheet goes. */
function art(a, W, H, { cx, cy, k, n = 11, reach = 1500, face = true }) {
  let rings = '';
  const put = (body, f) => `<g filter="url(#${f})"><g transform="translate(${cx - 256 * k} ${cy - 256 * k}) scale(${k})">${body}</g></g>`;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), w = (40 + (reach - 40) * Math.pow(1 - t, 1.5)) / k, col = mix(a.colour, 0.1 + 0.72 * Math.pow(t, 1.1));
    rings += put(`<path d="${a.d}" fill="${col}" stroke="${col}" stroke-width="${w.toFixed(1)}" stroke-linejoin="round"/>`, i ? 'lift' : 'none');
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}"><defs><filter id="none"><feOffset/></filter><filter id="lift" filterUnits="userSpaceOnUse" x="-200" y="-200" width="${W + 400}" height="${H + 400}"><feDropShadow dx="0" dy="9" stdDeviation="9" flood-color="#000" flood-opacity=".42"/></filter></defs>
    <rect width="${W}" height="${H}" fill="${mix(a.colour, 0.1)}"/>${rings}${put(`<path d="${a.d}" fill="#fff" stroke="#fff" stroke-width="${face ? 14 : 4}" stroke-linejoin="round"/>`, 'lift')}
    ${face ? `<image href="${uri(`assets/style/art/${a.key}.webp`)}" x="${cx - 256 * k}" y="${cy - 256 * k}" width="${512 * k}" height="${512 * k}"/>` : ''}</svg>`;
}
const css = `<style>p{position:absolute;margin:0;color:#fff;letter-spacing:-.02em}.w{line-height:.92;letter-spacing:-.03em;font-weight:900}.s{font:600 40px/1.25 -apple-system,system-ui}.shade{position:absolute;inset:0}</style>`;
const size = (name, one, two) => (name.includes(' ') ? two : one);
const link = (a) => page(`${css}${art(a, 1200, 630, { cx: 880, cy: 315, k: 0.86, reach: 1700 })}<div class="shade" style="background:linear-gradient(90deg,rgba(8,8,9,.82),rgba(8,8,9,.55) 45%,transparent 66%)"></div>
  <p class="s" style="left:64px;top:${a.name.includes(' ') ? 116 : 164}px">I climb like a</p><p class="w" style="left:60px;top:${a.name.includes(' ') ? 180 : 228}px;font-size:${size(a.name, 116, 104)}px">${a.name.replace(' ', '<br>')}</p><p class="s" style="left:64px;top:${a.name.includes(' ') ? 396 : 356}px;font-size:44px">${a.style}</p><p style="left:64px;bottom:56px">${mark(44)}</p>`, 1200, 630);
const quiz = () => { const p = [8, 6, 5, 9, 7, 6], a = { d: shapeOf(p), colour: 'year' }, k = 0.9, cx = 860, cy = 315; return page(`${css}${art(a, 1200, 630, { cx, cy, k, reach: 1750, face: false })}<svg style="position:absolute;inset:0" width="1200" height="630"><g transform="translate(${cx - 256 * k} ${cy - 256 * k}) scale(${k})"><g fill="none" stroke="#000" stroke-opacity=".22" stroke-width="2">${web}</g>${p.map((v, i) => { const [x, y] = spot(i, v); return `<circle cx="${x}" cy="${y}" r="8" fill="#0B0B0C"/>`; }).join('')}</g></svg>
  ${axes.map((x, i) => { const t = -Math.PI / 2 + i * Math.PI / 3; return `<p style="left:${cx + 218 * Math.cos(t)}px;top:${cy + (i % 3 ? 212 : 224) * Math.sin(t)}px;transform:translate(${['-50', '-20', '-20', '-50', '-80', '-80'][i]}%,-50%);padding:8px 16px;border-radius:99px;background:#0B0B0C;font:600 24px/1.2 -apple-system,system-ui;letter-spacing:0;white-space:nowrap">${x}</p>`; }).join('')}<div class="shade" style="background:linear-gradient(90deg,rgba(8,8,9,.88),rgba(8,8,9,.6) 38%,transparent 52%)"></div>
  <p class="w" style="left:60px;top:130px;font-size:92px">What’s<br>your<br>climbing<br>style?</p><p style="left:64px;bottom:44px">${mark(40)}</p>`, 1200, 630); };
const pick = process.argv.slice(2), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'animals-')); fs.mkdirSync(OUT, { recursive: true });
const jobs = animals.filter((a) => !pick.length || pick.includes(a.key)).map((a) => [a.key, link(a), 1200, 630]);
if (!pick.length || pick.includes('quiz')) jobs.push(['quiz', quiz(), 1200, 630]);
await Promise.all([0, 1, 2].map(async (k) => { for (let j; (j = jobs.shift());) { const [name, html, w, h] = j, png = path.join(tmp, `${k}.png`); await draw(html, w, h, png, `a${k}`);
  execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '82', '-z', String(h), String(w), png, '--out', path.join(OUT, name + '.jpg')], { stdio: 'ignore' }); } }));
fs.rmSync(tmp, { recursive: true });
