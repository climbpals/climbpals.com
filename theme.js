// Light/dark switch. Runs in <head> so the saved choice applies before the page paints (no flash).
// With no saved choice the site follows the device's setting.
(function () {
  var root = document.documentElement, saved = null;
  try { saved = localStorage.getItem('theme'); } catch (e) {}
  if (saved === 'light' || saved === 'dark') root.dataset.theme = saved;
  document.addEventListener('click', function (e) {
    if (!e.target.closest || !e.target.closest('.theme')) return;
    var current = root.dataset.theme || (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
    var next = current === 'light' ? 'dark' : 'light';
    root.dataset.theme = next;
    try { localStorage.setItem('theme', next); } catch (e) {}
  });
})();
