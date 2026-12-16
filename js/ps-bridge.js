/* PsychStudy bridge, loaded first in the <head> of every book page (kaplan/, stahl/ ...).
   - One theme and one text size for the whole of PsychStudy: the PsychStudy values (p:v1:theme, p:v1:textSize)
     are copied into the book's own keys before the book's first-paint script reads them, and copied back
     when the page is hidden, so a change made inside a book carries over to the home page and the other books.
   - Adds a "PsychStudy home" button before the brand in the top bar and a "PsychStudy" link at the top of the menu.
   The colour scheme is handled by js/ps-schemes.js. Book progress stays under each book's own storage keys. */
(function () {
  var me = document.currentScript, P = me && me.getAttribute('data-prefix'), PS = 'p:v1:', KEYS = ['theme', 'textSize'];
  function cp(from, to, k) {
    try { var v = localStorage.getItem(from + k); if (v == null) localStorage.removeItem(to + k); else localStorage.setItem(to + k, v); } catch (e) {}
  }
  if (P) KEYS.forEach(function (k) { cp(PS, P, k); });
  function back() { if (P) KEYS.forEach(function (k) { cp(P, PS, k); }); }
  window.addEventListener('pagehide', back);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') back(); });
  try { localStorage.setItem(PS + 'lastBook', JSON.stringify({ id: me.getAttribute('data-book'), at: Date.now() })); } catch (e) {}

  var GRID = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-5h4v5"/></svg>';
  var st = document.createElement('style');
  st.textContent =
    '.ps-home{display:inline-flex;align-items:center;justify-content:center;width:38px;height:38px;flex:none;border-radius:10px;color:var(--night-ink);background:rgba(255,255,255,.08);text-decoration:none;margin-right:2px}' +
    '.ps-home svg{width:20px;height:20px}.ps-home:hover{background:rgba(255,255,255,.16)}' +
    '.ps-menu-home{display:flex;align-items:center;gap:10px;margin:8px 10px 4px;padding:10px 12px;border-radius:10px;background:var(--tint);color:var(--ink);font-weight:700;text-decoration:none}' +
    '.ps-menu-home svg{width:20px;height:20px}' +
    '@media (max-width:720px){.topbar .brand__sub,.topbar .brand__long,.topbar .brand img{display:none}.ps-home{width:34px;height:34px}}';
  document.head.appendChild(st);
  function addHome() {
    var brand = document.querySelector('.topbar .brand');
    if (brand && !document.querySelector('.ps-home')) {
      var a = document.createElement('a');
      a.className = 'ps-home'; a.href = '../#/'; a.title = 'PsychStudy home';
      a.setAttribute('aria-label', 'PsychStudy home: all books and tools');
      a.innerHTML = GRID;
      brand.parentNode.insertBefore(a, brand);
    }
    var nav = document.getElementById('sidenav');
    if (nav && !nav.querySelector('.ps-menu-home')) {
      var m = document.createElement('a');
      m.className = 'ps-menu-home'; m.href = '../#/';
      m.innerHTML = GRID + '<span>PsychStudy home</span>';
      var inner = nav.querySelector('.sidenav__inner, nav, ul') || nav;
      inner.insertBefore(m, inner.firstChild);
    }
  }
  document.addEventListener('DOMContentLoaded', function () {
    addHome();
    var nav = document.getElementById('sidenav');   // the menu is rebuilt when the language changes
    if (nav && window.MutationObserver) new MutationObserver(function () { if (!nav.querySelector('.ps-menu-home')) addHome(); }).observe(nav, { childList: true, subtree: true });
  });
})();
