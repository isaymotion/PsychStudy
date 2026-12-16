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

  /* Streak and daily goal (hub 1.8.0). Kaplan, Stahl and Shea keep no dates for flashcard reviews, so the bridge
     counts them: it keeps the book's card records as they were when the page opened and, when the page is hidden,
     adds the cards rated since then to p:v1:xDaily[today].bk[book] (Kaplan's review count `n` and Shea's `reps` give
     exact numbers; for Stahl each changed card counts once). Changes made by another tab (PsychStudy's own Daily
     review, which counts itself) are taken in through the storage event, not counted. DSM-5-TR and MI keep dated
     logs of their own, which the home page reads. More than 500 at once is a backup import, not study. */
  var BOOK = me && me.getAttribute('data-book');
  var CK = BOOK === 'shea' ? 'pit.progress.v1' : (BOOK === 'kaplan' || BOOK === 'stahl') && P ? P + 'srs' : null;
  var CNT = BOOK === 'kaplan' ? 'n' : BOOK === 'shea' ? 'reps' : null;
  function cardsOf(txt) { try { var v = JSON.parse(txt || 'null'); if (BOOK === 'shea') v = v && v.cards; return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } }
  function readCards() { try { return cardsOf(localStorage.getItem(CK)); } catch (e) { return {}; } }
  var SNAP = CK ? readCards() : null;
  function tally(now) {
    if (!CK) return;
    var n = 0;
    Object.keys(now).forEach(function (k) {
      var a = SNAP[k], b = now[k]; if (!b || typeof b !== 'object') return;
      if (CNT && typeof b[CNT] === 'number') n += Math.max(0, b[CNT] - (a && typeof a[CNT] === 'number' ? a[CNT] : 0));
      else if (!a || JSON.stringify(a) !== JSON.stringify(b)) n++;
    });
    SNAP = now;
    if (!n || n > 500) return;
    try {
      var D = JSON.parse(localStorage.getItem(PS + 'xDaily') || '{}') || {}, t = new Date(), day = Math.floor((t.getTime() - t.getTimezoneOffset() * 60000) / 86400000);
      var e = D[day] || (D[day] = { c: 0, q: 0 }), bk = e.bk || (e.bk = {});
      bk[BOOK] = (bk[BOOK] || 0) + n;
      localStorage.setItem(PS + 'xDaily', JSON.stringify(D));
    } catch (e2) {}
  }
  if (CK) window.addEventListener('storage', function (ev) {
    if (ev.key !== CK) return;
    tally(cardsOf(ev.oldValue));   // what this page did before the other tab wrote
    SNAP = cardsOf(ev.newValue);   // the other tab's changes are not this page's to count
  });
  function back() { if (P) KEYS.forEach(function (k) { cp(P, PS, k); }); if (CK) tally(readCards()); }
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
