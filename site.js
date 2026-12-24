/* In-page links without a "#" in the address, and the phone menu. */
(function () {
  function name(path) { return (path.split('/').pop() || 'index').replace(/\.html$/, '') || 'index'; }
  function jump(id, smooth) {
    var el = document.getElementById(id);
    if (!el) return false;
    el.scrollIntoView({ behavior: smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'instant', block: 'start' });
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
    el.focus({ preventScroll: true });
    return true;
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[data-go]');
    if (!a || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    if (name(a.pathname) === name(location.pathname)) { e.preventDefault(); jump(a.dataset.go, true); }
    else { try { sessionStorage.setItem('go', a.dataset.go); } catch (err) {} }
  });
  addEventListener('load', function () {
    var id = null;
    try { id = sessionStorage.getItem('go'); sessionStorage.removeItem('go'); } catch (err) {}
    /* old links that still carry a section name keep working, then the address is cleaned */
    var old = /^#([\w-]+)$/.exec(location.hash);
    if (old) { id = id || old[1]; history.replaceState(null, '', location.pathname + location.search); }
    if (id) setTimeout(function () { jump(id); }, 60);
  });
  var b = document.querySelector('.menu-btn'), nav = document.querySelector('.menu');
  if (b && nav) {
    var set = function (open) { nav.classList.toggle('open', open); b.setAttribute('aria-expanded', open); b.textContent = open ? 'Close' : 'Menu'; };
    b.addEventListener('click', function () { set(!nav.classList.contains('open')); });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) set(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') set(false); });
  }
})();
