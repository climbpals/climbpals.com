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

  /* Find a gym: by name, city or country, or the closest ones. The list is fetched the first time someone searches; where they are never leaves the page. */
  var gf = $('#gym-find');
  if (gf) (function () {
    var input = $('#q'), nearBtn = $('#near'), found = $('#found'), browse = $('#browse'), say = $('#found-say'), inCities = $('#found-cities'), inGyms = $('#found-gyms'), addLink = $('#found-add'), all = $('#all-cities');
    var data = null, loading = null, me = null, turn = 0, SHOW = 40;
    function fold(s) { return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim(); }
    function load() {
      return loading || (loading = fetch(gf.dataset.src || '/assets/data/gyms.json').then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
        d.gyms.forEach(function (g) { g.n = ' ' + fold(g[0]); g.t = g.n + ' ' + fold(g[1]) + ' ' + fold(d.countries[g[2]][0]); });
        d.cities.forEach(function (c) { c.n = ' ' + fold(c[0]); }); d.countries.forEach(function (c) { c.n = ' ' + fold(c[0]); });
        return (data = d);
      }).catch(function (e) { loading = null; throw e; }));
    }
    function el(tag, text, cls) { var e = document.createElement(tag); if (text !== undefined) e.textContent = text; if (cls) e.className = cls; return e; }
    function count(n) { return n.toLocaleString('en-US') + (n === 1 ? ' gym' : ' gyms'); }
    function place(name, note, href) { var li = el('li'), a = el('a'); a.href = href; a.appendChild(el('b', name)); a.appendChild(el('span', note)); li.appendChild(a); return li; }
    function km(g) { var r = Math.PI / 180, x = (g[6] - me.lng) * r * Math.cos((g[5] + me.lat) / 2 * r), y = (g[5] - me.lat) * r; return Math.hypot(x, y) * 6371; }
    function gym(g, d) {
      var li = el('li'), a = el('a', undefined, 'hit'), act = el('p', undefined, 'act'); a.href = data.pages[g[3]] + '#' + g[4];
      a.appendChild(el('h3', g[0])); a.appendChild(el('p', [g[1], data.countries[g[2]][0]].filter(function (x, i, l) { return x && l.indexOf(x) === i; }).join(', ') + (d === undefined ? '' : ' · ' + (d < 10 ? d.toFixed(1) : Math.round(d)) + ' km')));
      if (g[7]) { act.appendChild(el('span', 'Bouldering', 'tag')); a.appendChild(act); } li.appendChild(a); return li;
    }
    function run() {
      var typed = input.value.trim(), q = fold(typed), mine = ++turn, on = !!(q || me);
      if (history.replaceState) history.replaceState(null, '', q ? '?q=' + encodeURIComponent(typed) : location.pathname);
      if (!on) { found.hidden = true; browse.hidden = false; return; }
      load().then(function () {
        if (mine !== turn) return;
        var words = q.split(' ').map(function (w) { return ' ' + w; }), full = ' ' + q, cs = [], hits;
        if (q && !me) {
          data.countries.forEach(function (c) { if (c.n.indexOf(full) === 0) cs.push([c[0], count(c[2]), c[1], 1e6]); });
          data.cities.forEach(function (c) { if (c.n.indexOf(full) === 0) cs.push([c[0], count(c[3]) + ' · ' + data.countries[c[1]][0], c[2], c[3]]); });
          cs.sort(function (a, b) { return b[3] - a[3]; });
        }
        hits = data.gyms.filter(function (g) { return (!q || words.every(function (w) { return g.t.indexOf(w) >= 0; })) && (!me || g[5] || g[6]); }).map(function (g) {
          return me ? [km(g), g] : [g.n.indexOf(full) === 0 ? 0 : g.n.indexOf(full) > 0 ? 1 : words.every(function (w) { return g.n.indexOf(w) >= 0; }) ? 2 : 3, g];
        }).sort(function (a, b) { return a[0] - b[0] || (a[1][0] < b[1][0] ? -1 : 1); });
        inCities.textContent = ''; inGyms.textContent = '';
        cs.slice(0, 8).forEach(function (c) { inCities.appendChild(place(c[0], c[1], c[2])); }); inCities.hidden = !cs.length;
        hits.slice(0, SHOW).forEach(function (h) { inGyms.appendChild(gym(h[1], me ? h[0] : undefined)); });
        say.textContent = !hits.length ? 'No gym called “' + typed + '” yet.' : me ? (q ? 'Closest to you, for “' + typed + '”.' : 'Closest to you.') : count(hits.length) + (hits.length > SHOW ? '. Here are the first ' + SHOW + '.' : '.');
        addLink.href = '/gym/' + (q ? '?name=' + encodeURIComponent(typed) : '');
        found.hidden = false; browse.hidden = true;
      }).catch(function () { if (mine === turn) { say.textContent = 'The gym list didn’t load. Check your connection and try again.'; inCities.textContent = inGyms.textContent = ''; found.hidden = false; } });
    }
    var wait; input.addEventListener('focus', function () { load().catch(function () {}); }, { once: true });
    input.addEventListener('input', function () { clearTimeout(wait); wait = setTimeout(run, 90); });
    gf.addEventListener('submit', function (e) { e.preventDefault(); clearTimeout(wait); run(); input.blur(); });
    function nearOff() { me = null; nearBtn.setAttribute('aria-pressed', 'false'); }
    nearBtn.addEventListener('click', function () {
      if (me) { nearOff(); return run(); }
      nearBtn.disabled = true; load().catch(function () {});
      navigator.geolocation.getCurrentPosition(function (p) { nearBtn.disabled = false; me = { lat: p.coords.latitude, lng: p.coords.longitude }; nearBtn.setAttribute('aria-pressed', 'true'); run(); },
        function (e) { nearBtn.disabled = false; browse.hidden = false; found.hidden = false; inCities.textContent = inGyms.textContent = ''; say.textContent = e.code === 1 ? 'Your browser didn’t share where you are. Type your city instead.' : 'We couldn’t find where you are. Type your city instead.'; }, { maximumAge: 600000, timeout: 12000 });
    });
    if (!navigator.geolocation) nearBtn.hidden = true;
    browse.classList.add('short'); all.hidden = false; all.addEventListener('click', function () { browse.classList.remove('short'); all.hidden = true; });
    gf.hidden = false;
    var start = new URLSearchParams(location.search).get('q'); if (start) { input.value = start; run(); }
  })();

  /* Can't find your gym? Sends to the gym-request function in the app's backend, which saves it and tells support. A copy of the site on this computer sends to the local one. */
  var ask = $('#ask');
  if (ask) (function () {
    var API = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? 'http://127.0.0.1:56321/functions/v1/gym-request' : 'https://nhbdwcbptxvlyqjapabj.supabase.co/functions/v1/gym-request';
    var sent = $('#sent'), status = $('#ask-status'), button = $('button[type=submit]', ask), F = ['name', 'city', 'details', 'note'], text = $('#sent-text'), first = text.textContent;
    var WORDS = { name_required: ['name', 'Add the gym’s name.'], name_too_long: ['name', 'Keep the name under 120 characters.'], city_required: ['city', 'Add the city it’s in.'], city_too_long: ['city', 'Keep the city under 80 characters.'],
      details_too_long: ['details', 'Keep the address or link under 500 characters.'], note_too_long: ['note', 'Keep the note under 500 characters.'], slow_down: [null, 'That’s 5 gyms today. Send more tomorrow.'], busy: [null, 'Lots of gyms came in today. Try again tomorrow.'] };
    function say(t, field) { status.textContent = t || ''; F.forEach(function (k) { var e = ask.elements[k]; if (t && k === field) { e.setAttribute('aria-invalid', 'true'); e.setAttribute('aria-describedby', 'ask-status'); } else { e.removeAttribute('aria-invalid'); e.removeAttribute('aria-describedby'); } }); if (t && field) ask.elements[field].focus(); }
    function value(k) { return ask.elements[k].value.trim(); }
    function busy(on) { button.disabled = on; button.textContent = on ? 'Sending…' : 'Send'; F.forEach(function (k) { ask.elements[k].readOnly = on; }); }
    ask.addEventListener('input', function () { if (status.textContent) say(''); });
    ask.addEventListener('submit', function (e) {
      e.preventDefault(); if (button.disabled) return;
      if (value('name').length < 2) return say(WORDS.name_required[1], 'name');
      if (!value('city')) return say(WORDS.city_required[1], 'city');
      busy(true); say('');
      var stop = new AbortController(), timer = setTimeout(function () { stop.abort(); }, 15000);
      fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: stop.signal, body: JSON.stringify({ name: value('name'), city: value('city'), details: value('details'), note: value('note'), website: ask.elements.trap.value }) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (b) { if (r.ok) return done(b && b.status === 'already_sent'); var w = WORDS[b && b.error]; say(w ? w[1] : 'It didn’t send. What you typed is still here: try again in a moment.', w && w[0]); }); },
          function () { say(navigator.onLine === false ? 'You’re offline. What you typed is still here: send it once you’re back.' : 'It didn’t send. What you typed is still here: try again in a moment.'); })
        .then(function () { clearTimeout(timer); busy(false); });
    });
    function done(already) { text.textContent = already ? 'You told us about this one already. It’s on our list.' : first; ask.reset(); ask.hidden = true; sent.hidden = false; sent.focus(); }
    $('#again').addEventListener('click', function () { sent.hidden = true; ask.hidden = false; say(''); ask.elements.name.focus(); });
    var name = new URLSearchParams(location.search).get('name'); if (name) ask.elements.name.value = name.slice(0, 120);
  })();

  /* Guides: show one topic. */
  $$('.topics').forEach(function (bar) {
    var cards = $$('[data-group]', bar.parentNode), keys = $$('button', bar); bar.hidden = false;
    keys.forEach(function (k) { k.addEventListener('click', function () { keys.forEach(function (o) { o.setAttribute('aria-pressed', String(o === k)); }); var seen = 0; cards.forEach(function (c) { var on = !k.dataset.topic || c.dataset.group === k.dataset.topic; c.hidden = !on; c.classList.toggle('first', on && !seen); if (on) seen++; }); }); });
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

  /* The climbing style test: eight answers, each worth 3 for its first style and 2 for its second. A tie goes to the one in
     the later answer. The profile is the average of the styles you answered like, spread out a little; what you haven't
     answered yet counts as 5. The app counts the same way (app/src/lib/animal.ts). */
  var spot = function (i, v) { var a = -Math.PI / 2 + i * Math.PI / 3, r = 216 * (0.2 + 0.08 * v); return [256 + r * Math.cos(a), 256 + r * Math.sin(a)]; };
  var shapeOf = function (p) { return 'M' + p.map(function (v, i) { return spot(i, v).map(function (n) { return n.toFixed(1); }).join(','); }).join('L') + 'Z'; };
  var plotted = function (plot, p, pap) {
    var d = shapeOf(p), own = $('.own', plot); if (own) own.setAttribute('d', d);
    $$('circle', plot).forEach(function (c, i) { var q = spot(i, p[i]); c.setAttribute('cx', q[0].toFixed(1)); c.setAttribute('cy', q[1].toFixed(1)); });
    $$('span b', plot).forEach(function (b, i) { b.textContent = p[i]; });
    plot.setAttribute('aria-label', $$('span', plot).map(function (s) { return s.textContent; }).join(', '));
    if (pap) { pap.dataset.shape = d; $$('defs path', pap).forEach(function (x) { x.setAttribute('d', d); }); }
  };
  var quiz = $('#quiz');
  if (quiz) {
    var qs = $$('.q', quiz), dots = $$('.pal-steps i', quiz), prev = $('.back-one', quiz), at = 0, given = [], busy = false, STYLES = JSON.parse(quiz.dataset.styles);
    var profile = function () {
      return [0, 1, 2, 3, 4, 5].map(function (i) {
        var sum = 25 * (qs.length - given.length); given.forEach(function (to) { sum += 3 * STYLES[to[0]][i] + 2 * STYLES[to[1]][i]; });
        return Math.max(1, Math.min(10, Math.round(5 + (sum / (5 * qs.length) - 5) * 1.8)));
      });
    };
    var show = function (n) {
      at = n; busy = false; given.length = n; plotted($('.plot', quiz), profile(), $('.paper', quiz));
      qs.forEach(function (q, i) { q.hidden = i !== n; q.classList.toggle('is-in', i === n); });
      $$('button', qs[n]).forEach(function (x) { x.removeAttribute('aria-pressed'); });
      dots.forEach(function (d, i) { d.classList.toggle('on', i <= n); });
      prev.hidden = !n; $('legend', qs[n]).focus({ preventScroll: true });
    };
    var animal = function () {
      var points = {}; given.forEach(function (to) { points[to[0]] = (points[to[0]] || 0) + 3; points[to[1]] = (points[to[1]] || 0) + 2; });
      var most = Math.max.apply(null, Object.keys(points).map(function (k) { return points[k]; }));
      for (var i = given.length - 1; i >= 0; i--) for (var j = 0; j < 2; j++) if (points[given[i][j]] === most) return given[i][j];
    };
    quiz.addEventListener('click', function (e) {
      var b = e.target.closest('.q button'); if (!b || busy) return; busy = true;
      $$('button', qs[at]).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      given[at] = b.dataset.to.split(' '); given.length = at + 1; plotted($('.plot', quiz), profile(), $('.paper', quiz));
      setTimeout(function () { if (at < qs.length - 1) show(at + 1); else location.href = '/climbing-style/' + animal() + '/#you-' + profile().map(function (v) { return v.toString(16); }).join(''); }, 260);
    });
    prev.addEventListener('click', function () { if (at && !busy) show(at - 1); });
    // Back from the result: from the start again.
    window.addEventListener('pageshow', function (e) { if (e.persisted) show(0); });
  }
  var who = $('#animal'), yours = who && location.hash.match(/^#you-([1-9a]{6})$/);
  if (yours) {
    var mine = yours[1].split('').map(function (v) { return parseInt(v, 16); }), url = location.origin + location.pathname, send = $('#send'), story = $('#story');
    var name = who.dataset.name, say = 'I climb like a ' + name + ': ' + who.dataset.style.toLowerCase() + '. What’s your climbing style?';
    plotted($('#plot'), mine); $('.like', who).textContent = 'You climb like a'; $$('.for-you').forEach(function (x) { x.hidden = false; }); $$('.for-them').forEach(function (x) { x.hidden = true; });
    send.addEventListener('click', function () {
      if (navigator.share) { navigator.share({ text: say, url: url }).catch(function () {}); return; }
      navigator.clipboard.writeText(say + ' ' + url).then(function () { send.textContent = 'Link copied'; setTimeout(function () { send.textContent = 'Send the test to a friend'; }, 2000); }, function () {});
    });
    /* The story picture, 1080 by 1920, drawn here so it shows your own profile. The app's is the same (AnimalArt.tsx). */
    var picture = function (face, mark) {
      var cv = document.createElement('canvas'), g = cv.getContext('2d'), k = 1.36, d = new Path2D($('.paper', who).dataset.shape), mix = window.ClimbPalsPaper.mix, R = window.ClimbPalsPaper.RAMP[who.dataset.colour], SANS = '-apple-system, system-ui, sans-serif';
      cv.width = 1080; cv.height = 1920; g.fillStyle = mix(R, 0.1); g.fillRect(0, 0, 1080, 1920); g.lineJoin = 'round';
      var lift = function (draw) { g.save(); g.shadowColor = 'rgba(0,0,0,.42)'; g.shadowBlur = 24; g.shadowOffsetY = 9; draw(); g.restore(); };
      g.save(); g.translate(540 - 256 * k, 920 - 256 * k); g.scale(k, k);
      for (var i = 0; i < 12; i++) { var t = i / 11; g.strokeStyle = mix(R, 0.1 + 0.72 * Math.pow(t, 1.1)); g.lineWidth = (40 + 2260 * Math.pow(1 - t, 1.5)) / k; if (i) lift(function () { g.stroke(d); }); else g.stroke(d); }
      g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 14; lift(function () { g.stroke(d); }); g.fill(d); g.drawImage(face, 0, 0, 512, 512); g.restore();
      var shade = g.createLinearGradient(0, 0, 0, 1920); [[0, 0.8], [0.26, 0.35], [0.35, 0], [0.63, 0], [0.73, 0.6], [1, 0.88]].forEach(function (s) { shade.addColorStop(s[0], 'rgba(8,8,9,' + s[1] + ')'); }); g.fillStyle = shade; g.fillRect(0, 0, 1080, 1920);
      g.textAlign = 'center'; g.fillStyle = '#fff'; var say = function (text, y, font) { g.font = font; g.fillText(text, 540, y); };
      say('I climb like a', 300, '600 48px ' + SANS); if ('letterSpacing' in g) g.letterSpacing = '-.03em';
      g.font = '900 160px "Climbpals Wide"'; say(name, 450, '900 ' + Math.min(160, 160 * 940 / g.measureText(name).width) + 'px "Climbpals Wide"'); if ('letterSpacing' in g) g.letterSpacing = '0px';
      say(who.dataset.style, 1352, '700 52px ' + SANS);
      $$('#plot span').forEach(function (s, n) { var x = 540 + (n - 2.5) * 156; g.font = '700 52px ' + SANS; g.fillText(mine[n], x, 1434); g.font = '500 27px ' + SANS; g.fillText(s.firstChild.textContent.trim(), x, 1474); });
      g.save(); var m = 56 / mark.h; g.translate(540 - mark.w * m / 2, 1514); g.scale(m, m); g.fill(mark.d); g.restore();
      g.fillStyle = 'rgba(255,255,255,.82)'; say('What’s your climbing style?', 1620, '600 38px ' + SANS); say('climbpals.com/climbing-style', 1670, '600 38px ' + SANS);
      return new Promise(function (ok) { cv.toBlob(function (b) { ok(new File([b], 'climbing-style.png', { type: 'image/png' })); }, 'image/png'); });
    };
    // Made ahead: a share sheet only opens straight from the tap.
    var face = new Image(), file = null; face.src = '/assets/style/art/' + who.dataset.key + '.webp';
    Promise.all([face.decode(), document.fonts.load('900 100px "Climbpals Wide"'), fetch('/assets/img/mark.svg').then(function (r) { return r.text(); }).then(function (t) { var x = new DOMParser().parseFromString(t, 'image/svg+xml'), b = x.querySelector('[viewBox]').getAttribute('viewBox').split(' '), p = new Path2D(); [].forEach.call(x.querySelectorAll('path'), function (q) { p.addPath(new Path2D(q.getAttribute('d'))); }); return { d: p, w: +b[2], h: +b[3] }; })])
      .then(function (r) { return picture(face, r[2]); }).then(function (f) { file = f; }, function () { story.hidden = true; });
    story.addEventListener('click', function () {
      if (!file) return;
      if (matchMedia('(pointer: coarse)').matches && navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file] }).catch(function () {}); return; }
      var a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
    });
  }
})();
