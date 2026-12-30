// Gym pages: tap a gym on the map and a card says which one it is. The words come from the list under the map.
(function () {
  'use strict';
  var box = document.querySelector('.map-box'); if (!box) return;
  var card = box.querySelector('.map-card'), on = null;
  function close(back) { if (!on) return; on.classList.remove('is-on'); if (back && on.tabIndex >= 0) on.focus({ preventScroll: true }); on = null; card.hidden = true; }
  box.addEventListener('click', function (e) {
    var a = e.target.closest('.pin, .dot');
    if (!a) { if (!e.target.closest('.map-card')) close(); return; }
    var row = document.getElementById(decodeURIComponent(a.hash.slice(1))); if (!row) return;
    e.preventDefault(); if (on === a) return close(); close(); on = a; a.classList.add('is-on');
    var x = document.createElement('button'), h = document.createElement('b'); x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.textContent = '×'; x.onclick = function () { close(true); };
    h.textContent = row.querySelector('h3').textContent; card.replaceChildren(x, h); [].forEach.call(row.querySelectorAll('p'), function (p) { card.append(p.cloneNode(true)); });
    card.hidden = false;
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(true); });
})();
