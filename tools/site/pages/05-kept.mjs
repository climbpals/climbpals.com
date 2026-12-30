// Pages that keep their own words: Privacy, Terms, Support, and the blog. The text between <main class="doc…"> and
// </main> is taken from the page itself and put back unchanged; only the head, menu and footer around it are new.
// So scripts/legal-to-site.mjs (app repo) and tools/new-post.py work as before: run them, then run this build.
import fs from 'node:fs';
import path from 'node:path';
import { crumbs } from '../layout.mjs';
import { ORIGIN } from '../config.mjs';
const un = (s) => s.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;/g, "'").replace(/&amp;/g, '&');

export default function ({ ROOT, read }) {
  const keep = (file, url, extra = {}) => {
    const html = read(file), m = html.match(/<main class="(doc[^"]*)">\n?([\s\S]*?)\n?<\/main>/);
    if (!m) throw new Error(`${file}: no <main class="doc">`);
    const title = un(html.match(/<title>([^<]*)<\/title>/)[1]).replace(/ · ClimbPals( Blog)?$/, ''), description = un(html.match(/<meta name="description" content="([^"]*)"/)?.[1] || '');
    return { path: url, title, description, main: `class="${m[1]}"`, body: m[2], schema: url.endsWith('/') ? [crumbs([['ClimbPals', '/'], [title, url]])] : [], ...extra };
  };
  const posts = fs.readdirSync(path.join(ROOT, 'blog'), { withFileTypes: true }).filter((d) => d.isDirectory() && fs.existsSync(path.join(ROOT, 'blog', d.name, 'index.html'))).map((d) => {
    const file = `blog/${d.name}/index.html`, date = read(file).match(/<time datetime="([^"]+)"/)?.[1], p = keep(file, `/blog/${d.name}/`, { type: 'article', updated: date });
    p.schema = [crumbs([['ClimbPals', '/'], ['Blog', '/blog/'], [p.title, p.path]]), { '@context': 'https://schema.org', '@type': 'BlogPosting', headline: p.title, description: p.description, datePublished: date, mainEntityOfPage: ORIGIN + p.path, author: { '@type': 'Organization', name: 'ClimbPals', url: ORIGIN + '/' } }];
    return p;
  });
  const dated = (file) => { const m = read(file).match(/Last updated ([A-Z][a-z]+ \d+, \d{4})/); return m ? new Date(m[1] + ' UTC').toISOString().slice(0, 10) : undefined; };
  return [keep('privacy/index.html', '/privacy/', { updated: dated('privacy/index.html') }), keep('terms/index.html', '/terms/', { updated: dated('terms/index.html') }), keep('support/index.html', '/support/'), keep('blog/index.html', '/blog/'), ...posts,
    // Written here, not kept: a wall with one hold missing.
    { path: '/404.html', title: 'Not found', description: 'This page doesn’t exist.', noindex: true, body: `<section class="lost wrap"><div class="wall" aria-hidden="true">${['jug-blue', 'pinch-yellow', '', 'crimp-pink', 'sloper-yellow'].map((h) => (h ? `<img src="/assets/holds/${h}.webp" width="200" height="200" alt="">` : '<i></i>')).join('')}</div><h1 class="wide h1">There’s no hold here</h1><p class="lead">This page doesn’t exist. It may have moved.</p><a class="btn primary" href="/">Go to the home page</a></section>` }];
}
