/* The Apply form on /for-gyms/: find the gym, pick a time, send. The gym-request function answers everything. */
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); }, form = $('#apply-form'); if (!form) return;
  var local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), API = (local ? 'http://127.0.0.1:56321' : 'https://nhbdwcbptxvlyqjapabj.supabase.co') + '/functions/v1/gym-request';
  var input = $('#ag'), list = $('#ag-list'), picked = $('#ag-picked'), cityRow = $('#ag-city'), meet = $('#how-we-meet'), days = $('#days'), times = $('#times'), none = $('#no-time'), status = $('#apply-status'), send = $('button[type=submit]', form), asks = $('#apply-asks');
  var gym = null, at = null, all = [], shown = null, minutes = 20, tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function api(body) {
    var stop = new AbortController(), timer = setTimeout(function () { stop.abort(); }, 15000);
    return fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: stop.signal, body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (b) { if (!r.ok) throw new Error(b.error || 'failed'); return b; }); })
      .finally(function () { clearTimeout(timer); });
  }
  /* Every time is shown in the zone picked under "Your time zone": the computer's own to start with. */
  function f(d, o) { return d.toLocaleString('en-US', Object.assign({ timeZone: tz }, o)); }
  var HOME = 'America/Toronto', zones = $('#zone');
  var clock = function (d) { return f(d, { hour: 'numeric', minute: '2-digit' }); }, key = function (d) { return f(d, { year: 'numeric', month: 'numeric', day: 'numeric' }); };
  function gmt(d, z) { try { var p = new Intl.DateTimeFormat('en-US', { timeZone: z, timeZoneName: 'shortOffset' }).formatToParts(d).filter(function (x) { return x.type === 'timeZoneName'; })[0].value; return p === 'GMT' || p === 'UTC' ? 'GMT+0' : p; } catch (e) { return ''; } }
  function place(z) { return z.split('/').pop().replace(/_/g, ' '); }
  function zoned(d) { var g = gmt(d, tz); return tz.indexOf('/') < 0 ? g || tz : place(tz) + ' time' + (g ? ' (' + g + ')' : ''); }
  (function () {
    var now = new Date(), all = []; try { all = Intl.supportedValuesOf('timeZone'); } catch (e) { /* an older browser: only theirs and ours */ }
    [tz, HOME].forEach(function (z) { if (all.indexOf(z) < 0) all.push(z); });
    all.map(function (z) { return [place(z), z]; }).sort(function (a, b) { return a[0].localeCompare(b[0]); }).forEach(function (x) { var o = el('option', '', x[0] + ', ' + gmt(now, x[1])); o.value = x[1]; o.selected = x[1] === tz; zones.append(o); });
    zones.onchange = function () { tz = zones.value; shown = at ? key(at) : null; draw(); };
  })();

  /* The gym */
  function choose(g) {
    gym = g; list.hidden = true; input.hidden = !!g; picked.hidden = !g; cityRow.hidden = !(g && !g.id);
    if (g) { $('b', picked).textContent = g.name; $('span', picked).textContent = [g.city, g.country].filter(Boolean).join(', ') || 'Not in our list yet'; }
    var here = !!g && /^toronto$/i.test(g.city || form.elements.city.value.trim()); meet.hidden = !here; if (!here) form.elements.how.value = 'video';
    asks.hidden = !(g && g.asks); if (g && g.asks) asks.textContent = g.asks === 1 ? '1 climber wants ' + g.name + ' on ClimbPals.' : g.asks + ' climbers want ' + g.name + ' on ClimbPals.';
    say(g && g.taken ? g.name + ' is already run by its own people here. If that isn’t you, write to us.' : '');
  }
  form.elements.city.addEventListener('input', function () { meet.hidden = !/^toronto$/i.test(this.value.trim()); if (meet.hidden) form.elements.how.value = 'video'; });
  var wait, turn = 0;
  input.addEventListener('input', function () {
    clearTimeout(wait); var q = input.value.trim(), mine = ++turn; if (q.length < 3) { list.hidden = true; return; }
    wait = setTimeout(function () {
      api({ kind: 'find', q: q }).catch(function () { return { gyms: [] }; }).then(function (r) {
        if (mine !== turn) return; list.replaceChildren();
        r.gyms.forEach(function (g) { var b = el('button'); b.type = 'button'; b.append(el('b', '', g.name), el('span', '', [g.city, g.country].filter(Boolean).join(', '))); b.onclick = function () { choose(g); api({ kind: 'gym', gym: g.id }).then(function (x) { if (x.gym && gym && gym.id === g.id) choose(x.gym); }, function () {}); }; var li = el('li'); li.append(b); list.append(li); });
        var add = el('button'); add.type = 'button'; add.append(el('b', '', 'Use “' + q + '”'), el('span', '', 'It isn’t in the list')); add.onclick = function () { choose({ id: '', name: q }); form.elements.city.focus(); }; var li = el('li'); li.append(add); list.append(li); list.hidden = false;
      });
    }, 250);
  });
  input.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); var b = $('button', list); if (b && !list.hidden) b.focus(); } });
  $('button', picked).onclick = function () { choose(null); input.focus(); };
  var want = new URLSearchParams(location.search).get('gym'); if (want) api({ kind: 'gym', gym: want }).then(function (r) { if (r.gym && !gym) choose(r.gym); }, function () {});

  /* The time */
  function draw() {
    var by = {}; all.forEach(function (d) { (by[key(d)] = by[key(d)] || []).push(d); }); var ks = Object.keys(by); if (!by[shown]) shown = ks[0];
    $('#tz').textContent = ks.length ? minutes + ' minutes' + (meet.hidden || form.elements.how.value === 'video' ? ' on a video call' : ' at your gym') + '.' : 'No open times right now. Send it anyway, and we’ll write to you.';
    none.closest('label').hidden = zones.closest('label').hidden = !ks.length;
    var ours = $('#ours'); ours.hidden = !at || gmt(at, tz) === gmt(at, HOME);
    if (at) ours.textContent = clock(at) + ', ' + zoned(at) + ', is ' + at.toLocaleString('en-US', { timeZone: HOME, weekday: 'long', hour: 'numeric', minute: '2-digit' }) + ' for us in Toronto.';
    days.replaceChildren.apply(days, ks.map(function (k) { var b = el('button'), d = by[k][0]; b.type = 'button'; b.setAttribute('aria-pressed', String(k === shown)); b.append(el('small', '', f(d, { weekday: 'short' })), el('b', '', f(d, { month: 'short', day: 'numeric' }))); b.onclick = function () { shown = k; at = null; draw(); }; return b; }));
    times.replaceChildren.apply(times, (by[shown] || []).map(function (d) { var b = el('button', '', clock(d)); b.type = 'button'; b.setAttribute('aria-pressed', String(!!at && +at === +d)); b.onclick = function () { at = d; none.checked = false; draw(); say(''); }; return b; }));
    send.textContent = at ? 'Book ' + f(at, { weekday: 'short', month: 'short', day: 'numeric' }) + ', ' + clock(at) : 'Send';
  }
  function load() { return api({ kind: 'times' }).then(function (r) { minutes = r.minutes; all = r.times.map(function (t) { return new Date(t); }); places(r.places, r.left); }, function () { all = []; }).then(draw); }
  /* The first 20: how many places are left, once some are taken. */
  function places(all, left) {
    if (all == null) return; var line = $('[data-places]'), n = $('#places-n'), t = $('#places-t');
    if (left === 0) { line.textContent = 'Our first ' + all + ' places are taken. Apply, and we write to you when we take more.'; n.textContent = 'Full'; t.textContent = 'for now. You can still apply'; }
    else if (left < all) { line.textContent = 'We’re looking for our first ' + all + ' gyms. ' + left + (left === 1 ? ' place' : ' places') + ' left.'; n.textContent = left; t.textContent = (left === 1 ? 'place' : 'places') + ' left of ' + all; }
  }
  [].forEach.call(form.elements.how, function (r) { r.addEventListener('change', draw); });
  none.onchange = function () { if (none.checked) { at = null; draw(); } say(''); };
  load();

  /* Send */
  var WORDS = { time_taken: 'Someone just took that time. Pick another one.', gym_has_owner: 'This gym is already run by its own people here. If that isn’t you, write to us.', call_confirmed: 'You already booked a call for this gym. Move or cancel it from the link in our email.', claim_invalid: 'Check your name, your job and your email.', gym_unavailable: 'We couldn’t find that gym. Pick it again.', slow_down: 'That’s a lot for one day. Try again tomorrow.', busy: 'Lots of gyms came in today. Try again tomorrow.' };
  function say(t, field) { status.textContent = t || ''; ['name', 'job', 'email', 'city'].forEach(function (k) { form.elements[k].toggleAttribute('aria-invalid', k === field); }); if (field) form.elements[field].focus(); }
  function v(k) { return form.elements[k].value.trim(); }
  form.addEventListener('input', function () { if (status.textContent) say(''); });
  form.addEventListener('submit', function (e) {
    e.preventDefault(); if (send.disabled) return;
    if (!gym) { say('Pick your gym first.'); input.focus(); return; }
    if (!gym.id && v('city').length < 2) return say('Add the city.', 'city');
    if (v('name').length < 2) return say('Add your name.', 'name');
    if (v('job').length < 2) return say('Add your job there.', 'job');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v('email'))) return say('That email doesn’t look right.', 'email');
    if (!at && !none.checked && all.length) return say('Pick a time, or tick “None of these work”.');
    send.disabled = true; var was = send.textContent; send.textContent = 'Sending…';
    api({ kind: 'apply', gym: gym.id || '', gym_name: gym.name, city: gym.city || v('city'), country: gym.country || '', name: v('name'), job: v('job'), email: v('email'), note: v('note'), how: form.elements.how.value, at: at ? at.toISOString() : '', tz: tz, website: form.elements.trap.value })
      .then(function (got) {
        var s = $('#apply-sent'), p = s.querySelectorAll('p'); $('h3', s).textContent = at ? 'See you ' + f(at, { weekday: 'long', month: 'long', day: 'numeric' }) : 'We’ve got it';
        p[0].textContent = at && got.booked ? 'You’re booked for ' + clock(at) + ', ' + zoned(at) + '. The calendar invitation is on its way to ' + v('email') + '. Move or cancel it from there.' : at ? clock(at) + ', ' + zoned(at) + '. We confirm the visit by email to ' + v('email') + '.' : 'We’ll write to ' + v('email') + ' to find a time.';
        p[1].textContent = 'After we talk, ' + gym.name + ' opens for that email. You sign in with it at climbpals.com/dashboard.';
        asks.hidden = true; form.hidden = true; s.hidden = false; s.focus({ preventScroll: true }); s.scrollIntoView({ block: 'center', behavior: 'instant' });
      }, function (x) { if (x.message === 'time_taken') { at = null; load(); } say(WORDS[x.message] || (navigator.onLine === false ? 'You’re offline. What you typed is still here: send it once you’re back.' : 'It didn’t send. What you typed is still here: try again in a moment.')); })
      .then(function () { send.disabled = false; if (send.textContent === 'Sending…') send.textContent = was; });
  });

  /* The link in the booking's email: ?call=<id>. See the call, move it or cancel it. */
  var mine = new URLSearchParams(location.search).get('call'), card = $('#call');
  if (mine) {
    var head = $('#apply > .wrap > h2'), call = null, to = null, sure = false, day = null;
    var rest = [head, asks, form]; rest.forEach(function (e) { e.style.display = 'none'; }); card.hidden = false;
    [].forEach.call(document.querySelectorAll('main > section'), function (x) { if (x.id !== 'apply') { x.style.display = 'none'; rest.push(x); } }); $('#apply').style.paddingTop = '128px';
    card.append(el('h2', 'wide h2', 'Your call with us'), el('p', '', 'One moment…'));
    var fresh = function () { rest.forEach(function (e) { e.style.display = ''; }); card.hidden = true; $('#apply').style.paddingTop = ''; history.replaceState(null, '', location.pathname + '#apply'); head.scrollIntoView(); };
    var put = function (title, text, kids) { card.replaceChildren(el('h2', 'wide h2', title), el('p', 'lead', text)); (kids || []).forEach(function (k) { card.append(k); }); };
    var btn = function (text, act, kind) { var b = el('button', 'btn ' + (kind || 'quiet'), text); b.type = 'button'; b.onclick = act; return b; };
    var row = function (kids) { var d = el('div', 'cta'); kids.forEach(function (k) { if (k) d.append(k); }); return d; };
    var when = function () { var d = new Date(call.at); return f(d, { weekday: 'long', month: 'long', day: 'numeric' }) + ' at ' + clock(d); };
    var change = function (b, body) { b.disabled = true; var was = b.textContent; b.textContent = 'One moment…'; var note = $('.status', card); return api(Object.assign({ kind: 'call', id: mine }, body)).then(function (r) { call = r.call; to = null; sure = false; return load().then(function () { show(body.do); }); }, function (x) { b.disabled = false; b.textContent = was; if (note) note.textContent = x.message === 'time_taken' ? 'Someone just took that time. Pick another one.' : x.message === 'slow_down' ? 'You’ve changed this a lot. Reply to our email instead.' : x.message === 'call_over' ? 'This call can’t be changed any more. Reply to our email.' : 'That didn’t work. Try again in a moment.'; if (x.message === 'time_taken') load().then(move); }); };
    var show = function (did) {
      if (!call) return put('We can’t find this call', 'The link may be old. You can book a new one.', [row([btn('Book a call', fresh, 'primary')])]);
      if (call.canceled) return put(did === 'cancel' ? 'Cancelled' : 'This call is cancelled', 'Nothing else to do. You can book another one any time.', [row([btn('Book another time', fresh, 'primary')])]);
      if (!call.open) return put('This call has been', 'To talk again, reply to our email.', []);
      var join = null; if (call.link) { join = el('a', 'btn primary', 'Join the call'); join.href = call.link; join.rel = 'noopener'; }
      put(did === 'move' ? 'Moved' : 'Your call with us', when() + ', ' + zoned(new Date(call.at)) + '. ' + call.minutes + ' minutes ' + (call.how === 'visit' ? 'at ' + call.gym + '.' : 'on a video call about ' + call.gym + '.') + (did === 'move' ? call.booked ? ' Your calendar changes by itself.' : ' We confirm it by email.' : ''),
        [row([join, btn('Move it', move), sure ? btn('Yes, cancel it', function () { change(this, { do: 'cancel' }); }) : btn('Cancel the call', function () { sure = true; show(); })]), el('p', 'status')]);
    };
    var move = function () {
      var by = {}; all.forEach(function (d) { (by[key(d)] = by[key(d)] || []).push(d); }); var ks = Object.keys(by); if (!by[day]) day = ks[0];
      if (!ks.length) return put('No open times right now', 'Reply to our email and we find one together.', [row([btn('Back', function () { show(); })])]);
      var ds = el('div', 'picks days'), ts = el('div', 'picks');
      ks.forEach(function (k) { var b = el('button'), d = by[k][0]; b.type = 'button'; b.setAttribute('aria-pressed', String(k === day)); b.append(el('small', '', f(d, { weekday: 'short' })), el('b', '', f(d, { month: 'short', day: 'numeric' }))); b.onclick = function () { day = k; to = null; move(); }; ds.append(b); });
      by[day].forEach(function (d) { var b = el('button', '', clock(d)); b.type = 'button'; b.setAttribute('aria-pressed', String(!!to && +to === +d)); b.onclick = function () { to = d; move(); }; ts.append(b); });
      var go = btn(to ? 'Move to ' + f(to, { weekday: 'short', month: 'short', day: 'numeric' }) + ', ' + clock(to) : 'Pick a time', function () { change(go, { do: 'move', at: to.toISOString() }); }, 'primary'); go.disabled = !to;
      put('Another time', 'Now it’s ' + when() + '. All times are ' + zoned(new Date(call.at)) + '.', [ds, ts, row([go, btn('Keep it', function () { show(); })]), el('p', 'status')]);
    };
    api({ kind: 'call', id: mine }).then(function (r) { call = r.call; show(); }, function (x) { if (x.message === 'bad_request') { call = null; show(); } else put('This didn’t load', 'Check your connection and open the link again.', []); });
  }
})();
