// Guides written as plain text: tools/site/posts/<web-address>.md. A few lines of facts between ---, then the text.
// Knows: ## and ### headings, paragraphs, - and 1. lists, tables, **bold**, [links](/guides/), and ![what it shows](app:climb)
// for one of the app pictures in assets/app. Anything else is left as it was typed.
import fs from 'node:fs';
import path from 'node:path';
import { esc, attr } from './layout.mjs';

const inline = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, u) => `<a href="${attr(u)}"${/^https?:/.test(u) ? ' rel="noopener"' : ''}>${t}</a>`).replace(/'/g, '’').replace(/(^|[\s(])"(\S)/g, '$1“$2').replace(/"/g, '”');
const id = (s) => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export function render(md, shot) {
  const out = []; let open = false;
  for (const block of md.trim().split(/\n\s*\n/)) {
    const b = block.trim(), lines = b.split('\n'); let m;
    if ((m = b.match(/^## (.+)$/))) { out.push(`${open ? '</section>\n' : ''}<section><h2 id="${id(m[1])}">${inline(m[1])}</h2>`); open = true; }
    else if ((m = b.match(/^### (.+)$/))) out.push(`<h3 id="${id(m[1])}">${inline(m[1])}</h3>`);
    else if ((m = b.match(/^!\[([^\]]+)\]\(app:([a-z-]+)\)$/))) out.push(shot(m[2], m[1]));
    else if (lines.every((l) => /^- /.test(l))) out.push(`<ul>${lines.map((l) => `<li>${inline(l.slice(2))}</li>`).join('')}</ul>`);
    else if (lines.every((l) => /^\d+\. /.test(l))) out.push(`<ol>${lines.map((l) => `<li>${inline(l.replace(/^\d+\. /, ''))}</li>`).join('')}</ol>`);
    else if (lines.length > 2 && /^\|[-| :]+\|$/.test(lines[1])) {
      const cells = (l) => l.replace(/^\||\|$/g, '').split('|').map((c) => inline(c.trim())), [head, , ...rows] = lines;
      out.push(`<div class="table"><table class="words"><thead><tr>${cells(head).map((c) => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${cells(r).map((c, i) => (i ? `<td>${c}</td>` : `<th scope="row">${c}</th>`)).join('')}</tr>`).join('')}</tbody></table></div>`);
    } else out.push(`<p>${inline(lines.join(' '))}</p>`);
  }
  if (out[0] && !out[0].startsWith('<section>')) { const i = out.findIndex((x) => x.includes('<section>')); out[0] = '<section class="opening">' + out[0]; if (i > 0) out[i - 1] += '</section>'; else open = true; }
  return out.join('\n') + (open ? '</section>' : '');
}
export function parse(text, slug) {
  const m = text.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/); if (!m) throw new Error(`${slug}: starts with --- facts ---`);
  const f = Object.fromEntries(m[1].split('\n').filter(Boolean).map((l) => { const i = l.indexOf(':'); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; }));
  for (const k of ['title', 'sum', 'group', 'date', 'next']) if (!f[k]) throw new Error(`${slug}: ${k} is missing`);
  return { slug, title: f.title, sum: f.sum, group: f.group, date: f.date, updated: f.updated || f.date, next: f.next.split(',').map((s) => s.trim()), md: m[2] };
}
export function posts(ROOT, shot) {
  const dir = path.join(ROOT, 'tools/site/posts');
  return fs.readdirSync(dir).filter((f) => f.endsWith('.md')).map((f) => { const p = parse(fs.readFileSync(path.join(dir, f), 'utf8'), f.slice(0, -3)); return { ...p, body: () => render(p.md, shot) }; });
}
