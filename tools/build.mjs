#!/usr/bin/env node
// Builds climbpals.com: every page with the same menu and footer, the style sheet, sitemap.xml and robots.txt.
//   node tools/build.mjs            build everything
//   node tools/build.mjs --check    build, then report broken links inside the site
// Pages are described in tools/site/pages/*.mjs. Privacy, Terms, Support and the blog keep their own text:
// the build only puts the current menu and footer around their <main>.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { page } from './site/layout.mjs';
import { ORIGIN } from './site/config.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = path.join(ROOT, 'tools/site');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const hash = (buf) => crypto.createHash('sha1').update(buf).digest('hex').slice(0, 8);
let wrote = 0, same = 0;
function write(file, text) {
  const full = path.join(ROOT, file);
  if (fs.existsSync(full) && fs.readFileSync(full, 'utf8') === text) { same++; return; }
  fs.mkdirSync(path.dirname(full), { recursive: true }); fs.writeFileSync(full, text); wrote++;
}

// 1. The style sheet: the parts in tools/site/css, in name order, without comments.
const css = fs.readdirSync(path.join(SITE, 'css')).filter((f) => f.endsWith('.css')).sort()
  .map((f) => fs.readFileSync(path.join(SITE, 'css', f), 'utf8')).join('\n')
  .replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s+/gm, '').replace(/\n{2,}/g, '\n');
write('assets/css/site.css', `/* Made by tools/build.mjs from tools/site/css. Edit those files, not this one. */\n${css}`);

const fileHash = (f) => (fs.existsSync(path.join(ROOT, f)) ? hash(fs.readFileSync(path.join(ROOT, f))) : '0');
const v = { css: hash(css), paper: fileHash('assets/js/paper.js'), js: fileHash('assets/js/site.js'), map: fileHash('assets/js/map.js'), font: fileHash('assets/fonts/wide-black.woff2'), og: fileHash('assets/og/home.jpg') };

// 2. The pages.
const ctx = { ROOT, read, v };
const pages = [];
for (const f of fs.readdirSync(path.join(SITE, 'pages')).filter((f) => f.endsWith('.mjs')).sort()) {
  const mod = await import(pathToFileURL(path.join(SITE, 'pages', f)).href);
  for (const p of await mod.default(ctx)) pages.push(p);
}
const seen = new Set();
for (const p of pages) {
  if (seen.has(p.path)) throw new Error(`Two pages want ${p.path}`);
  seen.add(p.path);
  write(p.path.endsWith('.html') ? p.path.slice(1) : path.join(p.path.slice(1), 'index.html'), page({ ...p, v }));
}

// City pages that no longer have three gyms, or got another name: send people on to the right page.
const MOVED = { '/gyms/germany/aschaffenburg/': '/gyms/germany/', '/gyms/united-states/birmingham/': '/gyms/united-states/', '/gyms/vietnam/quan-tay-ho/': '/gyms/vietnam/hanoi/' };
for (const [from, to] of Object.entries(MOVED)) {
  if (seen.has(from)) continue; // it has a page of its own again
  if (!seen.has(to)) throw new Error(`${from} is sent to ${to}, which doesn't exist`);
  write(path.join(from.slice(1), 'index.html'), `<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8"><title>Climbing gyms</title><link rel="canonical" href="${ORIGIN}${to}"><meta http-equiv="refresh" content="0; url=${to}"></head><body><a href="${to}">Climbing gyms</a></body></html>\n`);
}

// 3. For search engines.
const listed = pages.filter((p) => !p.noindex && !p.path.endsWith('.html'));
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${listed.map((p) => `  <url><loc>${ORIGIN}${encodeURI(p.path)}</loc>${p.updated ? `<lastmod>${p.updated}</lastmod>` : ''}</url>`).join('\n')}\n</urlset>\n`);
write('robots.txt', `User-agent: *\nAllow: /\nDisallow: /tools/\n\nSitemap: ${ORIGIN}/sitemap.xml\n`);
console.log(`${pages.length} pages (${wrote} files written, ${same} unchanged)`);

// 4. Links that go nowhere.
if (process.argv.includes('--check')) {
  // A bare class set in two style parts means one page's look leaks into another (it hid the home page's phones once).
  const owner = {};
  for (const f of fs.readdirSync(path.join(SITE, 'css')).filter((n) => n.endsWith('.css')).sort()) {
    const text = fs.readFileSync(path.join(SITE, 'css', f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const [, sel] of text.matchAll(/([^{}]+)\{/g)) for (const c of sel.split(',').map((x) => x.trim()).filter((x) => /^\.[\w-]+$/.test(x))) (owner[c] ??= new Set()).add(f);
  }
  for (const [c, f] of Object.entries(owner)) if (f.size > 1) { console.log(`Style name ${c} is used in ${[...f].join(' and ')}`); process.exitCode = 1; }
  let bad = 0;
  const exists = (href) => { const clean = decodeURI(href.split('#')[0].split('?')[0]); const f = path.join(ROOT, clean); return fs.existsSync(clean.endsWith('/') ? path.join(f, 'index.html') : f); };
  for (const p of pages) {
    const file = p.path.endsWith('.html') ? p.path.slice(1) : path.join(p.path.slice(1), 'index.html');
    const html = read(file);
    for (const m of html.matchAll(/(?:href|src|data-src|poster)="(\/[^"]*)"/g)) if (!exists(m[1])) { bad++; console.log(`  ${p.path}: ${m[1]}`); }
    for (const m of html.matchAll(/srcset="([^"]*)"/g)) for (const part of m[1].split(',')) { const u = part.trim().split(' ')[0]; if (u.startsWith('/') && !exists(u)) { bad++; console.log(`  ${p.path}: ${u}`); } }
    for (const m of html.matchAll(/href="(\/[^"#]*)#([^"]+)"/g)) { const t = decodeURI(m[1]); const tf = path.join(ROOT, t, 'index.html'); if (fs.existsSync(tf) && !new RegExp(`id="${m[2]}"`).test(fs.readFileSync(tf, 'utf8'))) { bad++; console.log(`  ${p.path}: ${m[1]}#${m[2]} (no such place on that page)`); } }
  }
  console.log(bad ? `${bad} broken links` : 'No broken links');
  if (bad) process.exit(1);
}
