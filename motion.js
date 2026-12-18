// Motion for the home page, in the app's own motion. Pieces rise into place as they scroll in, and the app's pieces
// act out their moments the way the welcome tour does: you host, you join, you give props, you share a climb, a ticket sells. On a wide
// screen one stage stays put beside the features and plays the story you're reading.
// Nothing here runs for visitors who ask for less motion, and the page reads the same without it: each piece's HTML
// is how its moment ends.
(function () {
  var home = document.getElementById('home');
  if (!home || home.hidden) return; // a shared link shows the invite card instead
  if (!('IntersectionObserver' in window) || !matchMedia('(prefers-reduced-motion: no-preference)').matches) return;

  // What rises in, and how far apart (ms) pieces start when they arrive together.
  // Different pieces of one block (label, title, text): 90. Copies of one thing (cards, rows): 40 to 60.
  var PIECES = [
    ['.shots figure', 60],
    ['.steps .step', 50],
    ['.head > *', 90],
    ['.feature > .act', 90],
    ['.feature .copy > *', 90],
    ['.stage', 90],
    ['.more > *', 40],
    ['.plan', 50],
    ['.fee > *', 90],
    ['.pricing > .fine', 90],
    ['.faq details', 40],
    ['.end > *', 90],
  ];
  var STAGGER_MAX = 6; // after the sixth piece, the rest arrive with it

  // The app's motion (theme.ts, the welcome tour).
  var EASE = 'cubic-bezier(.22, 1, .36, 1)';   // EASE_OUT: quick to start, long to settle
  var IN_OUT = 'cubic-bezier(.45, 0, .55, 1)'; // Reanimated's default timing
  var OUT_CUBIC = 'cubic-bezier(.33, 1, .68, 1)';
  var OUT_QUAD = 'cubic-bezier(.5, 1, .89, 1)';
  var IN_QUAD = 'cubic-bezier(.11, 0, .5, 0)';
  var SINE = 'cubic-bezier(.37, 0, .63, 1)';
  // Every story keeps the tour's beat: still for START, its one moment, settled by SETTLE.
  var START = 600, SETTLE = 1800;
  var PAGE = 700; // the stage's page turn
  var SVG = 'http://www.w3.org/2000/svg';
  var acting = typeof Element.prototype.animate === 'function';
  // Wide enough for the stage (the same query as in styles.css).
  var WIDE = matchMedia('(min-width: 861px) and (min-height: 600px)');

  // ---------- The features' stage ----------
  // One stage beside the four stories (CSS pins it on wide screens), playing the story nearest the middle of the
  // screen. Scrolling on turns the page forward, scrolling back turns it back.
  function story() {
    var box = home.querySelector('.story');
    if (!box) return;
    var items = [].slice.call(box.querySelectorAll('.feature'));
    var stage = make('div', 'stage'), dots = make('div', 'dots'), shelf = make('div', 'acts');
    stage.setAttribute('aria-hidden', 'true'); // each story keeps its own piece, and its description, for screen readers
    var acts = items.map(function (item, i) {
      var piece = item.querySelector('.act').cloneNode(true);
      piece.removeAttribute('role');
      piece.removeAttribute('aria-label');
      if (!i) piece.classList.add('on');
      shelf.appendChild(piece);
      dots.appendChild(make('i', i ? '' : 'on'));
      return Act(piece);
    });
    var marks = [].slice.call(dots.children);
    items[0].classList.add('on');
    stage.appendChild(dots);
    stage.appendChild(shelf);
    box.insertBefore(stage, box.firstChild);
    box.classList.add('live');

    var active = 0, frame = 0, seen = false;
    function update() {
      frame = 0;
      if (!WIDE.matches) return;
      var middle = innerHeight / 2, best = active, nearest = Infinity;
      items.forEach(function (item, i) {
        var r = item.getBoundingClientRect(), off = Math.abs(r.top + r.height / 2 - middle);
        if (off < nearest) { nearest = off; best = i; }
      });
      if (best !== active) turn(best);
    }
    function turn(to) {
      var forward = to > active, from = acts[active], next = acts[to];
      [items, marks].forEach(function (list) {
        list.forEach(function (node, i) { node.classList.toggle('on', i === to); });
      });
      from.root.classList.remove('on');
      from.root.classList.toggle('past', forward); // it drifts the way you're scrolling
      if (next.root.classList.contains('past') === forward) { // the next one comes in from the other side
        next.root.style.transition = 'none';
        next.root.classList.toggle('past', !forward);
        void next.root.offsetWidth;
        next.root.style.transition = '';
      }
      next.root.classList.remove('past');
      next.root.classList.add('on');
      active = to;
      if (!acting) return;
      park(from, PAGE); // back to its start once it has faded out
      if (seen) play(next);
    }
    function schedule() { if (!frame) frame = requestAnimationFrame(update); }
    addEventListener('scroll', schedule, { passive: true });
    addEventListener('resize', schedule);
    update();

    if (!acting) return;
    acts.forEach(reset);
    // The story plays while the stage is on screen, and starts over when you come back to it.
    watch(stage, function (on) {
      seen = on && WIDE.matches;
      if (seen) play(acts[active]);
      else park(acts[active], 0);
    });
  }

  // Each piece in its own place (the stories on narrow screens, the ticket sale on all): it plays when it reaches
  // the middle of the screen, and is back at its start once it has left. A story's own piece stays still while the
  // stage draws it, and takes over if the window turns narrow.
  function inline() {
    var all = [];
    home.querySelectorAll('.feature > .act, .ledger[data-act]').forEach(function (root) {
      var act = Act(root);
      act.staged = !!root.closest('.story.live');
      reset(act);
      all.push(act);
      watch(root, function (on) { act.seen = on; cue(act); });
    });
    var turned = function () { all.forEach(cue); };
    if (WIDE.addEventListener) WIDE.addEventListener('change', turned);
    else WIDE.addListener(turned);
  }
  function cue(act) {
    if (act.seen && !(act.staged && WIDE.matches)) play(act);
    else park(act, 0);
  }

  // `cb(true)` when `el` reaches the middle of the screen, `cb(false)` once it's gone from the screen.
  function watch(el, cb) {
    var on = false;
    new IntersectionObserver(function (entries) {
      if (entries[entries.length - 1].isIntersecting && !on) { on = true; cb(true); }
    }, { rootMargin: '-30% 0px -30% 0px' }).observe(el);
    new IntersectionObserver(function (entries) {
      if (!entries[entries.length - 1].isIntersecting && on) { on = false; cb(false); }
    }).observe(el);
  }

  // ---------- The acted pieces ----------
  // One piece's little story, like the tour's useStory: set back to its start, then its steps on timers.
  function Act(root) {
    return {
      root: root, kind: root.getAttribute('data-act'), timers: [], anims: [], parked: 0,
      $: function (s) { return root.querySelector(s); },
      $$: function (s) { return [].slice.call(root.querySelectorAll(s)); },
    };
  }
  function play(act) {
    clearTimeout(act.parked);
    stop(act);
    reset(act);
    act.timers = STORIES[act.kind].steps(act).map(function (s) { return setTimeout(s[1], s[0]); });
  }
  function stop(act) {
    act.timers.forEach(clearTimeout);
    act.timers = [];
  }
  // Stop now, and go back to the start `after` ms from now (once it's out of sight).
  function park(act, after) {
    stop(act);
    clearTimeout(act.parked);
    act.parked = setTimeout(function () { reset(act); }, after);
  }
  function reset(act) {
    act.anims.forEach(function (a) { a.cancel(); });
    act.anims = [];
    act.$$('.burst, .fire').forEach(function (n) { n.remove(); });
    STORIES[act.kind].reset(act);
  }

  var STORIES = {
    // You tap Host, climbers join one by one, then what hosting earned pops onto the card with a burst in the
    // card's colour (the tour's Create page).
    host: {
      reset: function (a) {
        set(a.$('[data-host]'), { scale: '1', opacity: '1' });
        set(a.$('[data-note]'), { opacity: '0', translate: '0px 6px' });
        set(a.$('[data-xp]'), { opacity: '0', scale: '.7' });
        set(a.$('.pill'), { translate: '0px 0px' });
        a.$$('[data-joiner]').forEach(function (f) { f.hidden = true; });
        a.$('[data-more]').hidden = true;
        put(a.$('[data-count]'), '1/6');
        a.$('[data-said]').textContent = 'You’re hosting';
      },
      steps: function (a) {
        var host = a.$('[data-host]');
        return [
          [START - 260, function () { aim(a, host); finger(a, true); }],
          [START, function () { tap(a, 0); go(host, { scale: '.96' }, 110, IN_OUT); }],
          [START + 110, function () {
            go(host, { scale: '1', opacity: '.4' }, { scale: 260, opacity: 450 });
            go(a.$('[data-note]'), { opacity: '1', translate: '0px 0px' }, 450);
          }],
          [START + 420, function () { finger(a, false); }],
          [START + 500, function () { joined(a, 1); }],
          [START + 850, function () { joined(a, 2); }],
          [START + 1200, function () { joined(a, 3); }],
          [SETTLE + 250, function () {
            go(a.$('[data-xp]'), { opacity: '1', scale: '1' }, 520);
            burst(a, a.$('.xpbox'), '#6ED8BE');
          }],
        ];
      },
    },

    // You tap Join: the card says Joined, and your face joins the others going.
    join: {
      reset: function (a) {
        set(a.$('[data-join]'), { opacity: '1', scale: '1', visibility: 'visible' });
        set(a.$('[data-badge]'), { opacity: '0', scale: '.6' });
        set(a.$('.pill'), { translate: '0px 0px' });
        a.$('[data-me]').hidden = true;
        put(a.$('[data-count]'), '2/8');
      },
      steps: function (a) {
        var join = a.$('[data-join]');
        return [
          [START - 260, function () { aim(a, join); finger(a, true); }],
          [START, function () { tap(a, 0); go(join, { scale: '.92', opacity: '.8' }, 90, IN_OUT); }],
          [START + 150, function () {
            go(join, { opacity: '0' }, 160, IN_OUT);
            go(a.$('[data-badge]'), { opacity: '1', scale: '1' }, 420);
          }],
          [START + 330, function () {
            var me = a.$('[data-me]');
            flip(a.$('.pill'), function () { me.hidden = false; });
            pop(a, me);
            roll(a, a.$('[data-count]'), '3/8');
          }],
          [START + 420, function () { finger(a, false); }],
        ];
      },
    },

    // A fingertip double-taps the photo (a ring ripples out from each tap), then the props flame goes up and the
    // count with it (the tour's Social page).
    props: {
      reset: function (a) {
        a.$('[data-flame]').classList.remove('on');
        put(a.$('[data-count]'), '12');
      },
      steps: function (a) {
        var photo = a.$('[data-photo]');
        return [
          [START - 260, function () { aim(a, photo); finger(a, true); }],
          [START, function () { tap(a, 0); }],
          [START + 170, function () { tap(a, 1); }],
          [START + 300, function () {
            var flame = a.$('[data-flame]');
            flame.classList.add('on');
            a.anims.push(flame.animate([
              { transform: 'none', easing: IN_OUT }, { transform: 'scale(1.2)', offset: .38, easing: IN_OUT }, { transform: 'none' },
            ], 520));
            roll(a, a.$('[data-count]'), '13');
            fire(a, photo);
          }],
          [START + 420, function () { finger(a, false); }],
        ];
      },
    },

    // The share screen: the picture starts with who posted it and the grade. A fingertip turns on Place, and the
    // place rises onto the picture; then Climbed with, and the faces join it (the app's Celebration share screen).
    share: {
      reset: function (a) {
        ['place', 'crew'].forEach(function (k) {
          var chip = a.$('[data-chip="' + k + '"]');
          set(chip, { scale: '1' });
          chip.classList.remove('on');
          a.$('[data-part="' + k + '"]').hidden = true;
        });
      },
      steps: function (a) {
        var place = a.$('[data-chip="place"]'), crew = a.$('[data-chip="crew"]');
        return [
          [START - 260, function () { aim(a, place); finger(a, true); }],
          [START, function () { tap(a, 0); go(place, { scale: '.94' }, 110, IN_OUT); }],
          [START + 110, function () { pick(a, place, 'place'); }],
          [START + 420, function () { finger(a, false); }],
          [START + 900, function () { aim(a, crew); finger(a, true); }],
          [START + 1160, function () { tap(a, 1); go(crew, { scale: '.94' }, 110, IN_OUT); }],
          [START + 1270, function () { pick(a, crew, 'crew'); }],
          [START + 1580, function () { finger(a, false); }],
        ];
      },
    },

    // A climber taps Get ticket; the receipt shows the split; the club's total goes up by the full $10.
    earn: {
      reset: function (a) {
        set(a.$('[data-get]'), { opacity: '1', scale: '1', visibility: 'visible' });
        set(a.$('[data-badge]'), { opacity: '0', scale: '.6' });
        put(a.$('[data-earned]'), '$40.00');
        put(a.$('[data-sold]'), '4');
      },
      steps: function (a) {
        var get = a.$('[data-get]');
        return [
          [START - 260, function () { aim(a, get); finger(a, true); }],
          [START, function () { tap(a, 0); go(get, { scale: '.92', opacity: '.8' }, 90, IN_OUT); }],
          [START + 150, function () {
            go(get, { opacity: '0' }, 160, IN_OUT);
            go(a.$('[data-badge]'), { opacity: '1', scale: '1' }, 420);
          }],
          [START + 420, function () { finger(a, false); }],
          [START + 700, function () { roll(a, a.$('[data-earned]'), '$50.00'); }],
          [START + 800, function () { roll(a, a.$('[data-sold]'), '5'); }],
        ];
      },
    },
  };

  // Host: one more climber in. The first two show as faces; past three faces it's "+1" in the pill, as in the app.
  function joined(a, n) {
    var face = a.$$('[data-joiner]')[n - 1];
    if (face) {
      flip(a.$('.pill'), function () { face.hidden = false; });
      pop(a, face);
    } else {
      var more = a.$('[data-more]');
      more.hidden = false;
      a.anims.push(more.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, easing: EASE }));
    }
    roll(a, a.$('[data-count]'), n + 1 + '/6');
    a.$('[data-said]').textContent = n + (n === 1 ? ' climber joined' : ' climbers joined');
  }

  // Share: a switch turns on, and its part rises onto the picture while what's above glides up to make room.
  function pick(a, chip, key) {
    chip.style.transition = ['scale 260ms', 'background-color 200ms', 'color 200ms', 'box-shadow 200ms']
      .map(function (t) { return t + ' ' + EASE; }).join(', ');
    chip.style.scale = '1';
    chip.classList.add('on');
    var part = a.$('[data-part="' + key + '"]');
    var above = a.$$('.pic .stats > [data-part]:not([hidden])');
    var tops = above.map(function (el) { return el.getBoundingClientRect().top; });
    part.hidden = false;
    above.forEach(function (el, i) {
      var d = tops[i] - el.getBoundingClientRect().top;
      if (d) a.anims.push(el.animate([{ transform: 'translateY(' + d + 'px)' }, { transform: 'none' }], { duration: 420, easing: EASE }));
    });
    a.anims.push(part.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: EASE }));
  }

  // ---------- Moves ----------
  // Styles at once, with no transition (setting a piece back).
  function set(el, css) {
    el.style.transition = 'none';
    for (var k in css) el.style[k] = css[k];
  }
  // Styles over `ms` (one number, or one per property), on the app's curve unless another is given.
  function go(el, css, ms, ease) {
    var parts = [], k;
    for (k in css) parts.push(k + ' ' + (typeof ms === 'number' ? ms : ms[k]) + 'ms ' + (ease || EASE));
    el.style.transition = parts.join(', ');
    for (k in css) el.style[k] = css[k];
  }

  // The tour's fingertip comes down over what it's about to tap, and lifts away after.
  function aim(a, target) {
    var x = target.offsetWidth / 2, y = target.offsetHeight / 2, el = target;
    while (el && el !== a.root) { x += el.offsetLeft; y += el.offsetTop; el = el.offsetParent; }
    var tap = a.$('.tap');
    tap.style.left = x + 'px';
    tap.style.top = y + 'px';
  }
  function finger(a, down) {
    a.anims.push(a.$('.tap .tip').animate(down
      ? [{ opacity: 0, transform: 'scale(1.2)' }, { opacity: 1, transform: 'none' }]
      : [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(1.2)' }],
    { duration: down ? 180 : 280, easing: IN_OUT, fill: 'forwards' }));
  }
  // One tap: the fingertip presses in, and a ring ripples out from it.
  function tap(a, i) {
    a.anims.push(a.$('.tap .tip > span').animate([
      { transform: 'none', easing: IN_OUT }, { transform: 'scale(.78)', offset: .35, easing: IN_OUT }, { transform: 'none' },
    ], 170));
    a.anims.push(a.$$('.tap .ring')[i].animate([
      { opacity: 0, transform: 'scale(.55)' }, { opacity: .9, offset: .15 }, { opacity: 0, transform: 'scale(1.5)' },
    ], { duration: 460, easing: OUT_CUBIC }));
  }

  // A face arriving in a stack of faces.
  function pop(a, el) {
    a.anims.push(el.animate([{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: EASE }));
  }
  // Making room without a jump: `change` moves `el` along, and it glides from where it was to where it now belongs.
  function flip(el, change) {
    var from = el.getBoundingClientRect().left;
    change();
    set(el, { translate: '0px 0px' });
    set(el, { translate: from - el.getBoundingClientRect().left + 'px 0px' });
    void el.offsetWidth; // in place before the glide starts
    go(el, { translate: '0px 0px' }, 420);
  }

  // A number changing: only the digits that change roll over, upward as it grows.
  function put(el, text) {
    el.textContent = text;
    el.now = text;
  }
  function roll(a, el, text) {
    var from = el.now || el.textContent;
    el.now = text;
    if (from === text) return;
    if (from.length !== text.length) { el.textContent = text; return; }
    el.textContent = '';
    var last;
    for (var i = 0; i < text.length; i++) {
      if (from[i] === text[i]) { el.appendChild(document.createTextNode(text[i])); continue; }
      var cell = make('span', 'roll'), was = make('span'), now = make('span');
      was.textContent = from[i];
      now.textContent = text[i];
      cell.appendChild(was);
      cell.appendChild(now);
      el.appendChild(cell);
      a.anims.push(was.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-60%)' }], { duration: 260, easing: EASE, fill: 'forwards' }));
      a.anims.push(last = now.animate([{ opacity: 0, transform: 'translateY(60%)' }, { opacity: 1, transform: 'none' }], { duration: 460, easing: EASE }));
    }
    // Rolled over: back to plain text, unless another number has taken its place since.
    last.onfinish = function () { if (el.now === text) el.textContent = text; };
  }

  // The app's celebration: pieces of the mascot's colour (every third white) fly out from `host`, turn and fade.
  function burst(a, host, color) {
    var box = make('span', 'burst'), last;
    host.appendChild(box);
    for (var i = 0; i < 22; i++) {
      var angle = (i / 22) * Math.PI * 2 + Math.random() * 0.3, d = 130 + Math.random() * 120, w = 6 + Math.random() * 6;
      var piece = make('i');
      piece.style.cssText = 'width:' + w + 'px;height:' + w * 1.6 + 'px;left:' + -w / 2 + 'px;top:' + -w * 0.8 + 'px;background:' + (i % 3 ? color : '#FFFFFF');
      box.appendChild(piece);
      a.anims.push(last = piece.animate([
        { opacity: 0, transform: 'none' },
        { opacity: 1, offset: 0.15 },
        { opacity: 1, offset: 0.7 },
        { opacity: 0, transform: 'translate(' + Math.cos(angle) * d + 'px, ' + Math.sin(angle) * d * 0.7 + 'px) rotate(' + (Math.random() * 540 - 270) + 'deg)' },
      ], { duration: 1100, delay: 80, easing: OUT_CUBIC, fill: 'both' }));
    }
    gone(last, box);
  }
  // Once its last piece has faded, take it away: it would still reach past the edge of a phone.
  function gone(anim, node) {
    anim.onfinish = function () { node.remove(); };
  }

  // Props, as the app gives them: a big flame pops in, flickers, then drifts up and fades, while small flames rise
  // from it and sway.
  var RISERS = [
    { x: -46, size: 22, delay: 90, rise: 190, sway: 10 },
    { x: 38, size: 18, delay: 200, rise: 170, sway: -12 },
    { x: -12, size: 26, delay: 320, rise: 225, sway: 8 },
    { x: 64, size: 14, delay: 440, rise: 150, sway: -8 },
    { x: -66, size: 16, delay: 540, rise: 165, sway: 12 },
    { x: 18, size: 20, delay: 660, rise: 205, sway: -10 },
    { x: -30, size: 14, delay: 780, rise: 140, sway: 9 },
  ];
  function fire(a, host) {
    var box = make('span', 'fire'), last;
    host.appendChild(box);
    RISERS.forEach(function (r) {
      var f = flame(r.size), frames = [];
      box.appendChild(f);
      for (var s = 0; s <= 12; s++) {
        var t = s / 12;
        frames.push({
          offset: t,
          opacity: t < 0.12 ? t / 0.12 : t < 0.7 ? 1 - 0.25 * (t - 0.12) / 0.58 : 0.75 * (1 - (t - 0.7) / 0.3),
          transform: 'translate(' + (r.x + Math.sin(t * Math.PI * 2) * r.sway) + 'px, ' + (24 - t * r.rise) + 'px) scale(' +
            (t < 0.2 ? 0.4 + 0.6 * t / 0.2 : 1 - 0.45 * (t - 0.2) / 0.8) + ')',
        });
      }
      a.anims.push(last = f.animate(frames, { duration: 1300, delay: r.delay, easing: OUT_QUAD, fill: 'both' }));
    });
    gone(last, box); // the last riser ends last (2080ms), after the big flame (1950ms)
    var big = make('span', 'big'), glyph = flame(104);
    big.appendChild(glyph);
    box.appendChild(big);
    a.anims.push(big.animate([{ opacity: 0, transform: 'scale(.5)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: EASE, fill: 'forwards' }));
    a.anims.push(big.animate([{ opacity: 1, translate: '0px 0px' }, { opacity: 0, translate: '0px -44px' }], { duration: 450, delay: 1500, easing: IN_QUAD, fill: 'forwards' }));
    a.anims.push(glyph.animate([{ transform: 'rotate(-3deg)' }, { transform: 'scale(1.04, 1.1) rotate(3deg)' }],
      { duration: 250, delay: 160, iterations: 5, direction: 'alternate', easing: SINE, fill: 'both' }));
  }
  function flame(size) {
    var svg = document.createElementNS(SVG, 'svg'), use = document.createElementNS(SVG, 'use');
    svg.setAttribute('viewBox', '0 0 512 512');
    svg.setAttribute('width', size);
    svg.setAttribute('height', size);
    svg.style.left = svg.style.top = -size / 2 + 'px';
    use.setAttribute('href', '#i-flame');
    svg.appendChild(use);
    return svg;
  }

  // ---------- Rising in ----------
  // Rise in once, the first time a piece scrolls into view. Whatever is already on screen (or above it) stays at rest.
  function reveal() {
    var gaps = new Map();
    PIECES.forEach(function (p) {
      home.querySelectorAll(p[0]).forEach(function (node) { if (!gaps.has(node)) gaps.set(node, p[1]); });
    });
    var later = [];
    gaps.forEach(function (gap, node) { if (node.getBoundingClientRect().top >= innerHeight) later.push(node); });

    var io = new IntersectionObserver(function (entries) {
      var batch = entries.filter(function (e) { return e.isIntersecting; }).map(function (e) { return e.target; });
      batch.sort(function (a, b) { return a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1; });
      var delay = 0;
      batch.forEach(function (node, i) {
        io.unobserve(node);
        if (i > 0 && i < STAGGER_MAX) delay += gaps.get(node);
        node.style.setProperty('--rv-delay', delay + 'ms');
        node.classList.add('in');
      });
    }, { rootMargin: '0px 0px -8% 0px' });

    later.forEach(function (node) {
      node.classList.add('rv');
      node.addEventListener('transitionend', settle);
      node.addEventListener('animationend', settle);
      io.observe(node);
    });
  }

  // Once it has arrived, hand the piece back to its own styles.
  function settle(e) {
    var node = e.currentTarget;
    if (e.target !== node || (e.type === 'transitionend' && e.propertyName !== 'translate')) return;
    node.classList.remove('rv', 'in');
    node.style.removeProperty('--rv-delay');
    node.removeEventListener('transitionend', settle);
    node.removeEventListener('animationend', settle);
  }

  // The mascots stop drifting while they're off screen.
  function mascots() {
    var strip = home.querySelector('.mascots');
    if (!strip) return;
    new IntersectionObserver(function (entries) {
      strip.classList.toggle('rest', !entries[entries.length - 1].isIntersecting);
    }).observe(strip);
  }

  function make(tag, cls) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    return node;
  }

  // Last, once everything above is defined.
  story();
  reveal();
  mascots();
  if (acting) inline();
})();
