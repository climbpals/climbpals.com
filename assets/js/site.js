/* ClimbPals website: the menu, the film clips, the film in the hero, and the small tools on the gym and grade pages. */
(function () {
  'use strict';
  var root = document.documentElement, still = root.classList.contains('still');
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* Menu */
  var top = $('.top'), menu = $('.menu');
  function stuck() { top.classList.toggle('is-stuck', window.scrollY > 12); }
  if (top) { stuck(); window.addEventListener('scroll', stuck, { passive: true }); }
  if (menu) {
    menu.addEventListener('toggle', function () { root.classList.toggle('menu-open', menu.open); top.classList.toggle('is-open', menu.open); });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) menu.open = false; });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menu.open) { menu.open = false; $('summary', menu).focus(); } });
    if (window.matchMedia) window.matchMedia('(min-width: 900px)').addEventListener('change', function () { menu.open = false; });
  }

  /* Clips: load shortly before they come into view, play once, stay on the last frame. */
  $$('.phone[data-clip]').forEach(function (p) {
    var v = $('.clip', p), b = p.parentNode.querySelector('.replay'), played = false, near, seen;
    function rest() { p.classList.add('is-still'); p.classList.remove('is-live'); b.hidden = false; }
    function load() { if (!v.src) { v.src = v.dataset.src; v.preload = 'auto'; v.load(); } }
    function play() {
      load(); b.hidden = true; v.currentTime = 0;
      var go = v.play(); if (go && go.catch) go.catch(rest);
    }
    v.addEventListener('playing', function () { p.classList.remove('is-still'); p.classList.add('is-live'); });
    v.addEventListener('ended', function () { p.classList.add('is-done'); b.hidden = false; });
    v.addEventListener('error', function () { if (v.src) { rest(); b.hidden = true; } });
    b.addEventListener('click', function () { p.classList.remove('is-done'); play(); });
    if (still || !('IntersectionObserver' in window)) { rest(); return; }
    near = new IntersectionObserver(function (e) { if (e[0].isIntersecting) { near.disconnect(); load(); } }, { rootMargin: '70% 0px' }); near.observe(p);
    seen = new IntersectionObserver(function (e) { if (e[0].isIntersecting && !played) { played = true; seen.disconnect(); play(); } }, { threshold: 0.55 }); seen.observe(p);
  });

  /* The film, in the hero's own phone. */
  $$('[data-film]').forEach(function (b) {
    var p = $(b.dataset.film), glass = p && $('.glass', p), label = $('span', b), first = label.textContent, icon = $('svg', b), play = icon.innerHTML, v = null; if (!glass) return;
    function stop() { if (v) { v.pause(); v.remove(); v = null; } p.classList.remove('has-film'); label.textContent = first; icon.innerHTML = play; b.setAttribute('aria-pressed', 'false'); }
    b.hidden = false; b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', function () {
      if (v) { stop(); return; }
      v = document.createElement('video'); v.className = 'screen film'; v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.src = '/assets/film/film.mp4';
      v.setAttribute('aria-label', 'ClimbPals in 30 seconds, without sound'); v.addEventListener('ended', stop); v.addEventListener('error', stop);
      glass.appendChild(v); p.classList.add('has-film'); label.textContent = 'Stop'; icon.innerHTML = '<path d="M7 7h10v10H7z"/>'; b.setAttribute('aria-pressed', 'true');
      var go = v.play(); if (go && go.catch) go.catch(stop);
      var r = p.getBoundingClientRect(); if (r.bottom > window.innerHeight || r.top < 60) p.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'center' });
    });
  });

  /* Find a city: filters links that are already on the page. */
  $$('[data-find]').forEach(function (box) {
    var input = $('input', box), list = $(box.dataset.find), items = $$('[data-name]', list), none = $('.none', list), fold = function (s) { return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); };
    items.forEach(function (i) { i.__n = fold(i.dataset.name); }); box.hidden = false;
    function run() {
      var q = fold(input.value.trim()), n = 0;
      items.forEach(function (i) { var on = q ? i.__n.split('|').some(function (w) { return w.indexOf(q) === 0 || w.indexOf(' ' + q) > 0; }) : !i.dataset.more; i.hidden = !on; if (on) n++; });
      if (none) none.hidden = n > 0;
    }
    input.addEventListener('input', run); box.addEventListener('submit', function (e) { e.preventDefault(); var a = items.filter(function (i) { return !i.hidden; })[0]; a = a && (a.matches('a') ? a : $('a', a)); if (a && input.value.trim()) location.href = a.href; }); run();
  });

  /* Grade converter */
  var conv = $('[data-convert]');
  if (conv) {
    var out = $('.answer', conv), rows = $$('[data-v]', document);
    var pick = function (btn, scroll) {
      $$('button[data-v]', conv).forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
      $('.big-v', out).textContent = btn.dataset.v; $('.big-f', out).textContent = btn.dataset.f;
      rows.forEach(function (r) { if (r.tagName === 'TR') r.classList.toggle('on', r.dataset.v === btn.dataset.v); });
      if (scroll !== false && !btn.dataset.font && history.replaceState) history.replaceState(null, '', '#' + btn.dataset.v.toLowerCase());
    };
    conv.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-v]'), way = e.target.closest('button[data-from]'); if (b) pick(b); if (!way) return;
      var font = way.dataset.from === 'f', now = $('.big-v', out).textContent;
      $$('[data-from]', conv).forEach(function (x) { x.setAttribute('aria-pressed', String(x === way)); });
      $$('.keys', conv).forEach(function (k, i) { k.hidden = font ? i === 0 : i === 1; });
      pick($$('.keys', conv)[font ? 1 : 0].querySelector('[data-v="' + now + '"]'), false);
    });
    var want = location.hash.slice(1).toLowerCase(), start = $$('button[data-v]', conv).filter(function (b) { return b.dataset.v.toLowerCase() === want; })[0]; if (start) pick(start, false);
  }

  /* Make your own card: every tapped hold is a climb, every climb is a sheet of paper around the hardest grade. Drawn here, sent nowhere. */
  var maker = $('[data-card]');
  if (maker) {
    var cv = $('canvas', maker), g = cv.getContext('2d'), WIDE = '"Climbpals Wide", sans-serif', climbs = [2, 3, 3, 4], sheets = 0, raf = 0, mark = null, grain = null;
    var stops = [[0, 16, 51, 34], [0.22, 29, 122, 73], [0.42, 76, 201, 127], [0.58, 255, 197, 96], [0.74, 240, 119, 159], [0.9, 162, 113, 245], [1, 205, 235, 245]];
    var shade = function (t) { for (var i = 1; i < stops.length; i++) if (t <= stops[i][0]) { var a = stops[i - 1], b = stops[i], k = (t - a[0]) / (b[0] - a[0]); return 'rgb(' + [1, 2, 3].map(function (n) { return Math.round(a[n] + (b[n] - a[n]) * k); }).join() + ')'; } return 'rgb(205,235,245)'; };
    var hardest = function () { return climbs.length ? Math.max.apply(null, climbs) : -1; };
    var paint = function () {
      var n = climbs.length, top = hardest(), i; g.setTransform(1, 0, 0, 1, 0, 0); g.shadowColor = 'transparent'; g.fillStyle = '#0F0F10'; g.fillRect(0, 0, 1080, 1350);
      g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = '#F5F5F6'; g.font = '900 60px ' + WIDE; g.fillText('My climbing day', 540, 170);
      g.fillStyle = '#9C9CA3'; g.font = '500 40px -apple-system, system-ui, sans-serif'; g.fillText(new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }), 540, 234);
      if (n) {
        g.font = '900 360px ' + WIDE; g.lineJoin = 'round'; var word = 'V' + top, step = Math.min(30, 190 / n), y = 780;
        for (i = n; i > 0; i--) { var r = step * Math.min(i, sheets); if (r < 0.5) continue; var c = shade(n === 1 ? 0.9 : 1 - 0.92 * (i - 1) / Math.max(n - 1, 5));
          g.shadowColor = 'rgba(0,0,0,.38)'; g.shadowBlur = 14; g.shadowOffsetX = 7; g.shadowOffsetY = 11; g.strokeStyle = c; g.lineWidth = r * 2; g.strokeText(word, 540, y); g.shadowColor = 'transparent'; }
        g.shadowColor = 'rgba(0,0,0,.3)'; g.fillStyle = '#FFFFFF'; g.fillText(word, 540, y); g.shadowColor = 'transparent';
      } else { g.fillStyle = '#9C9CA3'; g.font = '500 44px -apple-system, system-ui, sans-serif'; g.fillText('Tap a hold to start', 540, 660); }
      g.fillStyle = '#F5F5F6'; g.font = '900 76px ' + WIDE; g.fillText(String(n), 360, 1150); g.fillText(n ? 'V' + top : '–', 720, 1150);
      g.fillStyle = '#9C9CA3'; g.font = '500 40px -apple-system, system-ui, sans-serif'; g.fillText(n === 1 ? 'climb' : 'climbs', 360, 1206); g.fillText('hardest', 720, 1206);
      g.fillStyle = '#F5F5F6'; g.font = '900 34px ' + WIDE; g.textAlign = 'left'; var w = g.measureText('ClimbPals').width, x = 540 - (w + 58) / 2; g.fillText('ClimbPals', x + 58, 1296);
      if (mark) { g.save(); g.translate(x, 1262); g.scale(44 / mark.w, 44 / mark.w); g.fill(mark.d, 'evenodd'); g.restore(); }
      if (grain) { g.save(); g.globalCompositeOperation = 'overlay'; g.globalAlpha = 0.5; g.fillStyle = grain; g.fillRect(0, 0, 1080, 1350); g.restore(); }
    };
    var open = function (from) {
      cancelAnimationFrame(raf); var to = climbs.length; if (still) { sheets = to; paint(); return; } var t0 = 0, k = 11.83, span = from === 0 ? 1100 : 600;
      sheets = from; raf = requestAnimationFrame(function go(t) { t0 = t0 || t; var p = (t - t0) / span, s = p * 1.2, e = p >= 1 ? 1 : 1 - Math.exp(-k * s) * (1 + k * s); sheets = from + (to - from) * e; paint(); if (p < 1) raf = requestAnimationFrame(go); });
    };
    var say = function () { cv.setAttribute('aria-label', climbs.length ? 'Your climbing day as a paper card: ' + climbs.length + (climbs.length === 1 ? ' climb' : ' climbs') + ', hardest V' + hardest() : 'An empty card'); $('[data-save]', maker).disabled = !climbs.length; };
    var fresh = true;   // the first tap replaces the example
    maker.addEventListener('click', function (e) {
      var hold = e.target.closest('[data-g]'), was;
      if (hold) { if (fresh) { climbs = []; fresh = false; } if (climbs.length >= 40) return; was = hardest(); climbs.push(+hold.dataset.g); open(hardest() === was ? climbs.length - 1 : 0); say(); }
      if (e.target.closest('[data-clear]')) { climbs = []; fresh = false; cancelAnimationFrame(raf); sheets = 0; paint(); say(); }
      if (e.target.closest('[data-save]')) { cancelAnimationFrame(raf); sheets = climbs.length; paint(); cv.toBlob(function (blob) {
        var file = window.File ? new File([blob], 'my-climbing-day.png', { type: 'image/png' }) : null;
        if (file && matchMedia('(pointer: coarse)').matches && navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file] }).catch(function () {}); return; }
        var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'my-climbing-day.png'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
      }, 'image/png'); }
    });
    var ready = function () { var seen = new IntersectionObserver(function (l) { if (l[0].isIntersecting) { seen.disconnect(); open(0); } }, { threshold: 0.5 }); seen.observe(cv); sheets = still ? climbs.length : 0; paint(); };
    fetch('/assets/img/mark.svg').then(function (r) { return r.text(); }).then(function (t) { var d = new DOMParser().parseFromString(t, 'image/svg+xml'), box = d.querySelector('[viewBox]').getAttribute('viewBox').split(' '), p = new Path2D(); [].forEach.call(d.querySelectorAll('path'), function (q) { p.addPath(new Path2D(q.getAttribute('d'))); }); mark = { d: p, w: +box[2] }; paint(); }).catch(function () {});
    var gi = new Image(); gi.onload = function () { grain = g.createPattern(gi, 'repeat'); paint(); }; gi.src = '/assets/img/grain.webp';
    (document.fonts && document.fonts.load ? document.fonts.load('900 100px "Climbpals Wide"') : Promise.resolve()).then(ready, ready); say();
  }
})();
