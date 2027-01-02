/* /my-gym/: find the gym, say "I want this" with an email and its code, then share the link. The same account as the app's. */
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); }, GOAL = 10;
  var local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), BASE = local ? 'http://127.0.0.1:56321' : 'https://nhbdwcbptxvlyqjapabj.supabase.co';
  var input = $('#wg'), list = $('#wg-list'), box = $('#want-gym'), start = $('#want-start'), mail = $('#want-mail'), code = $('#want-code'), after = $('#want-after');
  var gym = null, email = '', id = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  function el(tag, text) { var e = document.createElement(tag); if (text != null) e.textContent = text; return e; }
  function say(where, text) { $('.status', where).textContent = text; }
  function post(path, body, headers) {
    var stop = new AbortController(), timer = setTimeout(function () { stop.abort(); }, 15000);
    return fetch(BASE + path, { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, headers), signal: stop.signal, body: JSON.stringify(body) })
      .then(function (r) { return r.text().then(function (t) { var b = null; try { b = t ? JSON.parse(t) : null; } catch (e) { /* not JSON */ } if (!r.ok) { var x = new Error((b && (b.error_code || b.message || b.msg || b.error)) || 'failed'); x.status = r.status; throw x; } return b; }); })
      .finally(function () { clearTimeout(timer); });
  }
  var ask = function (body) { return post('/functions/v1/gym-request', body); };
  /* The app's public key, from the dashboard's own file: one place to change it. */
  var key; function withKey() {
    return key || (key = new Promise(function (ok, no) { var s = el('script'); s.src = '/dashboard/config.js'; s.onload = function () { ok(window.CLIMBPALS.key); }; s.onerror = function () { key = null; no(new Error('offline')); }; document.head.append(s); }));
  }
  function auth(path, body, token) { return withKey().then(function (k) { return post(path, body, { apikey: k, Authorization: 'Bearer ' + (token || k) }); }); }
  function why(e) {
    var m = String(e && e.message);
    if (/otp_expired|invalid|expired/i.test(m)) return 'That code isn’t right, or it’s too old. Check it, or send a new one.';
    if (e && e.status === 429 || /rate|seconds/i.test(m)) return 'Wait a minute before asking for another code.';
    if (/too_young/.test(m)) return 'ClimbPals is for people 18 and older.';
    if (/gym_unavailable/.test(m)) return 'This gym isn’t in our list any more.';
    return e && e.status ? 'That didn’t work. Try again in a moment.' : 'Check your connection and try again.';
  }

  /* One step at a time */
  function step(now) { [start, mail, code, after].forEach(function (x) { x.hidden = x !== now; }); $('#want-pic').hidden = now === after; $('#want-party').hidden = now !== after; }
  function count(n, from) {
    var bar = $('#want-bar'), i = $('i', bar); gym.asks = n;
    bar.setAttribute('aria-label', n + ' of ' + GOAL + ' climbers');
    i.style.transform = 'translateX(' + (Math.min(1, (from == null ? n : from) / GOAL) * 100 - 100) + '%)';
    if (from != null) setTimeout(function () { i.style.transform = 'translateX(' + (Math.min(1, n / GOAL) * 100 - 100) + '%)'; }, 60);
    $('#want-count').textContent = (n ? n + (n === 1 ? ' climber wants' : ' climbers want') + ' this. ' : 'Be the first. ') + (n >= GOAL ? 'We’re contacting the gym.' : 'At ' + GOAL + ', we contact the gym.');
  }
  function show(g) {
    gym = g; step(start); $('#want-find').hidden = !!g; box.hidden = !g; $('#want-sub').hidden = false;
    $('#want-h').textContent = g ? 'I want ' + g.name + ' on ClimbPals' : 'I want this at my gym';
    if (!g) return;
    $('#want-open').href = 'climbpals://gym/' + g.id; $('#want-run').href = '/for-gyms/?gym=' + g.id;
    count(g.asks || 0); var u = '/my-gym/?gym=' + g.id; if (location.pathname + location.search !== u) history.replaceState(null, '', u);
  }
  function open(x) {
    return ask({ kind: 'gym', gym: x }).then(function (r) {
      if (!r.gym) { show(null); return say($('#want-find'), 'We couldn’t find that gym. Look for it here.'); }
      if (r.gym.taken) { location.replace('/?g=' + r.gym.id); return; }
      say($('#want-find'), ''); show(r.gym);
    }).catch(function (e) { say($('#want-find'), why(e)); });
  }

  /* The gym */
  var wait, turn = 0;
  input.addEventListener('input', function () {
    clearTimeout(wait); var q = input.value.trim(), mine = ++turn; if (q.length < 3) { list.hidden = true; return; }
    wait = setTimeout(function () {
      ask({ kind: 'find', q: q }).then(function (r) {
        if (mine !== turn) return; list.replaceChildren(); say($('#want-find'), '');
        r.gyms.forEach(function (g) { var b = el('button'), li = el('li'); b.type = 'button'; b.append(el('b', g.name), el('span', [g.city, g.country].filter(Boolean).join(', '))); b.onclick = function () { open(g.id); }; li.append(b); list.append(li); });
        var a = el('a'), li = el('li'); a.href = '/gym/'; a.append(el('b', 'It isn’t here'), el('span', 'Tell us, and we add it')); li.append(a); list.append(li); list.hidden = false;
      }, function (e) { if (mine === turn) say($('#want-find'), why(e)); });
    }, 250);
  });
  input.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); var b = $('button, a', list); if (b && !list.hidden) b.focus(); } });
  $('#want-other').onclick = function () { history.replaceState(null, '', '/my-gym/'); input.value = ''; list.hidden = true; show(null); input.focus(); };

  /* The email, then its code */
  $('#want-go').onclick = function () { step(mail); mail.elements.email.focus(); };
  function busy(form, on) { $('button[type=submit]', form).disabled = on; form.dataset.busy = on ? '1' : ''; }
  mail.addEventListener('submit', function (e) {
    e.preventDefault(); if (mail.dataset.busy) return; email = mail.elements.email.value.trim();
    if (!/^\S+@\S+\.\S+$/.test(email)) { say(mail, 'Check your email address.'); return mail.elements.email.focus(); }
    if (!mail.elements.adult.checked) return say(mail, 'Tick the box to go on.');
    say(mail, ''); busy(mail, true);
    auth('/auth/v1/otp', { email: email, create_user: true }).then(function () {
      $('#code-to').textContent = 'We sent it to ' + email + '. It can take a minute, and it may be in spam.'; code.reset(); say(code, ''); step(code); code.elements.code.focus();
    }, function (x) { say(mail, why(x)); }).finally(function () { busy(mail, false); });
  });
  mail.addEventListener('input', function () { say(mail, ''); });
  $('#code-back').onclick = function () { step(mail); mail.elements.email.focus(); };
  code.elements.code.addEventListener('input', function () { this.value = this.value.replace(/\D/g, '').slice(0, 6); if (this.value.length === 6) code.requestSubmit(); });
  var token = null;   // kept only while this page is open, so a failed last step can be tried again
  code.addEventListener('submit', function (e) {
    e.preventDefault(); if (code.dataset.busy) return; var v = code.elements.code.value; if (v.length !== 6 && !token) return say(code, 'The code has 6 digits.');
    say(code, ''); busy(code, true); var g = gym, before = g.asks;
    (token ? Promise.resolve() : auth('/auth/v1/verify', { type: 'email', email: email, token: v }).then(function (s) { token = s.access_token; }))
      .then(function () { return auth('/rest/v1/rpc/want_gym_web', { p_gym: g.id }, token); })
      .then(function (n) {
        auth('/auth/v1/logout?scope=local', {}, token).catch(function () {}); token = null;
        if (gym !== g) return; step(after); $('#want-sub').hidden = true; $('#want-h').textContent = 'You want ' + g.name + ' on ClimbPals'; count(n, Math.min(before, n)); $('#want-h').focus({ preventScroll: true }); scrollTo({ top: 0, behavior: 'instant' });
      }).catch(function (x) { say(code, why(x)); if (!token) code.elements.code.select(); }).finally(function () { busy(code, false); });
  });

  /* One link for the gym, where it contacts us, and one for friends */
  function send(b, url) {
    var t = b.textContent;
    if (navigator.share) return void navigator.share({ url: url }).catch(function () {});
    navigator.clipboard.writeText(url).then(function () { b.textContent = 'Link copied'; setTimeout(function () { b.textContent = t; }, 2000); }, function () { prompt('Copy this link', url); });
  }
  $('#want-tell').onclick = function () { send(this, 'https://climbpals.com/for-gyms/?gym=' + gym.id); };
  $('#want-share').onclick = function () { send(this, 'https://climbpals.com/?g=' + gym.id); };
  var want = new URLSearchParams(location.search).get('gym'); if (want && id.test(want)) open(want.toLowerCase());
})();
