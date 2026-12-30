// One page shell for the whole site: the same head, menu and footer everywhere.
import { ORIGIN, APP_ID, STORE, NAV, FOOT, YEAR, APPLE } from './config.mjs';
import { MARK_BOX } from './mark.mjs';

export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export const attr = (s) => esc(s).replace(/"/g, '&quot;');
const [MW, MH] = MARK_BOX.split(' ').map(Number);
/** Our logo, drawn sharp at any size. */
export const mark = (cls = 'mark') => `<svg class="${cls}" viewBox="0 0 ${MW} ${MH}" fill="currentColor" aria-hidden="true"><use href="/assets/img/mark.svg#m"/></svg>`;

/** The one main button: download on the App Store. */
export const storeButton = (cls = '') => `<a class="btn primary ${cls}" href="${STORE}">${APPLE}<span>Download on the App Store</span></a>`;

/** A phone showing a real screen of the app, or a film clip that plays once. */
export function phone({ shot, alt, clip, cls = '', eager = false, sizes = '(min-width: 900px) 330px, 62vw' }) {
  const img = (name, a) => `<img class="screen" src="/assets/app/${name}.webp" srcset="/assets/app/${name}-480.webp 480w, /assets/app/${name}.webp 804w" sizes="${sizes}" width="804" height="1748" alt="${attr(a)}"${eager ? ' fetchpriority="high"' : ' loading="lazy" decoding="async"'}>`;
  const inside = clip
    ? `<img class="screen still" src="/assets/film/${clip}.webp" width="720" height="1566" alt="${attr(alt)}" loading="lazy" decoding="async"><video class="screen clip" muted playsinline preload="none" data-src="/assets/film/${clip}.mp4" aria-hidden="true" tabindex="-1"></video>`
    : img(shot, alt);
  return `<div class="phone ${cls}"${clip ? ` data-clip="${clip}"` : ''}><div class="glass">${inside}<i class="island"></i></div></div>${clip ? `<button class="replay" type="button" hidden aria-label="Play: ${attr(alt)}"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg></button>` : ''}`;
}

/** Cut paper behind a section. Options become data attributes that assets/js/paper.js reads. */
export function paper(kind, o = {}) {
  const data = Object.entries(o).filter(([, v]) => v !== undefined).map(([k, v]) => ` data-${k}="${attr(v)}"`).join('');
  return `<div class="paper" data-paper="${kind}"${data}></div>`;
}

const ld = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
export const crumbs = (list) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: list.map(([name, url], i) => ({ '@type': 'ListItem', position: i + 1, name, item: ORIGIN + url })) });

function header(path) {
  const here = (href) => (href !== '/#features' && path.startsWith(href) ? ' aria-current="page"' : '');
  const links = NAV.map(([t, h]) => `<a href="${h}"${here(h)}>${t}</a>`).join('');
  const all = FOOT.map(([head, list]) => `<div><p>${head}</p>${list.map(([t, h]) => `<a href="${h}">${t}</a>`).join('')}</div>`).join('');
  return `<header class="top" id="top">
  <div class="wrap">
    <a class="brand" href="/" aria-label="ClimbPals home">${mark()}<span>ClimbPals</span></a>
    <nav class="links" aria-label="Main">${links}</nav>
    <div class="actions">
      <a class="btn primary small" href="${STORE}">Get the app</a>
      <details class="menu">
        <summary aria-label="Menu"><i></i><i></i></summary>
        <nav class="sheet" aria-label="All pages">${all}<a class="btn primary" href="${STORE}">${APPLE}<span>Download on the App Store</span></a></nav>
      </details>
    </div>
  </div>
</header>`;
}

function footer() {
  const cols = FOOT.map(([head, list]) => `<div><h2>${head}</h2><ul>${list.map(([t, h]) => `<li><a href="${h}"${h.startsWith('http') ? ' rel="noopener"' : ''}>${t}</a></li>`).join('')}</ul></div>`).join('\n      ');
  return `<footer class="foot">
  <div class="wrap">
    <div class="about">
      <a class="brand" href="/" aria-label="ClimbPals home">${mark()}<span>ClimbPals</span></a>
      <p>Climb. Track. Share.</p>
      <p class="fine">Free on iPhone. Coming to Android.</p>
    </div>
    <nav class="cols" aria-label="Site">
      ${cols}
    </nav>
  </div>
  <div class="wrap legal">
    <span>© ${YEAR} ClimbPals</span>
    <span>Apple and App Store are trademarks of Apple Inc.</span>
  </div>
</footer>`;
}

/**
 * A whole page.
 * path: '/plus/'; title and description for search; body: the HTML inside <main>; main: attributes of <main>;
 * hero: true when the page opens on paper that runs under the menu; schema: JSON-LD objects; scripts: extra inline script;
 * image: social picture; type: og:type; noindex for pages search should skip.
 */
export function page({ path, title, description, body, main = '', hero = false, schema = [], script = '', image = '/assets/og/home.jpg', imageAlt = 'ClimbPals: Climb. Track. Share.', type = 'website', noindex = false, v, paper: usesPaper = true, extraHead = '' }) {
  const full = path === '/' ? title : `${title} · ClimbPals`;
  const url = ORIGIN + path;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(full)}</title>
<meta name="description" content="${attr(description)}">
${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${url}">`}
<meta name="apple-itunes-app" content="app-id=${APP_ID}">
<meta property="og:site_name" content="ClimbPals">
<meta property="og:type" content="${type}">
<meta property="og:title" content="${attr(full)}">
<meta property="og:description" content="${attr(description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${ORIGIN}${image}?v=${v.og}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${attr(imageAlt)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${ORIGIN}${image}?v=${v.og}">
<meta name="theme-color" content="#0B0B0C">
<meta name="color-scheme" content="dark">
<link rel="icon" href="/favicon.png?v=4">
<link rel="apple-touch-icon" href="/apple-touch-icon.png?v=3">
<link rel="preload" href="/assets/fonts/wide-black.woff2?v=${v.font}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/site.css?v=${v.css}">
<script>(function(d){d.className+=' js';try{var m=matchMedia('(prefers-reduced-motion: reduce)').matches;if(m)d.className+=' still';${hero === 'intro' ? "if(!m&&!sessionStorage.getItem('cp-intro')){d.className+=' intro';sessionStorage.setItem('cp-intro','1')}else d.className+=' no-intro-load';" : ''}}catch(e){}})(document.documentElement)</script>
${usesPaper ? `<script src="/assets/js/paper.js?v=${v.paper}" defer></script>\n` : ''}<script src="/assets/js/site.js?v=${v.js}" defer></script>
${extraHead}${schema.map(ld).join('\n')}
</head>
<body${hero ? ' class="has-hero"' : ''}>
<a class="skip" href="#main">Skip to content</a>
${header(path)}
<div id="main" tabindex="-1"></div>
<main${main ? ' ' + main : ''}>
${body}
</main>
${footer()}
${script}</body>
</html>
`;
}
