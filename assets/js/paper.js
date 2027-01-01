/* ClimbPals cut paper for the web. The same sheets, colours, shadows and curve as the app's recap
   (app/src/components/RecapPaper.ts and marketing/recap-pack/source/patterns.cjs), drawn as SVG.
   Mark-up: <div class="paper" data-paper="layers" data-colour="year" data-play="load"></div>
   data-play: "load" opens once when the page opens, "view" once when it scrolls into view, otherwise it is drawn open. */
(function () {
  'use strict';
  var AT = [0, 0.2, 0.45, 0.7, 0.88, 1];
  function ramp() { var c = arguments, out = []; for (var i = 0; i < c.length; i++) out.push([AT[i], c[i]]); return out; }
  var RAMP = {
    green: ramp('#0C1410', '#103322', '#1D7A49', '#4CC97F', '#BDF3CF', '#F6FFF8'),
    plum: ramp('#140C11', '#34142A', '#8C2C5E', '#E5709F', '#FFC9DF', '#FFF6FA'),
    amber: ramp('#13100A', '#35240B', '#9A6114', '#FFBC50', '#FFE5B5', '#FFFBF2'),
    teal: ramp('#0A1214', '#0E2C32', '#1B6D78', '#46C0CD', '#C0F0F5', '#F4FEFF'),
    purple: ramp('#100C18', '#2A1650', '#6233B8', '#A271F5', '#DCC8FF', '#FAF6FF'),
    blue: ramp('#0A0F16', '#10253F', '#255C9B', '#6FB1F2', '#CBE4FF', '#F5FAFF'),
    bone: ramp('#121213', '#28282B', '#66666C', '#C4C4CA', '#ECECEF', '#FFFFFF'),
    // Every colour, a whole year of climbing.
    year: [[0, '#0C1410'], [0.14, '#103322'], [0.32, '#1D7A49'], [0.47, '#4CC97F'], [0.6, '#FFC560'], [0.72, '#F0779F'], [0.83, '#A271F5'], [0.93, '#CDEBF5'], [1, '#FFFFFF']]
  };
  var GROUND = '#0F0F10';
  var SHADOW = [[24, 37, 0.08], [15, 23, 0.11], [7, 10, 0.2]], LOW = [[14, 20, 0.3]];
  var NS = 'http://www.w3.org/2000/svg';

  function clamp(n, a, b) { return Math.max(a === undefined ? 0 : a, Math.min(b === undefined ? 1 : b, n)); }
  function rgb(c) { return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; }
  function mix(stops, at) {
    at = clamp(at); var i = 0; while (i < stops.length - 2 && at > stops[i + 1][0]) i++;
    var a = stops[i], b = stops[i + 1], t = clamp((at - a[0]) / ((b[0] - a[0]) || 1)), A = rgb(a[1]), B = rgb(b[1]), out = '#';
    for (var j = 0; j < 3; j++) out += ('0' + Math.round(A[j] + (B[j] - A[j]) * t).toString(16)).slice(-2);
    return out;
  }
  function seeded(text) {
    var h = 2166136261; for (var i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
    return function () { h = Math.imul(h ^ (h >>> 15), 2246822519); h = Math.imul(h ^ (h >>> 13), 3266489917); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
  }
  function f(n) { return Math.round(n * 10) / 10; }
  function slab(x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    return 'M' + f(x + r) + ',' + f(y) + 'L' + f(x + w - r) + ',' + f(y) + 'Q' + f(x + w) + ',' + f(y) + ' ' + f(x + w) + ',' + f(y + r) + 'L' + f(x + w) + ',' + f(y + h - r) + 'Q' + f(x + w) + ',' + f(y + h) + ' ' + f(x + w - r) + ',' + f(y + h) +
      'L' + f(x + r) + ',' + f(y + h) + 'Q' + f(x) + ',' + f(y + h) + ' ' + f(x) + ',' + f(y + h - r) + 'L' + f(x) + ',' + f(y + r) + 'Q' + f(x) + ',' + f(y) + ' ' + f(x + r) + ',' + f(y) + 'Z';
  }
  function disc(x, y, r) { return 'M' + f(x - r) + ',' + f(y) + 'A' + f(r) + ',' + f(r) + ' 0 1 0 ' + f(x + r) + ',' + f(y) + 'A' + f(r) + ',' + f(r) + ' 0 1 0 ' + f(x - r) + ',' + f(y) + 'Z'; }
  function poly(p) { var d = ''; for (var i = 0; i < p.length; i++) d += (i ? 'L' : 'M') + f(p[i][0]) + ',' + f(p[i][1]); return d + 'Z'; }
  function smooth(p) {
    var n = p.length, d = 'M' + f((p[n - 1][0] + p[0][0]) / 2) + ',' + f((p[n - 1][1] + p[0][1]) / 2);
    for (var i = 0; i < n; i++) { var q = p[(i + 1) % n]; d += 'Q' + f(p[i][0]) + ',' + f(p[i][1]) + ' ' + f((p[i][0] + q[0]) / 2) + ',' + f((p[i][1] + q[1]) / 2); }
    return d + 'Z';
  }

  /* A sheet of paper: its cut, how high it sits in its colour (0 dark, 1 light) and how far it lifts off the one below. */
  function sheets(list, R, o) {
    var lo = o.lo, span = o.hi - o.lo;
    return list.map(function (s) {
      var lift = s.lift === undefined ? 1 : s.lift, at = lo + span * s.at, fill = mix(s.ramp || R, at), edge = lift ? mix(s.ramp || R, Math.min(1, at + 0.2 * span)) : null;
      return s.halo ? { d: s.d, stroke: fill, w: s.halo * 2, lift: lift, edge: edge } : { d: s.d, fill: fill, lift: lift, edge: edge };
    });
  }

  var MAKE = {
    /* Layers: the cover. Rings stepping up to a summit, opening from the middle. */
    layers: function (R, W, H, o) {
      var n = 15, k = (o.outer || Math.max(W, H * 0.62)) / 1080, cx = W * (o.cx === undefined ? 0.52 : o.cx), cy = H * (o.cy === undefined ? (W > H ? 0.6 : 0.66) : o.cy);
      var outer = 1080 * k, inner = (o.inner || 46 * k), sy = o.sy || 0.84, rnd = seeded('paper-' + (o.seed || o.colour)), p = [], pull = [], i, rings = [];
      for (i = 0; i < 5; i++) p.push(rnd() * 7);
      for (i = 0; i < 12; i++) pull.push(Math.pow(rnd(), 1.6));
      function push(th) { var s = 0; for (var j = 0; j < 12; j++) { var d = th - (j / 12 * 2 * Math.PI - Math.PI / 2); d = Math.atan2(Math.sin(d), Math.cos(d)); s += pull[j] * Math.exp(-Math.pow(d / 0.42, 2)); } return s; }
      for (i = 0; i < n; i++) {
        var t = i / (n - 1), r = outer + (inner - outer) * Math.pow(t, 0.9), count = Math.round(clamp(r / 9, 28, 130)), pts = [];
        for (var a = 0; a < count; a++) {
          var th = a / count * 2 * Math.PI;
          var m = 1 + (1 - t * 0.55) * (0.17 * Math.sin(2 * th + p[0] + 1.2 * t) + 0.1 * Math.sin(3 * th + p[1] - 1.8 * t) + 0.05 * Math.sin(5 * th + p[2] + 2.4 * t) + 0.026 * Math.sin(8 * th + p[3] + 3.1 * t) + 0.15 * (Math.min(1.4, push(th)) - 0.45));
          pts.push([cx + r * m * Math.cos(th), cy + r * m * Math.sin(th) * sy]);
        }
        rings.push({ d: smooth(pts), at: t, lift: i ? 1 : 0 });
      }
      var groups = [];
      for (var g = 0; g < 7; g++) groups.push({ at: 0.15 + g * 0.16, how: 'open', from: [cx, cy], marks: sheets(rings.slice(Math.round(g * n / 7), Math.round((g + 1) * n / 7)), R, o) });
      return groups;
    },
    /* Ridges: the months. */
    ridges: function (R, W, H, o) {
      var n = 9, rnd = seeded('ridges'), top = H * (o.top || (W > H ? 0.34 : 0.42)), step = (H - top) / (n - 0.6), tall = (W > H ? 0.8 : 1) * (o.tall || 1), groups = [];
      for (var i = 0; i < n; i++) {
        var base = top + i * step + 40, pts = [[-40, H + 80]], peaks = [], x;
        for (x = 30 + rnd() * 80; x < W + 60; x += 90 + rnd() * 190) peaks.push({ x: x, w: 30 + rnd() * 26, h: (50 + Math.pow(rnd(), 1.4) * 210) * tall });
        for (x = -40; x <= W + 40; x += 8) { var hi = 0; for (var q = 0; q < peaks.length; q++) hi = Math.max(hi, peaks[q].h * Math.exp(-Math.pow((x - peaks[q].x) / peaks[q].w, 2))); pts.push([x, base - hi]); }
        pts.push([W + 40, H + 80]);
        groups.push({ at: 0.2 + i * 0.13, how: 'up', by: 420, marks: sheets([{ d: poly(pts), at: i === 4 ? 0.8 : 0.14 + (i / n) * 0.42, lift: i ? 0.9 : 0 }], R, o) });
      }
      return groups;
    },
    /* Tiles: climb days. */
    tiles: function (R, W, H, o) {
      var cols = Math.max(2, Math.round(W / 148)), p = (W - 16) / cols, s = p - 16, rows = Math.ceil(H / p) + 1, x0 = 16, y0 = (H - rows * p) / 2 + 8, rnd = seeded('tiles'), none = [], groups = [];
      for (var r = 0; r < rows; r++) {
        var on = [];
        for (var i = 0; i < cols; i++) { var t = { x: x0 + i * p, y: y0 + r * p, n: 1 + Math.floor(rnd() * 4) }; if (rnd() < 0.52) on.push(t); else none.push(t); }
        var list = [];
        [0, 1, 2, 3].forEach(function (l) {
          var q = l * s * 0.1, d = '';
          on.forEach(function (t) { if (t.n > l) d += slab(t.x + q, t.y + q, s - 2 * q, s - 2 * q, (s - 2 * q) * 0.27); });
          if (d) list.push({ d: d, at: [0.4, 0.58, 0.76, 0.95][l], lift: l ? 0.3 : 0.42 });
        });
        groups.push({ at: 0.25 + (r / rows) * 1.5, how: 'rise', by: 26, marks: sheets(list, R, o) });
      }
      var d0 = ''; none.forEach(function (t) { d0 += slab(t.x, t.y, s, s, s * 0.26); });
      groups.unshift({ at: 0.1, how: 'fade', marks: [{ d: d0, fill: '#1C1D1F', lift: 0 }] });
      return groups;
    },
    /* Stairs: harder grades. */
    stairs: function (R, W, H, o) {
      var n = W > 3000 ? 8 : W > H ? 9 : 6, w = W / n, lo = H * (o.from || 0.2), hi = H * (o.to || (W > H ? 0.8 : 0.66)), groups = [];
      for (var i = 0; i < n; i++) {
        var h = lo + (hi - lo) * Math.pow(i / (n - 1), 0.94), x = i ? i * w - 12 : -60;
        groups.push({ at: 0.25 + i * (1.2 / n), how: 'up', by: h + 160, marks: sheets([{ d: slab(x, H - h, W + 80 - x, H + 400, 34), at: 0.2 + (i / (n - 1)) * 0.68, lift: i ? 1 : 0 }], R, o) });
      }
      return groups;
    },
    /* Domes: the week. */
    domes: function (R, W, H, o) {
      var cols = Math.max(2, Math.round(W / 270)), p = W / cols, rows = Math.ceil(H / p) + 1, x0 = p / 2, y0 = (H - (rows - 1) * p) / 2, rnd = seeded('domes'), groups = [];
      for (var r = 0; r < rows; r++) for (var i = 0; i < cols; i++) {
        var q = 38 + Math.pow(rnd(), 0.8) * 84, n = Math.max(1, Math.round(6 * (q / 122))), x = x0 + i * p, y = y0 + r * p, list = [];
        for (var l = 0; l < n; l++) list.push({ d: disc(x, y, q * (1 - l / (n + 0.4))), at: 0.34 + (l / n) * 0.62, lift: 0.5 });
        groups.push({ at: 0.2 + ((r + i) / (rows + cols)) * 1.5, how: 'open', from: [x, y], marks: sheets(list, R, o) });
      }
      return groups;
    },
    /* Stacks: gyms. */
    stacks: function (R, W, H, o) {
      var s = 176, dx = s * 1.24, dy = s * 0.62, rnd = seeded('stacks'), rows = Math.ceil(H / dy) + 5, cols = Math.ceil(W / (2 * dx)) + 2, step = 26, thick = 17, groups = [];
      function at(a) { return o.lo + (o.hi - o.lo) * a; }
      for (var r = 0; r < rows; r++) {
        var marks = [];
        for (var i = 0; i < cols; i++) {
          var x = (i - 0.5) * 2 * dx + (r % 2 ? dx : 0), y = 60 + r * dy, n = 1 + Math.floor(Math.pow(rnd(), 1.7) * 9);
          marks.push({ d: poly([[x + 20, y - s * 0.5 + 40], [x + s + 20, y + 40], [x + 20, y + s * 0.5 + 40], [x - s + 20, y + 40]]), fill: '#000000', o: 0.45, lift: 0 });
          for (var k = 0; k < n; k++) {
            var q = y - k * step, a = 0.3 + (k / 9) * 0.62;
            marks.push({ d: poly([[x - s, q], [x, q + s * 0.5], [x, q + s * 0.5 + thick], [x - s, q + thick]]), fill: mix(R, at(a - 0.16)), lift: 0 },
              { d: poly([[x, q + s * 0.5], [x + s, q], [x + s, q + thick], [x, q + s * 0.5 + thick]]), fill: mix(R, at(a - 0.24)), lift: 0 },
              { d: poly([[x, q - s * 0.5], [x + s, q], [x, q + s * 0.5], [x - s, q]]), fill: mix(R, at(a)), line: mix(R, at(Math.min(1, a + 0.12))), lw: 3, lift: 0 });
          }
        }
        groups.push({ at: 0.2 + (r / rows) * 1.3, how: 'drop', by: 60, marks: marks });
      }
      return groups;
    },
    /* Rings round a shape, as the film ends: the shape white on top, a sheet in every colour stepping out from it.
       data-shape is an SVG path in a box of data-box="w h"; it is centred and sized by data-size (part of the short side). */
    rings: function (R, W, H, o) {
      var box = (o.box || '1000 1000').split(' ').map(Number), size = Math.min(W, H) * (o.size || 0.3), k = size / box[1];
      var cx = W * (o.cx === undefined ? 0.5 : o.cx), cy = H * (o.cy === undefined ? 0.5 : o.cy), tx = cx - box[0] * k / 2, ty = cy - box[1] * k / 2;
      var n = 9, out = (o.step || Math.max(40, Math.hypot(W, H) / 38)) / k, groups = [], move = 'translate(' + f(tx) + ' ' + f(ty) + ') scale(' + k.toFixed(4) + ')';
      for (var i = 0; i < n; i++) {
        var m = sheets([{ d: o.shape, at: 0.08 + (i / (n - 1)) * 0.8, halo: (n - i) * out, lift: i ? 0.8 : 0 }], R, o);
        m[0].solid = true; m[0].k = k;
        groups.push({ at: 0.35 + (n - 1 - i) * 0.09, how: 'open', from: [cx, cy], move: move, marks: m });
      }
      var top = sheets([{ d: o.shape, at: 1, lift: 0.6, ramp: RAMP.bone }], R, { lo: 0, hi: 1 }); top[0].k = k;
      groups.push({ at: 0.15, how: 'open', from: [cx, cy], move: move, marks: top });
      return groups;
    }
  };

  var uid = 0;
  function svg(W, H) { var s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 ' + f(W) + ' ' + f(H)); s.setAttribute('preserveAspectRatio', 'none'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('focusable', 'false'); return s; }
  function draw(group) {
    var id = 'pp' + (++uid), defs = '', body = '', inv = 1;
    group.marks.forEach(function (m, i) {
      var ref = id + '-' + i, k = m.k || 1; inv = 1 / k;
      defs += '<path id="' + ref + '" d="' + m.d + '"/>';
      var paint = m.stroke ? ' stroke-width="' + f(m.w) + '" stroke-linejoin="round"' : '';
      function copy(colour, x, y, op) {
        return '<use href="#' + ref + '"' + (x || y ? ' transform="translate(' + f(x * inv) + ' ' + f(y * inv) + ')"' : '') + ' fill="' + (m.stroke && !m.solid ? 'none' : colour) + '"' + (m.stroke ? ' stroke="' + colour + '"' + paint : '') + (op < 1 ? ' opacity="' + op + '"' : '') + '/>';
      }
      if (m.lift) {
        (m.lift < 0.4 ? LOW : SHADOW).forEach(function (s) { body += copy('#000000', s[0] * m.lift, s[1] * m.lift, s[2]); });
        var e = Math.max(0.5, m.lift); body += copy(m.edge, -2.5 * e, -3.5 * e, 1);
      }
      if (m.line) body += '<use href="#' + ref + '" fill="' + m.fill + '" stroke="' + m.line + '" stroke-width="' + m.lw + '"/>';
      else body += copy(m.stroke || m.fill, 0, 0, m.o === undefined ? 1 : m.o);
    });
    return '<defs>' + defs + '</defs>' + (group.move ? '<g transform="' + group.move + '">' + body + '</g>' : body);
  }

  function options(el) {
    var d = el.dataset, o = { colour: d.colour || 'year', lo: d.lo === undefined ? 0 : +d.lo, hi: d.hi === undefined ? 1 : +d.hi, seed: d.seed, shape: d.shape, box: d.box };
    ['cx', 'cy', 'outer', 'inner', 'sy', 'top', 'tall', 'from', 'to', 'size', 'step', 'density'].forEach(function (k) { if (d[k] !== undefined && d[k] !== '') o[k] = +d[k]; });
    return o;
  }
  var still = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

  function rest(n) { var x = 0, y = 0; for (; n; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; } return { x: x, y: y }; }

  // same: draw it exactly as it was, even if the page around it has moved since (the end of an opening).
  function build(el, animate, same) {
    var box = (same && el.__box) || el.getBoundingClientRect(); if (box.width < 2 || box.height < 2) return null;
    var o = options(el), kind = el.dataset.paper, make = MAKE[kind]; if (!make) return null;
    // One paper unit on screen: as fine as the recap on a phone, a little coarser on a wide screen.
    var u = o.density || clamp(box.width / 3200, 0.36, 0.5), W = box.width / u, H = box.height / u;
    if (el.dataset.outerSmall && box.width < 900) o.outer = +el.dataset.outerSmall;   // phones: smaller, so the words stay clear
    if (o.outer) o.outer = o.outer * Math.min(1500 / u, Math.max(W, H));            // given as a part of the longer side
    // The middle can sit on something on the page (data-anchor="#phone"), at a part of its height (data-ay).
    var on = el.dataset.anchor && document.querySelector(el.dataset.anchor);
    // Measured where it rests, not where it is while it slides in: otherwise the paper jumps when the opening ends.
    if (on) { var q = rest(on), p = rest(el), ay = el.dataset.ay === undefined ? 0.5 : +el.dataset.ay; o.cx = (q.x + on.offsetWidth / 2 - p.x) / box.width; o.cy = (q.y + on.offsetHeight * ay - p.y) / box.height; }
    // A shape as big as the thing it lies under (data-fit).
    if (on && el.dataset.fit) o.size = on.offsetHeight / Math.min(box.width, box.height);
    if (same && el.__mid) { o.cx = el.__mid[0]; o.cy = el.__mid[1]; } else { el.__box = { width: box.width, height: box.height }; el.__mid = on ? [o.cx, o.cy] : null; }
    var groups = make(RAMP[o.colour] || RAMP.year, W, H, o);
    el.textContent = ''; el.style.setProperty('--grain', f(270 * u) + 'px');
    var last = 0, frag = document.createDocumentFragment();
    if (!animate) {
      var one = svg(W, H), html = ''; groups.forEach(function (g) { html += '<g>' + draw(g) + '</g>'; }); one.innerHTML = html; frag.appendChild(one);
    } else groups.forEach(function (g) {
      var s = svg(W, H); s.setAttribute('class', 'sheet is-' + g.how); s.innerHTML = draw(g);
      s.style.setProperty('--at', g.at.toFixed(3) + 's');
      if (g.from) s.style.transformOrigin = f(g.from[0] / W * 100) + '% ' + f(g.from[1] / H * 100) + '%';
      if (g.by) s.style.setProperty('--by', f(g.by * u) + 'px');
      last = Math.max(last, g.at); frag.appendChild(s);
    });
    var grain = document.createElement('i'); grain.className = 'grain'; frag.appendChild(grain);
    el.appendChild(frag);
    return { w: box.width, h: box.height, last: last };
  }

  function mount(el) {
    if (el.__paper) return; el.__paper = true;
    var mode = el.dataset.play, animate = (mode === 'load' || mode === 'view') && !still.matches && !document.documentElement.classList.contains('no-intro-' + mode);
    var size = build(el, animate), timer, seen = false;
    function settle() { el.classList.remove('is-waiting', 'is-playing'); size = build(el, false, true) || size; el.dispatchEvent(new CustomEvent('paper:done')); }
    function play() {
      if (seen) return; seen = true;
      el.classList.remove('is-waiting'); el.classList.add('is-playing'); el.dispatchEvent(new CustomEvent('paper:play'));
      timer = setTimeout(settle, ((size ? size.last : 0) + 1.3) * 1000);
    }
    if (animate && size) {
      el.classList.add('is-waiting');
      if (mode === 'load') requestAnimationFrame(function () { requestAnimationFrame(play); });
      else if ('IntersectionObserver' in window) {
        var io = new IntersectionObserver(function (e) { if (e[0].isIntersecting) { io.disconnect(); play(); } }, { threshold: 0.35 });
        io.observe(el);
      } else play();
    }
    // A new shape for a new screen size, drawn open: never a second show.
    if ('ResizeObserver' in window) {
      var wait; new ResizeObserver(function () {
        clearTimeout(wait); wait = setTimeout(function () {
          var b = el.getBoundingClientRect(); if (!b.width || !b.height) return;
          if (size && Math.abs(b.width - size.w) < 2 && Math.abs(b.height - size.h) < 40) return;
          if (el.classList.contains('is-playing')) return;
          var keep = el.classList.contains('is-waiting'); size = build(el, keep) || size;
        }, 160);
      }).observe(el);
    }
  }
  // The headline's own letters first (at most 0.6 s): they decide where the phone stands, and the paper is centred on it.
  function lettered(go, el) {
    var done = false, once = function () { if (!done) { done = true; go(el); } };
    if (!document.fonts || !document.fonts.load) return once();
    document.fonts.load('40px "Climbpals Wide"').then(once, once); setTimeout(once, 600);
  }
  // Paper that opens with the page is drawn at once; the rest shortly before it scrolls into view.
  function all() {
    var list = document.querySelectorAll('[data-paper]'), soon = 'IntersectionObserver' in window && new IntersectionObserver(function (e) { e.forEach(function (x) { if (x.isIntersecting) { soon.unobserve(x.target); mount(x.target); } }); }, { rootMargin: '90% 0px' });
    for (var i = 0; i < list.length; i++) { if (soon && list[i].dataset.play !== 'load') soon.observe(list[i]); else lettered(mount, list[i]); }
  }
  window.ClimbPalsPaper = { mount: mount, all: all, RAMP: RAMP, mix: mix };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', all); else all();
})();
