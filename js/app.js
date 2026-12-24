/* PsychStudy - app shell: router, menu, search, theme, text size, language, backup, What's new.
   Plain ES5 in one IIFE, no build step. To add a screen: add one entry to VIEWS and one to NAV
   (see "APP VIEWS" below). Patterns come from the isaymotion Companion apps (Stahl / DSMVapp),
   MSEtrainer and sheatrainer. */
(function () {
  'use strict';

  /* ===== Storage (try/catch so the app works with storage blocked) ===== */
  var PREFIX = 'p:v1:';
  var store = {
    get: function (k, d) {
      try { var v = localStorage.getItem(PREFIX + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; }
    },
    set: function (k, v) {
      try { localStorage.setItem(PREFIX + k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ }
    },
    del: function (k) { try { localStorage.removeItem(PREFIX + k); } catch (e) {} }
  };

  /* ===== Key migration (for restyled apps whose storage PREFIX changed, so saved progress survives).
     map = { 'old:prefix:': 'sub-prefix' | function (rest, oldKey) { return 'new-suffix'; } }.
     Every localStorage key starting with an old prefix is copied under PREFIX, then the old key is removed.
     A string value is put in front of the rest of the key ('' just swaps the prefix); a function returns the new
     suffix (a falsy result skips that key). An existing key under PREFIX is never overwritten. ===== */
  function migrateKeys(map) {
    try {
      if (!map || typeof map !== 'object') return;
      var keys = [], i;
      for (i = 0; i < localStorage.length; i++) { var k0 = localStorage.key(i); if (k0) keys.push(k0); }
      Object.keys(map).forEach(function (oldP) {
        if (!oldP) return;
        var to = map[oldP], growing = PREFIX.indexOf(oldP) === 0;   // new prefix extends the old one: do not re-migrate
        keys.forEach(function (k) {
          if (k.indexOf(oldP) !== 0) return;
          if (growing && k.indexOf(PREFIX) === 0) return;
          var rest = k.slice(oldP.length), suffix = typeof to === 'function' ? to(rest, k) : (typeof to === 'string' ? to + rest : null);
          if (typeof suffix !== 'string' || !suffix) return;
          var nk = PREFIX + suffix;
          if (nk === k) return;
          try {
            if (localStorage.getItem(nk) == null) localStorage.setItem(nk, localStorage.getItem(k));
            localStorage.removeItem(k);
          } catch (e) { /* leave the old key in place */ }
        });
      });
    } catch (e) { /* storage unavailable */ }
  }
  if (window.MIGRATE_KEYS) migrateKeys(window.MIGRATE_KEYS);

  var META = window.APP_META || {};
  var CHANGELOG = window.APP_CHANGELOG || [];
  var ATTRIBUTION = META.attribution || '';
  var APP_NAME = META.name || document.title;
  var APP_LINKS = window.APP_LINKS || [];

  /* ===== Language: 'en' (default) or 'tl' (Tagalog). Shell UI strings live in data/strings.js. ===== */
  var STRINGS = window.STRINGS || {};
  var lang = store.get('lang', 'en') === 'tl' ? 'tl' : 'en';
  function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function t(key) {
    var s = STRINGS[lang] && has(STRINGS[lang], key) ? STRINGS[lang][key] : null;
    if (typeof s !== 'string' || !s) s = STRINGS.en && has(STRINGS.en, key) ? STRINGS.en[key] : null;
    return typeof s === 'string' && s ? s : key;
  }
  function tf(key, vars) { return t(key).replace(/\{(\w+)\}/g, function (m, k) { return vars && has(vars, k) ? String(vars[k]) : m; }); }
  function rich(s) { return esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\[\[(.+?)\]\]/g, '<kbd>$1</kbd>'); }   // **bold** and [[key]] in strings
  function locale() { return lang === 'tl' ? 'fil' : undefined; }

  /* ===== Helpers ===== */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function escRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function pad2(n) { return String(n).padStart(2, '0'); }
  function fmtDate(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso));
    if (!m) return String(iso);
    return new Date(+m[1], +m[2] - 1, +m[3]).toLocaleDateString(locale(), { month: 'long', day: 'numeric', year: 'numeric' });
  }

  var main = document.getElementById('main');
  var sidenav = document.getElementById('sidenav');
  var backdrop = document.getElementById('nav-backdrop');
  var menuBtn = document.getElementById('menu-btn');
  var tabMenu = document.getElementById('tab-menu');
  var qInput = document.getElementById('q');
  var suggestBox = document.getElementById('suggest');

  /* ===== Icons (inline SVG, 24x24, stroke = currentColor). NAV items refer to these by key. ===== */
  var ICONS = {
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.6 2.3c-.8.4-1.2.9-1.2 1.8M12 16.8v.2"/>',
    home: '<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',
    news: '<path d="M6 3h9l4 4v14H6zM14 3v5h5M9 12h6M9 16h6"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
    star: '<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.5 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/>',
    book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19V5M8 7h7"/>',
    list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.2a6.5 6.5 0 0 1 3.5 5.8"/>',
    calendar: '<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M8 3v4M16 3v4M3.5 10h17"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    chevron: '<path d="M9 5l7 7-7 7"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    external: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>'
  };
  function icon(name, cls) {
    return '<svg class="' + (cls || 'nav-ico') + '" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + (ICONS[name] || ICONS.star) + '</svg>';
  }

  /* ===== NAV: one entry per screen. Builds the sidenav (grouped by `group`) and the home tiles.
     {label, href, icon, group}  Optional: tile:false (keep off the home grid), badge:'news' (unseen What's new count),
     tkey:'nav.x' (label comes from data/strings.js). The "Other apps" group is added after these from window.APP_LINKS. ===== */
  var NAV = [
    { label: 'Home', tkey: 'nav.home', href: '#/', icon: 'home', group: 'Start', tile: false },
    { label: 'All books', href: '#/books', icon: 'book', group: 'Books', tile: false },
    { label: 'Kaplan', href: 'kaplan/', icon: 'book', group: 'Books', tile: false },
    { label: 'Stahl', href: 'stahl/', icon: 'book', group: 'Books', tile: false },
    { label: 'DSM-5-TR', href: 'dsm/', icon: 'book', group: 'Books', tile: false },
    { label: 'Shea', href: 'shea/', icon: 'book', group: 'Books', tile: false },
    { label: 'Motivational Interviewing', href: 'mi/', icon: 'book', group: 'Books', tile: false },
    { label: 'Drugs: Kaplan + Stahl', href: '#/drugs', icon: 'list', group: 'Exam prep', tile: false },
    { label: 'Daily review', href: '#/review', icon: 'calendar', group: 'Exam prep', tile: false },
    { label: 'Board exam', href: '#/exam', icon: 'list', group: 'Exam prep', tile: false },
    { label: 'Mistakes', href: '#/mistakes', icon: 'info', group: 'Exam prep', tile: false },
    { label: 'Weak topics', href: '#/weak', icon: 'star', group: 'Exam prep', tile: false },
    { label: 'Mistake notebook', href: '#/notebook', icon: 'book', group: 'Exam prep', tile: false },
    { label: 'Board readiness map', href: '#/readiness', icon: 'list', group: 'Exam prep', tile: false },
    { label: 'Streak and daily goal', href: '#/goal', icon: 'calendar', group: 'Exam prep', tile: false },
    { label: 'Topic mode', href: '#/topic', icon: 'book', group: 'Exam prep', tile: false },
    { label: 'Board countdown and plan', href: '#/board', icon: 'calendar', group: 'Exam prep', tile: false },
    { label: 'Monthly quiz builder', href: '#/quiz', icon: 'list', group: 'Exam prep', tile: false },
    { label: 'Kaplan Quiz Bee prep', href: 'kaplan/#/bee', icon: 'star', group: 'Exam prep', tile: false },
    { label: 'Offline downloads', href: '#/books/offline', icon: 'clock', group: 'App', tile: false },
    /* ===== add your screens' NAV entries here, e.g. { label: 'Birthdays', href: '#/birthdays', icon: 'calendar', group: 'Screens' }, ===== */
    { label: 'How to Use', href: '#/how-to-use', icon: 'help', group: 'App', tile: false },
    { label: 'What’s new', tkey: 'nav.whatsNew', href: '#/whats-new', icon: 'news', group: 'App', tile: false, badge: 'news' },
    { label: 'About', tkey: 'nav.about', href: '#/about', icon: 'info', group: 'App', tile: false }
  ];
  var NAV_GROUPS = { Start: 'nav.start', Screens: 'nav.screens', Books: 'nav.books', 'Exam prep': 'nav.examPrep', App: 'nav.app' };   // group name -> strings key
  function navLabel(n) { return n.tkey ? t(n.tkey) : n.label; }

  /* ===== Search index: fill with {title, text, href, kind}. Rebuild it from your own data if you like.
     The shell's own entries (What's new, About) are added by shellIndex() so they follow the language. ===== */
  var SEARCH_INDEX = [];
  (window.BOOKS || []).forEach(function (b) {
    SEARCH_INDEX.push({ title: b.name, text: b.source + ' ' + b.stat + ' ' + b.tools.map(function (x) { return x[0]; }).join(' '), href: b.status === 'ready' ? b.href : '#/books/' + b.id, kind: 'Book' });
    if (b.status === 'ready') b.tools.forEach(function (x) { SEARCH_INDEX.push({ title: b.short + ': ' + x[0], text: b.name + ' ' + x[0], href: b.href + x[1], kind: b.short }); });
  });
  (window.DRUG_NAMES || []).forEach(function (d) {
    SEARCH_INDEX.push({ title: d[1], text: 'drug ' + d[1] + (d[2] === 'ks' ? ' Kaplan Stahl' : d[2] === 'k' ? ' Kaplan' : ' Stahl'), href: '#/drugs/d/' + d[0], kind: 'Drugs' });
  });
  (window.PS_TOPICS || []).forEach(function (x) { SEARCH_INDEX.push({ title: x.name, text: 'topic ' + x.name + ' ' + (x.also || ''), href: '#/topic/' + x.id, kind: 'Topic' }); });
  [['Topic mode', 'topic mode one disorder across all books overview teach it back', '#/topic'], ['Board countdown and plan', 'board exam countdown study plan schedule weeks Philippine boards', '#/board'], ['Monthly quiz builder', 'monthly quiz builder make a quiz share link QR code print answer key projector team round Kaplan Stahl DSM', '#/quiz'],
   ['Board exam', 'board exam timed mixed questions all books', '#/exam'], ['Daily review', 'daily review due flashcards all books', '#/review'],
   ['Mistakes', 'mistakes redo wrong answers', '#/mistakes'], ['Weak topics', 'weak topics weakest chapters tags drill my 3 weakest', '#/weak'], ['Streak and daily goal', 'streak daily goal cards questions per day', '#/goal']].forEach(function (x) {
    SEARCH_INDEX.push({ title: x[0], text: x[1], href: x[2], kind: 'Exam prep' });
  });
  function shellIndex() {
    return [
      { title: t('nav.whatsNew'), text: t('search.newsText'), href: '#/whats-new', kind: t('nav.app') },
      { title: t('nav.about'), text: t('search.aboutText'), href: '#/about', kind: t('nav.app') }
    ];
  }

  /* ===== Theme: auto (match device) / light / dark. No data-theme attribute = match device. ===== */
  var THEME_ICONS = {
    auto: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/></svg>',
    dark: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
    light: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'
  };
  var darkMQ = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  function getTheme() {
    var cur = store.get('theme', 'auto');
    return cur === 'light' || cur === 'dark' ? cur : 'auto';
  }
  function applyTheme(mode) {
    var root = document.documentElement;
    if (mode === 'light' || mode === 'dark') root.setAttribute('data-theme', mode); else root.removeAttribute('data-theme');
    var dark = mode === 'dark' || (mode !== 'light' && darkMQ && darkMQ.matches);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#0E0C16' : '#3F3270');
    var btn = document.getElementById('theme-btn');
    if (btn) {
      var label = tf('theme.label', { name: t('theme.' + mode) });
      btn.innerHTML = THEME_ICONS[mode];
      btn.setAttribute('aria-label', label);
      btn.setAttribute('title', label);
    }
    var opts = document.querySelectorAll('[data-theme-opt]');
    for (var i = 0; i < opts.length; i++) opts[i].setAttribute('aria-pressed', opts[i].getAttribute('data-theme-opt') === mode ? 'true' : 'false');
    var radios = document.querySelectorAll('input[name="theme"],input[name="panelTheme"]');   // Theme segments: About page and Display panel
    for (var j = 0; j < radios.length; j++) radios[j].checked = radios[j].value === mode;
  }
  function setTheme(mode) {
    if (mode !== 'light' && mode !== 'dark') mode = 'auto';
    if (mode === 'auto') store.del('theme'); else store.set('theme', mode);
    applyTheme(mode);
  }
  applyTheme(getTheme());
  /* ===== Colour themes (js/skins.js, shared across the isaymotion apps) ===== */
  if (window.Skins) Skins.init({ get: function () { return store.get('skin', 'app'); }, set: function (v) { if (v === 'app') store.del('skin'); else store.set('skin', v); } });
  (function () {
    var btn = document.getElementById('theme-btn');
    if (btn) btn.addEventListener('click', function () {
      var cur = document.documentElement.getAttribute('data-theme') || 'auto';
      setTheme({ auto: 'light', light: 'dark', dark: 'auto' }[cur]);
    });
    function onDeviceChange() { applyTheme(document.documentElement.getAttribute('data-theme') || 'auto'); }
    if (darkMQ) { if (darkMQ.addEventListener) darkMQ.addEventListener('change', onDeviceChange); else if (darkMQ.addListener) darkMQ.addListener(onDeviceChange); }
  })();

  /* ===== Header height -> --top ===== */
  function headerH() { var t = document.querySelector('.topbar'); return t ? t.offsetHeight : 64; }
  function setTopVar() { document.documentElement.style.setProperty('--top', headerH() + 'px'); }
  window.addEventListener('resize', setTopVar);
  setTopVar();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(setTopVar);

  /* ===== Text size (Aa panel) ===== */
  var TEXT_SIZES = [['90', 'textsize.smaller'], ['100', 'textsize.default'], ['112.5', 'textsize.larger'], ['125', 'textsize.largest']];   // [value, strings key]
  function syncSizeRadios(v) {   // the text-size segment on the About page
    var radios = document.querySelectorAll('input[name="aboutTextSize"]');
    for (var i = 0; i < radios.length; i++) radios[i].checked = radios[i].value === v;
  }
  function applyTextSize(v) {
    var ok = TEXT_SIZES.some(function (z) { return z[0] === v; });
    document.documentElement.style.fontSize = ok && v !== '100' ? v + '%' : '';
    setTopVar();
  }
  (function () {
    var btn = document.getElementById('textSizeBtn');
    if (!btn) return;
    var panel = document.createElement('div');
    panel.className = 'text-size-panel'; panel.id = 'textSizePanel'; panel.hidden = true;
    panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', t('textsize.title'));
    document.body.appendChild(panel);
    function build() {
      var cur = String(store.get('textSize', '100'));
      var th = document.documentElement.getAttribute('data-theme') || 'auto';
      panel.setAttribute('aria-label', t('display.title'));
      panel.innerHTML = '<div class="sheet__grip" aria-hidden="true"></div><div class="sheet__head"><h2 class="sheet__title">' + esc(t('display.title')) + '</h2><button type="button" class="btn sheet__done" data-close-panel>' + esc(t('display.done')) + '</button></div>' +
        '<p class="text-size-panel__title">' + esc(t('textsize.title')) + '</p><div class="seg">' + TEXT_SIZES.map(function (z, i) {
        return '<label><input type="radio" name="textSize" value="' + z[0] + '"' + (cur === z[0] ? ' checked' : '') + '><span style="font-size:' + (0.82 + i * 0.1).toFixed(2) + 'rem">' + esc(t(z[1])) + '</span></label>';
      }).join('') + '</div>' +
        '<p class="text-size-panel__title">' + esc(t('theme.title')) + '</p><div class="seg">' + ['auto', 'light', 'dark'].map(function (m) {
        return '<label><input type="radio" name="panelTheme" value="' + m + '"' + (th === m ? ' checked' : '') + '><span>' + esc(t('theme.' + m)) + '</span></label>';
      }).join('') + '</div>' + (window.Skins ? Skins.pickerHTML(t('skin.title')) : '');
    }
    function open() { build(); panel.hidden = false; btn.setAttribute('aria-expanded', 'true'); var f = panel.querySelector('input:checked'); if (f) f.focus(); }
    function close() { if (panel.hidden) return; panel.hidden = true; btn.setAttribute('aria-expanded', 'false'); }
    btn.addEventListener('click', function (e) { e.stopPropagation(); if (panel.hidden) open(); else close(); });
    panel.addEventListener('click', function (e) { if (e.target.closest('[data-close-panel]')) { close(); btn.focus(); } });
    window.openDisplayPanel = function () { setTimeout(open, 0); };
    panel.addEventListener('change', function (e) {
      if (e.target.name === 'skin' && window.Skins) Skins.set(e.target.value);
      if (e.target.name === 'panelTheme') setTheme(e.target.value);
      if (e.target.name === 'textSize') { store.set('textSize', e.target.value); applyTextSize(e.target.value); syncSizeRadios(e.target.value); }
    });
    document.addEventListener('click', function (e) { if (!panel.hidden && !panel.contains(e.target) && e.target !== btn && !btn.contains(e.target)) close(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) { close(); btn.focus(); } });
    window.addEventListener('hashchange', close);
  })();

  /* ===== In-app back/forward buttons (index-stamped history) ===== */
  var HIST_KEY = PREFIX + 'hist';
  var hist = (function () { try { return JSON.parse(sessionStorage.getItem(HIST_KEY)) || { cur: 0, max: 0 }; } catch (e) { return { cur: 0, max: 0 }; } })();
  function saveHist() { try { sessionStorage.setItem(HIST_KEY, JSON.stringify(hist)); } catch (e) {} }
  function stamp(i) { try { history.replaceState({ spIdx: i }, ''); } catch (e) {} }
  function syncHist() {
    var st = history.state;
    if (st && typeof st.spIdx === 'number') {
      hist.cur = st.spIdx;
      if (hist.cur > hist.max) hist.max = hist.cur;
    } else {
      hist.cur = hist.cur + 1;     // a new page: anything that was ahead is discarded
      hist.max = hist.cur;
      stamp(hist.cur);
    }
    saveHist(); paintHist();
  }
  function paintHist() {
    var b = document.getElementById('nav-back'), f = document.getElementById('nav-fwd');
    if (b) b.disabled = hist.cur <= 0;
    if (f) f.disabled = hist.cur >= hist.max;
  }
  (function initHist() {
    var st = history.state;
    if (st && typeof st.spIdx === 'number') { hist.cur = st.spIdx; if (hist.max < hist.cur) hist.max = hist.cur; }
    else { hist = { cur: 0, max: 0 }; stamp(0); }
    saveHist(); paintHist();
    var b = document.getElementById('nav-back'), f = document.getElementById('nav-fwd');
    if (b) b.addEventListener('click', function () { if (!b.disabled) history.back(); });
    if (f) f.addEventListener('click', function () { if (!f.disabled) history.forward(); });
  })();

  /* Alt+Left / Alt+Right (ignores typing in fields and other modifiers) */
  document.addEventListener('keydown', function (e) {
    var tag = (e.target.tagName || '').toLowerCase();
    var typing = tag === 'input' || tag === 'textarea' || tag === 'select' || e.target.isContentEditable;
    if (e.altKey && !typing && !e.ctrlKey && !e.metaKey && !e.shiftKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      e.preventDefault();
      if (e.key === 'ArrowLeft') history.back(); else history.forward();
    }
  });

  /* ===== Scroll restoration (only on back/forward, not on ordinary link clicks) ===== */
  var scrollMemo = {}, scrollKey = location.hash || '#/', fromHistory = false, scrollPending = false;
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  window.addEventListener('scroll', function () {
    if (scrollPending) return;
    scrollPending = true;
    setTimeout(function () { scrollPending = false; scrollMemo[scrollKey] = window.scrollY; }, 120);
  }, { passive: true });
  window.addEventListener('popstate', function (e) { fromHistory = !!(e.state && typeof e.state.spIdx === 'number'); });

  /* ===== Menu: docked sidebar on desktop, drawer on phones/tablets ===== */
  function isDrawerMode() { return window.matchMedia('(max-width: 1099px)').matches; }
  function setMenuExpanded(v) { [menuBtn, tabMenu].forEach(function (b) { if (b) b.setAttribute('aria-expanded', v ? 'true' : 'false'); }); }
  function openDrawer() {
    if (!isDrawerMode()) return;
    document.body.classList.add('drawer-open');
    backdrop.hidden = false;
    setMenuExpanded(true);
    var target = sidenav.querySelector('.sidenav__close');
    setTimeout(function () { if (target) target.focus(); }, 60);
  }
  function closeDrawer() {
    if (!document.body.classList.contains('drawer-open')) return;
    document.body.classList.remove('drawer-open');
    backdrop.hidden = true;
    setMenuExpanded(false);
  }
  if (menuBtn) menuBtn.addEventListener('click', function () { openDrawer(); });
  if (tabMenu) tabMenu.addEventListener('click', function () { if (document.body.classList.contains('drawer-open')) closeDrawer(); else openDrawer(); });
  document.getElementById('nav-close').addEventListener('click', function () { closeDrawer(); if (menuBtn) menuBtn.focus(); });
  backdrop.addEventListener('click', closeDrawer);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && document.body.classList.contains('drawer-open')) { closeDrawer(); if (menuBtn) menuBtn.focus(); } });
  sidenav.addEventListener('click', function (e) {
    var m = e.target.closest('[data-more]');
    if (!m) return;
    closeDrawer();
    if (m.getAttribute('data-more') === 'display' && window.openDisplayPanel) window.openDisplayPanel();
    if (m.getAttribute('data-more') === 'backup') { var bk = document.getElementById('backup'); if (bk) bk.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  });
  sidenav.addEventListener('click', function (e) { var a = e.target.closest('a'); if (a && a.getAttribute('href') === location.hash) closeDrawer(); });
  /* ---------- Sidebar button: three views on iPad and desktop ----------
     Wide screens (sidebar docked, 1100px and up): sidebar shown -> sidebar hidden -> full screen -> shown.
     Tablets (721-1099px, where the sidebar is a drawer): normal -> full screen -> normal.
     Full screen hides the top bar, sidebar, bottom tabs and chapter contents rail so only the page shows.
     A small floating button in the top-right corner (or Esc) brings everything back, out of the way of
     the page's own buttons. Full screen is never remembered across reloads: the app
     always opens with its navigation in place. */
  var viewRoot = document.documentElement;
  var collapseBtn = document.getElementById('collapse-btn');
  var wideNav = window.matchMedia('(min-width: 1100px)');
  var ICON_PANEL = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9.5 5v14" stroke="currentColor" stroke-width="2"/></svg>';
  var ICON_EXPAND = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var ICON_SHRINK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var focusExit = document.createElement('button');
  focusExit.type = 'button'; focusExit.className = 'focus-exit'; focusExit.id = 'focus-exit'; focusExit.hidden = true;
  focusExit.innerHTML = ICON_SHRINK;
  document.body.appendChild(focusExit);
  var collapsedBeforeFocus = false, focusIdle = null;
  function inFocus() { return viewRoot.classList.contains('focus-mode'); }
  function nextView() {
    if (inFocus()) return 'show';
    if (wideNav.matches && !viewRoot.classList.contains('nav-collapsed')) return 'hide';
    return 'focus';
  }
  function labelCollapse() {
    var n = nextView(), key = n === 'hide' ? 'sidebar.hide' : n === 'focus' ? 'sidebar.focus' : 'sidebar.show';
    collapseBtn.setAttribute('aria-label', t(key));
    collapseBtn.setAttribute('title', t(key));
    collapseBtn.setAttribute('aria-expanded', String(!viewRoot.classList.contains('nav-collapsed') && !inFocus()));
    collapseBtn.innerHTML = n === 'hide' ? ICON_PANEL : ICON_EXPAND;
    focusExit.setAttribute('aria-label', t('focus.exit'));
    focusExit.setAttribute('title', t('focus.exit') + ' (Esc)');
  }
  function topPx() { return parseFloat(viewRoot.style.getPropertyValue('--top')) || 0; }
  /* Keep the line you were reading in the same place while the bars come and go. */
  function keepPlace(change) {
    var main = document.getElementById('main') || document.body, el = null, before = 0, gap = 0;
    if (window.scrollY > 0) {
      var r = main.getBoundingClientRect(), y0 = topPx();
      el = document.elementFromPoint(Math.min(Math.max(r.left + r.width / 2, 1), window.innerWidth - 1), y0 + 12);
      if (el && el.closest('.topbar, .sidenav, .focus-exit, .tabbar')) el = null;
      if (el) { before = el.getBoundingClientRect().top; gap = before - y0; }
    }
    change();
    if (el && el.isConnected) {
      var diff = el.getBoundingClientRect().top - (topPx() + gap);
      if (Math.abs(diff) > 1) window.scrollTo({ top: window.scrollY + diff, behavior: 'instant' });
    }
  }
  var standaloneApp = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
  function fsElement() { return document.fullscreenElement || document.webkitFullscreenElement || null; }
  function enterBrowserFullscreen() {   // also hides the browser's own bars where the browser allows it
    if (standaloneApp || fsElement()) return;
    var go = viewRoot.requestFullscreen || viewRoot.webkitRequestFullscreen;
    if (!go) return;
    try { var p = go.call(viewRoot); if (p && p.catch) p.catch(function () {}); } catch (e) { /* not allowed here: in-app full screen still works */ }
  }
  function leaveBrowserFullscreen() {
    if (!fsElement()) return;
    var stop = document.exitFullscreen || document.webkitExitFullscreen;
    try { var p = stop.call(document); if (p && p.catch) p.catch(function () {}); } catch (e) { /* already left */ }
  }
  function wakeExit() {
    if (!inFocus()) return;
    focusExit.classList.remove('is-idle');
    clearTimeout(focusIdle);
    focusIdle = setTimeout(function () { focusExit.classList.add('is-idle'); }, 2500);
  }
  function setNavView(v) {
    keepPlace(function () {
      if (v === 'focus') {
        if (document.body.classList.contains('drawer-open') && typeof closeDrawer === 'function') closeDrawer();
        collapsedBeforeFocus = viewRoot.classList.contains('nav-collapsed');
        viewRoot.classList.add('focus-mode', 'nav-collapsed');
        focusExit.hidden = false;
      } else {
        var collapsed = v === 'hidden' || (v === 'restore' && collapsedBeforeFocus);
        viewRoot.classList.remove('focus-mode');
        viewRoot.classList.toggle('nav-collapsed', collapsed);
        store.set('navCollapsed', collapsed);
        focusExit.hidden = true;
        focusExit.classList.remove('is-idle');
      }
      setTopVar();
    });
    if (v === 'focus') { enterBrowserFullscreen(); wakeExit(); } else leaveBrowserFullscreen();
    labelCollapse();
  }
  /* Leaving full screen: back to "sidebar shown" on wide screens (end of the cycle); elsewhere, as it was. */
  function exitFocus() { setNavView(wideNav.matches ? 'shown' : 'restore'); }
  collapseBtn.addEventListener('click', function () {
    var n = nextView();
    setNavView(n === 'hide' ? 'hidden' : n === 'focus' ? 'focus' : 'shown');
  });
  focusExit.addEventListener('click', function () { exitFocus(); collapseBtn.focus(); });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || !inFocus() || document.body.matches('.drawer-open, .presenting, .is-teaching') || document.querySelector('dialog[open]')) return;
    exitFocus(); collapseBtn.focus();
  });
  ['fullscreenchange', 'webkitfullscreenchange'].forEach(function (ev) {
    document.addEventListener(ev, function () { if (!fsElement() && inFocus()) exitFocus(); });   // browser's own Esc / X
  });
  ['mousemove', 'touchstart'].forEach(function (ev) { document.addEventListener(ev, wakeExit, { passive: true }); });
  if (wideNav.addEventListener) wideNav.addEventListener('change', labelCollapse); else if (wideNav.addListener) wideNav.addListener(labelCollapse);
  labelCollapse();
  /* Keyboard: Ctrl/Cmd+\ presses the sidebar button (shown -> hidden -> full screen -> shown). */
  document.addEventListener('keydown', function (e) {
    if (e.key !== '\\' || !(e.ctrlKey || e.metaKey) || e.altKey) return;
    if (inFocus()) { e.preventDefault(); exitFocus(); }
    else if (collapseBtn.offsetParent !== null) { e.preventDefault(); collapseBtn.click(); }
  });

  /* APP_LINKS minus this app's own entry (matched on the repo slug at the end of the URL). Menu only: never tiles, search or tabs. */
  function otherApps() {
    if (!window.SHOW_OTHER_APPS) return [];   // off until she is ready to interlink the apps (data/app-meta.js)
    var me = String(META.repo || '').toLowerCase();
    return APP_LINKS.filter(function (a) {
      if (!a || !a.name || !/^https?:\/\//i.test(String(a.href || ''))) return false;
      var slug = String(a.href).replace(/[?#].*$/, '').replace(/\/+$/, '').split('/').pop().toLowerCase();
      return !me || slug !== me;
    });
  }
  function currentKey() { var p = parts(); return p.length ? p[0] : 'home'; }
  function buildNav() {
    var cur = location.hash || '#/';
    if (cur === '#') cur = '#/';
    var groups = [], byName = {};
    NAV.forEach(function (n) {
      var g = n.group || 'Menu';
      if (!byName[g]) { byName[g] = { label: g, items: [] }; groups.push(byName[g]); }
      byName[g].items.push(n);
    });
    var html = groups.map(function (g) {
      return '<div class="nav-group"><div class="nav-label">' + esc(NAV_GROUPS[g.label] ? t(NAV_GROUPS[g.label]) : g.label) + '</div><ul>' + g.items.map(function (n) {
        var active = n.href === cur;
        return '<li><a class="nav-item' + (active ? ' is-active' : '') + '" href="' + esc(n.href) + '"' + (active ? ' aria-current="page"' : '') + '>' + icon(n.icon) + '<span>' + esc(navLabel(n)) + '</span>' +
          (n.badge ? '<span class="badge" data-badge="' + esc(n.badge) + '" hidden></span>' : '') + '</a></li>';
      }).join('') + '</ul></div>';
    }).join('');
    var others = otherApps();
    if (others.length) {
      html += '<div class="nav-group"><div class="nav-label">' + esc(t('nav.otherApps')) + '</div><ul>' + others.map(function (a) {
        return '<li><a class="nav-item" href="' + esc(a.href) + '" target="_blank" rel="noopener">' + icon('external') + '<span>' + esc(a.name) + '</span><span class="sr-only"> ' + esc(t('nav.newTab')) + '</span></a></li>';
      }).join('') + '</ul></div>';
    }
    html += '<div class="nav-group nav-group--more"><ul>' +
      '<li><button type="button" class="nav-item" data-more="display"><span class="nav-item__aa" aria-hidden="true">A<small>A</small></span><span>' + esc(t('more.display')) + '</span></button></li>' +
      '<li><button type="button" class="nav-item" data-more="backup"><svg class="nav-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v11m0 0l-4-4m4 4l4-4M5 15v3a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg><span>' + esc(t('more.backup')) + '</span></button></li>' +
      '</ul></div>';
    document.getElementById('sidenav-body').innerHTML = html;
    var tabs = document.querySelectorAll('.tabbar [data-tab]');
    var key = currentKey();
    for (var i = 0; i < tabs.length; i++) {
      var on = tabs[i].getAttribute('data-tab') === key;
      if (tabs[i].tagName === 'A') { tabs[i].classList.toggle('is-active', on); if (on) tabs[i].setAttribute('aria-current', 'page'); else tabs[i].removeAttribute('aria-current'); }
    }
  }

  /* ===== What's new: unseen badge keyed on the version string ===== */
  function latestNewsVersion() { return CHANGELOG.length ? String(CHANGELOG[0].version) : ''; }
  function seenNewsVersion() {
    var s = store.get('seenNews', null);
    if (s == null) { s = latestNewsVersion(); store.set('seenNews', s); }   // brand-new visitors start up to date
    return s;
  }
  function unseenNews() {
    var seen = seenNewsVersion(), out = [];
    for (var i = 0; i < CHANGELOG.length; i++) {
      if (String(CHANGELOG[i].version) === seen) return out;
      out.push(CHANGELOG[i]);
    }
    return out;
  }
  function updateNavBadges() {
    var n = unseenNews().length;
    var els = document.querySelectorAll('[data-badge="news"]');
    for (var i = 0; i < els.length; i++) { els[i].textContent = n; els[i].hidden = !n; }
  }

  /* ===== Search ===== */
  var sugIndex = -1, sugTimer = null, searchKind = '';
  function terms(q) { return String(q).toLowerCase().replace(/[^\p{L}\p{N}\-\s.]/gu, ' ').split(/\s+/).filter(function (t) { return t.length > 0; }); }
  /* Book content: each ready book has <book>/search-index.js (built by build/build_search.js from the same data the
     book's own search uses). They load on the first search, so the home page stays light; once loaded, the suggest
     box or search page that was waiting redraws itself. */
  var BOOK_IDX = {}, bookIdxState = '';
  function loadBookIndexes() {
    if (bookIdxState) return;
    bookIdxState = 'loading';
    var ready = BOOKS.filter(function (b) { return b.status === 'ready'; }), left = ready.length;
    function done() {
      if (--left > 0) return;
      bookIdxState = 'done';
      ready.forEach(function (b) {
        var d = window.PS_SEARCH && window.PS_SEARCH[b.id]; if (!d) return;
        BOOK_IDX[b.id] = { b: b, d: d, lt: d.e.map(function (x) { return String(x[1]).toLowerCase(); }), lx: d.e.map(function (x) { return String(x[2]).toLowerCase(); }) };
      });
      if (document.activeElement === qInput && qInput.value.trim()) openSuggest(qInput.value);
      if (parts()[0] === 'search') route({ keepScroll: true });
    }
    ready.forEach(function (b) {
      var s = document.createElement('script'); s.src = b.href + 'search-index.js?v=' + META.version;
      s.onload = done; s.onerror = done; document.head.appendChild(s);
    });
  }
  function bookHits(ts) {
    var out = [];
    Object.keys(BOOK_IDX).forEach(function (id) {
      var I = BOOK_IDX[id], d = I.d, e = d.e;
      for (var i = 0; i < e.length; i++) {
        var t = I.lt[i], x = I.lx[i], score = 0, ok = true;
        for (var j = 0; j < ts.length; j++) {
          var iT = t.indexOf(ts[j]), iX = x.indexOf(ts[j]);
          if (iT < 0 && iX < 0) { ok = false; break; }
          if (iT >= 0) score += iT === 0 ? 5 : 3;
          if (iX >= 0) score += iX < 80 ? 2 : 1;
        }
        if (!ok) continue;
        var r = e[i], k = r[0], ch = r[3], url = (d.url[k] || '').replace('{ch}', ch).replace('{id}', r[4]);
        var kind = d.kinds[k] || k, chN = ch && d.ch[ch];
        if (k === 'dx' || k === 'drug' || k === 'helper' || k === 'glossary' || k === 'compare') score += 3;   // library pages before single cards
        out.push({ e: { title: r[1] || kind, text: r[2], href: I.b.href + '#/' + url, kind: I.b.short, sub: kind + (chN && k !== 'ch' ? ' · Ch ' + chN : '') }, score: score });
      }
    });
    return out;
  }
  function runSearch(q) {
    var ts = terms(q);
    if (!ts.length) return [];
    loadBookIndexes();
    var out = [];
    shellIndex().concat(window.HowTo ? HowTo.searchEntries().map(function (e) { e.kind = 'Guide'; return e; }) : [], SEARCH_INDEX).forEach(function (e) {
      var t = String(e.title || '').toLowerCase(), x = String(e.text || '').toLowerCase(), score = 0, ok = true;
      ts.forEach(function (w) {
        var iT = t.indexOf(w), iX = x.indexOf(w);
        if (iT < 0 && iX < 0) { ok = false; return; }
        if (iT >= 0) score += iT === 0 ? 6 : 4;
        if (iX >= 0) score += 1;
      });
      if (ok) out.push({ e: e, score: score + (e.kind === 'Topic' ? 8 : 0) });   // a whole topic before single cards
    });
    out = out.concat(bookHits(ts));
    out.sort(function (a, b) { return b.score - a.score; });
    return out.map(function (r) { return r.e; });
  }
  function bookLinks(q) {   // "see everything in the book's own search", which also covers full card text
    return BOOKS.filter(function (b) { return b.status === 'ready'; }).map(function (b) {
      return '<a class="chip" href="' + esc(b.href + '#/search/' + encodeURIComponent(q)) + '">Search inside ' + esc(b.short) + '</a>';
    }).join('');
  }
  function loadingNote() { return bookIdxState === 'loading' ? '<div class="suggest__empty">Searching inside the books…</div>' : ''; }
  function highlight(text, ts) {
    text = String(text == null ? '' : text);
    if (!ts.length) return esc(text);
    var re = new RegExp('(' + ts.map(escRe).join('|') + ')', 'gi');
    return text.split(re).map(function (seg, i) { return i % 2 ? '<mark>' + esc(seg) + '</mark>' : esc(seg); }).join('');
  }
  function snippet(text, ts, len) {
    text = String(text || '');
    if (text.length <= len) return text;
    var low = text.toLowerCase(), at = -1;
    for (var i = 0; i < ts.length && at < 0; i++) at = low.indexOf(ts[i]);
    var start = Math.max(0, (at < 0 ? 0 : at) - 40);
    return (start > 0 ? '…' : '') + text.slice(start, start + len) + (start + len < text.length ? '…' : '');
  }
  function openSuggest(q) {
    q = String(q || '').trim();
    if (!q) { closeSuggest(); return; }
    var ts = terms(q), res = runSearch(q), shown = res.slice(0, 6);
    sugIndex = -1;
    qInput.removeAttribute('aria-activedescendant');
    if (!shown.length) {
      suggestBox.innerHTML = loadingNote() || '<div class="suggest__empty">' + esc(tf('search.noMatches', { q: q })) + '</div>';
    } else {
      suggestBox.innerHTML = shown.map(function (e, i) {
        return '<a class="suggest__item" role="option" id="sug-' + i + '" href="' + esc(e.href) + '" aria-selected="false"><span class="suggest__meta"><span class="kind">' + esc(e.kind || '') + '</span>' + (e.sub ? '<span class="kind kind--sub">' + esc(e.sub) + '</span>' : '') + '<span>' + highlight(e.title, ts) + '</span></span><span class="suggest__text">' + highlight(snippet(e.text, ts, 140), ts) + '</span></a>';
      }).join('') + loadingNote() + '<a class="suggest__item suggest__all" role="option" id="sug-all" href="#/search/' + encodeURIComponent(q) + '" aria-selected="false">' + esc(tf(res.length === 1 ? 'search.seeAll1' : 'search.seeAllN', { n: res.length })) + '</a>';
    }
    suggestBox.hidden = false;
    qInput.setAttribute('aria-expanded', 'true');
  }
  function closeSuggest() {
    if (!suggestBox) return;
    suggestBox.hidden = true; sugIndex = -1;
    qInput.setAttribute('aria-expanded', 'false');
    qInput.removeAttribute('aria-activedescendant');
  }
  function moveSug(d) {
    var items = suggestBox.querySelectorAll('.suggest__item');
    if (!items.length) return;
    sugIndex = (sugIndex + d + items.length) % items.length;
    items.forEach(function (it, i) { it.setAttribute('aria-selected', String(i === sugIndex)); });
    qInput.setAttribute('aria-activedescendant', items[sugIndex].id);
    items[sugIndex].scrollIntoView({ block: 'nearest' });
  }
  qInput.addEventListener('input', function () {
    clearTimeout(sugTimer);
    sugTimer = setTimeout(function () { openSuggest(qInput.value); }, 110);
  });
  qInput.addEventListener('focus', function () { if (qInput.value.trim()) openSuggest(qInput.value); });
  qInput.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown') { e.preventDefault(); if (suggestBox.hidden) openSuggest(qInput.value); moveSug(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); moveSug(-1); }
    else if (e.key === 'Escape') { closeSuggest(); qInput.blur(); }
    else if (e.key === 'Enter') {
      e.preventDefault();
      var items = suggestBox.querySelectorAll('.suggest__item');
      var target = sugIndex > -1 && items[sugIndex] ? items[sugIndex].getAttribute('href') : (qInput.value.trim() ? '#/search/' + encodeURIComponent(qInput.value.trim()) : null);
      closeSuggest();
      if (target && target.charAt(0) !== '#') { location.href = target; return; }   // a book page
      if (target) { if (location.hash === target) route(); else location.hash = target; qInput.blur(); }
    }
  });
  suggestBox.addEventListener('mousedown', function (e) { e.preventDefault(); });
  /* Phones: the search field lives behind the top bar's search icon and opens full screen */
  function isPhone() { return window.matchMedia('(max-width: 720px)').matches; }
  function openSearch() { document.body.classList.add('search-open'); qInput.focus(); if (qInput.value.trim()) openSuggest(qInput.value); }
  function closeSearch() { document.body.classList.remove('search-open'); closeSuggest(); }
  window.openSearch = function () { if (inFocus()) exitFocus(); if (isPhone()) openSearch(); else { qInput.focus(); qInput.select(); } };
  var searchBtn = document.getElementById('search-btn'), searchCancel = document.getElementById('search-cancel');
  if (searchBtn) searchBtn.addEventListener('click', function () { openSearch(); });
  if (searchCancel) searchCancel.addEventListener('click', function () { qInput.value = ''; closeSearch(); if (searchBtn) searchBtn.focus(); });
  qInput.addEventListener('keydown', function (e) { if (e.key === 'Escape' && document.body.classList.contains('search-open')) closeSearch(); });
  window.addEventListener('hashchange', function () { if (document.body.classList.contains('search-open')) closeSearch(); });
  qInput.addEventListener('blur', function () { setTimeout(closeSuggest, 120); });
  document.addEventListener('keydown', function (e) {
    if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !(e.target.matches && e.target.matches('input, textarea, select'))) { e.preventDefault(); window.openSearch(); qInput.select(); }
  });

  /* ===== Views ===== */
  var VIEWS = {};
  VIEWS['how-to-use'] = function (id) { return HowTo.page(id); };   // js/tour.js + data/howto.js
  var AFTER = {};      // optional: AFTER.myScreen = function (arg) { ...wire events after render... }
  var TITLES = { home: '' };   // key -> page title (the shell's own titles come from SHELL_TITLES)
  var SHELL_TITLES = { 'whats-new': 'nav.whatsNew', about: 'nav.about', search: 'search.title' };

  /* Home: eyebrow + headline, search field, optional Resume card, hub tiles, one What's-new line.
     Resume: define window.RESUME = function () { return { href, title, meta } or null; } in your screens section
     (e.g. the last unfinished draft or chapter). Tile status line: give a NAV entry meta: 'text' or meta: function () { return 'text'; }.
     A NAV entry with soon: true renders as a dashed "coming" tile. */
  function crumb(href, label) { return '<p class="crumb"><a href="' + href + '">' + icon('back', 'crumb__ico') + esc(label) + '</a></p>'; }
  VIEWS.home = function () {
    var tiles = NAV.filter(function (n) { return n.tile !== false && n.href !== '#/'; });
    var latest = CHANGELOG[0], unseen = unseenNews().length;
    var resume = typeof window.RESUME === 'function' ? window.RESUME() : null;
    function meta(n) { var m = typeof n.meta === 'function' ? n.meta() : n.meta; return m ? '<span class="hub__m">' + esc(m) + '</span>' : ''; }
    return '<div class="wrap home2">' +
      '<div class="home2__head"><p class="home2__eyebrow">' + esc(META.tagline || '') + '</p><h1 class="home2__h">Every high-yield list, flashcard deck, question bank and study tool from Kaplan, Stahl, DSM-5-TR, Shea and MI, in one place.</h1></div>' +
      '<button type="button" class="home2__search" data-open-search><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15.5 15.5L20 20" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span>' + esc(t('search.placeholder')) + '</span></button>' +
      (resume ? '<a class="resume" href="' + esc(resume.href) + '"><span class="resume__ico" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="currentColor"/></svg></span><span class="resume__body"><span class="resume__k">' + esc(t('home.resume')) + '</span><span class="resume__t">' + esc(resume.title) + '</span>' + (resume.meta ? '<span class="resume__m">' + esc(resume.meta) + '</span>' : '') + '</span>' + icon('chevron', 'resume__go') + '</a>' : '') +
      (tiles.length
        ? '<div class="hubs">' + tiles.map(function (n) {
            return '<a class="hub' + (n.soon ? ' hub--soon' : '') + '" href="' + esc(n.href) + '">' + icon(n.soon ? 'clock' : n.icon, 'hub__ico') + '<span class="hub__t">' + esc(navLabel(n)) + '</span>' + meta(n) + '</a>';
          }).join('') + '</div>'
        : '<div class="empty"><h2>' + esc(t('home.emptyTitle')) + '</h2><p>' + esc(t('home.emptyText')) + '</p></div>') +
      (latest ? '<a class="home2__news" href="#/whats-new">' + (unseen ? '<span class="home2__dot" aria-hidden="true"></span>' : '') + '<span>' + esc(tf('home.newIn', { version: latest.version, title: latest.title })) + '</span><span class="home2__see">' + esc(t('home.see')) + '</span></a>' : '') +
    '</div>';
  };
  AFTER.home = function () {
    var b = document.querySelector('[data-open-search]');
    if (b) b.addEventListener('click', function () { if (window.openSearch) window.openSearch(); });
  };

  VIEWS['whats-new'] = function () {
    var unseen = {};
    unseenNews().forEach(function (e) { unseen[String(e.version)] = true; });
    var html = '<div class="wrap page news"><header class="page__head"><h1>' + esc(t('nav.whatsNew')) + '</h1><p>' + esc(t('news.intro1')) + '<span class="news__new">' + esc(t('news.new')) + '</span>' + esc(t('news.intro2')) + '</p></header>' +
      CHANGELOG.map(function (e) {
        var isNew = !!unseen[String(e.version)];
        return '<article class="news__entry' + (isNew ? ' is-new' : '') + '"><div class="news__date"><time datetime="' + esc(e.date) + '">' + esc(fmtDate(e.date)) + '</time><span class="news__ver">' + esc(tf('news.version', { v: e.version })) + '</span>' + (isNew ? '<span class="news__new">' + esc(t('news.new')) + '</span>' : '') + '</div>' +
          '<div class="news__body"><h2>' + esc(e.title) + '</h2>' + (e.summary ? '<p>' + esc(e.summary) + '</p>' : '') + '<ul>' +
          (e.items || []).map(function (it) {
            var ty = String(it.type || 'feature'), tyLabel = t('news.type.' + ty);
            if (tyLabel === 'news.type.' + ty) tyLabel = ty.charAt(0).toUpperCase() + ty.slice(1);
            return '<li><span class="news__type news__type--' + esc(ty) + '">' + esc(tyLabel) + '</span><span class="news__text">' + esc(it.text) + (it.href ? ' <a href="' + esc(it.href) + '">' + esc(t('news.open')) + '</a>' : '') + '</span></li>';
          }).join('') + '</ul></div></article>';
      }).join('') +
      '<p class="news__note">' + esc(t('news.note')) + '<a href="mailto:isaymotion@gmail.com">isaymotion@gmail.com</a>.</p></div>';
    store.set('seenNews', latestNewsVersion());   // opening the page marks everything as seen
    return html;
  };

  function segGroup(name, label, opts, cur) {   // opts: [[value, label], ...]; radios inside the shared .seg control
    return '<fieldset class="setting"><legend>' + esc(label) + '</legend><div class="seg">' + opts.map(function (o) {
      return '<label><input type="radio" name="' + esc(name) + '" value="' + esc(o[0]) + '"' + (cur === o[0] ? ' checked' : '') + '><span>' + esc(o[1]) + '</span></label>';
    }).join('') + '</div></fieldset>';
  }
  VIEWS.about = function () {
    var sizes = TEXT_SIZES.map(function (z) { return [z[0], t(z[1])]; });
    return '<div class="wrap page"><header class="page__head"><h1>' + esc(t('nav.about')) + '</h1><p>' + esc(META.tagline || '') + '</p></header>' +
      '<div class="prose"><p><strong>' + esc(APP_NAME) + '</strong> · ' + esc(t('about.version')) + ' ' + esc(META.version || '') + '</p><p>' + esc(ATTRIBUTION) + '</p></div>' +
      '<h2>' + esc(t('about.settings')) + '</h2><div class="card">' +
        segGroup('lang', t('about.language'), [['en', t('about.langEn')], ['tl', t('about.langTl')]], lang) +
        segGroup('theme', t('theme.title'), [['auto', t('theme.auto')], ['light', t('theme.light')], ['dark', t('theme.dark')]], getTheme()) +
        segGroup('aboutTextSize', t('textsize.title'), sizes, String(store.get('textSize', '100'))) +
        (window.Skins ? Skins.pickerHTML(t('skin.title')) : '') +
      '</div>' +
      '<h2>' + esc(t('about.tips')) + '</h2><div class="card"><ul class="prose" style="margin:0;padding-left:1.2em">' +
        [1, 2, 3, 4, 5].map(function (i) { return '<li>' + rich(t('about.tip' + i)) + '</li>'; }).join('') +
      '</ul></div></div>';
  };

  VIEWS.search = function (q) {
    q = String(q || '');
    var ts = terms(q), res = runSearch(q);
    var kinds = [];
    res.forEach(function (e) { var k = e.kind || ''; if (k && kinds.indexOf(k) < 0) kinds.push(k); });
    if (searchKind && kinds.indexOf(searchKind) < 0) searchKind = '';
    var shown = searchKind ? res.filter(function (e) { return e.kind === searchKind; }) : res;
    var total = shown.length; shown = shown.slice(0, 300);
    return '<div class="wrap page search-page"><header class="page__head"><h1>' + esc(t('search.title')) + '</h1><p>' +
        esc(q ? tf(total === 1 ? 'search.count1' : 'search.countN', { n: total, q: q }) : t('search.prompt')) + '</p>' +
        (q && bookIdxState === 'loading' ? '<p class="muted">Searching inside the books…</p>' : '') +
        (q ? '<p class="bkd__tools">' + bookLinks(q) + '</p>' : '') + '</header>' +
      (kinds.length > 1 ? '<div class="filters" role="group" aria-label="' + esc(t('search.filterBy')) + '"><button type="button" class="filter" data-kind="" aria-pressed="' + (!searchKind) + '">' + esc(t('search.all')) + '</button>' +
        kinds.map(function (k) { return '<button type="button" class="filter" data-kind="' + esc(k) + '" aria-pressed="' + (searchKind === k) + '">' + esc(k) + '</button>'; }).join('') + '</div>' : '') +
      (shown.length
        ? '<div class="results">' + shown.map(function (e) {
            return '<div class="result"><a href="' + esc(e.href) + '"><span class="result__meta"><span class="kind">' + esc(e.kind || '') + '</span>' + (e.sub ? '<span class="kind kind--sub">' + esc(e.sub) + '</span>' : '') + '</span><span class="result__title">' + highlight(e.title, ts) + '</span><span class="result__text">' + highlight(snippet(e.text, ts, 220), ts) + '</span></a></div>';
          }).join('') + '</div>' + (total > shown.length ? '<p class="note">Showing the best ' + shown.length + ' of ' + total + '. Add a word to narrow the search, or use Search inside a book above.</p>' : '')
        : (q ? '<div class="empty"><h2>' + esc(t('search.noneTitle')) + '</h2><p>' + esc(t('search.noneText')) + '</p></div>' : ''))
      + '</div>';
  };
  AFTER.search = function (q) { if (qInput && document.activeElement !== qInput) qInput.value = q || ''; };

  function missingView() {
    return '<div class="wrap page"><div class="empty"><h2>' + esc(t('notfound.title')) + '</h2><p>' + esc(t('notfound.text')) + '</p><p><a class="btn btn--solid" href="#/">' + esc(t('notfound.home')) + '</a></p></div></div>';
  }

  /* ===== APP VIEWS: add your screens here =====
     1. Add a function to VIEWS that returns an HTML string:   VIEWS.birthdays = function (arg) { return '<div class="wrap page">...</div>'; };
        (arg = the part of the hash after the screen name, e.g. #/birthdays/march -> 'march'.) Use esc() on all data.
     2. Add one entry to NAV above (label, href '#/birthdays', icon key from ICONS, group).
     3. Optional: add rows to SEARCH_INDEX, an entry to TITLES, and AFTER.birthdays = function () { ... } to wire events.
     The Example screen below shows the reusable classes from css/app.css. Delete it when you no longer need it. */
  /* ===== PsychStudy screens: home, Books, offline downloads ===== */
  var BOOKS = window.BOOKS || [];
  var EXTRAS = window.EXTRAS || [];
  function bookById(id) { var all = BOOKS.concat(EXTRAS); for (var i = 0; i < all.length; i++) if (all[i].id === id) return all[i]; return null; }
  function fmtMB(b) { return (b / 1e6).toFixed(b > 1e7 ? 0 : 1) + ' MB'; }
  function dot(b) { return '<span class="bk__dot" aria-hidden="true" style="background:' + esc(b.dot) + '"></span>'; }

  /* Resume: the book opened last (each book page records it through js/ps-bridge.js). */
  window.RESUME = function () {
    var l = store.get('lastBook', null), b = l && bookById(l.id);
    if (!b || b.status !== 'ready') return null;
    return { href: b.href, title: b.name, meta: b.source };
  };

  /* Cross-book counts for the home tiles, read straight from each book's own keys (no book data needed). */
  var XPREF = { kaplan: 'ks:v1:', stahl: 'sp:v1:', dsm: 'dsm:v1:', mi: 'mt:v1:' };
  function rawJSON(k) { try { var v = localStorage.getItem(k); return v == null ? null : JSON.parse(v); } catch (e) { return null; } }
  function xCounts() {
    var d = new Date(), td = Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000), due = 0, mk = 0;
    Object.keys(XPREF).forEach(function (b) {
      var S = rawJSON(XPREF[b] + 'srs') || {}, M = rawJSON(XPREF[b] + 'mistakes') || {};
      Object.keys(S).forEach(function (k) { if (S[k] && S[k].d <= td) due++; });
      mk += Object.keys(M).length;
    });
    var P = rawJSON('pit.progress.v1'), eod = new Date(); eod.setHours(23, 59, 59, 999);
    if (P && P.cards) Object.keys(P.cards).forEach(function (k) { if (P.cards[k] && P.cards[k].due <= eod.getTime()) due++; });
    mk += Object.keys(store.get('xMistakes', {}) || {}).length;
    return { due: due, mk: mk, exam: store.get('xExam', null) };
  }
  /* ===== Streak and daily goal (pass 6b) =====
     A day's count is cards rated plus questions answered, gathered from:
       p:v1:xDaily {day: {c, q, bk: {kaplan, stahl, shea}}}
                              c, q: PsychStudy's own screens (Daily review, Board exam, quizzes, drills, Topic mode,
                              Mistakes, Drugs); bk: flashcards rated inside the Kaplan, Stahl and Shea sections,
                              counted by js/ps-bridge.js because those books keep no dates for their reviews
       ks:v1: / sp:v1:examHistory   questions answered in Kaplan and Stahl exams and quizzes (day of the exam)
       dsm:v1:activity {day: n}     every DSM-5-TR answer and card rating (the book's own log)
       mt:v1:days {day: {c, q}}     MI flashcards and quiz answers (the book's own log)
     Shea quiz answers inside Shea are not dated, so they are not counted. day = local day number, as in every book.
     Goal: p:v1:xGoal (default 20). A day counts toward the streak when it reaches the goal; today joins the streak
     once it does. */
  var DAILY = (function () {
    var GOALS = [10, 20, 30, 50, 100], SRC = ['ps', 'kaplan', 'stahl', 'dsm', 'shea', 'mi'];
    function dayNo(t) { var d = t ? new Date(t) : new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000); }
    function log(kind, n) {
      var D = store.get('xDaily', {}) || {}, d = dayNo(), e = D[d] || (D[d] = { c: 0, q: 0 });
      e[kind === 'q' ? 'q' : 'c'] = (e[kind === 'q' ? 'q' : 'c'] || 0) + (n || 1);
      var ks = Object.keys(D).map(Number).sort(function (a, b) { return a - b; });
      while (ks.length > 400) delete D[ks.shift()];
      store.set('xDaily', D);
    }
    function exams(pre, add, src) {
      (rawJSON(pre + 'examHistory') || []).forEach(function (ex) {
        if (!ex || !ex.at) return;
        var n = (ex.items || []).filter(function (x) { return x && x.a != null; }).length;
        if (n) add(dayNo(ex.at), src, n);
      });
    }
    function days() {
      var out = {};
      function add(d, src, n) { n = +n || 0; if (n <= 0) return; var e = out[d] || (out[d] = {}); e[src] = (e[src] || 0) + n; }
      var X = store.get('xDaily', {}) || {};
      Object.keys(X).forEach(function (d) { var e = X[d] || {}, bk = e.bk || {}; add(d, 'ps', (e.c || 0) + (e.q || 0)); Object.keys(bk).forEach(function (b) { add(d, b, bk[b]); }); });
      exams('ks:v1:', add, 'kaplan'); exams('sp:v1:', add, 'stahl');
      var A = rawJSON('dsm:v1:activity') || {}; Object.keys(A).forEach(function (d) { add(d, 'dsm', A[d]); });
      var M = rawJSON('mt:v1:days') || {}; Object.keys(M).forEach(function (d) { var e = M[d] || {}; add(d, 'mi', (e.c || 0) + (e.q || 0)); });
      return out;
    }
    function sum(e) { var s = 0; if (e) Object.keys(e).forEach(function (k) { s += e[k]; }); return s; }
    function goal() { var g = store.get('xGoal', null); return typeof g === 'number' && g > 0 ? Math.round(g) : 20; }
    function stats() {
      var D = days(), t = dayNo(), g = goal(), T = sum(D[t]), n = 0, d = T >= g ? t : t - 1;
      while (sum(D[d]) >= g) { n++; d--; }
      var best = 0, run = 0, prev = null;
      Object.keys(D).map(Number).filter(function (k) { return sum(D[k]) >= g; }).sort(function (a, b) { return a - b; }).forEach(function (k) { run = prev !== null && k === prev + 1 ? run + 1 : 1; if (run > best) best = run; prev = k; });
      return { day: t, today: T, goal: g, set: store.get('xGoal', null) != null, parts: D[t] || {}, streak: n, best: best, met: T >= g, days: D };
    }
    return { log: log, stats: stats, sum: sum, dayNo: dayNo, goal: goal, setGoal: function (g) { store.set('xGoal', Math.max(1, Math.min(500, Math.round(g)))); }, GOALS: GOALS, SRC: SRC };
  })();
  window.PS_DAILY = DAILY;
  function goalStrip() {
    var S = DAILY.stats(), p = Math.min(100, Math.round(S.today / S.goal * 100));
    var sub = S.streak ? S.streak + '-day streak' + (S.met ? '' : ' · reach today’s goal to keep it') : S.best ? 'Best streak ' + S.best + ' day' + (S.best === 1 ? '' : 's') + ' · start a new one today' : 'Cards rated and questions answered, in every book';
    return '<a class="goal" href="#/goal" aria-label="Daily goal: ' + S.today + ' of ' + S.goal + ' today. ' + esc(sub) + '">' +
      '<span class="goal__n"><b>' + S.today + '</b><small>of ' + S.goal + '</small></span>' +
      '<span class="goal__body"><span class="goal__t">' + (S.met ? 'Daily goal reached' : 'Today’s goal') + '</span><span class="goal__bar" aria-hidden="true"><span style="width:' + p + '%"></span></span><span class="goal__m">' + esc(sub) + '</span></span>' +
      icon('chevron', 'goal__go') + '</a>';
  }
  /* Exam-prep tiles. */
  var PREP = [
    { t: 'Daily review', m: function (c) { return c.due ? c.due + ' card' + (c.due === 1 ? '' : 's') + ' due across your books' : 'Due cards from all five books'; }, href: '#/review', ico: 'calendar' },
    { t: 'Board exam', m: function (c) { return c.exam ? 'Exam in progress · tap to resume' : 'Timed, mixed from Kaplan, Stahl, DSM-5-TR, MI and Shea'; }, href: function (c) { return c.exam ? '#/exam/go' : '#/exam'; }, ico: 'list' },
    { t: 'Mistakes', m: function (c) { return c.mk ? c.mk + ' question' + (c.mk === 1 ? '' : 's') + ' to redo' : 'Questions you miss in any book'; }, href: '#/mistakes', ico: 'info' },
    { t: 'Weak topics', m: 'Your weakest chapters and topics, and a drill of your 3 weakest', href: '#/weak', ico: 'star' },
    { t: 'Mistake notebook', m: function () {
        var N = store.get('xNotes', {}) || {}, ks = Object.keys(N), none = ks.filter(function (k) { return N[k] && !N[k].r; }).length;
        return ks.length ? ks.length + ' miss' + (ks.length === 1 ? '' : 'es') + (none ? ' · ' + none + ' without a reason yet' : ' · see which reason costs you most') : 'Why you missed each question, and which reason costs you most';
      }, href: '#/notebook', ico: 'book' },
    { t: 'Board readiness map', m: function () { return (window.PS_TOPICS || []).length + ' topics × 5 books: how much you have met and how often you get it right'; }, href: '#/readiness', ico: 'list' },
    { t: 'Quiz Bee prep', m: 'Kaplan · June countdown, rounds, team play', href: 'kaplan/#/bee', ico: 'star' },
    { t: 'Drugs: Kaplan + Stahl', m: 'Merged drug pages, compare, drills, deck, monitoring sheet', href: '#/drugs', ico: 'list' },
    { t: 'Monthly quiz builder', m: function () { var n = (store.get('xQuizzes', []) || []).length; return n ? n + ' saved quiz' + (n === 1 ? '' : 'zes') + ' · share by link, QR or print' : 'Kaplan, Stahl and DSM-5-TR · share by link, QR or print'; }, href: '#/quiz', ico: 'list' },
    { t: 'Topic mode', m: function () { return (window.PS_TOPICS || []).length + ' topics, each across all five books: overview, quiz, cards, teach it back'; }, href: '#/topic', ico: 'book' },
    { t: 'Board countdown and plan', m: function () {
        var b = store.get('board', null), p = b && b.date && String(b.date).split('-');
        if (!p || p.length !== 3) return 'Philippine boards · set your exam date for a week-by-week plan';
        var d0 = new Date(); d0.setHours(0, 0, 0, 0); var n = Math.round((new Date(+p[0], +p[1] - 1, +p[2]) - d0) / 864e5);
        return n >= 0 ? n + ' day' + (n === 1 ? '' : 's') + ' to the boards · your week-by-week plan' : 'Exam date passed · set the next one';
      }, href: '#/board', ico: 'calendar' }
  ];

  VIEWS.home = function () {
    var latest = CHANGELOG[0], unseen = unseenNews().length;
    var resume = window.RESUME();
    var off = store.get('offline', {}), xc = xCounts();
    return '<div class="wrap home2">' +
      '<div class="home2__head"><p class="home2__eyebrow">Board, monthly quiz and Quiz Bee prep</p><h1 class="home2__h">Kaplan, Stahl, DSM-5-TR, Shea and MI: every review tool in one place</h1></div>' +
      '<button type="button" class="home2__search" data-open-search><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15.5 15.5L20 20" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span>' + esc(t('search.placeholder')) + '</span></button>' +
      (resume ? '<a class="resume" href="' + esc(resume.href) + '"><span class="resume__ico" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="currentColor"/></svg></span><span class="resume__body"><span class="resume__k">' + esc(t('home.resume')) + '</span><span class="resume__t">' + esc(resume.title) + '</span><span class="resume__m">' + esc(resume.meta) + '</span></span>' + icon('chevron', 'resume__go') + '</a>' : '') +
      goalStrip() +
      '<h2 class="home2__sec">Books</h2><div class="bks">' + BOOKS.map(function (b) {
        var ready = b.status === 'ready';
        return '<a class="bk' + (ready ? '' : ' bk--soon') + '" href="' + esc(ready ? b.href : '#/books/' + b.id) + '">' + dot(b) +
          '<span class="bk__body"><span class="bk__t">' + esc(b.name) + '</span><span class="bk__s">' + esc(b.source) + '</span><span class="bk__m">' + esc(b.stat) + (off[b.id] ? ' · offline' : '') + '</span></span>' +
          (ready ? icon('chevron', 'bk__go') : '<span class="bk__soon">Pass ' + b.pass + '</span>') + '</a>';
      }).join('') + '</div>' +
      '<h2 class="home2__sec">Exam prep</h2><div class="hubs">' + PREP.map(function (p) {
        var m = typeof p.m === 'function' ? p.m(xc) : p.m, h = typeof p.href === 'function' ? p.href(xc) : p.href;
        return p.soon
          ? '<div class="hub hub--soon">' + icon('clock', 'hub__ico') + '<span class="hub__t">' + esc(p.t) + '</span><span class="hub__m">' + esc(m) + '</span></div>'
          : '<a class="hub" href="' + esc(h) + '">' + icon(p.ico, 'hub__ico') + '<span class="hub__t">' + esc(p.t) + '</span><span class="hub__m">' + esc(m) + '</span></a>';
      }).join('') + '</div>' +
      '<p class="home2__links"><a href="#/books">All books and what’s inside</a> · <a href="#/books/offline">Download for offline</a></p>' +
      (latest ? '<a class="home2__news" href="#/whats-new">' + (unseen ? '<span class="home2__dot" aria-hidden="true"></span>' : '') + '<span>' + esc(tf('home.newIn', { version: latest.version, title: latest.title })) + '</span><span class="home2__see">' + esc(t('home.see')) + '</span></a>' : '') +
    '</div>';
  };

  /* Drugs: Kaplan + Stahl. The data (about 0.8 MB) and the view code load only when #/drugs opens. */
  TITLES.drugs = 'Drugs';
  var drugsLoad = null;
  function loadDrugs() {
    if (drugsLoad) return drugsLoad;
    function js(src) { return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = function () { no(new Error(src)); }; document.head.appendChild(s); }); }
    var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'drugs/drugs.css?v=' + META.version; document.head.appendChild(l);
    drugsLoad = js('drugs/data.js?v=' + META.version).then(function () { return js('drugs/view.js?v=' + META.version); });
    drugsLoad.catch(function () { drugsLoad = null; });
    return drugsLoad;
  }
  VIEWS.drugs = function () {
    var a = [].slice.call(arguments);
    if (window.PSDrugs) return window.PSDrugs.html(a);
    loadDrugs().then(function () { if (parts()[0] === 'drugs') route({ keepScroll: true }); }, function () {
      if (parts()[0] !== 'drugs') return;
      main.innerHTML = '<div class="wrap page">' + crumb('#/', t('nav.home')) + '<header class="page__head"><h1>Drugs</h1><p>The Drugs section could not load. You may be offline: connect once, or download it for offline use on the <a href="#/books/drugs">Books page</a>.</p></header></div>';
    });
    return '<div class="wrap page"><header class="page__head"><h1>Drugs: Kaplan + Stahl</h1><p>Loading…</p></header></div>';
  };
  AFTER.drugs = function () { if (window.PSDrugs) window.PSDrugs.after([].slice.call(arguments), function () { route({ keepScroll: true }); }); };

  /* Cross-book Daily review, Board exam, Mistakes, Weak topics (review/view.js). The index (no study text) and the
     view code load on first use; the module then reads each book's own data files and progress keys. */
  var xLoad = null;
  function loadX() {
    if (xLoad) return xLoad;
    function js(src) { return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = function () { no(new Error(src)); }; document.head.appendChild(s); }); }
    var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'review/review.css?v=' + META.version; document.head.appendChild(l);
    xLoad = js('review/index.js?v=' + META.version).then(function () { return js('review/view.js?v=' + META.version); });
    xLoad.catch(function () { xLoad = null; });
    return xLoad;
  }
  ['review', 'exam', 'mistakes', 'weak', 'quiz', 'topic', 'board', 'goal', 'notebook', 'readiness'].forEach(function (key) {
    TITLES[key] = { review: 'Daily review', exam: 'Board exam', mistakes: 'Mistakes', weak: 'Weak topics', quiz: 'Monthly quiz builder', topic: 'Topic mode', board: 'Board countdown and plan', goal: 'Streak and daily goal', notebook: 'Mistake notebook', readiness: 'Board readiness map' }[key];
    VIEWS[key] = function () {
      var a = [].slice.call(arguments);
      if (window.PSX_VIEW) return window.PSX_VIEW.html(key, a);
      loadX().then(function () { if (parts()[0] === key) route({ keepScroll: true }); }, function () {
        if (parts()[0] === key) main.innerHTML = '<div class="wrap page">' + crumb('#/', t('nav.home')) + '<header class="page__head"><h1>' + esc(TITLES[key]) + '</h1><p>This page could not load. You may be offline: connect once and it will work offline after that.</p></header></div>';
      });
      return '<div class="wrap page"><header class="page__head"><h1>' + esc(TITLES[key]) + '</h1><p>Loading…</p></header></div>';
    };
    AFTER[key] = function () { if (window.PSX_VIEW) window.PSX_VIEW.after(key, [].slice.call(arguments), function () { route({ keepScroll: true }); }); };
  });

  /* Books page: what each book contains, open it, and keep it offline. #/books/<id> scrolls to one book. */
  TITLES.books = 'Books';
  VIEWS.books = function () {
    var off = store.get('offline', {});
    return '<div class="wrap page">' + crumb('#/', t('nav.home')) +
      '<header class="page__head"><h1>Books</h1><p>Each book opens in its own section and loads only when you open it, so PsychStudy stays light on your phone. Download a book to use it with no connection. The study guides stay in the original apps; everything else is here.</p></header>' +
      allPanel() +
      BOOKS.concat(EXTRAS).map(function (b) {
        var ready = b.status === 'ready', o = off[b.id];
        return '<section class="card bkd" id="bk-' + b.id + '">' +
          '<div class="bkd__head">' + dot(b) + '<div><h2>' + esc(b.name) + '</h2><p>' + esc(b.source) + '</p></div>' +
            (ready ? '<a class="btn btn--solid" href="' + esc(b.open || b.href) + '">Open</a>' : '<span class="bk__soon">Coming in pass ' + b.pass + '</span>') + '</div>' +
          (b.counts ? '<dl class="bkd__counts">' + b.counts.map(function (c) { return '<div><dt>' + esc(c[0]) + '</dt><dd>' + esc(c[1]) + '</dd></div>'; }).join('') + '</dl>' : '') +
          '<p class="bkd__k">' + (ready ? 'Open a tool' : 'What will be here') + '</p><p class="bkd__tools">' + b.tools.map(function (x) {
            return ready && x[1] ? '<a class="chip" href="' + esc(b.href + x[1]) + '">' + esc(x[0]) + '</a>' : '<span class="chip chip--plain">' + esc(x[0]) + '</span>';
          }).join('') + '</p>' +
          (ready ? '<div class="bkd__off" data-off="' + b.id + '">' + offRow(b, o) + '</div>' : '') +
        '</section>';
      }).join('') +
      '<p class="note">Progress in each book is saved in this browser, under the same keys as the original app, so what you did in Kaplan Study shows up here too. Use Back up your data in the footer to keep a copy.</p>' +
    '</div>';
  };
  function offRow(b, o, msg) {
    if (msg) return '<p class="bkd__st">' + msg + '</p>';
    if (!('caches' in window)) return '<p class="bkd__st">This browser cannot keep books offline.</p>';
    return o
      ? '<p class="bkd__st">' + icon('clock', 'bkd__ico') + 'Downloaded for offline use · ' + esc(fmtMB(o.bytes)) + ' · ' + esc(fmtDate(o.date)) + '</p><p class="bkd__btns"><button type="button" class="btn btn--small" data-off-get="' + b.id + '">Update</button><button type="button" class="link-btn" data-off-del="' + b.id + '">Remove offline copy</button></p>'
      : '<p class="bkd__st">Not downloaded. Opens online only.</p><p class="bkd__btns"><button type="button" class="btn btn--small" data-off-get="' + b.id + '">Download for offline</button></p>';
  }
  AFTER.books = function (arg) {
    if (arg) { var el = arg === 'offline' ? document.querySelector('.bkd__off') : document.getElementById('bk-' + arg); if (el) setTimeout(function () { el.scrollIntoView({ block: 'center' }); }, 40); }
    if (!AFTER.books.wired) { main.addEventListener('click', onOffClick); AFTER.books.wired = true; }
    checkOfflineVersions();
    if (ALL.run) { var bx = allBox(); if (bx) allProgress(ALL.queue[ALL.i], 0); }
    else if (allBox() && navigator.onLine) fetchLists().then(function () { var bx = allBox(); if (bx && !ALL.run) bx.innerHTML = allRow(); });
  };
  var busy = {};
  function onOffClick(e) {
    var g = e.target.closest && e.target.closest('[data-off-get]'), d = e.target.closest && e.target.closest('[data-off-del]'), a = e.target.closest && e.target.closest('[data-off-all-go]');
    if (a) downloadAll();
    if (g) downloadBook(g.getAttribute('data-off-get'));
    if (d) removeBook(d.getAttribute('data-off-del'));
  }
  function offBox(id) { return document.querySelector('[data-off="' + id + '"]'); }
  function downloadBook(id, quiet) {
    var b = bookById(id); if (!b || busy[id]) return Promise.resolve(false);
    if (!navigator.onLine) { toastMsg('You are offline. Connect to download.'); return Promise.resolve(false); }
    busy[id] = true;
    var box = offBox(id), base = new URL(b.base || b.href, location.href);
    if (box) box.innerHTML = '<p class="bkd__st">Getting the file list…</p><div class="meter__bar"><span style="width:0%"></span></div>';
    return fetch(new URL('offline-files.json', base).href, { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (list) {
      return caches.open('psychstudy-book-' + id).then(function (cache) {
        var files = list.files.slice(), done = 0, failed = 0, total = files.length;
        function next() {
          var f = files.shift(); if (!f) return Promise.resolve();
          var u = new URL(f, base).href;
          return fetch(u, { cache: 'reload' }).then(function (res) { if (!res.ok) throw new Error(res.status); return cache.put(u, res); })
            .catch(function () { failed++; })
            .then(function () {
              done++;
              var bx = offBox(id); if (bx) bx.innerHTML = '<p class="bkd__st">Downloading ' + esc(b.short) + ': ' + done + ' of ' + total + ' files</p><div class="meter__bar"><span style="width:' + Math.round(done / total * 100) + '%"></span></div>';
              if (ALL.run) allProgress(id, done / total);
              return next();
            });
        }
        return Promise.all([next(), next(), next(), next(), next(), next()]).then(function () {
          if (failed) throw new Error(failed + ' files failed');
          var off = store.get('offline', {}); off[id] = { version: list.version, bytes: list.bytes, date: new Date().toISOString().slice(0, 10) }; store.set('offline', off);
        });
      });
    }).then(function () {
      busy[id] = false; var bx = offBox(id); if (bx) bx.innerHTML = offRow(b, store.get('offline', {})[id]);
      if (!quiet) toastMsg(b.short + ' is ready to use offline.');
      return true;
    }).catch(function (err) {
      busy[id] = false; var bx = offBox(id); if (bx) bx.innerHTML = offRow(b, store.get('offline', {})[id], 'The download stopped (' + esc(String(err.message || err)) + '). Check your connection and try again. <button type="button" class="link-btn" data-off-get="' + id + '">Try again</button>');
      return false;
    });
  }

  /* "Download all" (pass 6a): every ready book plus Drugs, one after another, skipping copies that are already up to date.
     Uses downloadBook() for each, so each book's own row shows its progress too. Asks the browser to keep the storage. */
  var ALL = { run: false, lists: null, queue: [], i: 0 };
  function allIds() { return BOOKS.concat(EXTRAS).filter(function (b) { return b.status === 'ready'; }).map(function (b) { return b.id; }); }
  function allPanel() {
    if (!('caches' in window)) return '';
    return '<section class="card bkd bkd--all" id="bk-all"><div class="bkd__head">' + icon('clock', 'bkd__allico') + '<div><h2>Download all five books</h2><p>Kaplan, Stahl, DSM-5-TR, Shea, MI and the Drugs section in one tap, for use on duty with no signal. Already downloaded books are skipped unless they have an update.</p></div></div>' +
      '<div data-off-all>' + allRow() + '</div></section>';
  }
  function allRow(msg) {
    var off = store.get('offline', {}), ids = allIds(), L = ALL.lists, have = 0, need = 0, bytes = 0;
    ids.forEach(function (id) {
      var o = off[id], l = L && L[id];
      if (o && (!l || l.version === o.version)) have++; else { need++; if (l) bytes += l.bytes; }
    });
    if (msg) return '<p class="bkd__st">' + msg + '</p>';
    var st = have === ids.length ? 'All ' + ids.length + ' are downloaded and up to date.' : have + ' of ' + ids.length + ' downloaded' + (L ? ' · about ' + esc(fmtMB(bytes)) + ' still to download' : '');
    return '<p class="bkd__st">' + st + '</p>' + (have < ids.length ? '<p class="bkd__btns"><button type="button" class="btn btn--small btn--solid" data-off-all-go>' + (have ? 'Download the other ' + need : 'Download all') + '</button></p>' : '');
  }
  function allBox() { return document.querySelector('[data-off-all]'); }
  function allProgress(id, frac) {
    var bx = allBox(), b = bookById(id); if (!bx || !b) return;
    var n = ALL.queue.length, f = (ALL.i + frac) / n;
    bx.innerHTML = '<p class="bkd__st">Book ' + (ALL.i + 1) + ' of ' + n + ': ' + esc(b.short) + ' · ' + Math.round(frac * 100) + '%</p><div class="meter__bar"><span style="width:' + Math.round(f * 100) + '%"></span></div>';
  }
  function fetchLists() {
    return Promise.all(allIds().map(function (id) {
      var b = bookById(id);
      return fetch(new URL('offline-files.json', new URL(b.base || b.href, location.href)).href, { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (l) { return [id, l]; }, function () { return [id, null]; });
    })).then(function (rows) { var L = {}; rows.forEach(function (r) { if (r[1]) L[r[0]] = r[1]; }); ALL.lists = L; return L; });
  }
  function downloadAll() {
    if (ALL.run) return;
    if (!navigator.onLine) { toastMsg('You are offline. Connect to download.'); return; }
    ALL.run = true;
    var bx = allBox(); if (bx) bx.innerHTML = '<p class="bkd__st">Checking which books need downloading…</p>';
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}
    fetchLists().then(function (L) {
      var off = store.get('offline', {});
      ALL.queue = allIds().filter(function (id) { return !off[id] || !L[id] || L[id].version !== off[id].version; });
      ALL.i = 0;
      var failed = [];
      function step() {
        if (ALL.i >= ALL.queue.length) return Promise.resolve();
        var id = ALL.queue[ALL.i];
        allProgress(id, 0);
        return downloadBook(id, true).then(function (ok) { if (!ok) failed.push(bookById(id).short); ALL.i++; return step(); });
      }
      return step().then(function () {
        ALL.run = false;
        var b2 = allBox(); if (b2) b2.innerHTML = failed.length ? allRow() .replace('<p class="bkd__st">', '<p class="bkd__st">Could not finish ' + esc(failed.join(', ')) + '. Check your connection and try again. ') : allRow();
        toastMsg(failed.length ? 'Some books did not download.' : 'All books are ready to use offline.');
      });
    }).catch(function () { ALL.run = false; var b2 = allBox(); if (b2) b2.innerHTML = allRow('The download could not start. Check your connection and try again.') + '<p class="bkd__btns"><button type="button" class="btn btn--small" data-off-all-go>Try again</button></p>'; });
  }
  function removeBook(id) {
    var b = bookById(id);
    caches.delete('psychstudy-book-' + id).then(function () {
      var off = store.get('offline', {}); delete off[id]; store.set('offline', off);
      var bx = offBox(id); if (bx) bx.innerHTML = offRow(b, null);
      var ab = allBox(); if (ab && !ALL.run) ab.innerHTML = allRow();
      toastMsg('Offline copy of ' + b.short + ' removed. Your progress is kept.');
    });
  }
  /* A downloaded book whose files changed since: say so, so the offline copy can be refreshed. */
  function checkOfflineVersions() {
    var off = store.get('offline', {});
    Object.keys(off).forEach(function (id) {
      var b = bookById(id); if (!b || !navigator.onLine) return;
      fetch(new URL('offline-files.json', new URL(b.base || b.href, location.href)).href, { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (list) {
        if (list.version !== off[id].version) { var st = document.querySelector('[data-off="' + id + '"] .bkd__st'); if (st) st.innerHTML += ' · <b>Update available</b>'; }
      }).catch(function () {});
    });
  }
  function toastMsg(m) {
    var el = document.getElementById('ps-toast');
    if (!el) { el = document.createElement('div'); el.id = 'ps-toast'; el.className = 'ps-toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    el.textContent = m; el.classList.add('is-on');
    clearTimeout(toastMsg.t); toastMsg.t = setTimeout(function () { el.classList.remove('is-on'); }, 3200);
  }

  /* ===== Study-app features (flashcards, quiz, spaced repetition) are intentionally NOT included.
     Copy them from the Stahl / DSMVapp repos or /tmp/isaymotion-extract/js-patterns.md section 8 when needed. ===== */

  /* ===== Router ===== */
  function parts() {
    var h = location.hash.replace(/^#\/?/, '');
    return h.split('/').filter(Boolean).map(function (p) { try { return decodeURIComponent(p); } catch (e) { return p; } });
  }
  function titleFor(key) {
    if (has(TITLES, key)) return TITLES[key];
    if (has(SHELL_TITLES, key)) return t(SHELL_TITLES[key]);
    for (var i = 0; i < NAV.length; i++) if (NAV[i].href === '#/' + key) return navLabel(NAV[i]);
    return key;
  }
  function setView(key, html, title) {
    main.innerHTML = html;
    document.title = title ? title + ' — ' + APP_NAME : APP_NAME;
    buildNav();
    updateNavBadges();
  }
  function route(opts) {
    opts = opts || {};
    closeSuggest(); closeDrawer();
    var p = parts(), key = p.length ? p[0] : 'home', restoreY = null;
    if (!opts.keepScroll) {
      scrollMemo[scrollKey] = window.scrollY;                 // the page we are leaving
      scrollKey = location.hash || '#/';
      restoreY = fromHistory && scrollMemo.hasOwnProperty(scrollKey) ? scrollMemo[scrollKey] : null;
      fromHistory = false;
    }
    var html, title, args = p.slice(1);
    if (key !== 'missing' && Object.prototype.hasOwnProperty.call(VIEWS, key) && typeof VIEWS[key] === 'function') {
      html = VIEWS[key].apply(null, args); title = titleFor(key);
    } else {
      key = 'missing'; html = missingView(); title = t('notfound.title');
    }
    setView(key, html, title);
    if (AFTER[key]) AFTER[key].apply(null, args);
    if (opts.focus) main.focus({ preventScroll: true });
    if (opts.keepScroll) return;
    if (restoreY !== null) { window.requestAnimationFrame(function () { window.scrollTo(0, restoreY); }); return; }
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', function () { syncHist(); route({ focus: true }); });
  main.addEventListener('change', function (e) {   // About > Settings
    var n = e.target && e.target.name, v = e.target && e.target.value;
    if (n === 'lang') { setLang(v); var again = main.querySelector('input[name="lang"]:checked'); if (again) again.focus(); }
    else if (n === 'theme') setTheme(v);
    else if (n === 'skin' && window.Skins) Skins.set(v);
    else if (n === 'aboutTextSize') { store.set('textSize', v); applyTextSize(v); }
  });
  main.addEventListener('click', function (e) {
    var f = e.target.closest ? e.target.closest('.search-page .filter[data-kind]') : null;
    if (f) { searchKind = f.getAttribute('data-kind'); route({ keepScroll: true }); }
  });

  /* ===== Mobile tab bar: hides on scroll down, shows on scroll up ===== */
  (function initTabbar() {
    var lastY = window.scrollY, hold = 0, ticking = false;
    // Guard both: classList.add/remove rewrite the attribute even when nothing changes,
    // which would re-fire the MutationObserver below forever.
    function show() { if (document.body.classList.contains('tabbar-hidden')) document.body.classList.remove('tabbar-hidden'); }
    function hide() { if (!document.body.classList.contains('tabbar-hidden')) document.body.classList.add('tabbar-hidden'); }
    function update() {
      ticking = false;
      var y = window.scrollY, dy = y - lastY, max = document.documentElement.scrollHeight - window.innerHeight;
      var a = document.activeElement;
      var typing = !!(a && a.matches && a.matches('input, textarea, select'));
      if (Date.now() < hold || document.body.classList.contains('drawer-open') || typing || y < 80 || y > max - 80) { show(); lastY = y; }
      else if (dy > 10) { hide(); lastY = y; }
      else if (dy < -6) { show(); lastY = y; }
    }
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; window.requestAnimationFrame(update); } }, { passive: true });
    window.addEventListener('hashchange', function () { hold = Date.now() + 700; show(); });
    document.addEventListener('focusin', function (e) { if (e.target.matches && e.target.matches('input, textarea, select')) show(); });
    new MutationObserver(function () { if (document.body.classList.contains('drawer-open')) show(); }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  })();

  /* ===== Backup: export / import / undo (everything stored under PREFIX) ===== */
  var BK_APP = 'psychstudy', BK_UNDO = BK_APP + ':undo-import';
  function bkCollect() {
    var data = {};
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && k.indexOf(PREFIX) === 0) data[k.slice(PREFIX.length)] = localStorage.getItem(k);
      }
    } catch (e) {}
    return data;
  }
  function bkReplace(data) {
    var keys = [];
    for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf(PREFIX) === 0) keys.push(k); }
    keys.forEach(function (k) { localStorage.removeItem(k); });
    Object.keys(data).forEach(function (k) { localStorage.setItem(PREFIX + k, data[k]); });
  }
  function bkSummary(data) {
    var n = Object.keys(data || {}).filter(function (k) { return k !== 'lastBackup'; }).length;
    return n ? tf(n === 1 ? 'backup.item1' : 'backup.itemN', { n: n }) : t('backup.nothing');
  }
  function bkDate(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleDateString(locale(), { year: 'numeric', month: 'short', day: 'numeric' }) + ', ' + d.toLocaleTimeString(locale(), { hour: 'numeric', minute: '2-digit' });
  }
  function bkStatus(msg, isErr) {
    var el = document.getElementById('bk-status');
    if (!el) return;
    el.textContent = msg || '';
    el.classList.toggle('is-error', !!isErr);
  }
  function bkPaint() {
    var meta = document.getElementById('bk-meta'), un = document.getElementById('bk-undo');
    var last = store.get('lastBackup', null);
    if (meta) meta.textContent = tf('backup.onDevice', { summary: bkSummary(bkCollect()) }) + ' ' + (last && bkDate(last) ? tf('backup.lastExported', { date: bkDate(last) }) : t('backup.notExported'));
    var has = false;
    try { has = !!localStorage.getItem(BK_UNDO); } catch (e) {}
    if (un) un.hidden = !has;
  }
  function bkExport() {
    var now = new Date();
    store.set('lastBackup', now.toISOString());
    var data = bkCollect();
    var payload = { app: BK_APP, format: 1, exported: now.toISOString(), attribution: ATTRIBUTION, summary: bkSummary(data), data: data };
    var name = BK_APP + '-backup-' + now.getFullYear() + '-' + pad2(now.getMonth() + 1) + '-' + pad2(now.getDate()) + '.json';
    var json = JSON.stringify(payload, null, 1);
    var standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone;
    var file = null;
    try { file = new File([json], name, { type: 'application/json' }); } catch (e) {}
    if (standalone && file && navigator.canShare && navigator.canShare({ files: [file] })) {
      // Installed apps on phones cannot always download files; the share sheet can save to Files or send it on.
      navigator.share({ files: [file], title: tf('backup.shareTitle', { app: APP_NAME }) }).then(function () {
        bkStatus(t('backup.shared')); bkPaint();
      }).catch(function () { bkStatus(t('backup.exportCancelled')); });
      return;
    }
    var url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    var a = document.createElement('a');
    a.href = url; a.download = name; a.rel = 'noopener';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    bkStatus(tf('backup.saved', { name: name }));
    bkPaint();
  }
  function bkImport(file) {
    if (!file) return;
    var reader = new FileReader();
    var bad = tf('backup.notBackup', { app: APP_NAME });
    reader.onerror = function () { bkStatus(t('backup.unreadable'), true); };
    reader.onload = function () {
      var p;
      try { p = JSON.parse(reader.result); } catch (e) { bkStatus(bad, true); return; }
      var ok = p && p.app === BK_APP && p.data && typeof p.data === 'object' &&
        Object.keys(p.data).every(function (k) { return typeof p.data[k] === 'string' && k.length < 80; });
      if (ok) Object.keys(p.data).forEach(function (k) { try { JSON.parse(p.data[k]); } catch (e) { ok = false; } });
      if (!ok) { bkStatus(bad, true); return; }
      var msg = tf('backup.confirmImport', { date: bkDate(p.exported) || t('backup.unknownDate'), backup: bkSummary(p.data), device: bkSummary(bkCollect()) });
      if (!window.confirm(msg)) { bkStatus(t('backup.importCancelled')); return; }
      try {
        localStorage.setItem(BK_UNDO, JSON.stringify({ saved: new Date().toISOString(), data: bkCollect() }));
        bkReplace(p.data);
      } catch (e) { bkStatus(t('backup.importFailed'), true); return; }
      bkStatus(t('backup.imported'));
      setTimeout(function () { location.reload(); }, 700);
    };
    reader.readAsText(file);
  }
  function bkUndo() {
    var snap; try { snap = JSON.parse(localStorage.getItem(BK_UNDO)); } catch (e) {}
    if (!snap || !snap.data) { bkPaint(); return; }
    if (!window.confirm(tf('backup.confirmUndo', { summary: bkSummary(snap.data) }))) return;
    try { bkReplace(snap.data); localStorage.removeItem(BK_UNDO); } catch (e) { bkStatus(t('backup.undoFailed'), true); return; }
    bkStatus(t('backup.restored'));
    setTimeout(function () { location.reload(); }, 700);
  }
  (function initBackup() {
    var ex = document.getElementById('bk-export'), fi = document.getElementById('bk-file'), un = document.getElementById('bk-undo');
    if (!ex || !fi) return;
    ex.addEventListener('click', bkExport);
    fi.addEventListener('change', function () { bkImport(fi.files && fi.files[0]); fi.value = ''; });
    if (un) un.addEventListener('click', bkUndo);
    bkPaint();
  })();

  /* ===== Language switching: static markup (data-i18n / data-i18n-attr in index.html), then re-render ===== */
  function applyStatic() {
    document.documentElement.setAttribute('lang', lang);
    var els = document.querySelectorAll('[data-i18n]'), i, v;
    for (i = 0; i < els.length; i++) { v = t(els[i].getAttribute('data-i18n')); if (v !== els[i].getAttribute('data-i18n')) els[i].textContent = v; }
    els = document.querySelectorAll('[data-i18n-attr]');
    for (i = 0; i < els.length; i++) {
      var pairs = els[i].getAttribute('data-i18n-attr').split(';');
      for (var j = 0; j < pairs.length; j++) {
        var at = pairs[j].indexOf(':'), key = pairs[j].slice(at + 1);
        if (at > 0 && t(key) !== key) els[i].setAttribute(pairs[j].slice(0, at), t(key));
      }
    }
    var brand = document.querySelector('.brand');
    if (brand) brand.setAttribute('aria-label', tf('brand.home', { name: APP_NAME }));
    var panel = document.getElementById('textSizePanel');
    if (panel) panel.setAttribute('aria-label', t('textsize.title'));
    labelCollapse();
    applyTheme(getTheme());
  }
  function setLang(l) {
    lang = l === 'tl' ? 'tl' : 'en';
    store.set('lang', lang);
    applyStatic();
    bkPaint();
    var panel = document.getElementById('textSizePanel');
    if (panel && !panel.hidden) { panel.hidden = true; var tb = document.getElementById('textSizeBtn'); if (tb) tb.setAttribute('aria-expanded', 'false'); }
    route({ keepScroll: true });   // re-render the current view and the menu in the new language
  }

  /* ===== Start ===== */
  applyStatic();
  route();

  /* ===== Service worker (https or localhost only) ===== */
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
  }
})();
