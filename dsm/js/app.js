/* DSM-5-TR Study Companion — app logic (no build step, no dependencies).
   The shell (theme, text size, back/forward with Alt+arrows and scroll restoration, docked menu / drawer,
   tab bar, backup panel, language hook) follows the isaymotion starter; everything else is DSM-5-TR's own. */
(function () {
  'use strict';

  var SP = window.SP;
  var main = document.getElementById('main');
  var qInput = document.getElementById('q');
  var suggestBox = document.getElementById('suggest');

  /* ---------- storage ---------- */
  var PREFIX = 'dsm:v1:';
  var store = {
    get: function (k, d) {
      try { var v = localStorage.getItem(PREFIX + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; }
    },
    set: function (k, v) {
      try { localStorage.setItem(PREFIX + k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ }
    },
    del: function (k) { try { localStorage.removeItem(PREFIX + k); } catch (e) {} }
  };

  /* ---------- app identity (data/app-meta.js) ---------- */
  var META = window.APP_META || {};
  var CHANGELOG = window.APP_CHANGELOG || [];
  var APP_LINKS = window.APP_LINKS || [];

  /* ---------- language: 'en' (default) or 'tl'. Shell UI strings live in data/strings.js ---------- */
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

  /* ---------- modes ---------- */
  var MODES = [
    { key: 'high-yield', label: 'High yield', short: 'High yield', css: 'hy', blurb: 'The must-know facts, with a printable PDF summary.' },
    { key: 'guide', label: 'Cases & updates', short: 'Cases & updates', css: 'guide', blurb: 'The chapter’s clinical vignettes and post-publication updates.' },
    { key: 'criteria', label: 'Criteria cards', short: 'Criteria', css: 'mech', deck: true, blurb: 'Recall each criterion set: symptoms, counts, time rules and exclusions.' },
    { key: 'differential', label: 'Differential cards', short: 'Differential', css: 'drug', deck: true, blurb: 'What separates look-alike diagnoses.' },
    { key: 'clinical', label: 'Specifier and course cards', short: 'Specifiers & course', css: 'clin', deck: true, blurb: 'Specifiers, prevalence, development, course, risk and culture.' },
    { key: 'cases', label: 'Board questions', short: 'Board questions', css: 'case', deck: true, blurb: 'Clinical vignettes, single best answer, with explanations.' },
    { key: 'vignettes', label: 'Board vignettes', short: 'Vignettes', css: 'guide', deck: true, blurb: 'Longer board-style cases, some in two steps, with every answer choice explained.' },
    { key: 'mnemonics', label: 'Mnemonics', short: 'Mnemonics', css: 'gloss', deck: true, blurb: 'Spell out each mnemonic letter by letter, with where it differs from the DSM.' },
    { key: 'practice', label: 'Practice drills', short: 'Drills', css: 'clin', need: 'dxline', blurb: 'Write the full diagnosis with code and specifiers, count criteria, and spot the exam traps.' }
  ];
  var DECKS = MODES.filter(function (m) { return m.deck; });
  function modeBy(k) { for (var i = 0; i < MODES.length; i++) if (MODES[i].key === k) return MODES[i]; return null; }
  function modeHref(ch, m) { return m.deck ? '#/c/' + ch.id + '/cards/' + m.key : '#/c/' + ch.id + '/' + m.key; }
  function chapterModes(ch) { return MODES.filter(function (m) { return m.need ? (ch[m.need] || []).length : !m.deck || (ch[m.key] || []).length; }); }
  var BOOK = SP.BOOK || 'DSM-5-TR (2022)';
  var APP = META.name || 'PsychStudy DSM-5-TR';

  /* ---------- text helpers ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  /* Cross-references in content: [[dx:schizophrenia]], [[dx:delusional-disorder|delusional disorder]], [[ch:ch02|Chapter 2]], [[helper:psychosis]], [[gl:avolition]] */
  var XREF_RE = /\[\[(dx|ch|gl|page|helper|stahl):([^|\]]+)(?:\|([^\]]+))?\]\]/g;
  var STAHL = '../stahl/#/';   // the Stahl section of PsychStudy
  function stahlPath(x) { return String(x).replace(/^(c\/ch\d+)\/guide(\/.*)?$/, '$1/high-yield'); }   // PsychStudy's Stahl has no study guide
  var XREF_HREF = { dx: '#/dx/', ch: '#/c/', gl: '#/glossary/', page: '#/', helper: '#/helpers/', stahl: STAHL };
  function xrefLabel(type, id, label) {
    if (label) return label;
    var list = type === 'dx' ? SP.disorders : type === 'helper' ? SP.helpers : null;
    if (list) for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i].name || list[i].title;
    return id;
  }
  function fmt(s) {
    return esc(s)
      .replace(XREF_RE, function (m, type, id, label) { return '<a class="xref xref--' + type + '" href="' + XREF_HREF[type] + (type === 'stahl' ? stahlPath(id) : id) + (type === 'ch' ? '/high-yield' : '') + '"' + (type === 'stahl' ? ' target="_blank" rel="noopener" title="Opens the Stahl section of PsychStudy"' : '') + '>' + xrefLabel(type, id, label) + '</a>'; })
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|[^*])\*([^*\s][^*]*?)\*/g, '$1<em>$2</em>');
  }
  function plain(s) { return String(s == null ? '' : s).replace(XREF_RE, function (m, type, id, label) { return xrefLabel(type, id, label); }).replace(/\*\*/g, '').replace(/\*/g, ''); }
  function escRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

  function slug(s) { return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : (many || one + 's')); }
  function pct(a, b) { return b ? Math.round(a / b * 100) : 0; }
  function fmtDate(t) { try { return new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }); } catch (e) { return ''; } }
  function fmtClock(sec) { sec = Math.max(0, Math.round(sec)); var m = Math.floor(sec / 60), s = sec % 60; return m + ':' + (s < 10 ? '0' : '') + s; }
  function shuffle(a) { for (var j = a.length - 1; j > 0; j--) { var k = Math.floor(Math.random() * (j + 1)); var t = a[j]; a[j] = a[k]; a[k] = t; } return a; }
  function reduceMotion() { return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; }

  /* ---------- data loading ---------- */
  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src;
      s.async = false;   // download together, run in the listed order: time charts and look-alikes stay in chapter order
      s.onload = resolve;
      s.onerror = function () { reject(new Error('Could not load ' + src)); };
      document.head.appendChild(s);
    });
  }
  function loadAll() {
    var jobs = [];
    SP.manifest.forEach(function (ch) {
      if (!ch.ready) return;
      (ch.files || []).forEach(function (f) { jobs.push(loadScript('data/' + ch.id + '/' + f + '.js')); });
    });
    (SP.extraFiles || []).forEach(function (f) { jobs.push(loadScript(f)); });
    return Promise.all(jobs);
  }
  var CHAPTERS = {};
  function chapter(id) {
    if (CHAPTERS[id]) return CHAPTERS[id];
    var meta = null;
    SP.manifest.forEach(function (c) { if (c.id === id) meta = c; });
    if (!meta || !meta.ready) return null;
    var d = SP.chapters[id] || {};
    var ch = {};
    Object.keys(meta).forEach(function (k) { ch[k] = meta[k]; });
    Object.keys(d).forEach(function (k) { ch[k] = d[k]; });
    CHAPTERS[id] = ch;
    return ch;
  }
  function allChapters() { return SP.manifest.filter(function (m) { return m.ready; }).map(function (m) { return chapter(m.id); }); }
  function plannedChapters() { return SP.manifest.slice(); }
  function sectionDivider(m, prev) { return m.section === 3 && (!prev || prev.section !== 3); }
  function sectionCount(ch) { var n = 0; (ch.guide && ch.guide.parts || []).forEach(function (p) { p.sections.forEach(function (s) { n += s.blocks.length; }); }); return n; }
  function hyCount(ch) { var n = 0; (ch.highYield || []).forEach(function (t) { n += t.items.length; }); return n; }
  function cardCount(ch) { var n = 0; DECKS.forEach(function (d) { n += (ch[d.key] || []).length; }); return n; }

  /* Every card in the app, keyed "chapterId/deck/cardId". */
  var CARDS = {}, CARD_LIST = [];
  function indexCards() {
    CARDS = {}; CARD_LIST = [];
    allChapters().forEach(function (ch) {
      DECKS.forEach(function (d) {
        (ch[d.key] || []).forEach(function (c, i) {
          var key = ch.id + '/' + d.key + '/' + c.id;
          var rec = { key: key, ch: ch, deck: d, c: c, i: i };
          CARDS[key] = rec; CARD_LIST.push(rec);
        });
      });
    });
  }
  function deckKeys(ch, deckKey) { return (ch[deckKey] || []).map(function (c) { return ch.id + '/' + deckKey + '/' + c.id; }); }

  /* ---------- spaced repetition ----------
     Each reviewed card stores { i: interval in days, e: ease, r: successful reps, l: lapses, d: due day }.
     Cards with no record are new. Ratings: 1 Again, 2 Hard, 3 Good, 4 Easy (an SM-2 style schedule). */
  function today() { var d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000); }
  var SRS = store.get('srs', null);
  (function migrate() {
    if (SRS) return;
    SRS = {};
    var old = store.get('cards', {});
    Object.keys(old).forEach(function (k) {
      if (old[k] === 'known') SRS[k] = { i: 3, e: 2.5, r: 2, l: 0, d: today() + 3 };
      else if (old[k] === 'learning') SRS[k] = { i: 0, e: 2.3, r: 0, l: 1, d: today() };
    });
    store.set('srs', SRS);
  })();
  function saveSRS() { store.set('srs', SRS); }
  function srsNext(s, g) {
    s = s || { i: 0, e: 2.5, r: 0, l: 0 };
    var e = s.e, i, r = s.r, l = s.l || 0;
    if (g === 1) { e = Math.max(1.3, e - 0.2); i = 0; r = 0; l++; }
    else if (g === 2) { e = Math.max(1.3, e - 0.15); i = r === 0 ? 1 : Math.max(s.i + 1, Math.round(s.i * 1.2)); r++; }
    else if (g === 3) { i = r === 0 ? 2 : r === 1 ? 5 : Math.max(s.i + 1, Math.round(s.i * e)); r++; }
    else { e = e + 0.15; i = r === 0 ? 4 : Math.max(s.i + 2, Math.round(s.i * e * 1.3)); r++; }
    return { i: i, e: Math.round(e * 100) / 100, r: r, l: l, d: today() + i };
  }
  function ivLabel(i) { return i === 0 ? 'Today' : i === 1 ? '1 day' : i < 30 ? i + ' days' : i < 365 ? Math.round(i / 30) + ' mo' : (i / 365).toFixed(1) + ' yr'; }
  function cardStatus(key) {
    var s = SRS[key];
    if (!s) return 'new';
    return s.i >= 21 ? 'mastered' : 'learning';
  }
  function isDue(key) { var s = SRS[key]; return !!s && s.d <= today(); }
  var NEW_KEY = 'newToday';
  function newSeenToday() { var n = store.get(NEW_KEY, null); return n && n.day === today() ? n.n : 0; }
  function bumpNewSeen() { store.set(NEW_KEY, { day: today(), n: newSeenToday() + 1 }); }
  function rateCard(key, g) {
    var wasNew = !SRS[key];
    SRS[key] = srsNext(SRS[key], g);
    saveSRS();
    if (wasNew) bumpNewSeen();
    updateNavBadges();
  }
  function tallyKeys(keys) {
    var t = { total: keys.length, fresh: 0, learning: 0, mastered: 0, due: 0 };
    keys.forEach(function (k) {
      var st = cardStatus(k);
      if (st === 'new') t.fresh++; else if (st === 'mastered') t.mastered++; else t.learning++;
      if (isDue(k)) t.due++;
    });
    return t;
  }
  function reviewPrefs() { return store.get('reviewPrefs', { newPerDay: 20, scope: 'all' }); }
  function dueSummary(scope) {
    var due = 0, fresh = 0;
    CARD_LIST.forEach(function (r) {
      if (scope && scope !== 'all' && r.ch.id !== scope) return;
      if (isDue(r.key)) due++; else if (!SRS[r.key]) fresh++;
    });
    var quota = Math.max(0, reviewPrefs().newPerDay - newSeenToday());
    return { due: due, fresh: fresh, newToday: Math.min(quota, fresh) };
  }

  /* ---------- mistakes ---------- */
  var MISTAKES = store.get('mistakes', {});
  function saveMistakes() { store.set('mistakes', MISTAKES); updateNavBadges(); }
  function addMistake(key, src) {
    var m = MISTAKES[key] || { n: 0 };
    m.n++; m.t = Date.now(); m.src = src;
    MISTAKES[key] = m; saveMistakes();
  }
  function clearMistake(key) { if (MISTAKES[key]) { delete MISTAKES[key]; saveMistakes(); } }
  /* ---------- answer log and confidence ----------
     LOG[key] = { n: attempts, ok: correct, t: last time, c: last confidence (0 guess, 1 unsure, 2 sure),
     fc: times sure but wrong ("falsely confident"), lg: times guessed but right ("lucky guess") }.
     Feeds the progress dashboard and the weak-spot drill; never changes the review schedule by itself. */
  var LOG = store.get('log', {});
  function logAnswer(key, ok, conf) {
    var l = LOG[key] || { n: 0, ok: 0 };
    l.n++; if (ok) l.ok++; l.t = Date.now();
    if (conf === 0 || conf === 1 || conf === 2) {
      l.c = conf;
      if (conf === 2 && !ok) l.fc = (l.fc || 0) + 1;
      if (conf === 0 && ok) l.lg = (l.lg || 0) + 1;
      if (conf === 2 && ok && l.fc) l.fc = Math.max(0, l.fc - 1);
    } else delete l.c;
    LOG[key] = l; store.set('log', LOG);
    var d = store.get('activity', {}), day = today(); d[day] = (d[day] || 0) + 1;
    var ks = Object.keys(d).map(Number).sort(function (a, b) { return a - b; });
    while (ks.length > 120) delete d[ks.shift()];
    store.set('activity', d);
  }
  function confOn() { return store.get('confOn', true); }
  function mistakeKeys() { return Object.keys(MISTAKES).filter(function (k) { return CARDS[k]; }).sort(function (a, b) { return MISTAKES[b].t - MISTAKES[a].t; }); }

  /* ---------- router ---------- */
  var view = { key: null, focus: null, cleanup: null };
  /* Scroll positions per hash, restored only on back/forward (see the history section near the end). */
  var scrollMemo = {}, scrollKey = location.hash || '#/', fromHistory = false, scrollPending = false, pendingRestore = null;

  function parts() {
    var h = location.hash.replace(/^#\/?/, '');
    return h.split('/').filter(Boolean).map(function (p) { try { return decodeURIComponent(p); } catch (e) { return p; } });
  }

  function setView(key, html, focusFn, opts) {
    if (view.cleanup) { view.cleanup(); view.cleanup = null; }
    closeGloss();
    view.key = key;
    view.focus = focusFn || null;
    main.innerHTML = html;
    if (!(opts && opts.keepScroll)) {
      // Back/forward: put the page back where it was (once, for the first view this navigation renders).
      if (pendingRestore !== null) { var y = pendingRestore; pendingRestore = null; window.scrollTo(0, y); requestAnimationFrame(function () { window.scrollTo(0, y); }); }
      else window.scrollTo(0, 0);
    }
    var modes = main.querySelector('.modes'), act = modes && modes.querySelector('.is-active');
    if (act && modes.scrollWidth > modes.clientWidth) modes.scrollLeft = act.offsetLeft - (modes.clientWidth - act.offsetWidth) / 2;
    buildNav();
  }

  function route() {
    closeSuggest();
    closeDrawer();
    scrollMemo[scrollKey] = window.scrollY;                 // the page we are leaving
    scrollKey = location.hash || '#/';
    pendingRestore = fromHistory && has(scrollMemo, scrollKey) ? scrollMemo[scrollKey] : null;
    fromHistory = false;
    var p = parts();
    if (!p.length) return renderHome();
    if (SP.routes && SP.routes[p[0]]) return SP.routes[p[0]](p);
    switch (p[0]) {
      case 'backup':
        renderHome();
        setTimeout(function () { var el = document.getElementById('backup'); if (el) el.scrollIntoView({ block: 'center' }); }, 60);
        return;
      case 'search': var q = p.slice(1).join('/'); qInput.value = q; return renderSearch(q);
      case 'library': return renderLibrary();
      case 'chapters': return renderHome('chapters');
      case 'dx': return p[1] ? renderDisorder(p[1]) : renderDisorders();
      case 'compare': return renderCompare(p.slice(1).join('/'));
      case 'time': return renderTime();
      case 'codes': return renderCodes();
      case 'updates': return renderUpdates();
      case 'bookmarks': return renderBookmarks();
      case 'print-all': return renderPrintAll();
      case 'soon': if (chapter(p[1])) { location.replace('#/c/' + p[1] + '/high-yield'); return; } return renderSoon(p[1]);
      case 'review': return renderReview(p[1]);
      case 'mistakes': return renderMistakes();
      case 'exam':
        if (p[1] === 'run') return renderExamRun();
        if (p[1] === 'results') return renderExamResults(p[2]);
        if (p[1] === 'review') return renderExamReview(p[2], p[3] || 'missed', parseInt(p[4] || '0', 10));
        return renderExamSetup();
      case 'glossary': return renderGlossary(p[1]);
      case 'helpers': return p[1] ? renderHelper(p[1]) : renderHelpers();
      case 'teach': return p[1] === 'run' ? renderTeachRun() : renderTeachSetup();
      case 'whats-new': return renderNews();
      case 'about': return renderAbout();
      case 'c':
        var ch = chapter(p[1]);
        if (!ch) return planned(p[1]) ? renderSoon(p[1]) : renderMissing();
        var mode = p[2] || 'high-yield';
        if (mode === 'handout') return renderHandout(ch);
        if (SP.chapterRoutes && SP.chapterRoutes[mode]) return SP.chapterRoutes[mode](ch, p[3]);
        store.set('last', { hash: location.hash, ch: ch.id, mode: mode === 'cards' ? (p[3] || 'criteria') : mode });
        if (mode === 'guide') return renderGuide(ch, p[3]);
        if (mode === 'high-yield') return renderHY(ch, p[3]);
        if (mode === 'cards') return renderCards(ch, p[3] || 'criteria', p[4]);
    }
    renderMissing();
  }

  function planned(id) { var m = null; SP.manifest.forEach(function (c) { if (c.id === id) m = c; }); return m; }

  function renderMissing() {
    setView('missing', '<div class="wrap empty" style="margin-top:48px"><h2>That page is not in the app</h2><p>The link may point to something that has not been added yet.</p><a class="btn btn--solid" href="#/">Go home</a></div>');
    document.title = 'Not found — ' + APP;
  }

  function renderSoon(id) {
    var m = planned(id);
    if (!m) return renderMissing();
    var ready = allChapters();
    setView('soon:' + id, '<div class="wrap page"><div class="soon">' +
      '<p class="soon__kicker">Chapter ' + m.number + ' · DSM-5-TR pages ' + esc(m.pages) + '</p>' +
      '<h1>' + esc(m.title) + '</h1><p class="soon__sum">' + esc(m.summary) + '</p>' +
      '<p class="soon__note">This chapter is being written and will appear here with its high-yield summary, criteria, differential and course cards, board questions, glossary terms, disorder library entries and a diagnostic helper. Chapters are added one at a time.</p>' +
      '<div class="empty__actions" style="justify-content:flex-start">' + (ready.length ? '<a class="btn btn--solid" href="#/c/' + ready[ready.length - 1].id + '/high-yield">Open Chapter ' + ready[ready.length - 1].number + '</a>' : '') + '<a class="btn" href="#/whats-new">What’s new</a></div>' +
      '</div></div>');
    document.title = 'Chapter ' + m.number + ' (coming soon) — ' + APP;
  }

  /* ---------- site navigation ----------
     One menu for every screen size: a persistent sidebar on wide screens (collapsible) and a
     slide-in drawer on phones and tablets, opened from the menu button or the Chapters tab. */
  var LIBRARY = [
    { key: 'dx', tkey: 'nav.dx', href: '#/dx', label: 'Disorder library', blurb: 'Every diagnosis: code, criteria in brief, time rules, specifiers, course and differential.', css: 'mech' },
    { key: 'mnemonics', tkey: 'nav.mnemonics', href: '#/mnemonics', label: 'Mnemonics', blurb: 'Every mnemonic in the app, letter by letter, with where it differs from the DSM, and a spell-it-out drill.', css: 'gloss' },
    { key: 'complaints', tkey: 'nav.complaints', href: '#/complaints', label: 'Start from the complaint', blurb: 'Pick what the patient presents with and see every diagnosis to consider, across chapters, with first questions and must-not-miss causes.', css: 'guide' },
    { key: 'assess', tkey: 'nav.assess', href: '#/assess', label: 'Case tools', blurb: 'Assess a patient (substance use, schizophrenia, rating scales) and build a case presentation, ready to send to PsychInterview for slides.', css: 'clin' },
    { key: 'helpers', tkey: 'nav.helpers', href: '#/helpers', label: 'Diagnostic helpers', blurb: 'Step-by-step decision trees that tell look-alike diagnoses apart, with the reasoning shown.', css: 'case' },
    { key: 'compare', tkey: 'nav.compare', href: '#/compare', label: 'Compare disorders', blurb: 'Two or three diagnoses side by side.', css: 'drug' },
    { key: 'time', tkey: 'nav.time', href: '#/time', label: 'Time criteria', blurb: 'Every duration rule in one table: the most tested numbers in the manual.', css: 'hy' },
    { key: 'codes', tkey: 'nav.codes', href: '#/codes', label: 'ICD-10-CM codes', blurb: 'Codes and coding notes, filterable.', css: 'clin' },
    { key: 'glossary', tkey: 'nav.glossary', href: '#/glossary', label: 'Glossary', blurb: 'Terms defined in the chapters, tap-to-define everywhere.', css: 'gloss' },
    { key: 'updates', tkey: 'nav.updates', href: '#/updates', label: 'DSM-5-TR changes & updates', blurb: 'What the text revision changed, and anything newer than the 2022 manual.', css: 'upd' }
  ];
  function navIcon(name) {
    var p = {
      home: 'M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z',
      review: 'M4 7h12v13H4z M8 4h12v12',
      exam: 'M12 6a7 7 0 1 0 0 14a7 7 0 1 0 0-14z M12 10v3.5l2.5 2 M10 3h4',
      mistakes: 'M12 4l9 16H3z M12 10v4 M12 17v.5',
      bookmarks: 'M7 4h10v16l-5-4-5 4z',
      teach: 'M4 5h16v11H4z M9 20h6 M12 16v4',
      print: 'M7 9V4h10v5 M6 17H4V9h16v8h-2 M7 14h10v6H7z',
      news: 'M5 5h11v14H7a2 2 0 0 1-2-2z M16 9h3v8a2 2 0 0 1-2 2',
      today: 'M12 3v3 M12 18v3 M3 12h3 M18 12h3 M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8z',
      progress: 'M4 20V10 M10 20V4 M16 20v-7 M21 20H3',
      timer: 'M12 7a7 7 0 1 0 0 14a7 7 0 1 0 0-14z M12 11v3 M10 3h4 M12 3v4',
      notes: 'M5 4h10l4 4v12H5z M15 4v4h4 M8 12h8 M8 16h6',
      save: 'M12 3v11m0 0l-4-4m4 4l4-4M5 15v3a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3',
      info: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z M12 11v6 M12 7.5v.5',
      external: 'M14 4h6v6 M20 4l-9 9 M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5'
    }[name];
    return '<svg class="nav-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="' + p + '" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  }
  function buildNav() {
    var body = document.getElementById('sidenav-body');
    if (!body) return;
    var cur = parts();
    var curCh = cur[0] === 'c' || cur[0] === 'soon' ? cur[1] : null;
    var curMode = cur[0] === 'c' ? modeBy(cur[2] === 'cards' ? cur[3] : (cur[2] || 'high-yield')) : null;
    var chList = plannedChapters().map(function (m, i, arr) {
      var ch = m.ready ? chapter(m.id) : null;
      var divider = sectionDivider(m, arr[i - 1]) ? '<li class="nav-sect" aria-hidden="true">' + esc(t('nav.section3')) + '</li>' : '';
      var open = curCh === m.id && ch;
      var sub = '';
      if (open) {
        var active = cur[2] === 'cards' ? cur[3] : (cur[2] || 'high-yield');
        sub = '<ul class="nav-modes">' + chapterModes(ch).map(function (md) {
          return '<li><a class="nav-mode c-' + md.css + (md.key === active ? ' is-active' : '') + '" href="' + modeHref(ch, md) + '"' + (md.key === active ? ' aria-current="page"' : '') + '>' + esc(md.short) + '</a></li>';
        }).join('') + '<li><a class="nav-mode c-hy' + (active === 'handout' ? ' is-active' : '') + '" href="#/c/' + ch.id + '/handout">' + esc(t('nav.highYieldPdf')) + '</a></li><li><a class="nav-mode c-hy' + (active === 'summary' ? ' is-active' : '') + '" href="#/c/' + ch.id + '/summary">' + esc(t('nav.summary')) + '</a></li></ul>';
      }
      // Keep the current study mode when jumping to another chapter (as the old ☰ panel did), if that chapter has it.
      var keepMode = ch && curMode && chapterModes(ch).indexOf(curMode) > -1 ? curMode : null;
      var href = m.ready ? (keepMode ? modeHref(ch, keepMode) : '#/c/' + m.id + '/high-yield') : '#/soon/' + m.id;
      return divider + '<li class="nav-ch' + (m.ready ? '' : ' is-soon') + (open ? ' is-open' : '') + (curCh === m.id ? ' is-current' : '') + '">' +
        '<a href="' + href + '" data-navch="' + m.id + '"' + (curCh === m.id ? ' aria-current="true"' : '') + '><span class="nav-ch__n">' + m.number + '</span><span class="nav-ch__t"><span class="sr-only">' + esc(tf('nav.chapterN', { n: m.number })) + ': </span>' + esc(m.short) + '</span>' + (m.ready ? '' : '<span class="nav-soon">' + esc(t('nav.soon')) + '</span>') + '</a>' + sub + '</li>';
    }).join('');
    function item(href, key, label, icon, badge) {
      return '<li><a class="nav-item" href="' + href + '" data-nav="' + key + '">' + navIcon(icon) + '<span>' + esc(t(label)) + '</span>' + (badge ? '<span class="badge' + (badge === 'mistakes' ? ' badge--warn' : '') + '" data-badge="' + badge + '" hidden></span>' : '') + '</a></li>';
    }
    var html =
      '<div class="nav-group"><ul>' +
        item('#/', 'home', 'nav.home', 'home') +
        item('#/today', 'today', 'nav.today', 'today') +
        item('#/review', 'review', 'nav.review', 'review', 'review') +
        item('#/exam', 'exam', 'nav.exam', 'exam') +
        item('#/mistakes', 'mistakes', 'nav.mistakes', 'mistakes', 'mistakes') +
        item('#/progress', 'progress', 'nav.progress', 'progress') +
        item('#/time-drill', 'time-drill', 'nav.timeDrill', 'timer') +
        item('#/bookmarks', 'bookmarks', 'nav.bookmarks', 'bookmarks') +
        item('#/notes', 'notes', 'nav.notes', 'notes') +
      '</ul></div>' +
      '<div class="nav-group"><p class="nav-label">' + esc(t('nav.chapters')) + '</p><ol class="nav-chapters">' + chList + '</ol></div>' +
      '<div class="nav-group"><p class="nav-label"><a href="#/library" data-nav="library">' + esc(t('nav.library')) + '</a></p><ul>' +
        LIBRARY.map(function (l) { return '<li><a class="nav-item nav-item--lib c-' + l.css + '" href="' + l.href + '" data-nav="' + l.key + '"><span class="nav-dot"></span><span>' + esc(l.tkey ? t(l.tkey) : l.label) + '</span></a></li>'; }).join('') +
      '</ul></div>' +
      '<div class="nav-group"><p class="nav-label">' + esc(t('nav.educators')) + '</p><ul>' +
        item('#/teach', 'teach', 'nav.teach', 'teach') +
        item('#/print-all', 'print-all', 'nav.allHighYield', 'print') +
      '</ul></div>' +
      '<div class="nav-group"><p class="nav-label">' + esc(t('nav.app')) + '</p><ul>' +
        item('#/backup', 'backup', 'nav.backup', 'save') +
        item('#/whats-new', 'whats-new', 'nav.whatsNew', 'news', 'news-nav') +
        item('#/about', 'about', 'nav.about', 'info') +
      '</ul></div>';
    var others = otherApps();   // empty while window.SHOW_OTHER_APPS is false (data/app-meta.js)
    if (others.length) {
      html += '<div class="nav-group"><p class="nav-label">' + esc(t('nav.otherApps')) + '</p><ul>' + others.map(function (a) {
        return '<li><a class="nav-item" href="' + esc(a.href) + '" target="_blank" rel="noopener">' + navIcon('external') + '<span>' + esc(a.name) + '</span><span class="sr-only"> ' + esc(t('nav.newTab')) + '</span></a></li>';
      }).join('') + '</ul></div>';
    }
    html += '<div class="nav-group nav-group--more"><ul>' +
      '<li><button type="button" class="nav-item" data-more="display"><span class="nav-item__aa" aria-hidden="true">A<small>A</small></span><span>' + esc(t('more.display')) + '</span></button></li>' +
      '<li><button type="button" class="nav-item" data-more="backup"><svg class="nav-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v11m0 0l-4-4m4 4l4-4M5 15v3a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg><span>' + esc(t('more.backup')) + '</span></button></li>' +
      '</ul></div>';
    body.innerHTML = html;
    markNav();
    updateNavBadges();
  }
  /* APP_LINKS minus this app's own entry, shown as the last menu group ("Other apps"). Menu only: never tiles,
     search or tabs. Off until she is ready to interlink the apps: window.SHOW_OTHER_APPS in data/app-meta.js. */
  function otherApps() {
    if (!window.SHOW_OTHER_APPS) return [];
    var me = String(META.repo || '').toLowerCase();
    return APP_LINKS.filter(function (a) {
      if (!a || !a.name || !/^https?:\/\//i.test(String(a.href || ''))) return false;
      var slug = String(a.href).replace(/[?#].*$/, '').replace(/\/+$/, '').split('/').pop().toLowerCase();
      return !me || slug !== me;
    });
  }
  function markNav() {
    var p = parts()[0] || 'home';
    var map = { c: 'chapters', soon: 'chapters', search: '' };
    var key = map[p] != null ? map[p] : p;
    document.querySelectorAll('[data-nav]').forEach(function (a) {
      var on = a.getAttribute('data-nav') === key;
      a.classList.toggle('is-active', on);
      if (on) a.setAttribute('aria-current', 'page'); else if (!a.hasAttribute('data-navch')) a.removeAttribute('aria-current');
    });
    var libKeys = LIBRARY.map(function (l) { return l.key; }).concat(['library']);
    var tab = p === 'home' ? 'home' : p === 'review' ? 'review' : p === 'exam' ? 'exam' : libKeys.indexOf(p) > -1 ? 'library' : (p === 'c' || p === 'soon') ? 'chapters' : '';
    document.querySelectorAll('.tabbar [data-tab]').forEach(function (t) {
      var on = t.getAttribute('data-tab') === tab;
      t.classList.toggle('is-active', on);
      if (t.tagName === 'A') { if (on) t.setAttribute('aria-current', 'page'); else t.removeAttribute('aria-current'); }
    });
  }
  function updateNavBadges() {
    var s = CARD_LIST.length ? dueSummary('all') : null, n = s ? s.due + s.newToday : 0;
    document.querySelectorAll('[data-badge="review"], [data-badge="review-tab"]').forEach(function (b) { b.textContent = n; b.hidden = !n; });
    var u = CHANGELOG.length ? unseenNews().length : 0;
    document.querySelectorAll('[data-badge="news"], [data-badge="news-nav"]').forEach(function (b) { b.textContent = u; b.hidden = !u; });
    var k = mistakeKeys().length;
    document.querySelectorAll('[data-badge="mistakes"]').forEach(function (b) { b.textContent = k; b.hidden = !k; });
  }

  /* drawer (phones and tablets) and collapsible sidebar (wide screens) */
  var sidenav = document.getElementById('sidenav'), backdrop = document.getElementById('nav-backdrop');
  var menuBtn = document.getElementById('menu-btn'), tabCh = document.getElementById('tab-chapters');
  function isDrawerMode() { return window.matchMedia('(max-width: 999px)').matches; }
  function openDrawer(focusChapters) {
    if (!isDrawerMode()) return;
    document.body.classList.add('drawer-open');
    backdrop.hidden = false;
    [menuBtn, tabCh].forEach(function (b) { if (b) b.setAttribute('aria-expanded', 'true'); });
    var target = focusChapters ? sidenav.querySelector('.nav-ch.is-current a, .nav-chapters a') : sidenav.querySelector('.sidenav__close');
    if (focusChapters) { var g = sidenav.querySelector('.nav-chapters'); if (g) g.parentNode.scrollIntoView({ block: 'start' }); }
    setTimeout(function () { if (target) target.focus({ preventScroll: !!focusChapters }); }, 60);
  }
  function closeDrawer() {
    if (!document.body.classList.contains('drawer-open')) return;
    document.body.classList.remove('drawer-open');
    backdrop.hidden = true;
    [menuBtn, tabCh].forEach(function (b) { if (b) b.setAttribute('aria-expanded', 'false'); });
  }
  if (menuBtn) menuBtn.addEventListener('click', function () { openDrawer(false); });
  if (tabCh) tabCh.addEventListener('click', function () { if (document.body.classList.contains('drawer-open')) closeDrawer(); else openDrawer(true); });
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
     Wide screens (sidebar docked, 1000px and up): sidebar shown -> sidebar hidden -> full screen -> shown.
     iPad portrait (721-999px, where the sidebar is a drawer): normal -> full screen -> normal.
     Full screen hides the top bar, sidebar, bottom tabs and chapter contents rail so only the page shows.
     A small floating button in the top-right corner (or Esc) brings everything back, out of the way of
     the page's own buttons. Full screen is never remembered across reloads: the app
     always opens with its navigation in place. */
  var viewRoot = document.documentElement;
  var collapseBtn = document.getElementById('collapse-btn');
  var wideNav = window.matchMedia('(min-width: 1000px)');
  var ICON_PANEL = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9.5 5v14" stroke="currentColor" stroke-width="2"/></svg>';
  var ICON_EXPAND = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var ICON_SHRINK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var focusExit = document.createElement('button');
  focusExit.type = 'button'; focusExit.className = 'focus-exit'; focusExit.id = 'focus-exit'; focusExit.hidden = true;
  focusExit.innerHTML = ICON_SHRINK;
  document.body.appendChild(focusExit);
  var collapsedBeforeFocus = false, focusIdle = null;
  viewRoot.classList.toggle('nav-collapsed', !!store.get('navCollapsed', false));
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
    if (e.key !== 'Escape' || !inFocus() || document.body.classList.contains('drawer-open') || document.querySelector('dialog[open]')) return;
    exitFocus(); collapseBtn.focus();
  });
  ['fullscreenchange', 'webkitfullscreenchange'].forEach(function (ev) {
    document.addEventListener(ev, function () { if (!fsElement() && inFocus()) exitFocus(); });   // browser's own Esc / X
  });
  ['mousemove', 'touchstart'].forEach(function (ev) { document.addEventListener(ev, wakeExit, { passive: true }); });
  if (wideNav.addEventListener) wideNav.addEventListener('change', labelCollapse); else if (wideNav.addListener) wideNav.addListener(labelCollapse);
  labelCollapse();
  function chapterSteps() {   // this app's ‹ › chapter links (.chnav at the top of a chapter page)
    var out = {};
    Array.prototype.forEach.call(document.querySelectorAll('#main .chnav a.chnav__btn'), function (a) {
      var sr = a.querySelector('.sr-only'), k = sr && /^prev/i.test(sr.textContent.trim()) ? 'prev' : 'next';
      if (!out[k]) out[k] = { href: a.getAttribute('href'), title: a.getAttribute('title') || '' };
    });
    return out;
  }
  /* ---------- Previous / next chapter while in full screen ----------
     The chapter's own ‹ › links scroll away with the page, so full screen adds two small round buttons
     beside the exit button that follow the page's links. [ and ] do the same from a keyboard. */
  var focusSteps = document.createElement('div');
  focusSteps.className = 'focus-steps'; focusSteps.hidden = true;
  focusSteps.innerHTML =
    '<button type="button" class="focus-exit focus-step" data-step="prev"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button>' +
    '<button type="button" class="focus-exit focus-step" data-step="next"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button>';
  document.body.appendChild(focusSteps);
  function paintSteps() {
    var s = chapterSteps(), any = false;
    ['prev', 'next'].forEach(function (k) {
      var b = focusSteps.querySelector('[data-step="' + k + '"]'), a = s[k];
      b.hidden = !a;
      if (a) {
        any = true;
        var label = t(k === 'prev' ? 'chapter.prev' : 'chapter.next') + (a.title ? ': ' + a.title : '');
        b.setAttribute('aria-label', label); b.setAttribute('title', label + (k === 'prev' ? ' ([)' : ' (])'));
      }
    });
    focusSteps.hidden = !inFocus() || focusExit.hidden || !any;
    focusSteps.classList.toggle('is-idle', focusExit.classList.contains('is-idle'));
  }
  function goStep(k) {
    var a = chapterSteps()[k];
    if (a && a.href) location.hash = a.href.replace(/^#/, '');
  }
  focusSteps.addEventListener('click', function (e) {
    var b = e.target.closest('[data-step]'); if (b) goStep(b.getAttribute('data-step'));
  });
  if (window.MutationObserver) new MutationObserver(paintSteps).observe(focusExit, { attributes: true, attributeFilter: ['hidden', 'class'] });
  window.addEventListener('hashchange', function () { setTimeout(paintSteps, 350); });
  document.addEventListener('keydown', function (e) {
    if ((e.key !== '[' && e.key !== ']') || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
    var tg = e.target, tag = tg && tg.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (tg && tg.isContentEditable)) return;
    var a = chapterSteps()[e.key === '[' ? 'prev' : 'next'];
    if (!a) return;
    e.preventDefault(); goStep(e.key === '[' ? 'prev' : 'next');
  });

  /* Keyboard: Ctrl/Cmd+\ presses the sidebar button (shown -> hidden -> full screen -> shown);
     "/" jumps to the search box from anywhere that is not a text field. */
  document.addEventListener('keydown', function (e) {
    if (e.key === '\\' && (e.ctrlKey || e.metaKey) && !e.altKey) {
      if (inFocus()) { e.preventDefault(); exitFocus(); return; }
      if (collapseBtn.offsetParent !== null) { e.preventDefault(); collapseBtn.click(); }
      return;
    }
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
    var tg = e.target, tag = tg && tg.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (tg && tg.isContentEditable)) return;
    var q = document.getElementById('q');
    if (!q) return;
    e.preventDefault();
    if (inFocus()) exitFocus();
    if (document.body.classList.contains('drawer-open') && typeof closeDrawer === 'function') closeDrawer();
    q.focus(); if (q.select) q.select();
  });

  /* ---------- Recently opened: the last pages you visited, at the top of the sidebar ----------
     Kept on this device only (backup includes it). Home and search pages are not listed; a chapter
     section link is stored as its chapter page so one chapter appears once. */
  var RECENT_MAX = 6, recentTimer = null;
  function recentKey(h) {
    h = String(h || '').split('?')[0].replace(/\/[^\/]*--\d+$/, '');
    return h;
  }
  function recentSkip(h) { return !h || h === '#' || h === '#/' || /^#\/(home|search)(\/|$)/.test(h); }
  function recentEsc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function recordRecent() {
    var h = recentKey(location.hash);
    if (recentSkip(h)) return;
    var head = null;   // first heading that is actually on screen (some apps keep hidden views in the page)
    Array.prototype.some.call(document.querySelectorAll('#main h1'), function (x) { if (x.getClientRects().length) { head = x; return true; } return false; });
    var title = head ? head.textContent.replace(/\s+/g, ' ').trim() : '';
    if (!title) title = document.title.replace(/\s+[\u2014\u2013|]\s+[^\u2014\u2013|]+$/, '');   // drop the ' — App name' ending
    title = title.replace(/^Chapter (\d+):\s*/, 'Ch $1 \u00b7 ').slice(0, 90);
    var list = store.get('recentPages', []);
    if (!Array.isArray(list)) list = [];
    list = list.filter(function (x) { return x && x.h !== h; });
    list.unshift({ h: h, t: title });
    store.set('recentPages', list.slice(0, RECENT_MAX));
    paintRecent();
  }
  function paintRecent() {
    var body = document.getElementById('sidenav-body');
    if (!body) return;
    var here = recentKey(location.hash);
    var list = (store.get('recentPages', []) || []).filter(function (x) { return x && x.h && x.h !== here; }).slice(0, 5);
    var box = body.querySelector('.nav-recent');
    if (!list.length) { if (box) box.remove(); return; }
    var clock = '<svg class="nav-ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 7.5V12l3 2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
    var html = '<div class="nav-label nav-recent__head"><span>' + recentEsc(t('recent.title')) + '</span>' +
      '<button type="button" class="nav-recent__clear">' + recentEsc(t('recent.clear')) + '</button></div><ul>' +
      list.map(function (x) { return '<li><a class="nav-item" href="' + recentEsc(x.h) + '">' + clock + '<span>' + recentEsc(x.t) + '</span></a></li>'; }).join('') + '</ul>';
    if (!box) { box = document.createElement('div'); box.className = 'nav-group nav-recent'; }
    box.innerHTML = html;
    if (body.firstChild !== box) body.insertBefore(box, body.firstChild);
  }
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.nav-recent__clear')) return;
    store.set('recentPages', []); paintRecent();
  });
  /* The menu is rebuilt on every page and language change; put the list back each time. */
  if (window.MutationObserver && document.getElementById('sidenav-body')) {
    new MutationObserver(function () {
      var body = document.getElementById('sidenav-body');
      if (body && !body.querySelector('.nav-recent') && (store.get('recentPages', []) || []).length) paintRecent();
    }).observe(document.getElementById('sidenav-body'), { childList: true });
  }
  function queueRecent() { clearTimeout(recentTimer); recentTimer = setTimeout(recordRecent, 400); }
  window.addEventListener('hashchange', queueRecent);
  queueRecent();

  /* ---------- home ---------- */
  function branchSVG(n) {
    /* A neuron whose dendrites end in spring buds, one per study mode (an original drawing). */
    var h = n * 100, mid = h / 2;
    var out = '<svg class="bloom__svg" viewBox="0 0 220 ' + h + '" preserveAspectRatio="none" aria-hidden="true">';
    for (var i = 0; i < n; i++) {
      var y = 50 + i * 100;
      out += '<path d="M0 ' + mid + ' C 70 ' + mid + ' 110 ' + y + ' 214 ' + y + '" stroke="var(--leaf-ink)" stroke-width="2.6" fill="none" stroke-linecap="round" opacity=".55" vector-effect="non-scaling-stroke"/>';
    }
    return out + '</svg>';
  }
  function budSVG() {
    return '<img class="bloom__soma" src="icons/home-icon.png" alt="" width="124" height="124">';
  }


  function renderHome(page) {
    var chs = allChapters();
    var last = store.get('last', null);
    var lastCh = last && chapter(last.ch);
    var focus = lastCh || chs[0];
    var lastMode = last && modeBy(last.mode);
    var cont = lastCh
      ? '<a class="btn btn--solid" href="' + esc(last.hash) + '">Continue Chapter ' + lastCh.number + ' ' + esc(lastMode ? lastMode.label.toLowerCase() : 'study') + '</a>'
      : '<a class="btn btn--solid" href="#/c/' + focus.id + '/high-yield">Start Chapter ' + focus.number + '</a>';

    var spectrum = chapterModes(focus).map(function (m) {
      return '<li><a class="c-' + m.css + '" href="' + modeHref(focus, m) + '"><span class="bloom__bud"></span><span class="spectrum__label">' + esc(m.label) + '</span><span class="spectrum__blurb">' + esc(m.blurb) + '</span></a></li>';
    }).join('');

    var s = dueSummary('all');
    var perCh = chs.map(function (ch) {
      var d = dueSummary(ch.id);
      return '<li><a href="#/review/' + ch.id + '"><span>Chapter ' + ch.number + '</span><span class="today__n">' + d.due + ' due</span></a></li>';
    }).join('');
    var mk = mistakeKeys().length;
    var hist = store.get('examHistory', []);
    var lastExam = hist[0];
    var nDx = (SP.disorders || []).length, nHelp = (SP.helpers || []).length;
    var todayPanel =
      '<section class="wrap home-section today" aria-labelledby="today-h">' +
        '<div class="today__main">' +
          '<h2 id="today-h">Today’s review</h2>' +
          '<p class="today__big"><span>' + s.due + '</span> ' + (s.due === 1 ? 'card' : 'cards') + ' due' + (s.newToday ? ' and <span>' + s.newToday + '</span> new' : '') + '</p>' +
          '<p class="today__sub">Spaced repetition brings each card back just before you are likely to forget it. Rate every card honestly and the schedule takes care of the rest.</p>' +
          '<a class="btn btn--solid" href="#/review">' + (s.due + s.newToday ? 'Start review' : 'Open review') + '</a>' +
          '<ul class="today__chapters">' + perCh + '</ul>' +
        '</div>' +
        '<div class="tools">' +
          '<a class="tool c-hy" href="#/today"><span class="tool__name">Today’s 10 minutes</span><span class="tool__meta" id="home-streak">Due cards, board questions and a time drill in one go</span></a>' +
          '<a class="tool c-clin" href="#/progress"><span class="tool__name">My progress</span><span class="tool__meta">Weak spots by chapter and topic, and a drill that targets them</span></a>' +
          '<a class="tool c-drug" href="#/time-drill"><span class="tool__name">Time-rule drill</span><span class="tool__meta">60 seconds of “how long?” questions</span></a>' +
          '<a class="tool" href="#/exam"><span class="tool__name">Board-style exam</span><span class="tool__meta">' + (lastExam ? 'Last score ' + pct(lastExam.score, lastExam.total) + '%' : 'Timed questions from the chapters you choose') + '</span></a>' +
          '<a class="tool" href="#/mistakes"><span class="tool__name">Mistakes</span><span class="tool__meta">' + (mk ? plural(mk, 'question') + ' to revisit' : 'Questions you miss collect here') + '</span></a>' +
          '<a class="tool c-mech" href="#/dx"><span class="tool__name">Disorder library</span><span class="tool__meta">' + plural(nDx, 'diagnosis', 'diagnoses') + ' so far</span></a>' +
          '<a class="tool c-case" href="#/helpers"><span class="tool__name">Diagnostic helpers</span><span class="tool__meta">' + (nHelp ? plural(nHelp, 'decision tree') + ': which disorder is it?' : 'Decision trees, chapter by chapter') + '</span></a>' +
        '</div>' +
      '</section>';

    var unseen = unseenNews(), upd = updatedChapters();
    var newsStrip = unseen.length
      ? '<div class="wrap news-strip-wrap"><a class="news-strip" href="#/whats-new"><span class="news-strip__tag">New</span><span class="news-strip__text">' + esc(unseen[0].title) + (unseen.length > 1 ? ' and ' + plural(unseen.length - 1, 'more update') : '') + '</span><span class="news-strip__go">See what changed</span></a></div>'
      : '';
    var rows = plannedChapters().map(function (m, i, arr) {
      var divider = sectionDivider(m, arr[i - 1]) ? '<li class="chapter-sect"><h2>Section III · Emerging measures and models</h2><p>Optional chapters: measures, the cultural formulation, the alternative personality model and the proposed criteria sets, which are not official diagnoses.</p></li>' : '';
      if (!m.ready) {
        return divider + '<li><a class="chapter-row is-soon" href="#/soon/' + m.id + '"><span class="chapter-row__num" aria-hidden="true">' + m.number + '</span>' +
          '<div><h3><span class="sr-only">Chapter ' + m.number + ': </span>' + esc(m.title) + ' <span class="soon-tag">Coming soon</span></h3><p>' + esc(m.summary) + '</p></div><span></span></a></li>';
      }
      var ch = chapter(m.id);
      var keys = [];
      DECKS.forEach(function (d) { keys = keys.concat(deckKeys(ch, d.key)); });
      var t = tallyKeys(keys);
      var started = t.total - t.fresh;
      return divider + '<li><a class="chapter-row" href="#/c/' + ch.id + '/high-yield">' +
        '<span class="chapter-row__num" aria-hidden="true">' + ch.number + '</span>' +
        '<div><h3><span class="sr-only">Chapter ' + ch.number + ': </span>' + esc(ch.title) + (upd[ch.id] ? ' <span class="upd">Updated</span>' : '') + '</h3><p>' + esc(ch.summary) + '</p>' +
        '<div class="chapter-row__stats"><span><b>' + sectionCount(ch) + '</b> cases &amp; updates</span><span><b>' + hyCount(ch) + '</b> high-yield points</span><span><b>' + t.total + '</b> cards and questions</span><span>DSM-5-TR pp. ' + esc(ch.pages) + '</span></div></div>' +
        '<div class="meter"><div class="meter__label">' + t.mastered + ' mastered, ' + started + ' started</div><div class="meter__bar"><span style="width:' + pct(t.mastered, t.total) + '%"></span><span class="meter__learn" style="width:' + pct(t.learning, t.total) + '%"></span></div></div>' +
        '</a></li>';
    }).join('');

    if (page === 'chapters') {
      var chHtml = '<div class="wrap page"><header class="page__head"><h1>Chapters</h1><p>Every chapter from the DSM-5-TR, with your progress.</p></header></div>' + '<section class="wrap home-section"><ul class="chapter-list">' + rows + '</ul></section>' +
      '<section class="wrap home-section"><h2>Reference library</h2><div class="tools tools--lib">' +
        LIBRARY.map(function (l) { return '<a class="tool tool--lib c-' + l.css + '" href="' + l.href + '"><span class="tool__name">' + esc(l.label) + '</span><span class="tool__meta">' + esc(l.blurb) + '</span></a>'; }).join('') +
      '</div></section>' +
      '<section class="wrap home-section"><h2>How to study a chapter</h2><div class="howto">' +
        '<div><h3>Start with high yield</h3><p>Read the chapter’s high-yield list once, end to end. Tap any dotted term for its definition and follow disorder links into the library.</p></div>' +
        '<div><h3>Test yourself, then reason it out</h3><p>Switch on “Hide key facts” and recall each blank before you tap it. Then run the chapter’s diagnostic helper on a case and see whether your reasoning matches.</p></div>' +
        '<div><h3>Review a little every day</h3><p>Do the day’s due cards, sit a timed exam each week, and clear your mistakes pile. Progress stays on this device; use <a href="#backup" class="js-backup-link">Backup progress</a> in the footer to move it to another one.</p></div>' +
      '</div></section>';
      setView('chapters', chHtml);
      document.title = 'Chapters — ' + APP;
      return;
    }
    var ft = (function () { var kk = []; DECKS.forEach(function (d) { kk = kk.concat(deckKeys(focus, d.key)); }); return tallyKeys(kk); })();
    var contK = lastCh ? 'Continue · Chapter ' + lastCh.number : 'Start · Chapter ' + focus.number;
    var contHref = lastCh ? last.hash : '#/c/' + focus.id + '/high-yield';
    var contBtn = lastCh ? 'Continue ' + esc(lastMode ? lastMode.label.toLowerCase() : 'study') : 'Start chapter ' + focus.number;
    var tiles = chapterModes(focus).map(function (m) {
      return '<a class="hub hub--mode c-' + m.css + '" href="' + modeHref(focus, m) + '"><span class="hub__t"><span class="hub__dot" aria-hidden="true"></span>' + esc(m.label) + '</span><span class="hub__m">' + esc(m.blurb) + '</span></a>';
    }).join('');
    var lib = todayPanel.slice(todayPanel.indexOf('<div class="tools">') + 19, todayPanel.lastIndexOf('</div>'));
    lib = lib.replace(/<a class="tool c-hy" href="#\/today">[\s\S]*?<\/a>/, '');
    var html =
      '<div class="wrap home2 home2--study">' +
        '<div class="home2__head"><p class="home2__eyebrow">DSM-5-TR · Sections II and III</p><h1 class="home2__h">The DSM, one chapter at a time</h1></div>' +
        '<button type="button" class="home2__search" data-open-search><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15.5 15.5L20 20" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span>' + esc(t('search.placeholder')) + '</span></button>' +
      '</div>' +
      newsStrip +
      '<div class="wrap home2 home2--study">' +
        '<section class="cont" aria-label="' + esc(contK) + '"><p class="cont__k">' + esc(contK) + '</p><h2 class="cont__t"><a href="#/c/' + focus.id + '/high-yield">' + esc(focus.short || focus.title) + '</a></h2>' +
          '<p class="cont__m">' + (ft.total ? ft.mastered + ' of ' + ft.total + ' cards and questions mastered · ' + (ft.total - ft.fresh) + ' started' : esc(focus.title)) + '</p>' +
          '<div class="cont__bar" aria-hidden="true"><span style="width:' + pct(ft.mastered, ft.total || 1) + '%"></span></div>' +
          '<a class="btn btn--solid cont__go" href="' + esc(contHref) + '">' + contBtn + '</a></section>' +
        '<div class="duo">' +
          '<a class="duo__card" href="#/review"><span class="duo__k">Today’s review</span><span class="duo__v"><b>' + s.due + '</b> due' + (s.newToday ? ' · <b>' + s.newToday + '</b> new' : '') + '</span></a>' +
          '<a class="duo__card" href="#/today"><span class="duo__k">Today’s 10 minutes</span><span class="duo__s" id="home-streak">Due cards, board questions and a time drill</span></a>' +
        '</div>' +
        '<h2 class="home2__label">In this chapter</h2><div class="hubs hubs--modes">' + tiles + '</div>' +
        '<h2 class="home2__label">Library and practice</h2><div class="swipe">' + lib + '</div>' +
        '<a class="home2__more" href="#/chapters">All chapters, your progress and how to study a chapter</a>' +
      '</div>';
    setView('home', html);
    var osb = main.querySelector('[data-open-search]');
    if (osb) osb.addEventListener('click', function () { if (window.openSearch) window.openSearch(); });
    document.title = APP;
    if (SP.hooks && SP.hooks.home) SP.hooks.home(main);
  }

  /* ---------- library hub ---------- */
  function renderLibrary() {
    var counts = { dx: (SP.disorders || []).length, helpers: (SP.helpers || []).length, compare: (SP.disorders || []).length, time: (SP.disorders || []).filter(function (d) { return d.duration; }).length, codes: (SP.disorders || []).length, glossary: (SP.glossary || []).length, updates: collectUpdates().length, mnemonics: (SP.mnemonicList ? SP.mnemonicList().length : 0), complaints: (SP.complaints || []).length, assess: 3 + ((SP.tools && SP.tools.scales) || []).length };
    var unit = { mnemonics: ['mnemonic'], complaints: ['presenting complaint'], dx: ['diagnosis', 'diagnoses'], helpers: ['helper'], compare: ['diagnosis', 'diagnoses'], time: ['diagnosis', 'diagnoses'], codes: ['diagnosis', 'diagnoses'], glossary: ['term'], updates: ['note'], assess: ['tool'] };
    var html = '<div class="wrap page"><header class="page__head"><h1>Reference library</h1><p>Cross-linked tools built from the chapters as they are added. Every entry cites its chapter and DSM-5-TR pages; anything from outside the manual is boxed and labeled.</p></header>' +
      '<div class="tools tools--lib">' + LIBRARY.map(function (l) {
        var u = unit[l.key] || ['entry', 'entries'];
        return '<a class="tool tool--lib c-' + l.css + '" href="' + l.href + '"><span class="tool__name">' + esc(l.label) + '</span><span class="tool__meta">' + esc(l.blurb) + '</span><span class="tool__ch">' + plural(counts[l.key] || 0, u[0], u[1]) + (l.key === 'compare' ? ' to compare' : '') + '</span></a>';
      }).join('') + '</div></div>';
    setView('library', html);
    document.title = 'Reference library — ' + APP;
  }

  /* ---------- chapter header ---------- */
  function chapterHead(ch, active) {
    var tabs = chapterModes(ch).map(function (m) {
      var on = m.key === active;
      return '<a class="mode c-' + m.css + (on ? ' is-active' : '') + '" href="' + modeHref(ch, m) + '"' + (on ? ' aria-current="page"' : '') + '>' +
        esc(m.short) + (m.deck ? '<span class="mode__count">' + (ch[m.key] || []).length + '</span>' : '') + '</a>';
    }).join('');
    var all = plannedChapters(), idx = -1;
    all.forEach(function (m, i) { if (m.id === ch.id) idx = i; });
    var prev = all[idx - 1], next = all[idx + 1];
    function chLink(m, dir) {
      if (!m) return '<span class="chnav__btn is-off" aria-hidden="true"></span>';
      var href = m.ready ? '#/c/' + m.id + '/' + (active === 'handout' ? 'handout' : (modeBy(active) && !modeBy(active).deck ? active : 'high-yield')) : '#/soon/' + m.id;
      return '<a class="chnav__btn" href="' + href + '" title="Chapter ' + m.number + ': ' + esc(m.short) + '"><span aria-hidden="true">' + (dir < 0 ? '‹' : '›') + '</span><span class="sr-only">' + (dir < 0 ? 'Previous' : 'Next') + ' chapter: </span><span class="chnav__lbl">Ch ' + m.number + '</span></a>';
    }
    var menu = '<details class="chnav__menu"><summary>All chapters</summary><ol>' + all.map(function (m) {
      return '<li><a href="' + (m.ready ? '#/c/' + m.id + '/high-yield' : '#/soon/' + m.id) + '" class="' + (m.id === ch.id ? 'is-current' : '') + (m.ready ? '' : ' is-soon') + '"><span>' + m.number + '</span>' + esc(m.short) + (m.ready ? '' : ' <em>soon</em>') + '</a></li>';
    }).join('') + '</ol></details>';
    return '<header class="ch-head"><div class="wrap ch-head__inner">' +
      '<div class="chnav" role="navigation" aria-label="Chapters">' + chLink(prev, -1) + menu + chLink(next, 1) + '</div>' +
      '<div class="ch-head__title"><span class="ch-num" aria-hidden="true">' + ch.number + '</span><div><h1><span class="sr-only">Chapter ' + ch.number + ': </span>' + esc(ch.title) + '</h1><p class="ch-head__pages">DSM-5-TR pages ' + esc(ch.pages) + '</p></div></div>' +
      '</div><nav class="modes wrap" aria-label="Study modes">' + tabs + '</nav></header>';
  }

  /* ---------- study guide ---------- */
  function blockHTML(b, id) {
    var cls = 'g-block' + (b.type === 'table' && b.wide ? ' is-wide' : '');
    var open = '<div class="' + cls + '" id="' + id + '">';
    var close = '</div>';
    switch (b.type) {
      case 'p': return '<p class="g-block" id="' + id + '">' + fmt(b.text) + '</p>';
      case 'h': return '<h4 class="g-block" id="' + id + '">' + fmt(b.text) + '</h4>';
      case 'list':
        var tag = b.ordered ? 'ol' : 'ul';
        return open + (b.title ? '<h4>' + fmt(b.title) + '</h4>' : '') + '<' + tag + (b.cols ? ' class="cols"' : '') + '>' +
          b.items.map(function (it) { return '<li>' + fmt(it) + '</li>'; }).join('') + '</' + tag + '>' + close;
      case 'defs':
        return open + (b.title ? '<h4>' + fmt(b.title) + '</h4>' : '') + '<dl class="defs">' +
          b.items.map(function (d) { return '<dt>' + fmt(d[0]) + '</dt><dd>' + fmt(d[1]) + '</dd>'; }).join('') + '</dl>' + close;
      case 'callout':
        var titles = { pearl: 'Clinical pearl', exam: 'Exam tip', caution: 'Watch for', analogy: 'Think of it this way', mnemonic: 'Memory hook', key: 'Take-home point', culture: 'Culture check', tr: 'New in DSM-5-TR' };
        return '<aside class="g-block callout callout--' + b.kind + '" id="' + id + '"><p class="callout__title">' + esc(b.title || titles[b.kind]) + '</p><p>' + fmt(b.text) + '</p></aside>';
      case 'update':
        if (b.kind === 'tr') return '<aside class="g-block update-box update-box--tr" id="' + id + '"><p class="update-box__tag">DSM-5 → DSM-5-TR</p>' +
          (b.title ? '<p class="update-box__title">' + fmt(b.title) + '</p>' : '') + '<p>' + fmt(b.text) + '</p>' +
          (b.source ? '<p class="update-box__note">Source: ' + fmt(b.source) + '.</p>' : '') + '</aside>';
        return '<aside class="g-block update-box" id="' + id + '"><p class="update-box__tag">Post-publication update' + (b.year ? ' · ' + esc(b.year) : '') + '</p>' +
          (b.title ? '<p class="update-box__title">' + fmt(b.title) + '</p>' : '') + '<p>' + fmt(b.text) + '</p>' +
          '<p class="update-box__note">Not from the 2022 manual. ' + (b.source ? 'Source: ' + fmt(b.source) + '. ' : '') + 'Confirm against the current DSM and ICD-10-CM updates.</p></aside>';
      case 'criteria':
        return '<figure class="g-block crit" id="' + id + '">' + (b.title ? '<figcaption class="crit__head"><span class="crit__title">' + fmt(b.title) + '</span>' + (b.code ? '<span class="dx-code">' + esc(b.code) + '</span>' : '') + (b.pages ? '<span class="crit__pages">p. ' + esc(b.pages) + '</span>' : '') + '</figcaption>' : '') +
          '<ol class="crit__list">' + b.items.map(function (it) {
            if (typeof it === 'string') return '<li class="crit__item crit__item--plain"><div>' + fmt(it) + '</div></li>';
            return '<li class="crit__item"><span class="crit__l">' + esc(it[0]) + '</span><div>' + fmt(it[1]) +
              (it[2] && it[2].length ? '<ol class="crit__sub">' + it[2].map(function (x) { return '<li>' + fmt(x) + '</li>'; }).join('') + '</ol>' : '') +
              (it[3] ? '<p class="crit__note">' + fmt(it[3]) + '</p>' : '') + '</div></li>';
          }).join('') + '</ol>' +
          (b.specifiers && b.specifiers.length ? '<div class="crit__spec"><p class="crit__spec-h">Specifiers</p><dl>' + b.specifiers.map(function (x) { return '<dt>' + fmt(x[0]) + '</dt><dd>' + fmt(x[1]) + '</dd>'; }).join('') + '</dl></div>' : '') +
          (b.note ? '<p class="crit__foot">' + fmt(b.note) + '</p>' : '') + '</figure>';
      case 'ladder':
        return '<figure class="g-block ladder" id="' + id + '">' + (b.title ? '<figcaption class="ladder__title">' + fmt(b.title) + '</figcaption>' : '') +
          '<div class="ladder__axis" aria-hidden="true">' + (b.ticks || []).map(function (t) { return '<span style="left:' + t[0] + '%">' + esc(t[1]) + '</span>'; }).join('') + '</div>' +
          '<ul class="ladder__rows">' + b.rows.map(function (r) {
            return '<li class="ladder__row"><span class="ladder__label">' + (r.dx ? dxLinkName(r.dx, r.label) : fmt(r.label)) + '</span><span class="ladder__track"><span class="ladder__bar c-' + (r.color || 'hy') + (r.open ? ' is-open' : '') + '" style="left:' + r.from + '%;width:' + Math.max(2, r.to - r.from) + '%"></span></span><span class="ladder__span">' + fmt(r.span) + '</span>' +
              (r.note ? '<span class="ladder__note">' + fmt(r.note) + '</span>' : '') + '</li>';
          }).join('') + '</ul>' + (b.note ? '<p class="ladder__foot">' + fmt(b.note) + '</p>' : '') + '</figure>';
      case 'flow':
        return '<figure class="g-block flow' + (b.vertical ? ' flow--v' : '') + '" id="' + id + '">' + (b.title ? '<figcaption class="flow__title">' + fmt(b.title) + '</figcaption>' : '') +
          '<ol class="flow__steps">' + b.steps.map(function (s, i) {
            return '<li class="flow__step"' + (s[2] ? ' style="--c:var(--m-' + s[2] + ')"' : '') + '><span class="flow__n">' + (b.labels ? esc(b.labels[i]) : (i + 1)) + '</span><b>' + fmt(s[0]) + '</b>' + (s[1] ? '<span>' + fmt(s[1]) + '</span>' : '') + '</li>';
          }).join('') + '</ol>' + (b.note ? '<p class="flow__note">' + fmt(b.note) + '</p>' : '') + '</figure>';
      case 'compare':
        return '<div class="g-block compare-cards" id="' + id + '">' + (b.title ? '<h4>' + fmt(b.title) + '</h4>' : '') + '<div class="compare-cards__grid">' + b.items.map(function (it) {
          return '<div class="cmp-card"' + (it.color ? ' style="--c:var(--m-' + it.color + ')"' : '') + '><p class="cmp-card__t">' + fmt(it.title) + '</p><ul>' + it.points.map(function (pt) { return '<li>' + fmt(pt) + '</li>'; }).join('') + '</ul></div>';
        }).join('') + '</div></div>';
      case 'case':
        return '<figure class="g-block case" id="' + id + '"><figcaption>' + fmt(b.title) + '</figcaption><p>' + fmt(b.text) + '</p>' +
          (b.point ? '<p class="case__point"><b>Teaching point:</b> ' + fmt(b.point) + '</p>' : '') + '</figure>';
      case 'table':
        var head = b.head ? '<thead><tr>' + b.head.map(function (h) { return '<th scope="col">' + fmt(h) + '</th>'; }).join('') + '</tr></thead>' : '';
        var body = '<tbody>' + b.rows.map(function (r) {
          if (typeof r === 'string') return '<tr class="table-group"><td colspan="' + (b.head ? b.head.length : 2) + '">' + fmt(r) + '</td></tr>';
          return '<tr>' + r.map(function (c, i) { return i === 0 && b.rowHeads !== false ? '<th scope="row">' + fmt(c) + '</th>' : '<td>' + fmt(c) + '</td>'; }).join('') + '</tr>';
        }).join('') + '</tbody>';
        return open + '<div class="table-wrap" tabindex="0" role="region" aria-label="' + esc(plain(b.caption || 'Table')) + '"><table>' +
          (b.caption ? '<caption>' + fmt(b.caption) + '</caption>' : '') + head + body + '</table>' +
          (b.note ? '<p class="table-note">' + fmt(b.note) + '</p>' : '') + '</div>' + close;
      case 'timeline':
        var g = '<div class="timeline__grid"><span></span>' + b.cols.map(function (c) { return '<span class="timeline__head">' + esc(c) + '</span>'; }).join('');
        b.rows.forEach(function (r) {
          g += '<span class="timeline__label">' + esc(r.label) + '</span>' +
            '<span class="timeline__bar c-' + r.color + '" style="grid-column:' + (r.from + 2) + ' / ' + (r.to + 2) + '">' + esc(r.bar) + '</span>';
          if (r.from > 0) { /* fill grid cells before the bar */ }
          if (r.note) g += '<span class="timeline__note">' + fmt(r.note) + '</span>';
        });
        return '<div class="g-block timeline" id="' + id + '">' + (b.title ? '<p class="timeline__title">' + fmt(b.title) + '</p>' : '') + g + '</div></div>';
      case 'steps':
        return open + (b.title ? '<h4>' + fmt(b.title) + '</h4>' : '') + '<ol class="steps">' +
          b.items.map(function (s) { return '<li><b>' + fmt(s[0]) + '</b>' + fmt(s[1]) + '</li>'; }).join('') + '</ol>' + close;
      default: return '';
    }
  }

  function blockText(b) {
    switch (b.type) {
      case 'p': case 'h': return plain(b.text);
      case 'list': return plain((b.title || '') + ' ' + b.items.join(' '));
      case 'defs': return plain((b.title || '') + ' ' + b.items.map(function (d) { return d[0] + ': ' + d[1]; }).join(' '));
      case 'callout': return plain((b.title || '') + ' ' + b.text);
      case 'case': return plain(b.title + ' ' + b.text + ' ' + (b.point || ''));
      case 'table': return plain((b.caption || '') + ' ' + (b.head || []).join(' ') + ' ' + b.rows.map(function (r) { return typeof r === 'string' ? r : r.join(' '); }).join(' '));
      case 'timeline': return plain((b.title || '') + ' ' + b.rows.map(function (r) { return r.label + ' ' + r.bar + ' ' + (r.note || ''); }).join(' '));
      case 'steps': return plain((b.title || '') + ' ' + b.items.map(function (s) { return s[0] + ' ' + s[1]; }).join(' '));
      case 'update': return plain((b.kind === 'tr' ? 'DSM-5-TR change ' : 'Post-publication update ') + (b.title || '') + ' ' + b.text);
      case 'criteria': return plain((b.title || '') + ' ' + (b.code || '') + ' ' + b.items.map(function (it) { return typeof it === 'string' ? it : it[0] + '. ' + it[1] + ' ' + (it[2] || []).join(' ') + ' ' + (it[3] || ''); }).join(' ') + ' ' + (b.specifiers || []).map(function (x) { return x[0] + ' ' + x[1]; }).join(' ') + ' ' + (b.note || ''));
      case 'ladder': return plain((b.title || '') + ' ' + b.rows.map(function (r) { return r.label + ' ' + r.span + ' ' + (r.note || ''); }).join(' ') + ' ' + (b.note || ''));
      case 'flow': return plain((b.title || '') + ' ' + b.steps.map(function (s) { return s[0] + ' ' + (s[1] || ''); }).join(' ') + ' ' + (b.note || ''));
      case 'compare': return plain((b.title || '') + ' ' + b.items.map(function (it) { return it.title + ' ' + it.points.join(' '); }).join(' '));
    }
    return '';
  }

  function tocHTML(ch) {
    var n = 0;
    return ch.guide.parts.map(function (pt) {
      if (!pt.sections.some(function (s) { return s.blocks.length; })) { n += pt.sections.length; return ''; }
      return '<p class="toc__part">' + esc(pt.title) + '</p><ol>' + pt.sections.map(function (s) {
        n++;
        if (!s.blocks.length) return '';
        return '<li><a href="#/c/' + ch.id + '/guide/' + s.id + '" data-sec="' + s.id + '"><span class="toc__n">' + ch.number + '.' + n + '</span><span>' + esc(s.title) + '</span></a></li>';
      }).join('') + '</ol>';
    }).join('');
  }

  function renderGuide(ch, target) {
    var key = 'guide:' + ch.id;
    if (view.key === key) { focusTarget(target); return; }
    var n = 0;
    var body = ch.guide.parts.map(function (pt, pi) {
      if (!pt.sections.some(function (s) { return s.blocks.length; })) { n += pt.sections.length; return ''; }
      return '<div class="g-part"><p>Part ' + (pi + 1) + '</p><h2>' + esc(pt.title) + '</h2></div>' +
        pt.sections.map(function (s) {
          n++;
          if (!s.blocks.length) return '';
          var bk = 'g:' + ch.id + '/' + s.id;
          return '<section class="g-sec" id="' + s.id + '" aria-labelledby="' + s.id + '-h"><div class="g-sec__head"><h3 id="' + s.id + '-h"><span class="g-n">' + ch.number + '.' + n + '</span><span>' + esc(s.title) + '</span></h3>' +
            bookmarkBtn(bk, '#/c/' + ch.id + '/guide/' + s.id, s.title, 'Chapter ' + ch.number + ' cases & updates') + '</div>' +
            (s.pages ? '<p class="g-pages">DSM-5-TR p' + (String(s.pages).match(/[–-]/) ? 'p' : '') + '. ' + esc(s.pages) + '</p>' : '') +
            s.blocks.map(function (b, i) { return blockHTML(b, s.id + '--' + i); }).join('') + '</section>';
        }).join('');
    }).join('');
    var g = ch.guide;
    var intro = '<p class="reading__intro">' + (sectionCount(ch) ? 'The chapter’s clinical vignettes and post-publication updates, section by section. Read each vignette, make the diagnosis, then compare with the teaching point.' : 'This chapter has no clinical vignettes or post-publication updates. Its high-yield list, cards, board vignettes and drills are in the chapter menu.') + '</p>';
    var html = chapterHead(ch, 'guide') +
      '<div class="wrap guide">' +
        '<nav class="toc" aria-label="Chapter sections">' + tocHTML(ch) + '</nav>' +
        '<div class="reading">' +
          '<div class="toc-mobile"><details><summary>Jump to a section</summary><nav class="toc" aria-label="Chapter sections">' + tocHTML(ch) + '</nav></details></div>' +
          intro + body +
        '</div>' +
      '</div>';
    setView(key, html, focusTarget);
    bindBookmarks(main);
    document.title = 'Ch ' + ch.number + ' cases & updates — ' + APP;
    main.querySelectorAll('.g-sec').forEach(function (s) { linkTerms(s); });

    // close the mobile TOC after choosing a section
    main.querySelectorAll('.toc-mobile a').forEach(function (a) {
      a.addEventListener('click', function () { var d = a.closest('details'); if (d) d.open = false; });
    });

    // scrollspy
    if ('IntersectionObserver' in window) {
      var links = main.querySelectorAll('.toc a[data-sec]');
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) {
            links.forEach(function (a) { a.classList.toggle('is-current', a.getAttribute('data-sec') === e.target.id); });
          }
        });
      }, { rootMargin: '-' + (headerH() + 10) + 'px 0px -70% 0px' });
      main.querySelectorAll('.g-sec').forEach(function (s) { io.observe(s); });
      view.cleanup = function () { io.disconnect(); };
    }
    if (SP.hooks && SP.hooks.guide) SP.hooks.guide(ch, main);
    if (target) setTimeout(function () { focusTarget(target); }, 30);
  }

  function headerH() { var t = document.querySelector('.topbar'); return t ? t.offsetHeight : 64; }

  function focusTarget(target) {
    if (!target) return;
    var el = document.getElementById(target);
    if (!el) return;
    var tocm = main.querySelector('.toc-mobile');
    var extra = tocm && getComputedStyle(tocm).display !== 'none' ? tocm.offsetHeight : 0;
    var y = el.getBoundingClientRect().top + window.pageYOffset - headerH() - extra - 24;
    window.scrollTo({ top: y, behavior: reduceMotion() ? 'auto' : 'smooth' });
    if (target.indexOf('--') > -1) {
      el.classList.add('is-flash');
      setTimeout(function () { el.classList.remove('is-flash'); }, 1800);
    }
  }


  /* ---------- high yield ---------- */
  function renderHY(ch, target) {
    var key = 'hy:' + ch.id;
    if (view.key === key) { focusTarget(target); return; }
    var quiz = store.get('hyQuiz', false);
    var topics = (ch.highYield || []).map(function (t) {
      return '<section class="hy-topic" id="' + t.id + '"><h2>' + esc(t.topic) + '</h2><ul>' +
        t.items.map(function (it, i) { return '<li id="' + t.id + '--' + i + '">' + fmt(it) + '</li>'; }).join('') + '</ul></section>';
    }).join('');
    var html = chapterHead(ch, 'high-yield') +
      '<div class="wrap hy-page' + (quiz ? ' quiz-on' : '') + '">' +
        '<div class="hy-tools"><label class="switch"><input type="checkbox" id="hy-quiz"' + (quiz ? ' checked' : '') + '> Hide key facts</label>' +
        '<p>With key facts hidden, each bold fact becomes a blank. Say the answer, then tap the blank to check.</p>' +
        '<a class="btn hy-tools__print" href="#/c/' + ch.id + '/handout">Create PDF</a><a class="btn" href="#/c/' + ch.id + '/summary">One-page summary</a><a class="btn" href="#/teach" id="hy-teach">Present</a><span id="hy-listen-slot"></span></div>' +
        '<div class="hy-grid">' + topics + '</div>' +
      '</div>';
    setView(key, html, focusTarget);
    document.title = 'Ch ' + ch.number + ' high yield — ' + APP;
    main.querySelectorAll('.hy-topic').forEach(function (t) { linkTerms(t, { skip: 'strong' }); });
    var page = main.querySelector('.hy-page');
    var toggle = main.querySelector('#hy-quiz');
    function applyQuiz(on) {
      page.classList.toggle('quiz-on', on);
      page.querySelectorAll('.hy-topic strong').forEach(function (s) {
        s.classList.remove('is-revealed');
        if (on) { s.setAttribute('tabindex', '0'); s.setAttribute('role', 'button'); s.setAttribute('aria-label', 'Hidden fact, press to reveal'); }
        else { s.removeAttribute('tabindex'); s.removeAttribute('role'); s.removeAttribute('aria-label'); }
      });
    }
    applyQuiz(quiz);
    toggle.addEventListener('change', function () { store.set('hyQuiz', toggle.checked); applyQuiz(toggle.checked); });
    var hyT = main.querySelector('#hy-teach'); if (hyT) hyT.addEventListener('click', function () { var tp = teachPrefs(); tp.chs = [ch.id]; tp.counts = { hy: 'all' }; tp.order = 'order'; tp.timer = 0; store.set('teachPrefs', tp); });
    function reveal(s) { s.classList.toggle('is-revealed'); if (s.classList.contains('is-revealed')) s.removeAttribute('aria-label'); }
    page.addEventListener('click', function (e) {
      var s = e.target.closest('strong');
      if (s && page.classList.contains('quiz-on')) reveal(s);
    });
    page.addEventListener('keydown', function (e) {
      var s = e.target.closest && e.target.closest('strong');
      if (s && page.classList.contains('quiz-on') && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); reveal(s); }
    });
    if (SP.hooks && SP.hooks.hy) SP.hooks.hy(ch, main);
    if (target) setTimeout(function () { focusTarget(target); }, 30);
  }


  /* ---------- card player (decks, daily review, mistakes) ----------
     o.queue    array of card keys (mutated when o.consume is true)
     o.consume  true: rated cards leave the queue (Again puts them back a few cards later)
     o.mode     'srs' rates with Again/Hard/Good/Easy; 'mistakes' clears a case when answered correctly
     o.source   show the chapter and deck on each card
     o.done     function(stats) returning the end-of-session HTML
     o.after    called after every change (to refresh tallies) */
  var LETTERS = 'ABCDE';
  function Player(area, o) {
    var st = { pos: o.pos || 0, flipped: false, chosen: null, conf: null, part: 0, ok0: null, rev: {} };
    var stats = { rated: 0, again: 0, right: 0, wrong: 0, cleared: 0 };

    function cur() { return CARDS[o.queue[st.pos]]; }
    function statusLabel(key) {
      var s = SRS[key];
      if (!s) return 'New';
      if (s.d <= today()) return 'Due';
      return cardStatus(key) === 'mastered' ? 'Mastered' : 'Learning';
    }

    function draw() {
      if (o.after) o.after();
      if (!o.queue.length || st.pos >= o.queue.length) {
        area.innerHTML = o.done(stats);
        var again = area.querySelector('[data-restart]');
        if (again) again.addEventListener('click', function () { st.pos = 0; st.flipped = false; st.chosen = null; st.conf = null; st.part = 0; st.ok0 = null; st.rev = {}; draw(); });
        var rr = area.querySelector('[data-rerender]');
        if (rr) rr.addEventListener('click', function () { route(); });
        return;
      }
      var r = cur(), c0 = r.c, key = r.key, c = st.part && c0.then ? c0.then : c0, isCase = !!c.choices, twoStep = !!c0.then;
      var front, back;
      if (c0.letters) {
        var nOpen = c0.letters.filter(function (l, i) { return st.rev[i]; }).length;
        front = '<p class="mn-for">' + fmt(c0['for'] || '') + '</p><p class="mn-name">' + esc(c0.name) + '</p>' +
          '<ol class="mn-tiles">' + c0.letters.map(function (l, i) {
            var open = !!st.rev[i];
            return '<li><button type="button" class="mn-tile' + (open ? ' is-open' : '') + '" data-letter="' + i + '" aria-label="' + (open ? esc(l[0] + ': ' + plain(l[1])) : 'Letter ' + esc(l[0]) + ', tap to reveal') + '"><span class="mn-tile__l">' + esc(l[0]) + '</span><span class="mn-tile__w">' + (open ? fmt(l[1]) : '?') + '</span></button></li>';
          }).join('') + '</ol>' +
          '<p class="face__hint">' + (nOpen ? nOpen + ' of ' + c0.letters.length + ' revealed. ' : '') + 'Say each word aloud, then tap its letter to check. Flip for the details.</p>';
        back = '<p class="mn-for">' + fmt(c0['for'] || '') + '</p><p class="mn-name">' + esc(c0.name) + '</p><dl class="mn-list">' + c0.letters.map(function (l) {
          return '<dt>' + esc(l[0]) + '</dt><dd><b>' + fmt(l[1]) + '</b>' + (l[2] ? '<span>' + fmt(l[2]) + '</span>' : '') + '</dd>';
        }).join('') + '</dl>' + (c0.caveat ? '<p class="mn-caveat"><b>DSM check:</b> ' + fmt(c0.caveat) + '</p>' : '');
      } else if (isCase) {
        var partTag = twoStep ? '<p class="face__part">Part ' + (st.part + 1) + ' of 2' + (st.part ? ': same patient' : '') + '</p>' : '';
        var stemH = !st.part && c0.stem ? '<div class="face__stem">' + fmt(c0.stem) + '</div>' : '';
        front = partTag + stemH + '<p class="face__q">' + fmt(c.q) + '</p><ul class="choices">' + c.choices.map(function (ch2, i) {
          return '<li><button class="choice" type="button" data-choice="' + i + '"><span class="choice__key">' + LETTERS[i] + '</span><span>' + fmt(ch2) + '</span></button></li>';
        }).join('') + '</ul><p class="face__hint">Choose an answer to turn the card.</p>';
        var right = st.chosen === c.answer;
        var verdict = st.chosen == null ? '<p class="verdict">Answer</p>' :
          '<p class="verdict ' + (right ? 'is-right">Correct' : 'is-wrong">Not quite. You chose ' + LETTERS[st.chosen]) + '</p>';
        back = partTag + verdict + '<p class="face__recap">' + fmt(c.q) + '</p>' + choiceList(c.choices, c.answer, st.chosen, c.whyNot) + '<p class="face__why">' + fmt(c.why) + '</p>';
      } else {
        front = '<p class="face__q">' + fmt(c.q) + '</p><p class="face__hint">Tap the card or press Space to see the answer.</p>';
        back = '<p class="face__q face__q--small">' + fmt(c.q) + '</p><p class="face__a">' + fmt(c.a) + '</p>' + (c.why ? '<p class="face__why">' + fmt(c.why) + '</p>' : '');
      }
      if (confOn() && !st.flipped) {
        var confH = '<div class="conf" role="group" aria-label="How sure are you before you answer?"><span class="conf__lbl">How sure?</span>' +
          [[0, 'Guess'], [1, 'Unsure'], [2, 'Sure']].map(function (x) { return '<button type="button" class="conf__b' + (st.conf === x[0] ? ' is-on' : '') + '" data-conf="' + x[0] + '" aria-pressed="' + (st.conf === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>';
        if (isCase) front = front.replace('<ul class="choices">', confH + '<ul class="choices">'); else front += confH;
      }
      if (st.flipped && st.conf != null) back += '<p class="conf-note">' + confNote(isCase ? st.chosen === c.answer : null) + '</p>';
      var src = o.source ? '<span class="face__src">Ch ' + r.ch.number + ', ' + esc(r.deck.short) + '</span>' : '';
      var top = '<div class="face__top"><span class="face__tag c-' + r.deck.css + '">' + esc(c.tag || r.deck.short) + '</span>' + src + '<span class="face__status">' + esc(o.mode === 'mistakes' ? 'Missed ' + plural((MISTAKES[key] || { n: 1 }).n, 'time') : statusLabel(key)) + '</span></div>';

      var controls;
      if (!st.flipped) {
        controls = '<button class="btn btn--solid" type="button" id="flip">' + (isCase ? 'Show answer' : 'Flip card') + '</button>';
      } else if (twoStep && !st.part) {
        controls = '<button class="btn btn--solid" type="button" id="part2">Part 2 of 2</button>';
      } else if (o.mode === 'mistakes') {
        var ok = st.chosen === c.answer && st.ok0 !== false;
        controls = '<p class="cleared ' + (ok ? 'is-right' : 'is-wrong') + '">' + (ok ? 'Cleared from your mistakes.' : 'This question stays in your mistakes.') + '</p><button class="btn btn--solid" type="button" id="next-m">Next question</button>';
      } else {
        var s = SRS[key];
        var allOk = st.chosen === c.answer && st.ok0 !== false;
        var suggest = isCase && st.chosen != null ? (allOk ? (st.conf === 0 ? 2 : st.conf === 2 ? 4 : 3) : 1) : (st.conf === 0 ? 2 : st.conf === 2 ? 3 : 0);
        controls = '<div class="rate" role="group" aria-label="How well did you know this?">' + [[1, 'Again'], [2, 'Hard'], [3, 'Good'], [4, 'Easy']].map(function (g) {
          return '<button class="btn rate__b rate__b--' + g[0] + (suggest === g[0] ? ' is-suggested' : '') + '" type="button" data-rate="' + g[0] + '"><span>' + g[1] + '</span><small>' + ivLabel(srsNext(s, g[0]).i) + '</small></button>';
        }).join('') + '</div>';
      }
      var canPrev = !o.consume && st.pos > 0;
      var canNext = !o.consume && st.pos < o.queue.length - 1;
      area.innerHTML =
        '<div class="stage"><div class="flashcard' + (st.flipped ? ' is-flipped' : '') + '" id="fc" tabindex="0" role="group" aria-roledescription="flashcard" aria-label="Card ' + (st.pos + 1) + ' of ' + o.queue.length + (st.flipped ? ', answer side' : ', question side') + '">' +
          '<div class="face face--front c-' + r.deck.css + '"' + (st.flipped ? ' aria-hidden="true"' : '') + '>' + top + front + '</div>' +
          '<div class="face face--back c-' + r.deck.css + '"' + (st.flipped ? '' : ' aria-hidden="true"') + '>' + top + back + '</div>' +
        '</div></div>' +
        '<div class="card-nav">' +
          (o.consume ? '<span class="card-nav__pos">' + plural(o.queue.length - st.pos, 'card') + ' left</span>' :
            '<button class="btn" type="button" id="prev"' + (canPrev ? '' : ' disabled') + '>Previous</button><span class="card-nav__pos">Card ' + (st.pos + 1) + ' of ' + o.queue.length + '</span>') +
          '<div class="card-nav__main">' + controls + '</div>' +
          (o.consume ? '' : '<button class="btn" type="button" id="next"' + (canNext ? '' : ' disabled') + '>Next</button>') +
        '</div>';
      area.querySelectorAll('.face').forEach(function (f) { linkTerms(f, { skip: '.choice, .face__top, .verdict, .mn-list, .mn-tiles, .mn-name' }); });

      var fc = area.querySelector('#fc');
      fc.addEventListener('click', function (e) {
        if (e.target.closest('.gl')) return;
        var lt = e.target.closest('[data-letter]');
        if (lt) { st.rev[+lt.getAttribute('data-letter')] = true; draw(); refocus(); return; }
        var cb = e.target.closest('[data-conf]');
        if (cb) { var cv = parseInt(cb.getAttribute('data-conf'), 10); st.conf = st.conf === cv ? null : cv; draw(); refocus(); return; }
        var b = e.target.closest('[data-choice]');
        if (b) { choose(parseInt(b.getAttribute('data-choice'), 10)); return; }
        if (isCase && !st.flipped) return;
        if (o.mode === 'mistakes' && st.flipped) return;
        flip();
      });
      bind('#prev', function () { go(-1); });
      bind('#next', function () { go(1); });
      bind('#flip', function () { if (isCase && !st.flipped) { st.flipped = true; st.chosen = null; draw(); refocus(); } else flip(); });
      bind('#next-m', advanceMistake);
      bind('#part2', toPart2);
      area.querySelectorAll('[data-rate]').forEach(function (b) { b.addEventListener('click', function () { rate(parseInt(b.getAttribute('data-rate'), 10)); }); });
    }
    function choiceList(choices, answer, chosen, whyNot) {
      return '<ul class="choices choices--static">' + choices.map(function (ch2, i) {
        var cls = i === answer ? ' is-correct' : (i === chosen ? ' is-wrong' : '');
        var note = i === answer ? '<span class="choice__note">Correct answer</span>' : (i === chosen ? '<span class="choice__note">Your answer</span>' : '');
        var wn = whyNot && whyNot[i] ? '<span class="choice__why">' + fmt(whyNot[i]) + '</span>' : '';
        return '<li><div class="choice' + cls + '"><span class="choice__key">' + LETTERS[i] + '</span><span>' + fmt(ch2) + note + wn + '</span></div></li>';
      }).join('') + '</ul>';
    }
    function toPart2() { st.ok0 = st.chosen === CARDS[o.queue[st.pos]].c.answer; st.part = 1; st.flipped = false; st.chosen = null; draw(); refocus(); var a = area.querySelector('.flashcard'); if (a && a.scrollIntoView) a.scrollIntoView({ block: 'nearest' }); }
    function confNote(ok) {
      var lbl = ['a guess', 'unsure', 'sure'][st.conf];
      if (ok === true) return st.conf === 0 ? 'Right, but it was a guess: it stays on your weak-spot list until you get it right when sure.' : 'You were ' + lbl + ' and right.';
      if (ok === false) return st.conf === 2 ? 'You were sure and it was wrong. These “falsely confident” answers are the most important ones to fix.' : 'You were ' + lbl + '.';
      return 'You said ' + lbl + '. Rate honestly: Again if the answer surprised you.';
    }
    function bind(sel, fn) { var el = area.querySelector(sel); if (el) el.addEventListener('click', fn); }
    function flip() { st.flipped = !st.flipped; draw(); refocus(); }
    function choose(i) {
      var r = cur(); st.chosen = i; st.flipped = true;
      var Q = st.part && r.c.then ? r.c.then : r.c;
      if (r.c.then && !st.part) { draw(); refocus(); return; }
      var ok = i === Q.answer && st.ok0 !== false;
      if (ok) stats.right++; else stats.wrong++;
      logAnswer(r.key, ok, st.conf);
      if (o.mode === 'mistakes') {
        if (ok) { clearMistake(r.key); stats.cleared++; rateCard(r.key, 3); }
        else { addMistake(r.key, 'mistakes'); rateCard(r.key, 1); }
      } else if (!ok) addMistake(r.key, 'cards');
      draw(); refocus();
    }
    function go(d) {
      var np = st.pos + d;
      if (np < 0 || np >= o.queue.length) return;
      st.pos = np; st.flipped = false; st.chosen = null; st.conf = null; st.part = 0; st.ok0 = null; st.rev = {}; draw(); refocus();
    }
    function rate(g) {
      var r = cur(); if (!r) return;
      rateCard(r.key, g);
      if (!r.c.choices) logAnswer(r.key, g > 1, st.conf);
      stats.rated++; if (g === 1) stats.again++;
      st.flipped = false; st.chosen = null; st.conf = null; st.part = 0; st.ok0 = null; st.rev = {};
      if (o.consume) {
        var k = o.queue.splice(st.pos, 1)[0];
        if (g === 1) o.queue.splice(Math.min(st.pos + 4, o.queue.length), 0, k);
      } else {
        st.pos++;
      }
      draw(); refocus();
    }
    function advanceMistake() {
      st.flipped = false; st.chosen = null; st.conf = null; st.part = 0; st.ok0 = null; st.rev = {};
      o.queue.splice(st.pos, 1);
      draw(); refocus();
    }
    function refocus() { var fc = area.querySelector('#fc'); if (fc) fc.focus({ preventScroll: true }); }

    function onKey(e) {
      if (e.target.matches && e.target.matches('input, textarea, select')) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      var r = cur(); if (!r) return;
      var c = st.part && r.c.then ? r.c.then : r.c, k = e.key;
      if (r.c.then && !st.part && st.flipped && (k === 'Enter' || k === ' ' || k === 'ArrowRight')) { e.preventDefault(); toPart2(); return; }
      if (k === ' ' || k === 'Enter') {
        if (e.target.closest && e.target.closest('button, a, .gl') && e.target.id !== 'fc') return;
        if (o.mode === 'mistakes' && st.flipped) { e.preventDefault(); advanceMistake(); return; }
        if (c.choices && !st.flipped) return;
        e.preventDefault(); flip();
      } else if (k === 'ArrowRight') {
        if (o.mode === 'mistakes' && st.flipped) { e.preventDefault(); advanceMistake(); }
        else if (!o.consume) { e.preventDefault(); go(1); }
      } else if (k === 'ArrowLeft' && !o.consume) { e.preventDefault(); go(-1); }
      else if (c.choices && !st.flipped && /^[a-e]$/i.test(k)) {
        var i = 'abcde'.indexOf(k.toLowerCase()); if (i < c.choices.length) { e.preventDefault(); choose(i); }
      } else if (st.flipped && o.mode !== 'mistakes' && !(r.c.then && !st.part) && /^[1-4]$/.test(k)) { e.preventDefault(); rate(parseInt(k, 10)); }
    }
    document.addEventListener('keydown', onKey);
    draw();
    return { destroy: function () { document.removeEventListener('keydown', onKey); }, redraw: draw };
  }

  function tallyHTML(t, label) {
    var tot = t.total || 1;
    return '<span><b>' + t.fresh + '</b> new</span><span><b>' + t.learning + '</b> learning</span><span><b>' + t.mastered + '</b> mastered</span>' +
      '<div class="tally__bar" role="img" aria-label="' + esc(label || '') + ' ' + t.mastered + ' mastered and ' + t.learning + ' learning out of ' + t.total + '"><span class="tally__known" style="width:' + (t.mastered / tot * 100) + '%"></span><span class="tally__learn" style="width:' + (t.learning / tot * 100) + '%"></span></div>' +
      '<span><b>' + t.due + '</b> due today</span>';
  }
  function kbdHelp(cases) {
    return '<p class="kbd-help"><kbd>Space</kbd> flip' + (cases ? ' <kbd>A</kbd>\u2013<kbd>E</kbd> answer' : '') + ' <kbd>1</kbd>\u2013<kbd>4</kbd> rate Again, Hard, Good, Easy</p>';
  }

  /* ---------- deck view ---------- */
  var deckSessions = {};
  function renderCards(ch, deckKey, cardId) {
    var deck = modeBy(deckKey);
    if (!deck || !deck.deck) return renderMissing();
    var keys = deckKeys(ch, deck.key);
    var sKey = ch.id + '/' + deck.key;
    var prefs = store.get('deckPrefs', { mode: 'study' });
    if (prefs.mode !== 'study' && prefs.mode !== 'order' && prefs.mode !== 'shuffle') prefs.mode = 'study';
    var S = deckSessions[sKey] || (deckSessions[sKey] = { mode: prefs.mode, queue: null, pos: 0 });

    function build() {
      if (S.mode === 'study') {
        var due = keys.filter(isDue).sort(function (a, b) { return SRS[a].d - SRS[b].d; });
        var fresh = keys.filter(function (k) { return !SRS[k]; });
        S.queue = due.concat(fresh);
      } else if (S.mode === 'shuffle') S.queue = shuffle(keys.slice());
      else S.queue = keys.slice();
      S.pos = 0;
    }
    if (cardId) {
      var want = sKey + '/' + cardId;
      if (keys.indexOf(want) > -1) { S.mode = 'order'; S.queue = keys.slice(); S.pos = keys.indexOf(want); }
    } else if (!S.queue) build();

    var key = 'cards:' + sKey;
    var html = chapterHead(ch, deck.key) +
      '<div class="wrap cards-page c-' + deck.css + '">' +
        '<div class="deck-bar"><div class="deck-bar__opts">' +
          '<label class="select"><span>Show</span><select id="opt-mode">' +
            '<option value="study"' + (S.mode === 'study' ? ' selected' : '') + '>Due and new cards</option>' +
            '<option value="order"' + (S.mode === 'order' ? ' selected' : '') + '>All cards in order</option>' +
            '<option value="shuffle"' + (S.mode === 'shuffle' ? ' selected' : '') + '>All cards, shuffled</option>' +
          '</select></label>' +
        '</div><div class="deck-bar__right">' + '<a class="btn btn--small" href="#/teach" id="opt-teach">Present in teaching mode</a>' + '<button class="link-btn" type="button" id="opt-reset">Reset this deck</button></div></div>' +
        '<div class="tally" id="tally"></div>' +
        '<div id="card-area" aria-live="polite"></div>' + kbdHelp(deck.key === 'cases') +
      '</div>';
    setView(key, html, null, { keepScroll: view.key === key });
    document.title = 'Ch ' + ch.number + ' ' + deck.label.toLowerCase() + ' — ' + APP;
    var tally = main.querySelector('#tally');
    var player;
    function start() {
      if (player) player.destroy();
      player = Player(main.querySelector('#card-area'), {
        queue: S.queue, pos: S.pos, consume: S.mode === 'study', mode: 'srs',
        after: function () { tally.innerHTML = tallyHTML(tallyKeys(keys), deck.label); },
        done: function (stats) {
          if (S.mode === 'study') {
            var t = tallyKeys(keys);
            return '<div class="empty"><h2>' + (stats.rated ? 'Deck done for today' : 'Nothing due in this deck') + '</h2><p>' +
              (stats.rated ? 'You reviewed ' + plural(stats.rated, 'card') + '. ' : '') + 'Cards come back when they are due. ' +
              (t.total - t.fresh ? 'Switch to \u201cAll cards\u201d to keep practicing.' : '') + '</p><a class="btn btn--solid" href="#/review">Go to daily review</a></div>';
          }
          return '<div class="empty"><h2>End of the deck</h2><p>You went through all ' + keys.length + ' cards.</p><button class="btn btn--solid" type="button" data-restart>Start again</button></div>';
        }
      });
    }
    start();
    main.querySelector('#opt-mode').addEventListener('change', function (e) {
      S.mode = e.target.value; store.set('deckPrefs', { mode: S.mode }); build(); start();
    });
    var tl = main.querySelector('#opt-teach');
    if (tl) tl.addEventListener('click', function () { var tp = teachPrefs(); tp.chs = [ch.id]; tp.counts = {}; tp.counts[deck.key === 'cases' ? 'mcq' : deck.key] = 'all'; tp.order = 'order'; tp.timer = 0; store.set('teachPrefs', tp); });
    main.querySelector('#opt-reset').addEventListener('click', function () {
      if (!window.confirm('Clear the review schedule for every card in this deck? They will all become new cards again.')) return;
      keys.forEach(function (k) { delete SRS[k]; }); saveSRS(); updateNavBadges(); build(); start();
    });
    view.cleanup = function () { if (player) player.destroy(); };
  }

  /* ---------- daily review ---------- */
  function newCardsFor(scope) {
    var out = [];
    allChapters().forEach(function (ch) {
      if (scope !== 'all' && ch.id !== scope) return;
      var lists = DECKS.map(function (d) { return deckKeys(ch, d.key).filter(function (k) { return !SRS[k]; }); });
      var more = true, i = 0;
      while (more) { more = false; lists.forEach(function (l) { if (i < l.length) { out.push(l[i]); more = true; } }); i++; }
    });
    return out;
  }
  function renderReview(scopeArg) {
    var prefs = reviewPrefs();
    if (scopeArg) { prefs.scope = chapter(scopeArg) ? scopeArg : 'all'; store.set('reviewPrefs', prefs); }
    var scope = prefs.scope || 'all';
    if (scope !== 'all' && !chapter(scope)) scope = 'all';
    function inScope(r) { return scope === 'all' || r.ch.id === scope; }
    var due = CARD_LIST.filter(function (r) { return inScope(r) && isDue(r.key); }).map(function (r) { return r.key; });
    shuffle(due); due.sort(function (a, b) { return SRS[a].d - SRS[b].d; });
    var quota = Math.max(0, prefs.newPerDay - newSeenToday());
    var fresh = newCardsFor(scope).slice(0, quota);
    var queue = due.concat(fresh);
    var scopeOpts = '<option value="all"' + (scope === 'all' ? ' selected' : '') + '>All chapters</option>' + allChapters().map(function (ch) {
      return '<option value="' + ch.id + '"' + (scope === ch.id ? ' selected' : '') + '>Chapter ' + ch.number + '</option>';
    }).join('');
    var newOpts = [0, 10, 20, 40, 80].map(function (n) { return '<option value="' + n + '"' + (prefs.newPerDay === n ? ' selected' : '') + '>' + n + ' new a day</option>'; }).join('');
    var html = '<div class="wrap page">' +
      '<header class="page__head"><h1>Daily review</h1><p>Cards that are due come first, then new cards up to your daily limit. Rate how well you knew each one: <b>Again</b> brings it back in a few cards, <b>Hard</b>, <b>Good</b> and <b>Easy</b> push it further into the future.</p></header>' +
      '<div class="deck-bar"><div class="deck-bar__opts">' +
        '<label class="select"><span>Chapters</span><select id="rv-scope">' + scopeOpts + '</select></label>' +
        '<label class="select"><span>New cards</span><select id="rv-new">' + newOpts + '</select></label>' +
      '</div><span class="deck-bar__count">' + plural(due.length, 'due card') + ', ' + plural(fresh.length, 'new card') + '</span></div>' +
      '<div id="card-area" aria-live="polite"></div>' + kbdHelp(true) + '</div>';
    setView('review:' + scope, html);
    document.title = 'Daily review — ' + APP;
    var player = Player(main.querySelector('#card-area'), {
      queue: queue, consume: true, mode: 'srs', source: true,
      done: function (stats) {
        var next = null;
        CARD_LIST.forEach(function (r) { if (inScope(r) && SRS[r.key] && SRS[r.key].d > today() && (next === null || SRS[r.key].d < next)) next = SRS[r.key].d; });
        var when = next === null ? '' : 'Your next cards are due ' + (next - today() === 1 ? 'tomorrow' : 'in ' + (next - today()) + ' days') + '. ';
        var remainingNew = newCardsFor(scope).length;
        return '<div class="empty"><h2>' + (stats.rated ? 'Review complete' : 'Nothing due right now') + '</h2><p>' +
          (stats.rated ? 'You reviewed ' + plural(stats.rated, 'card') + (stats.again ? ' and marked ' + stats.again + ' to see again' : '') + '. ' : '') + when +
          (remainingNew && !quota ? 'You have reached today’s new-card limit; raise it above to keep going.' : '') + '</p>' +
          '<div class="empty__actions"><a class="btn btn--solid" href="#/exam">Take a practice exam</a><a class="btn" href="#/mistakes">Review mistakes</a></div></div>';
      }
    });
    view.cleanup = function () { player.destroy(); };
    main.querySelector('#rv-scope').addEventListener('change', function (e) {
      var p = reviewPrefs(); p.scope = e.target.value; store.set('reviewPrefs', p);
      var target = '#/review' + (e.target.value === 'all' ? '' : '/' + e.target.value);
      if (location.hash === target) renderReview(); else location.hash = target;
    });
    main.querySelector('#rv-new').addEventListener('change', function (e) { var p = reviewPrefs(); p.newPerDay = parseInt(e.target.value, 10); store.set('reviewPrefs', p); updateNavBadges(); renderReview(); });
  }

  /* ---------- mistakes ---------- */
  function renderMistakes() {
    var keys = mistakeKeys();
    var list = keys.map(function (k) {
      var r = CARDS[k];
      return '<li class="mk"><div class="mk__meta"><span class="kind c-case">Ch ' + r.ch.number + ', ' + esc(r.c.tag || 'Case') + '</span><span>Missed ' + plural(MISTAKES[k].n, 'time') + '</span></div>' +
        '<p class="mk__q">' + esc(plain(r.c.q)) + '</p><button class="link-btn" type="button" data-remove="' + esc(k) + '">Remove</button></li>';
    }).join('');
    var html = '<div class="wrap page">' +
      '<header class="page__head"><h1>Mistakes</h1><p>Every board question you answer incorrectly, in the decks, daily review or an exam, lands here. Answer it correctly to clear it.</p></header>' +
      (keys.length ? '<div class="deck-bar"><span class="deck-bar__count">' + plural(keys.length, 'question') + ' to revisit</span><button class="link-btn" type="button" id="mk-clear">Clear all mistakes</button></div><div id="card-area" aria-live="polite"></div>' +
        '<details class="mk-list"><summary>See all ' + plural(keys.length, 'missed question') + '</summary><ul>' + list + '</ul></details>'
        : '<div class="empty"><h2>No mistakes yet</h2><p>Questions you get wrong will collect here so you can come back to them.</p><div class="empty__actions"><a class="btn btn--solid" href="#/exam">Take a practice exam</a><a class="btn" href="#/review">Daily review</a></div></div>') +
      '</div>';
    setView('mistakes', html);
    document.title = 'Mistakes — ' + APP;
    if (!keys.length) return;
    var queue = shuffle(keys.slice());
    var player = Player(main.querySelector('#card-area'), {
      queue: queue, consume: true, mode: 'mistakes', source: true,
      done: function (stats) {
        var left = mistakeKeys().length;
        return '<div class="empty"><h2>' + (left ? 'Round finished' : 'Mistakes cleared') + '</h2><p>You cleared ' + plural(stats.cleared, 'question') + (left ? '; ' + plural(left, 'question') + ' still to revisit.' : '.') + '</p>' +
          (left ? '<button class="btn btn--solid" type="button" data-rerender>Go again</button>' : '<a class="btn btn--solid" href="#/exam">Take a practice exam</a>') + '</div>';
      }
    });
    view.cleanup = function () { player.destroy(); };
    main.querySelector('#mk-clear').addEventListener('click', function () {
      if (!window.confirm('Remove every case from your mistakes?')) return;
      MISTAKES = {}; saveMistakes(); renderMistakes();
    });
    main.querySelectorAll('[data-remove]').forEach(function (b) {
      b.addEventListener('click', function () { clearMistake(b.getAttribute('data-remove')); b.closest('li').remove(); });
    });
  }

  /* ---------- exam mode ---------- */
  var SECS_PER_Q = 90;
  function caseKeys(chIds) {
    var out = [];
    chIds.forEach(function (id) { var ch = chapter(id); if (ch) out = out.concat(deckKeys(ch, 'cases'), deckKeys(ch, 'vignettes')); });
    return out;
  }
  function renderExamSetup() {
    var chs = allChapters();
    var active = store.get('exam', null);
    var hist = store.get('examHistory', []);
    var prefs = store.get('examPrefs', { chapters: chs.map(function (c) { return c.id; }), count: 20, timed: true });
    var html = '<div class="wrap page exam-setup">' +
      '<header class="page__head"><h1>Board-style exam</h1><p>Single-best-answer board questions drawn at random from the chapters you choose. Answer choices are shuffled. Timed exams allow ' + SECS_PER_Q + ' seconds per question, about board pace.</p></header>' +
      (active ? '<div class="banner"><p>You have an exam in progress: ' + plural(active.items.length, 'question') + ', ' + active.items.filter(function (x) { return x.a != null; }).length + ' answered.</p><div class="empty__actions"><a class="btn btn--solid" href="#/exam/run">Resume exam</a><button class="btn" type="button" id="ex-discard">Discard it</button></div></div>' : '') +
      '<form class="exam-form" id="ex-form" onsubmit="return false">' +
        '<fieldset><legend>Chapters</legend>' + chs.map(function (ch) {
          return '<label class="check"><input type="checkbox" name="ch" value="' + ch.id + '"' + (prefs.chapters.indexOf(ch.id) > -1 ? ' checked' : '') + '> Chapter ' + ch.number + ': ' + esc(ch.short || ch.title) + ' <span class="muted">(' + ((ch.cases || []).length + (ch.vignettes || []).length) + ' questions)</span></label>';
        }).join('') + '</fieldset>' +
        '<fieldset><legend>Questions</legend><div class="seg">' + [10, 20, 40, 0].map(function (n) {
          return '<label><input type="radio" name="count" value="' + n + '"' + (prefs.count === n ? ' checked' : '') + '><span>' + (n ? n : 'All') + '</span></label>';
        }).join('') + '</div></fieldset>' +
        '<fieldset><legend>Timing</legend><div class="seg">' +
          '<label><input type="radio" name="timed" value="1"' + (prefs.timed ? ' checked' : '') + '><span>Timed</span></label>' +
          '<label><input type="radio" name="timed" value="0"' + (!prefs.timed ? ' checked' : '') + '><span>Untimed</span></label>' +
        '</div></fieldset>' +
        '<p class="exam-form__sum" id="ex-sum"></p>' +
        '<button class="btn btn--solid" type="button" id="ex-start">Start exam</button>' +
      '</form>' +
      (hist.length ? '<section class="exam-hist"><h2>Past exams</h2><div class="table-wrap"><table><thead><tr><th scope="col">Date</th><th scope="col">Chapters</th><th scope="col">Score</th><th scope="col">Time</th><th scope="col"><span class="sr-only">Results</span></th></tr></thead><tbody>' +
        hist.map(function (h) {
          return '<tr><td>' + fmtDate(h.at) + '</td><td>' + h.chapters.map(function (id) { var c = chapter(id); return c ? c.number : id; }).join(', ') + '</td><td><b>' + pct(h.score, h.total) + '%</b> (' + h.score + '/' + h.total + ')</td><td>' + fmtClock(h.used) + '</td><td><a href="#/exam/results/' + h.id + '">Results</a></td></tr>';
        }).join('') + '</tbody></table></div></section>' : '') +
      '</div>';
    setView('exam', html);
    document.title = 'Exam — ' + APP;
    var form = main.querySelector('#ex-form');
    function read() {
      var sel = Array.prototype.map.call(form.querySelectorAll('input[name=ch]:checked'), function (i) { return i.value; });
      var count = parseInt(form.querySelector('input[name=count]:checked').value, 10);
      var timed = form.querySelector('input[name=timed]:checked').value === '1';
      var pool = caseKeys(sel).length;
      var n = count ? Math.min(count, pool) : pool;
      return { chapters: sel, count: count, timed: timed, n: n, pool: pool };
    }
    function summary() {
      var r = read();
      main.querySelector('#ex-sum').textContent = r.pool ? plural(r.n, 'question') + ' from ' + plural(r.chapters.length, 'chapter') + (r.timed ? ', ' + fmtClock(r.n * SECS_PER_Q) + ' on the clock.' : ', no time limit.') : 'Choose at least one chapter.';
      main.querySelector('#ex-start').disabled = !r.pool;
    }
    form.addEventListener('change', summary); summary();
    main.querySelector('#ex-start').addEventListener('click', function () {
      var r = read(); if (!r.pool) return;
      if (store.get('exam', null) && !window.confirm('Starting a new exam discards the one in progress. Continue?')) return;
      store.set('examPrefs', { chapters: r.chapters, count: r.count, timed: r.timed });
      var picks = shuffle(caseKeys(r.chapters)).slice(0, r.n);
      var exam = {
        id: 'e' + Date.now().toString(36), at: Date.now(), chapters: r.chapters, timed: r.timed,
        limit: r.timed ? r.n * SECS_PER_Q : 0, cur: 0,
        items: picks.map(function (k) { return { k: k, o: shuffle(CARDS[k].c.choices.map(function (_, i) { return i; })), a: null, f: false }; })
      };
      store.set('exam', exam);
      location.hash = '#/exam/run';
    });
    var dis = main.querySelector('#ex-discard');
    if (dis) dis.addEventListener('click', function () { if (window.confirm('Discard the exam in progress?')) { store.del('exam'); renderExamSetup(); } });
  }

  function renderExamRun() {
    var ex = store.get('exam', null);
    if (!ex) { location.hash = '#/exam'; return; }
    ex.items = ex.items.filter(function (it) { return CARDS[it.k]; });
    var timer = null;
    var html = '<div class="wrap page exam-run">' +
      '<div class="exam-bar"><span class="exam-bar__pos" id="ex-pos"></span><span class="exam-bar__clock" id="ex-clock" role="timer" aria-live="off"></span>' +
        '<button class="btn" type="button" id="ex-flag" aria-pressed="false">Flag</button><button class="btn btn--solid" type="button" id="ex-submit">Submit<span class="lg"> exam</span></button></div>' +
      '<div class="exam-grid"><div class="exam-q" id="ex-q" aria-live="polite"></div><nav class="exam-nav" aria-label="Questions"><p class="exam-nav__title">Questions</p><div id="ex-nav" class="exam-nav__grid"></div>' +
        '<p class="exam-nav__key"><span class="dot dot--answered"></span>Answered <span class="dot dot--flag"></span>Flagged</p></nav></div></div>';
    setView('exam-run', html);
    document.title = 'Exam in progress — ' + APP;
    function save() { store.set('exam', ex); }
    function remaining() { return ex.limit - (Date.now() - ex.at) / 1000; }
    function draw() {
      var it = ex.items[ex.cur], r = CARDS[it.k], c = r.c;
      main.querySelector('#ex-pos').innerHTML = '<span class="lg">Question </span>' + (ex.cur + 1) + ' of ' + ex.items.length;
      var flag = main.querySelector('#ex-flag');
      flag.setAttribute('aria-pressed', String(it.f)); flag.textContent = it.f ? 'Flagged' : 'Flag';
      main.querySelector('#ex-q').innerHTML =
        '<p class="exam-q__meta">Chapter ' + r.ch.number + '</p>' + (c.stem ? '<div class="exam-q__stem">' + fmt(c.stem) + '</div>' : '') + '<p class="exam-q__stem">' + fmt(c.q) + '</p>' +
        '<ul class="choices" role="radiogroup" aria-label="Answer choices">' + it.o.map(function (orig, i) {
          var on = it.a === orig;
          return '<li><button class="choice' + (on ? ' is-picked' : '') + '" type="button" role="radio" aria-checked="' + on + '" data-pick="' + orig + '"><span class="choice__key">' + LETTERS[i] + '</span><span>' + fmt(c.choices[orig]) + '</span></button></li>';
        }).join('') + '</ul>' +
        '<div class="card-nav"><button class="btn" type="button" id="ex-prev"' + (ex.cur ? '' : ' disabled') + '>Previous</button>' +
        '<button class="btn btn--solid" type="button" id="ex-next">' + (ex.cur < ex.items.length - 1 ? 'Next' : 'Review and submit') + '</button></div>';
      linkTerms(main.querySelector('.exam-q__stem'));
      main.querySelector('#ex-nav').innerHTML = ex.items.map(function (x, i) {
        return '<button type="button" class="qn' + (x.a != null ? ' is-answered' : '') + (x.f ? ' is-flagged' : '') + (i === ex.cur ? ' is-current' : '') + '" data-go="' + i + '" aria-label="Question ' + (i + 1) + (x.a != null ? ', answered' : '') + (x.f ? ', flagged' : '') + '"' + (i === ex.cur ? ' aria-current="step"' : '') + '>' + (i + 1) + '</button>';
      }).join('');
      main.querySelectorAll('[data-pick]').forEach(function (b) {
        b.addEventListener('click', function () { it.a = parseInt(b.getAttribute('data-pick'), 10); save(); draw(); });
      });
      main.querySelectorAll('[data-go]').forEach(function (b) { b.addEventListener('click', function () { ex.cur = parseInt(b.getAttribute('data-go'), 10); save(); draw(); }); });
      main.querySelector('#ex-prev').addEventListener('click', function () { if (ex.cur) { ex.cur--; save(); draw(); } });
      main.querySelector('#ex-next').addEventListener('click', function () { if (ex.cur < ex.items.length - 1) { ex.cur++; save(); draw(); } else submit(false); });
    }
    function tick() {
      var el = main.querySelector('#ex-clock'); if (!el) return;
      if (!ex.limit) { el.textContent = 'Untimed, ' + fmtClock((Date.now() - ex.at) / 1000) + ' elapsed'; return; }
      var rem = remaining();
      el.innerHTML = fmtClock(rem) + '<span class="lg"> left</span>';
      el.classList.toggle('is-low', rem < 60);
      if (rem <= 0) submit(true);
    }
    function submit(expired) {
      if (!expired) {
        var open = ex.items.filter(function (x) { return x.a == null; }).length;
        var flagged = ex.items.filter(function (x) { return x.f; }).length;
        var msg = 'Submit the exam now?' + (open ? '\n' + plural(open, 'question') + ' unanswered.' : '') + (flagged ? '\n' + plural(flagged, 'question') + ' flagged.' : '');
        if (!window.confirm(msg)) return;
      }
      clearInterval(timer);
      var score = 0;
      ex.items.forEach(function (x) { var ok = x.a === CARDS[x.k].c.answer; if (ok) score++; else addMistake(x.k, 'exam'); if (x.a != null) logAnswer(x.k, ok, null); });
      var used = Math.round((Date.now() - ex.at) / 1000);
      if (ex.limit) used = Math.min(used, ex.limit);
      var rec = { id: ex.id, at: ex.at, chapters: ex.chapters, timed: ex.timed, limit: ex.limit, used: used, expired: !!expired, score: score, total: ex.items.length, items: ex.items.map(function (x) { return { k: x.k, o: x.o, a: x.a, f: x.f }; }) };
      var hist = store.get('examHistory', []);
      hist.unshift(rec); store.set('examHistory', hist.slice(0, 20));
      store.del('exam');
      location.hash = '#/exam/results/' + ex.id;
    }
    main.querySelector('#ex-flag').addEventListener('click', function () { var it = ex.items[ex.cur]; it.f = !it.f; save(); draw(); });
    main.querySelector('#ex-submit').addEventListener('click', function () { submit(false); });
    function onKey(e) {
      if (e.target.matches && e.target.matches('input, textarea, select')) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      var it = ex.items[ex.cur];
      if (/^[a-e]$/i.test(e.key)) { var i = 'abcde'.indexOf(e.key.toLowerCase()); if (i < it.o.length) { e.preventDefault(); it.a = it.o[i]; save(); draw(); } }
      else if (e.key === 'ArrowRight' && ex.cur < ex.items.length - 1) { e.preventDefault(); ex.cur++; save(); draw(); }
      else if (e.key === 'ArrowLeft' && ex.cur > 0) { e.preventDefault(); ex.cur--; save(); draw(); }
      else if (e.key === 'f' || e.key === 'F') { e.preventDefault(); it.f = !it.f; save(); draw(); }
    }
    document.addEventListener('keydown', onKey);
    draw(); tick();
    timer = setInterval(tick, 1000);
    view.cleanup = function () { clearInterval(timer); document.removeEventListener('keydown', onKey); };
  }

  function findExam(id) { var h = store.get('examHistory', []); for (var i = 0; i < h.length; i++) if (h[i].id === id) return h[i]; return null; }

  function renderExamResults(id) {
    var ex = findExam(id);
    if (!ex) { renderMissing(); return; }
    var items = ex.items.filter(function (x) { return CARDS[x.k]; });
    var byTopic = {}, byCh = {};
    items.forEach(function (x) {
      var r = CARDS[x.k], ok = x.a === r.c.answer;
      var t = 'Ch ' + r.ch.number + ', ' + (r.c.tag || 'General');
      (byTopic[t] = byTopic[t] || { n: 0, ok: 0 }).n++; if (ok) byTopic[t].ok++;
      var cKey = 'Chapter ' + r.ch.number + ': ' + (r.ch.short || r.ch.title);
      (byCh[cKey] = byCh[cKey] || { n: 0, ok: 0 }).n++; if (ok) byCh[cKey].ok++;
    });
    function rows(obj, sortWeak) {
      var ks = Object.keys(obj);
      if (sortWeak) ks.sort(function (a, b) { return obj[a].ok / obj[a].n - obj[b].ok / obj[b].n || obj[b].n - obj[a].n; });
      return ks.map(function (k) {
        var v = obj[k], p = pct(v.ok, v.n);
        return '<tr><th scope="row">' + esc(k) + '</th><td>' + v.ok + ' of ' + v.n + '</td><td class="bar-cell"><span class="score-bar"><span style="width:' + p + '%" class="' + (p >= 70 ? 'is-good' : p >= 50 ? 'is-mid' : 'is-low') + '"></span></span><span class="score-pct">' + p + '%</span></td></tr>';
      }).join('');
    }
    var missed = items.filter(function (x) { return x.a !== CARDS[x.k].c.answer; }).length;
    var p = pct(ex.score, ex.total);
    var html = '<div class="wrap page exam-results">' +
      '<header class="page__head"><p class="crumb"><a href="#/exam">Exam mode</a></p><h1>Exam results</h1><p>' + fmtDate(ex.at) + (ex.expired ? '. Time ran out and the exam was submitted automatically.' : '.') + '</p></header>' +
      '<div class="score"><p class="score__big">' + p + '<span>%</span></p><div><p class="score__line"><b>' + ex.score + ' of ' + ex.total + '</b> correct</p><p class="score__line">' + fmtClock(ex.used) + (ex.limit ? ' of ' + fmtClock(ex.limit) : '') + ' used, ' + fmtClock(ex.total ? ex.used / ex.total : 0) + ' per question</p></div></div>' +
      '<div class="empty__actions results-actions">' +
        (missed ? '<a class="btn btn--solid" href="#/exam/review/' + ex.id + '/missed">Review what I missed (' + missed + ')</a>' : '') +
        '<a class="btn' + (missed ? '' : ' btn--solid') + '" href="#/exam/review/' + ex.id + '/all">Review all questions</a>' +
        (missed ? '<a class="btn" href="#/mistakes">Practice mistakes</a>' : '') +
        '<a class="btn" href="#/exam">New exam</a></div>' +
      '<section class="results-sec"><h2>Score by topic</h2><p class="muted">Weakest first.</p><div class="table-wrap"><table class="score-table"><thead><tr><th scope="col">Topic</th><th scope="col">Correct</th><th scope="col">Score</th></tr></thead><tbody>' + rows(byTopic, true) + '</tbody></table></div></section>' +
      '<section class="results-sec"><h2>Score by chapter</h2><div class="table-wrap"><table class="score-table"><thead><tr><th scope="col">Chapter</th><th scope="col">Correct</th><th scope="col">Score</th></tr></thead><tbody>' + rows(byCh, false) + '</tbody></table></div></section>' +
      '</div>';
    setView('exam-results:' + id, html);
    document.title = 'Exam results — ' + APP;
  }

  function renderExamReview(id, which, n) {
    var ex = findExam(id);
    if (!ex) { renderMissing(); return; }
    var items = ex.items.filter(function (x) { return CARDS[x.k]; });
    var list = which === 'all' ? items : items.filter(function (x) { return x.a !== CARDS[x.k].c.answer; });
    if (!list.length) { location.hash = '#/exam/results/' + id; return; }
    n = Math.max(0, Math.min(n || 0, list.length - 1));
    var x = list[n], r = CARDS[x.k], c = r.c;
    var ok = x.a === c.answer;
    var choices = x.o.map(function (orig, i) {
      var cls = orig === c.answer ? ' is-correct' : (orig === x.a ? ' is-wrong' : '');
      var note = orig === c.answer ? '<span class="choice__note">Correct answer</span>' : (orig === x.a ? '<span class="choice__note">Your answer</span>' : '');
      return '<li><div class="choice' + cls + '"><span class="choice__key">' + LETTERS[i] + '</span><span>' + fmt(c.choices[orig]) + note + '</span></div></li>';
    }).join('');
    var base = '#/exam/review/' + id + '/' + which + '/';
    var html = '<div class="wrap page exam-review">' +
      '<header class="page__head"><p class="crumb"><a href="#/exam/results/' + id + '">Back to results</a></p><h1>' + (which === 'all' ? 'All questions' : 'Questions you missed') + '</h1></header>' +
      '<div class="exam-q review-q"><p class="exam-q__meta">Question ' + (n + 1) + ' of ' + list.length + ', Chapter ' + r.ch.number + ', ' + esc(c.tag || '') + '</p>' +
        '<p class="verdict ' + (ok ? 'is-right">Correct' : x.a == null ? 'is-wrong">Not answered' : 'is-wrong">Incorrect') + '</p>' +
        (c.stem ? '<div class="exam-q__stem">' + fmt(c.stem) + '</div>' : '') + '<p class="exam-q__stem">' + fmt(c.q) + '</p><ul class="choices choices--static">' + choices + '</ul><p class="face__why">' + fmt(c.why) + '</p>' +
        '<div class="card-nav"><a class="btn' + (n ? '' : ' is-disabled') + '" ' + (n ? 'href="' + base + (n - 1) + '"' : 'aria-disabled="true"') + '>Previous</a>' +
        '<a class="btn btn--solid" href="' + (n < list.length - 1 ? base + (n + 1) : '#/exam/results/' + id) + '">' + (n < list.length - 1 ? 'Next' : 'Back to results') + '</a></div></div>' +
      '</div>';
    setView('exam-review:' + id + which + n, html);
    linkTerms(main.querySelector('.review-q'), { skip: '.choice, .verdict, .exam-q__meta' });
    document.title = 'Exam review — ' + APP;
  }

  /* ---------- glossary engine ----------
     Builds one regular expression from every glossary term so any rendered text can link terms
     to a tap-to-define popover. Very common words are left unlinked so pages stay readable. */
  var GL = null;
  var GL_STOP = ['anxiety', 'depression', 'psychosis', 'mania', 'schizophrenia', 'dementia', 'disorder', 'episode', 'symptom', 'sleep', 'pain', 'drug', 'same'];
  function buildGloss() {
    var list = (SP.glossary || []).map(function (g) { return { t: g[0], d: g[1], src: g[2] || null, slug: slug(g[0]) }; });
    list.sort(function (a, b) { return a.t.localeCompare(b.t, undefined, { sensitivity: 'base' }); });
    var map = {};
    list.forEach(function (e) { map[e.t.toLowerCase()] = e; });
    var aliases = SP.glossaryAliases || {};
    var stop = {};
    GL_STOP.forEach(function (w) { stop[w] = 1; });
    var forms = [];
    list.forEach(function (e) { if (!stop[e.t.toLowerCase()]) forms.push(e.t.toLowerCase()); });
    Object.keys(aliases).forEach(function (a) { if (map[aliases[a]]) forms.push(a.toLowerCase()); });
    forms.sort(function (a, b) { return b.length - a.length; });
    var alts = forms.map(function (f) { return escRe(f).replace(/\s+/g, '\\s+') + '(?:s|es)?'; }).join('|');
    GL = { list: list, map: map, aliases: aliases, re: alts ? new RegExp('(^|[^\\p{L}\\p{N}\\-])(' + alts + ')(?![\\p{L}\\p{N}\\-])', 'giu') : null };
  }
  function glossLookup(raw) {
    var s = raw.toLowerCase().replace(/\s+/g, ' ');
    var tries = [s, s.replace(/es$/, ''), s.replace(/s$/, ''), s.replace(/ies$/, 'y')];
    for (var i = 0; i < tries.length; i++) {
      var t = tries[i];
      if (GL.map[t]) return GL.map[t];
      if (GL.aliases[t] && GL.map[GL.aliases[t]]) return GL.map[GL.aliases[t]];
    }
    return null;
  }
  function glossOn() { return store.get('glLinks', true); }
  var GL_SKIP = 'a, button, mark, kbd, code, h1, h2, h3, h4, .gl, .choice__key, .kind, .face__tag, .g-n, .toc, caption';
  function linkTerms(root, opts) {
    if (!root || !glossOn()) return;
    if (!GL) buildGloss();
    if (!GL.re) return;
    var skip = GL_SKIP + (opts && opts.skip ? ', ' + opts.skip : '');
    var seen = {};
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        if (!n.nodeValue || n.nodeValue.length < 4) return NodeFilter.FILTER_REJECT;
        var p = n.parentElement;
        if (!p || p.closest(skip)) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    var nodes = [], n;
    while ((n = walker.nextNode())) nodes.push(n);
    nodes.forEach(function (node) {
      var text = node.nodeValue, re = GL.re, m, last = 0, frag = null;
      re.lastIndex = 0;
      while ((m = re.exec(text))) {
        var start = m.index + m[1].length, word = m[2];
        var e = glossLookup(word);
        if (!e || seen[e.slug]) continue;
        seen[e.slug] = 1;
        frag = frag || document.createDocumentFragment();
        frag.appendChild(document.createTextNode(text.slice(last, start)));
        var sp = document.createElement('span');
        sp.className = 'gl'; sp.textContent = word;
        sp.setAttribute('role', 'button'); sp.setAttribute('tabindex', '0');
        sp.setAttribute('data-gl', e.slug);
        sp.setAttribute('aria-label', word + ', show definition');
        frag.appendChild(sp);
        last = start + word.length;
      }
      if (frag) { frag.appendChild(document.createTextNode(text.slice(last))); node.parentNode.replaceChild(frag, node); }
    });
  }
  function glossBySlug(s) { if (!GL) buildGloss(); for (var i = 0; i < GL.list.length; i++) if (GL.list[i].slug === s) return GL.list[i]; return null; }

  var glPop = null, glAnchor = null;
  function closeGloss() {
    if (glPop) glPop.hidden = true;
    if (glAnchor) { glAnchor.setAttribute('aria-expanded', 'false'); glAnchor = null; }
  }
  function openGloss(el) {
    var e = glossBySlug(el.getAttribute('data-gl'));
    if (!e) return;
    if (!glPop) {
      glPop = document.createElement('div');
      glPop.id = 'glpop'; glPop.className = 'glpop'; glPop.setAttribute('role', 'dialog'); glPop.hidden = true;
      document.body.appendChild(glPop);
      glPop.addEventListener('click', function (ev) {
        if (ev.target.closest('[data-close]')) { var a = glAnchor; closeGloss(); if (a) a.focus(); }
        else if (ev.target.closest('a')) closeGloss();
      });
    }
    if (glAnchor === el && !glPop.hidden) { closeGloss(); return; }
    closeGloss();
    glAnchor = el; el.setAttribute('aria-expanded', 'true');
    glPop.setAttribute('aria-label', 'Definition of ' + e.t);
    glPop.innerHTML = '<div class="glpop__head"><p class="glpop__t">' + esc(e.t) + '</p><button class="glpop__x" type="button" data-close aria-label="Close definition">\u00d7</button></div>' +
      '<p class="glpop__d">' + esc(e.d) + '</p><p class="glpop__foot"><span>' + (e.src ? 'Defined in ' + esc(e.src.replace('Ch ', 'Chapter ')) : 'Glossary') + '</span><a href="#/glossary/' + e.slug + '">Open in glossary</a></p>';
    glPop.hidden = false;
    var r = el.getBoundingClientRect();
    var w = Math.min(340, window.innerWidth - 24);
    glPop.style.width = w + 'px';
    var left = Math.max(12, Math.min(r.left + window.pageXOffset, window.pageXOffset + window.innerWidth - w - 12));
    var top = r.bottom + window.pageYOffset + 8;
    var ph = glPop.offsetHeight;
    if (r.bottom + ph + 16 > window.innerHeight && r.top - ph - 8 > headerH()) top = r.top + window.pageYOffset - ph - 8;
    glPop.style.left = left + 'px'; glPop.style.top = top + 'px';
  }
  document.addEventListener('click', function (ev) {
    var g = ev.target.closest && ev.target.closest('.gl');
    if (g) { ev.preventDefault(); ev.stopPropagation(); openGloss(g); return; }
    if (glPop && !glPop.hidden && !ev.target.closest('#glpop')) closeGloss();
  }, true);
  document.addEventListener('keydown', function (ev) {
    var g = ev.target.closest && ev.target.closest('.gl');
    if (g && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); ev.stopPropagation(); openGloss(g); return; }
    if (ev.key === 'Escape' && glPop && !glPop.hidden) { var a = glAnchor; closeGloss(); if (a) a.focus(); }
  }, true);
  window.addEventListener('resize', closeGloss);

  /* ---------- glossary page ---------- */
  function renderGlossary(target) {
    if (!GL) buildGloss();
    var letters = {};
    GL.list.forEach(function (e) { var L = e.t.charAt(0).toUpperCase(); (letters[L] = letters[L] || []).push(e); });
    var keys = Object.keys(letters).sort();
    var body = keys.map(function (L) {
      return '<section class="gloss__group" id="gl-' + L + '" data-letter="' + L + '"><h2>' + L + '</h2><dl>' + letters[L].map(function (e) {
        return '<div class="gloss__entry" id="g-' + e.slug + '" data-t="' + esc(e.t.toLowerCase()) + '"><dt>' + esc(e.t) + (e.src ? ' <span class="gloss__src">' + esc(e.src) + '</span>' : '') + '</dt><dd>' + esc(e.d) + '</dd></div>';
      }).join('') + '</dl></section>';
    }).join('');
    var bookN = GL.list.filter(function (e) { return !e.src; }).length;
    var html = '<div class="wrap page gloss">' +
      '<header class="page__head"><h1>Glossary</h1><p>' + GL.list.length + ' terms defined in the chapters, each tagged with its chapter. Definitions are written in this app’s own words from the DSM-5-TR text. Dotted terms anywhere in the app open these definitions when tapped.</p></header>' +
      '<div class="gloss__tools"><label class="gloss__search"><span class="sr-only">Filter terms</span><input type="search" id="gl-q" placeholder="Filter terms, e.g. avolition" autocomplete="off" spellcheck="false"></label>' +
        '<label class="switch"><input type="checkbox" id="gl-links"' + (glossOn() ? ' checked' : '') + '> Tap-to-define in text</label></div>' +
      '<nav class="az" aria-label="Jump to letter">' + keys.map(function (L) { return '<a href="#gl-' + L + '" data-az="' + L + '">' + L + '</a>'; }).join('') + '</nav>' +
      '<p class="gloss__count" id="gl-count" aria-live="polite"></p>' +
      '<div class="gloss__body">' + body + '</div></div>';
    var vkey = 'glossary';
    if (view.key !== vkey) {
      setView(vkey, html);
      document.title = 'Glossary — ' + APP;
      var q = main.querySelector('#gl-q'), count = main.querySelector('#gl-count');
      function filter() {
        var v = q.value.trim().toLowerCase(), shown = 0;
        main.querySelectorAll('.gloss__entry').forEach(function (el) {
          var hit = !v || el.getAttribute('data-t').indexOf(v) > -1 || (v.length > 3 && el.textContent.toLowerCase().indexOf(v) > -1);
          el.hidden = !hit; if (hit) shown++;
        });
        main.querySelectorAll('.gloss__group').forEach(function (g) { g.hidden = !g.querySelector('.gloss__entry:not([hidden])'); });
        count.textContent = v ? plural(shown, 'term') + ' match \u201c' + q.value.trim() + '\u201d' : plural(GL.list.length, 'term');
      }
      q.addEventListener('input', filter); filter();
      main.querySelector('#gl-links').addEventListener('change', function (e) { store.set('glLinks', e.target.checked); });
      main.querySelectorAll('[data-az]').forEach(function (a) {
        a.addEventListener('click', function (ev) { ev.preventDefault(); if (q.value) { q.value = ''; filter(); } var el = document.getElementById('gl-' + a.getAttribute('data-az')); if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.pageYOffset - headerH() - 12, behavior: reduceMotion() ? 'auto' : 'smooth' }); });
      });
    }
    if (target) {
      var el = document.getElementById('g-' + target);
      if (el) {
        var qi = main.querySelector('#gl-q'); if (qi.value) { qi.value = ''; qi.dispatchEvent(new Event('input')); }
        setTimeout(function () {
          window.scrollTo({ top: el.getBoundingClientRect().top + window.pageYOffset - headerH() - 24, behavior: 'auto' });
          el.classList.add('is-flash'); setTimeout(function () { el.classList.remove('is-flash'); }, 1800);
        }, 30);
      }
    }
  }

  /* ---------- diagnostic helpers ---------- */
  function helperBy(id) { var h = SP.helpers || []; for (var i = 0; i < h.length; i++) if (h[i].id === id) return h[i]; return null; }
  function renderHelpers() {
    var hs = (SP.helpers || []).slice().sort(function (x, y) {
      var a = chapter(x.chapter), b = chapter(y.chapter);
      return (a ? a.number : 99) - (b ? b.number : 99);
    });
    var html = '<div class="wrap page"><header class="page__head"><h1>Diagnostic helpers</h1><p>Step-by-step decision trees for telling look-alike diagnoses apart. Each one asks a few questions in the order the DSM-5-TR reasons (cause first, then mood, symptoms and time) and shows why each answer rules a diagnosis in or out. A new helper is added with each chapter.</p></header>' +
      (hs.length ? '<ul class="helper-list">' + hs.map(function (h) {
        var ch = chapter(h.chapter);
        return '<li><a class="tool c-case" href="#/helpers/' + h.id + '"><span class="tool__name">' + esc(h.title) + '</span><span class="tool__meta">' + esc(h.summary) + '</span>' + (ch ? '<span class="tool__ch">Chapter ' + ch.number + ': ' + esc(ch.short) + '</span>' : '') + '</a></li>';
      }).join('') + '</ul>' : '<div class="empty"><h2>No helpers yet</h2><p>Helpers are added with each chapter.</p></div>') +
      '<p class="helper__caution">Teaching aids built from the DSM-5-TR. They do not replace a full history, mental status examination, collateral information and medical workup.</p></div>';
    setView('helpers', html);
    document.title = 'Diagnostic helpers — ' + APP;
  }
  function renderHelper(id) {
    var h = helperBy(id);
    if (!h) return renderMissing();
    var path = [];   // [{node, opt}]
    var html = '<div class="wrap page helper"><header class="page__head lib-head"><p class="crumb"><a href="#/helpers">Diagnostic helpers</a></p><div class="lib-head__row"><h1>' + esc(h.title) + '</h1>' + bookmarkBtn('hp:' + h.id, '#/helpers/' + h.id, h.title, 'Diagnostic helper') + '</div><p>' + esc(h.summary) + '</p></header>' +
      '<div class="helper__grid"><div id="hp-main" aria-live="polite"></div><aside class="trail" aria-label="Your reasoning"><h2>Reasoning so far</h2><ol id="hp-trail"></ol><p class="trail__empty" id="hp-empty">Your answers and what they rule in or out will appear here.</p></aside></div>' +
      '<p class="helper__caution">' + esc(h.caution) + '</p></div>';
    setView('helper:' + id, html);
    bindBookmarks(main);
    document.title = h.title + ' — ' + APP;
    var area = main.querySelector('#hp-main'), trail = main.querySelector('#hp-trail'), empty = main.querySelector('#hp-empty');
    function current() { if (!path.length) return h.start; return path[path.length - 1].to; }
    function drawTrail() {
      trail.innerHTML = path.map(function (s, i) {
        return '<li><p class="trail__q">' + esc(h.nodes[s.node].q) + '</p><p class="trail__a">' + esc(s.label) + '</p>' + (s.note ? '<p class="trail__note">' + esc(s.note) + '</p>' : '') +
          '<button class="link-btn" type="button" data-back="' + i + '">Change this answer</button></li>';
      }).join('');
      empty.hidden = !!path.length;
      trail.querySelectorAll('[data-back]').forEach(function (b) { b.addEventListener('click', function () { path = path.slice(0, parseInt(b.getAttribute('data-back'), 10)); draw(); }); });
    }
    function draw() {
      drawTrail();
      var cur = current();
      var nav = '<div class="helper__nav">' + (path.length ? '<button class="btn" type="button" id="hp-back">Back</button><button class="link-btn" type="button" id="hp-reset">Start over</button>' : '') + '</div>';
      if (cur.indexOf('r:') === 0) {
        var res = h.results[cur.slice(2)];
        var link = res.link ? '<a class="btn btn--solid" href="#/c/' + res.link.ch + '/high-yield">Chapter high yield</a>' : '';
        area.innerHTML = '<div class="result-card"><p class="result-card__eyebrow">' + esc(res.label || 'Most likely') + '</p><h2>' + esc(res.dx) + '</h2><p class="result-card__line">' + esc(res.line) + '</p>' +
          '<h3>Why</h3><ul class="result-card__why">' + path.map(function (s) { return '<li>' + esc(s.note || (h.nodes[s.node].q.replace(/\?$/, '') + ': ' + s.label)) + '</li>'; }).join('') + '</ul>' +
          '<h3>Points from the chapter</h3><ul>' + res.points.map(function (p) { return '<li>' + fmt(p) + '</li>'; }).join('') + '</ul>' +
          (res.dx ? '' : '') + (res.dxId && dxBy(res.dxId) ? '<p class="result-card__lib"><a href="#/dx/' + res.dxId + '">Open ' + esc(dxBy(res.dxId).name) + ' in the disorder library</a></p>' : '') +
          '<div class="empty__actions">' + link + (res.also ? '<a class="btn" href="' + esc(res.also.href) + '">' + esc(res.also.label) + '</a>' : '') + '<a class="btn" href="#/c/' + h.chapter + '/cards/cases">Practice board questions</a><a class="btn" href="#/c/' + h.chapter + '/cards/differential">Differential cards</a></div></div>' + nav;
        linkTerms(area.querySelector('.result-card'), { skip: 'h2' });
      } else {
        var node = h.nodes[cur];
        area.innerHTML = '<div class="q-card"><p class="q-card__step">Question ' + (path.length + 1) + '</p><h2>' + esc(node.q) + '</h2>' + (node.help ? '<p class="q-card__help">' + esc(node.help) + '</p>' : '') +
          '<ul class="opts">' + node.options.map(function (o, i) { return '<li><button class="opt" type="button" data-opt="' + i + '">' + esc(o.label) + '</button></li>'; }).join('') + '</ul></div>' + nav;
        linkTerms(area.querySelector('.q-card__help'));
        area.querySelectorAll('[data-opt]').forEach(function (b) {
          b.addEventListener('click', function () {
            var o = node.options[parseInt(b.getAttribute('data-opt'), 10)];
            path.push({ node: cur, label: o.label, note: o.note, to: o.to });
            draw();
            var f = area.querySelector('.opt, .result-card h2'); if (f && f.focus) { if (f.tagName === 'H2') f.setAttribute('tabindex', '-1'); f.focus({ preventScroll: true }); }
            if (window.innerWidth < 900) window.scrollTo({ top: area.getBoundingClientRect().top + window.pageYOffset - headerH() - 12, behavior: reduceMotion() ? 'auto' : 'smooth' });
          });
        });
      }
      var bk = area.querySelector('#hp-back'); if (bk) bk.addEventListener('click', function () { path.pop(); draw(); });
      var rs = area.querySelector('#hp-reset'); if (rs) rs.addEventListener('click', function () { path = []; draw(); });
    }
    draw();
  }

  /* ---------- high-yield PDF ----------
     Builds a real PDF (two columns, page numbers, no browser header or footer) from the high-yield list.
     The type size is fitted automatically to the number of pages chosen. */
  var PAPER = { a4: { label: 'A4' }, letter: { label: 'Letter' } };
  var ATTRIBUTION = META.attribution || 'App created by Isabella Navarro, MD. isaymotion@gmail.com';   // the exact line lives in data/app-meta.js
  var pdfLoading = null;
  function loadPdf() {
    if (window.SP_PDF && window.SP_PDF_FONTS) return Promise.resolve(window.SP_PDF);
    if (pdfLoading) return pdfLoading;
    function add(src) {
      return new Promise(function (res, rej) {
        var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = function () { rej(new Error('Could not load ' + src)); };
        document.head.appendChild(s);
      });
    }
    pdfLoading = add('js/pdf-fonts.js').then(function () { return add('js/pdf.js'); }).then(function () { return window.SP_PDF; });
    pdfLoading.catch(function () { pdfLoading = null; });
    return pdfLoading;
  }
  function richText(s) { return String(s == null ? '' : s).replace(XREF_RE, function (m, type, id, label) { return xrefLabel(type, id, label); }); }
  function chapterPdfSpec(ch, topics, prefs) {
    return {
      paper: prefs.paper, blank: prefs.mode === 'blank', footer: ATTRIBUTION, title: 'Chapter ' + ch.number + ': ' + ch.title + ' (high-yield)',
      chapters: [{
        kicker: 'High-yield ' + (prefs.mode === 'blank' ? 'worksheet' : 'handout'),
        title: 'Chapter ' + ch.number + ': ' + ch.title,
        source: [BOOK + (ch.pages ? ', pp. ' + ch.pages : '')],
        running: 'Chapter ' + ch.number + ': ' + ch.title + ' (high yield)',
        topics: topics.map(function (t) { return { topic: t.topic, items: t.items.map(richText) }; })
      }]
    };
  }
  function pdfErrorMsg(e) { return 'Could not create the PDF (' + ((e && e.message) || 'unknown error') + '). Please try again.'; }

  function renderHandout(ch) {
    if (!(ch.highYield || []).length) return renderMissing();
    var prefs = store.get('handoutPrefs', { paper: 'a4', mode: 'key', pages: 1 });
    if (!PAPER[prefs.paper]) prefs.paper = 'a4';
    if (prefs.mode !== 'blank') prefs.mode = 'key';
    var hyCount = 0; ch.highYield.forEach(function (t) { hyCount += t.items.length; });
    var MAX_PAGES = Math.min(ch.highYield.length, hyCount > 150 ? 4 : 3);
    if (!(prefs.pages >= 1 && prefs.pages <= MAX_PAGES)) prefs.pages = 1;
    prefs.pages = Math.round(prefs.pages);
    var autoMore = false;
    var PAGE_WORDS = ['', 'one page', 'two pages', 'three pages', 'four pages'];
    var on = {};
    ch.highYield.forEach(function (t) { on[t.id] = true; });
    function seg(name, opts, cur) {
      return '<div class="seg" role="radiogroup">' + opts.map(function (o) {
        return '<label><input type="radio" name="' + name + '" value="' + o[0] + '"' + (String(o[0]) === String(cur) ? ' checked' : '') + '><span>' + o[1] + '</span></label>';
      }).join('') + '</div>';
    }
    var html = '<div class="wrap page handout-page">' +
      '<header class="page__head"><p class="crumb"><a href="#/c/' + ch.id + '/high-yield">Chapter ' + ch.number + ' high yield</a></p><h1>High-yield PDF</h1>' +
        '<p>Make a clean two-column PDF of the Chapter ' + ch.number + ' high-yield list to save, print or share. The type size adjusts to the number of pages you choose; untick topics to focus a session.</p></header>' +
      '<div class="handout-tools">' +
        '<div class="handout-tools__row"><span class="handout-tools__label">Paper</span>' + seg('paper', [['a4', 'A4'], ['letter', 'Letter']], prefs.paper) + '</div>' +
        '<div class="handout-tools__row"><span class="handout-tools__label">Version</span>' + seg('mode', [['key', 'Answer key'], ['blank', 'Fill-in worksheet']], prefs.mode) + '</div>' +
        ((ch.mnemonics || []).length ? '<div class="handout-tools__row"><span class="handout-tools__label">Extras</span><label class="check"><input type="checkbox" id="ho-mn"' + (prefs.mnemonics !== false ? ' checked' : '') + '> Add the chapter’s mnemonics (' + ch.mnemonics.length + ') at the end</label></div>' : '') +
        '<div class="handout-tools__row"><span class="handout-tools__label">Length</span>' + seg('pages', [[1, 'One page'], [2, 'Two pages'], [3, 'Three pages'], [4, 'Four pages']].slice(0, MAX_PAGES), prefs.pages) + '</div>' +
        '<details class="handout-topics"><summary id="ho-sum"></summary><div class="handout-topics__list">' + ch.highYield.map(function (t) {
          return '<label class="check"><input type="checkbox" data-topic="' + t.id + '" checked> ' + esc(t.topic) + ' <span class="muted">(' + t.items.length + ')</span></label>';
        }).join('') + '</div></details>' +
        '<div class="handout-tools__go"><button class="btn btn--solid" type="button" id="ho-print">Create PDF</button><p class="handout-fit" id="ho-fit" aria-live="polite"></p></div>' +
      '</div></div>';
    setView('handout:' + ch.id, html);
    document.title = 'Ch ' + ch.number + ' high-yield PDF — ' + APP;
    var fitMsg = main.querySelector('#ho-fit'), printBtn = main.querySelector('#ho-print'), sum = main.querySelector('#ho-sum');
    var alive = true, lastPlan = null;

    function topics() {
      var ts = ch.highYield.filter(function (t) { return on[t.id]; });
      if (ts.length && prefs.mnemonics !== false && (ch.mnemonics || []).length && SP.mnemonicTopic) ts = ts.concat([SP.mnemonicTopic(ch)]);
      return ts;
    }
    function refresh() {
      var ts = topics();
      var nTop = ts.filter(function (t) { return !t.isMn; }).length;
      sum.textContent = 'Topics: ' + nTop + ' of ' + ch.highYield.length + ' included';
      if (!ts.length) { printBtn.disabled = true; fitMsg.className = 'handout-fit is-warn'; fitMsg.textContent = 'Choose at least one topic.'; return Promise.resolve(); }
      printBtn.disabled = true; fitMsg.className = 'handout-fit'; fitMsg.textContent = 'Checking the fit…';
      return loadPdf().then(function (P) {
        if (!alive) return;
        var spec = chapterPdfSpec(ch, ts, prefs); spec.maxPages = Math.min(prefs.pages, ts.length ? 99 : 1);
        var pl = P.plan(spec); lastPlan = pl;
        var bad = !pl.ok;
        printBtn.disabled = bad;
        fitMsg.className = 'handout-fit' + (bad ? ' is-warn' : '');
        fitMsg.textContent = bad
          ? 'Too long for ' + PAGE_WORDS[prefs.pages] + ' at a readable size. ' + (prefs.pages < MAX_PAGES ? 'Choose more pages, or untick a topic or two.' : 'Untick a topic or two.')
          : (autoMore && prefs.pages > 1 ? 'This chapter is too long for one page at a readable size, so ' + PAGE_WORDS[prefs.pages] + ' are selected. ' : '') + 'Fits on ' + PAGE_WORDS[pl.count] + ' at ' + (Math.round(pl.size * 10) / 10) + ' pt.';
      }).catch(function (e) { fitMsg.className = 'handout-fit is-warn'; fitMsg.textContent = pdfErrorMsg(e); });
    }
    main.querySelectorAll('input[name=paper], input[name=mode], input[name=pages]').forEach(function (i) {
      i.addEventListener('change', function () { if (i.name === 'pages') autoMore = false; prefs[i.name] = i.name === 'pages' ? parseInt(i.value, 10) : i.value; store.set('handoutPrefs', prefs); refresh(); });
    });
    main.querySelectorAll('[data-topic]').forEach(function (i) {
      i.addEventListener('change', function () { on[i.getAttribute('data-topic')] = i.checked; refresh(); });
    });
    var mnBox = main.querySelector('#ho-mn');
    if (mnBox) mnBox.addEventListener('change', function () { prefs.mnemonics = mnBox.checked; store.set('handoutPrefs', prefs); refresh(); });
    printBtn.addEventListener('click', function () {
      if (printBtn.disabled) return;
      var label = printBtn.textContent; printBtn.disabled = true; printBtn.textContent = 'Creating…';
      loadPdf().then(function (P) {
        var spec = chapterPdfSpec(ch, topics(), prefs); spec.maxPages = prefs.pages;
        return P.generate(spec).then(function (r) {
          P.save(r.blob, 'DSM5TR-Ch' + ch.number + '-high-yield' + (prefs.mode === 'blank' ? '-worksheet' : '') + '.pdf');
          fitMsg.className = 'handout-fit'; fitMsg.textContent = 'PDF created (' + PAGE_WORDS[r.pages] + '). Check your downloads or share sheet.';
        });
      }).catch(function (e) { fitMsg.className = 'handout-fit is-warn'; fitMsg.textContent = pdfErrorMsg(e); })
        .then(function () { printBtn.textContent = label; printBtn.disabled = false; });
    });
    function initial() {
      refresh().then(function () {
        if (printBtn.disabled && lastPlan && !lastPlan.ok && prefs.pages < MAX_PAGES) {
          prefs.pages += 1; autoMore = true;
          var r = main.querySelector('input[name=pages][value="' + prefs.pages + '"]'); if (r) r.checked = true;
          initial();
        }
      });
    }
    initial();
    view.cleanup = function () { alive = false; };
  }

  /* ---------- teaching mode ----------
     A full-screen slide presenter for group teaching. A session is built from any mix of high-yield points
     (bold facts become blanks revealed one by one), mechanism, drug and clinical flashcards, board-style
     questions, clinical vignettes and "Name that drug" clue slides, from any chapters, with an optional
     countdown per slide, a room or two-team score, flags, and an end-of-session review that can be saved
     as a PDF. Nothing here touches the review schedule or the mistakes pile. */
  var TEACH_TYPES = [
    { k: 'hy', label: 'High-yield points', unit: 'point', css: 'hy', hint: 'Each point appears with its bold facts blanked; tap a blank, or press Space, to reveal them one at a time. In chapter order, each topic gets a title slide.' },
    { k: 'criteria', label: 'Criteria cards', unit: 'card', css: 'mech', hint: 'Question on screen; reveal shows the answer.' },
    { k: 'differential', label: 'Differential cards', unit: 'card', css: 'drug', hint: 'Question on screen; reveal shows the answer.' },
    { k: 'clinical', label: 'Specifier and course cards', unit: 'card', css: 'clin', hint: 'Question on screen; reveal shows the answer.' },
    { k: 'mcq', label: 'Board questions', unit: 'question', css: 'case', hint: 'Single best answer; mark the group’s choice, then reveal the answer and explanation.' },
    { k: 'vig', label: 'Board vignettes', unit: 'vignette', css: 'guide', hint: 'Longer board-style cases; reveal shows the answer, why each option is right or wrong, and part 2 when there is one.' },
    { k: 'trap', label: 'Exam traps', unit: 'trap', css: 'hy', hint: 'The tempting wrong idea on screen; reveal shows the rule that beats it.' },
    { k: 'case', label: 'Clinical vignettes', unit: 'vignette', css: 'guide', hint: 'Short vignettes from each chapter; reveal shows the teaching point.' },
    { k: 'drug', label: 'Name that disorder', unit: 'mystery disorder', css: 'drug', hint: 'Clues from the disorder library appear one at a time (core feature, time rule, a specifier, a differential) until someone names the diagnosis.' }
  ];
  var TEACH_COUNTS = [[0, 'Off'], [3, '3'], [5, '5'], [10, '10'], [20, '20'], ['all', 'All']];
  var TEACH_TIMERS = [[0, 'Off'], [10, '10 s'], [20, '20 s'], [30, '30 s'], [60, '60 s']];
  var TEACH_PRESETS = [
    { id: 'mcq', label: 'Board questions', counts: { mcq: 'all' }, order: 'order', timer: 0 },
    { id: 'case', label: 'Clinical vignettes', counts: { 'case': 'all' }, order: 'order', timer: 0 },
    { id: 'hy', label: 'High-yield lecture', counts: { hy: 'all' }, order: 'order', timer: 0 },
    { id: 'cards', label: 'Flashcards', counts: { criteria: 'all', differential: 'all', clinical: 'all' }, order: 'shuffle', timer: 0 },
    { id: 'drug', label: 'Name that disorder', counts: { drug: 10 }, order: 'shuffle', timer: 0 },
    { id: 'vig', label: 'Vignettes and traps', counts: { vig: 'all', trap: 'all' }, order: 'order', timer: 0 },
    { id: 'warm', label: 'Lightning warm-up', counts: { hy: 5, criteria: 5, differential: 5, mcq: 3 }, order: 'mix', timer: 20 }
  ];
  var TEACH_SIZES = ['Normal', 'Large', 'Huge'];
  function teachTypeBy(k) { for (var i = 0; i < TEACH_TYPES.length; i++) if (TEACH_TYPES[i].k === k) return TEACH_TYPES[i]; return null; }
  function drugChapterIds(d) { return [d.ch]; }
  function strHash(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }

  function teachCatalog(chIds) {
    var cat = { byId: {} };
    TEACH_TYPES.forEach(function (t) { cat[t.k] = []; });
    function add(list, it) { list.push(it); cat.byId[it.id] = it; }
    allChapters().forEach(function (ch) {
      if (chIds !== 'all' && chIds.indexOf(ch.id) < 0) return;
      (ch.highYield || []).forEach(function (t) {
        cat.byId['hyt:' + ch.id + '/' + t.id] = { id: 'hyt:' + ch.id + '/' + t.id, kind: 'hyt', ch: ch, topic: t.topic, n: t.items.length };
        t.items.forEach(function (txt, i) { add(cat.hy, { id: 'hy:' + ch.id + '/' + t.id + '/' + i, kind: 'hy', ch: ch, topic: t.topic, topicId: 'hyt:' + ch.id + '/' + t.id, text: txt }); });
      });
      ['criteria', 'differential', 'clinical'].forEach(function (k) {
        (ch[k] || []).forEach(function (c) { add(cat[k], { id: k + ':' + ch.id + '/' + c.id, kind: k, ch: ch, c: c }); });
      });
      (ch.cases || []).forEach(function (c) { add(cat.mcq, { id: 'mcq:' + ch.id + '/' + c.id, kind: 'mcq', ch: ch, c: c }); });
      (ch.vignettes || []).forEach(function (c) { add(cat.vig, { id: 'vig:' + ch.id + '/' + c.id, kind: 'mcq', vig: true, ch: ch, c: c }); });
      (ch.traps || []).forEach(function (t) { add(cat.trap, { id: 'trap:' + ch.id + '/' + t.id, kind: 'trap', ch: ch, c: { q: t.trap, a: t.truth, tag: t.tag || 'Exam trap' } }); });
      if (ch.guide) ch.guide.parts.forEach(function (pt) {
        pt.sections.forEach(function (s) {
          s.blocks.forEach(function (b, i) {
            if (b.type === 'case') add(cat['case'], { id: 'case:' + ch.id + '/' + s.id + '--' + i, kind: 'case', ch: ch, sec: s, title: String(b.title || 'Case').replace(/^(Chapter case|Clinical vignette):\s*/i, ''), text: b.text, point: b.point });
          });
        });
      });
    });
    (SP.disorders || []).slice().sort(function (a, b) { return a.name.localeCompare(b.name); }).forEach(function (d) {
      var chs = drugChapterIds(d).filter(function (id) { return chapter(id); });
      if (chIds !== 'all') chs = chs.filter(function (id) { return chIds.indexOf(id) >= 0; });
      if (!chs.length) return;
      if (drugClues(d, 0).length < 3) return;
      add(cat.drug, { id: 'drug:' + d.id, kind: 'drug', ch: chapter(chs[0]), d: d, fam: familyOf(d).id });
    });
    return cat;
  }
  function teachPrefs() {
    var p = store.get('teachPrefs', null) || {};
    if (!p.counts) {   // older saved settings: { scope, kind, order }
      var counts = {}; counts[p.kind === 'chapter' ? 'case' : 'mcq'] = 'all';
      p = { chs: p.scope && p.scope !== 'all' ? [p.scope] : 'all', counts: counts, order: p.order === 'shuffle' ? 'shuffle' : 'order', timer: 0 };
    }
    if (p.chs !== 'all' && !Array.isArray(p.chs)) p.chs = 'all';
    if (Array.isArray(p.chs)) { p.chs = p.chs.filter(function (id) { return chapter(id); }); if (!p.chs.length) p.chs = 'all'; }
    if (['order', 'shuffle', 'mix'].indexOf(p.order) < 0) p.order = 'order';
    p.timer = p.timer || 0;
    p.teams = !!p.teams;
    p.vote = !!p.vote && !p.teams;
    p.fam = p.fam || 'all';
    return p;
  }
  function teachBuild(p, cat) {
    cat = cat || teachCatalog(p.chs);
    var out = [];
    TEACH_TYPES.forEach(function (t) {
      var n = p.counts[t.k]; if (!n) return;
      var src = cat[t.k];
      if (t.k === 'drug' && p.fam !== 'all') src = src.filter(function (it) { return it.fam === p.fam; });
      var list = src.map(function (it, i) { return { it: it, i: i }; });
      if (n !== 'all' && n < list.length) {
        list = shuffle(list).slice(0, n);
        if (p.order === 'order') list.sort(function (a, b) { return a.i - b.i; });
      } else if (p.order !== 'order') shuffle(list);
      var ids = [], lastTopic = null;
      list.forEach(function (x) {
        if (t.k === 'hy' && p.order === 'order' && x.it.topicId !== lastTopic) { ids.push(x.it.topicId); lastTopic = x.it.topicId; }
        ids.push(x.it.id);
      });
      out = out.concat(ids);
    });
    if (p.order === 'mix') shuffle(out);
    return out;
  }
  function teachLabel(it) {
    if (it.kind === 'hyt') return 'Topic: ' + it.topic;
    if (it.kind === 'hy') return plain(it.text);
    if (it.kind === 'case') return it.title;
    if (it.kind === 'drug') return 'Mystery disorder (' + familyOf(it.d).label + ')';
    if (it.vig) return plain(it.c.stem || it.c.q);
    if (it.kind === 'trap') return 'Trap: ' + plain(it.c.q);
    return plain(it.c.q);
  }
  function teachMeta(it) {
    if (it.kind === 'drug') return 'Ch ' + it.ch.number + ' · Name that disorder';
    var ty = it.kind === 'hyt' ? 'High yield' : it.vig ? 'Board vignette' : teachTypeBy(it.kind).label.replace(/s$/, '');
    var extra = it.kind === 'hy' || it.kind === 'hyt' ? it.topic : it.kind === 'case' ? it.sec.title : (it.c.tag || '');
    return 'Ch ' + it.ch.number + ' · ' + ty + (extra && it.kind !== 'hyt' ? ' · ' + extra : '');
  }
  /* one line per slide for the end-of-session review and its PDF (keeps **bold** markup) */
  function teachReviewText(it) {
    switch (it.kind) {
      case 'hy': return richText(it.text);
      case 'mcq': return richText(it.c.q) + ' → **' + LETTERS[it.c.answer] + '. ' + plain(it.c.choices[it.c.answer]) + '**';
      case 'case': return '**' + it.title + ':** ' + richText(it.point || '');
      case 'drug': return 'Name that disorder → **' + it.d.name + '**' + (it.d.code ? ' (' + it.d.code + ')' : '');
      default: return richText(it.c.q) + ' → ' + richText(it.c.a);
    }
  }

  function renderTeachSetup() {
    var prefs = teachPrefs(), pending = [], cat = null;
    var chs = allChapters();
    function seg(name, opts, cur) {
      return '<div class="seg" role="radiogroup">' + opts.map(function (o) {
        return '<label><input type="radio" name="' + name + '" value="' + o[0] + '"' + (String(o[0]) === String(cur) ? ' checked' : '') + '><span>' + o[1] + '</span></label>';
      }).join('') + '</div>';
    }
    var famOpts = [];
    var html = '<div class="wrap page teach-setup">' +
      '<header class="page__head"><h1>Teaching mode</h1><p>Present slides full screen for ward rounds, journal club or a group session. Build a session from high-yield points, flashcards, board questions, vignettes and “Name that disorder” from any chapters; add a countdown for a lightning round, or split the room into two teams. Nothing here affects anyone’s review schedule or mistakes.</p></header>' +
      '<div class="tb">' +
        '<section class="tb__sec"><h2 class="tb__h">Quick start</h2><div class="fam-chips tb-presets">' + TEACH_PRESETS.map(function (pr) { return '<button type="button" class="filter" data-preset="' + pr.id + '">' + esc(pr.label) + '</button>'; }).join('') + '</div></section>' +
        '<section class="tb__sec"><h2 class="tb__h">Chapters</h2><div class="fam-chips tb-chs"><button type="button" class="filter" data-ch="all">All chapters</button>' +
          chs.map(function (ch) { return '<button type="button" class="filter" data-ch="' + ch.id + '" title="' + esc(ch.title) + '">Ch ' + ch.number + '</button>'; }).join('') + '</div></section>' +
        '<section class="tb__sec"><h2 class="tb__h">What to include</h2><div class="tb-rows">' + TEACH_TYPES.map(function (t) {
          return '<div class="tb-row c-' + t.css + '"><div class="tb-row__txt"><span class="tb-row__name">' + esc(t.label) + '</span><span class="tb-row__avail" id="tb-av-' + t.k + '"></span></div>' + seg('n-' + t.k, TEACH_COUNTS, prefs.counts[t.k] || 0) +
            (t.k === 'drug' ? '<label class="select tb-row__fam" id="tb-fam-wrap"><span>Drug type</span><select id="tb-fam"><option value="all">All types</option>' + famOpts.map(function (f) { return '<option value="' + f.id + '"' + (prefs.fam === f.id ? ' selected' : '') + '>' + esc(f.label) + '</option>'; }).join('') + '</select></label>' : '') + '</div>';
        }).join('') + '</div><p class="muted tb__note" id="tb-hint"></p></section>' +
        '<section class="tb__sec tb__two"><div><h2 class="tb__h">Order</h2>' + seg('order', [['order', 'Chapter order'], ['shuffle', 'Shuffled'], ['mix', 'Mixed together']], prefs.order) + '</div>' +
          '<div><h2 class="tb__h">Countdown per slide</h2>' + seg('timer', TEACH_TIMERS, prefs.timer) + '</div>' +
          '<div><h2 class="tb__h">Scoring</h2>' + seg('teams', [['0', 'Whole room'], ['1', 'Two teams'], ['2', 'Show of hands']], prefs.teams ? '1' : prefs.vote ? '2' : '0') + '</div></section>' +
        '<div class="tb__go"><button class="btn btn--solid" type="button" id="t-start">Start presenting</button><button class="btn" type="button" id="t-reroll" hidden>Reshuffle</button><p class="tb__sum" id="t-count" aria-live="polite"></p></div>' +
      '</div>' +
      '<section class="teach-list"><h2>Slides in this session</h2><p class="muted">Tap any slide to start from it.</p><ol id="t-list"></ol></section></div>';
    setView('teach', html);
    document.title = 'Teaching mode — ' + APP;

    function paintChips() {
      main.querySelectorAll('[data-ch]').forEach(function (b) {
        var id = b.getAttribute('data-ch');
        b.setAttribute('aria-pressed', String(id === 'all' ? prefs.chs === 'all' : prefs.chs !== 'all' && prefs.chs.indexOf(id) >= 0));
      });
    }
    function read() {
      TEACH_TYPES.forEach(function (t) {
        var r = main.querySelector('input[name="n-' + t.k + '"]:checked');
        prefs.counts[t.k] = !r ? 0 : r.value === 'all' ? 'all' : parseInt(r.value, 10);
      });
      prefs.order = main.querySelector('input[name=order]:checked').value;
      prefs.timer = parseInt(main.querySelector('input[name=timer]:checked').value, 10);
      var sv = main.querySelector('input[name=teams]:checked').value;
      prefs.teams = sv === '1'; prefs.vote = sv === '2';
      prefs.fam = main.querySelector('#tb-fam').value;
      store.set('teachPrefs', prefs);
    }
    function rebuild() {
      read(); paintChips();
      cat = teachCatalog(prefs.chs);
      TEACH_TYPES.forEach(function (t) {
        var n = cat[t.k].length;
        if (t.k === 'drug' && prefs.fam !== 'all') n = cat.drug.filter(function (it) { return it.fam === prefs.fam; }).length;
        main.querySelector('#tb-av-' + t.k).textContent = plural(n, t.unit) + ' available';
      });
      main.querySelector('#tb-fam-wrap').hidden = true;
      var on = TEACH_TYPES.filter(function (t) { return prefs.counts[t.k]; });
      main.querySelector('#tb-hint').textContent = on.length === 1 ? on[0].hint : on.length ? 'Slides are grouped by type in the order listed above, unless you choose “Mixed together.”' : '';
      pending = teachBuild(prefs, cat);
      var byType = {}; pending.forEach(function (id) { var k = id.split(':')[0]; byType[k] = (byType[k] || 0) + 1; });
      var parts = TEACH_TYPES.filter(function (t) { return byType[t.k]; }).map(function (t) { return t.unit === 'card' ? byType[t.k] + ' ' + t.label.toLowerCase().replace(/s$/, byType[t.k] === 1 ? '' : 's') : plural(byType[t.k], t.unit); });
      if (byType.hyt) parts.push(plural(byType.hyt, 'topic slide'));
      var count = main.querySelector('#t-count');
      count.textContent = pending.length ? plural(pending.length, 'slide') + ': ' + parts.join(', ') + (prefs.timer ? '. About ' + Math.max(1, Math.round(pending.length * (prefs.timer + 8) / 60)) + ' min with the countdown.' : '.') : 'Choose at least one type of slide.';
      main.querySelector('#t-start').disabled = !pending.length;
      var random = prefs.order !== 'order' || TEACH_TYPES.some(function (t) { var n = prefs.counts[t.k]; return n && n !== 'all' && n < cat[t.k].length; });
      main.querySelector('#t-reroll').hidden = !random || !pending.length;
      main.querySelector('#t-list').innerHTML = pending.map(function (id, i) {
        var it = cat.byId[id], label = teachLabel(it);
        return '<li><button type="button" class="teach-item' + (it.kind === 'hyt' ? ' teach-item--topic' : '') + '" data-start="' + i + '"><span class="teach-item__meta">' + (i + 1) + '. ' + esc(teachMeta(it)) + '</span><span class="teach-item__q">' + esc(label.length > 170 ? label.slice(0, 170) + '…' : label) + '</span></button></li>';
      }).join('');
      main.querySelectorAll('[data-start]').forEach(function (b) { b.addEventListener('click', function () { start(parseInt(b.getAttribute('data-start'), 10)); }); });
    }
    function start(from) {
      if (!pending.length) return;
      store.set('teach', { chs: prefs.chs, order: pending.slice(), pos: from || 0, timer: prefs.timer, teams: prefs.teams, vote: prefs.vote, votes: {}, res: {}, team: {}, flags: {}, seed: Math.floor(Math.random() * 1e6) });
      enterFullscreen();
      location.hash = '#/teach/run';
    }
    main.querySelectorAll('[data-ch]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-ch');
        if (id === 'all') prefs.chs = 'all';
        else {
          var cur = prefs.chs === 'all' ? [] : prefs.chs.slice(), at = cur.indexOf(id);
          if (at >= 0) cur.splice(at, 1); else cur.push(id);
          prefs.chs = cur.length ? cur : 'all';
        }
        rebuild();
      });
    });
    main.querySelectorAll('[data-preset]').forEach(function (b) {
      b.addEventListener('click', function () {
        var pr = TEACH_PRESETS.filter(function (x) { return x.id === b.getAttribute('data-preset'); })[0];
        TEACH_TYPES.forEach(function (t) { var r = main.querySelector('input[name="n-' + t.k + '"][value="' + (pr.counts[t.k] || 0) + '"]'); if (r) r.checked = true; });
        main.querySelector('input[name=order][value="' + pr.order + '"]').checked = true;
        main.querySelector('input[name=timer][value="' + pr.timer + '"]').checked = true;
        rebuild();
      });
    });
    main.querySelectorAll('.tb input[type=radio]').forEach(function (i) { i.addEventListener('change', rebuild); });
    main.querySelector('#tb-fam').addEventListener('change', rebuild);
    main.querySelector('#t-start').addEventListener('click', function () { start(0); });
    main.querySelector('#t-reroll').addEventListener('click', rebuild);
    rebuild();
  }

  function isFullscreen() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }
  function enterFullscreen() {
    var el = document.documentElement;
    try { var r = (el.requestFullscreen || el.webkitRequestFullscreen).call(el); if (r && r.catch) r.catch(function () {}); } catch (e) { /* not supported */ }
  }
  function exitFullscreen() {
    try { if (isFullscreen()) { var r = (document.exitFullscreen || document.webkitExitFullscreen).call(document); if (r && r.catch) r.catch(function () {}); } } catch (e) {}
  }

  function renderTeachRun() {
    var S = store.get('teach', null);
    if (!S || !S.order) { location.hash = '#/teach'; return; }
    var cat = teachCatalog(S.chs || 'all');
    S.order = S.order.filter(function (id) { return cat.byId[id]; });
    if (!S.order.length) { location.hash = '#/teach'; return; }
    S.res = S.res || {}; S.team = S.team || {}; S.flags = S.flags || {}; S.votes = S.votes || {}; S.seed = S.seed || 1;
    S.vote = !!S.vote && !S.teams;
    S.pos = Math.max(0, Math.min(S.pos || 0, S.order.length));   // order.length = the end-of-session review
    var size = Math.max(0, Math.min(2, store.get('teachSize', 0) || 0));
    var st, timer = { left: 0, end: 0, paused: false, iv: null, out: false };
    setView('teach-run', '<div class="teach" id="teach" role="region" aria-label="Teaching mode"></div>');
    document.title = 'Teaching mode — ' + APP;
    document.body.classList.add('is-teaching');
    var box = main.querySelector('#teach');

    function atEnd() { return S.pos >= S.order.length; }
    function cur() { return atEnd() ? null : cat.byId[S.order[S.pos]]; }
    function save() { store.set('teach', S); }
    function blanksOf(it) { var m = String(it.text).match(/\*\*(.+?)\*\*/g); return m ? m.length : 0; }
    function cluesOf(it) { if (!it._clues) it._clues = drugClues(it.d, S.seed); return it._clues; }
    function fresh() { st = { revealed: false, picked: null, shown: 0 }; }
    function revealable(it) { return !!it && it.kind !== 'hyt' && !(it.kind === 'hy' && !blanksOf(it)); }
    function isDone(it) {
      if (it.kind === 'hy') return st.shown >= blanksOf(it);
      if (it.kind === 'drug') return st.revealed;
      return st.revealed;
    }
    function scoreText() {
      if (S.teams) { var a = 0, b = 0; Object.keys(S.team).forEach(function (k) { if (S.team[k] === 'a') a++; if (S.team[k] === 'b') b++; }); return { a: a, b: b }; }
      var n = 0, ok = 0; Object.keys(S.res).forEach(function (k) { if (cat.byId[k]) { n++; if (S.res[k]) ok++; } });
      return n ? 'Room ' + ok + '/' + n : '';
    }
    function hyHTML(it) {
      var i = 0;
      return fmt(it.text).replace(/<strong>([\s\S]*?)<\/strong>/g, function (m, inner) {
        var k = i++, open = k < st.shown;
        return '<button type="button" class="tblank' + (open ? ' is-open' : '') + '" data-blank="' + k + '" aria-label="' + (open ? '' : 'Hidden fact ' + (k + 1) + ', tap to reveal') + '">' + inner + '</button>';
      });
    }
    function barHTMLs(it) {
      var sc = scoreText(), score = '';
      if (S.teams) score = '<span class="teach__teams"><span class="tteam tteam--a">Team A <b>' + sc.a + '</b></span><span class="tteam tteam--b">Team B <b>' + sc.b + '</b></span></span>';
      else if (sc) score = '<span class="teach__score">' + sc + '</span>';
      return '<div class="teach__bar"><span class="teach__meta">' + esc(it ? teachMeta(it) : 'End of session') + '</span><span class="teach__pos">' + (it ? (S.pos + 1) + ' of ' + S.order.length : S.order.length + ' slides') + '</span>' + score +
        '<span class="teach__spacer"></span>' +
        (it && S.timer && revealable(it) ? '<button class="tbtn teach__timer" type="button" id="t-timer" aria-label="Countdown, tap to pause"></button>' : '') +
        (it && it.kind !== 'hyt' ? '<button class="tbtn tbtn--icon' + (S.flags[it.id] ? ' is-flag' : '') + '" type="button" id="t-flag" aria-pressed="' + !!S.flags[it.id] + '" title="Flag to revisit (R)">' + (S.flags[it.id] ? '⚑ Flagged' : '⚐ Flag') + '</button>' : '') +
        '<button class="tbtn tbtn--icon" type="button" id="t-size" title="Text size (+)">Aa ' + TEACH_SIZES[size] + '</button>' +
        '<button class="tbtn" type="button" id="t-fs">' + (isFullscreen() ? 'Exit full screen' : 'Full screen') + '</button><button class="tbtn" type="button" id="t-exit">Close</button></div>' +
        '<div class="teach__progress"><span style="width:' + (Math.min(S.pos + 1, S.order.length) / S.order.length * 100) + '%"></span></div>';
    }

    function draw() {
      if (atEnd()) return drawEnd();
      var it = cur(), k = it.kind, body = '', done = isDone(it);
      if (k === 'mcq') {
        var c = it.c, vts = votesOf(it), vtot = vts.reduce(function (a, b) { return a + b; }, 0);
        body = (c.stem ? '<div class="teach__stem teach__stem--vig">' + fmt(c.stem) + '</div>' : '') + '<p class="teach__stem">' + fmt(c.q) + '</p>' + (S.vote && !st.revealed ? '<p class="teach__prompt teach__prompt--vote">Show of hands: tap a choice once for each hand raised.' + (vtot ? ' <button type="button" class="tbtn tbtn--small" id="t-vreset">Clear votes</button>' : '') + '</p>' : '') +
        '<ul class="teach__choices">' + c.choices.map(function (ch2, i) {
          var cls = st.revealed ? (i === c.answer ? ' is-correct' : (i === st.picked ? ' is-wrong' : ' is-dim')) : (i === st.picked ? ' is-picked' : '');
          var vbar = S.vote && vtot ? '<span class="tvote"><span class="tvote__n">' + vts[i] + '</span>' + (st.revealed ? '<span class="tvote__bar"><span style="width:' + Math.round(vts[i] / vtot * 100) + '%"></span></span><span class="tvote__p">' + Math.round(vts[i] / vtot * 100) + '%</span>' : '') + '</span>' : '';
          return '<li><button type="button" class="tchoice' + cls + (S.vote ? ' is-vote' : '') + '" data-pick="' + i + '"' + (st.revealed ? ' disabled' : '') + ' aria-pressed="' + (i === st.picked) + '"><span class="tchoice__key">' + LETTERS[i] + '</span><span class="tchoice__txt">' + fmt(ch2) + '</span>' + vbar + '</button></li>';
        }).join('') + '</ul>' +
        (st.revealed ? '<div class="teach__answer"><p class="teach__label">Answer: ' + LETTERS[c.answer] + (S.vote && vtot ? ', ' + Math.round(vts[c.answer] / vtot * 100) + '% of ' + plural(vtot, 'vote') + ' were right' : st.picked == null ? '' : st.picked === c.answer ? ', the group got it' : ', the group chose ' + LETTERS[st.picked]) + '</p><p>' + fmt(c.why) + '</p>' + (c.whyNot ? '<ul class="teach__whynot">' + c.whyNot.map(function (w, i) { return i === c.answer || !w ? '' : '<li><b>' + LETTERS[i] + '.</b> ' + fmt(w) + '</li>'; }).join('') + '</ul>' : '') + '</div>' +
          (c.then ? '<div class="teach__answer teach__answer--p2"><p class="teach__label">Part 2: ' + fmt(c.then.q) + '</p><p><b>' + LETTERS[c.then.answer] + '. ' + fmt(c.then.choices[c.then.answer]) + '.</b> ' + fmt(c.then.why) + '</p></div>' : '') + discussHTML(it) : '');
      } else if (k === 'case') {
        body = '<h2 class="teach__title">' + esc(it.title) + '</h2><p class="teach__stem">' + fmt(it.text) + '</p>' +
          (st.revealed ? '<div class="teach__answer"><p class="teach__label">Teaching point</p><p>' + fmt(it.point || '') + '</p></div>' + discussHTML(it) : '<p class="teach__prompt">What is the diagnosis, and which criterion or rule decides it?</p>');
      } else if (k === 'hyt') {
        body = '<div class="teach__cover"><p class="teach__kicker">High yield · Chapter ' + it.ch.number + '</p><h2 class="teach__topic">' + esc(it.topic) + '</h2><p class="teach__prompt">' + plural(it.n, 'point') + ' in this topic. What do you already know?</p></div>';
      } else if (k === 'hy') {
        var nb = blanksOf(it);
        body = '<p class="teach__kicker">' + esc(it.topic) + '</p><p class="teach__stem teach__stem--hy">' + hyHTML(it) + '</p>' +
          (nb ? '<p class="teach__prompt">' + (st.shown >= nb ? 'All facts revealed.' : plural(nb - st.shown, 'hidden fact') + ' left. Tap a blank or press Space.') + '</p>' : '');
      } else if (k === 'drug') {
        var cl = cluesOf(it), shown = st.revealed ? cl.length : Math.max(1, st.shown);
        body = '<p class="teach__kicker">Name that disorder</p><ol class="tclues">' + cl.slice(0, shown).map(function (x, i) {
          return '<li class="tclue"><span class="tclue__n">' + (i + 1) + '</span><div><p class="tclue__label">' + esc(x.label) + '</p><p class="tclue__text">' + fmt(x.text) + '</p></div></li>';
        }).join('') + '</ol>' +
          (st.revealed ? '<div class="teach__answer"><p class="teach__label">The diagnosis</p><p class="tdrug"><a href="#/dx/' + it.d.id + '" target="_blank" rel="noopener">' + esc(it.d.name) + '</a>' + (it.d.code ? ' <span class="tdrug__brand">' + esc(it.d.code) + '</span>' : '') + '</p><p>' + fmt(it.d.essence || '') + '</p></div>'
            : '<p class="teach__prompt">' + (shown < cl.length ? 'Clue ' + shown + ' of ' + cl.length + '. Who can name it?' : 'All clues shown. Final guesses?') + '</p>');
      } else {
        body = '<p class="teach__kicker">' + esc(teachTypeBy(k).label) + (it.c.tag ? ' · ' + esc(it.c.tag) : '') + '</p><p class="teach__stem">' + fmt(it.c.q) + '</p>' +
          (st.revealed ? '<div class="teach__answer"><p class="teach__label">' + (k === 'trap' ? 'The rule' : 'Answer') + '</p><p>' + fmt(it.c.a) + '</p></div>' : (k === 'trap' ? '<p class="teach__prompt">Why is this wrong? What is the rule?</p>' : ''));
      }
      var scoreable = done && revealable(it) && (S.teams || k !== 'mcq');
      var scoreHTML = '';
      if (scoreable && S.teams) {
        var w = S.team[it.id];
        scoreHTML = '<div class="teach__tally" role="group" aria-label="Who gets the point?"><span>Point to:</span>' +
          '<button type="button" class="tbtn tbtn--small tteam-btn--a' + (w === 'a' ? ' is-on' : '') + '" data-team="a">Team A</button><button type="button" class="tbtn tbtn--small tteam-btn--b' + (w === 'b' ? ' is-on' : '') + '" data-team="b">Team B</button><button type="button" class="tbtn tbtn--small' + (w === 'none' ? ' is-on is-miss' : '') + '" data-team="none">Nobody</button></div>';
      } else if (scoreable) {
        var res = S.res[it.id];
        scoreHTML = '<div class="teach__tally" role="group" aria-label="How did the room do?"><span>Did the room get it?</span>' +
          '<button type="button" class="tbtn tbtn--small' + (res === 1 ? ' is-on' : '') + '" data-res="1">Got it</button><button type="button" class="tbtn tbtn--small' + (res === 0 ? ' is-on is-miss' : '') + '" data-res="0">Missed</button></div>';
      }
      var revealLabel = k === 'hy' ? (st.shown >= blanksOf(it) ? 'Hide facts' : st.shown ? 'Reveal next fact' : 'Reveal first fact')
        : k === 'drug' ? (st.revealed ? 'Hide the diagnosis' : Math.max(1, st.shown) < cluesOf(it).length ? 'Next clue' : 'Reveal the diagnosis')
        : st.revealed ? 'Hide answer' : k === 'case' ? 'Reveal teaching point' : 'Reveal answer';
      var last = S.pos === S.order.length - 1;
      box.innerHTML = barHTMLs(it) +
        (S.timer && revealable(it) ? '<div class="teach__clock"><span id="t-clockbar"></span></div>' : '') +
        '<div class="teach__stage"><div class="teach__inner teach__inner--s' + size + (st.revealed || (k === 'hy' && st.shown) ? ' is-revealed' : '') + (k === 'hy' ? ' is-hy' : '') + (['criteria', 'differential', 'clinical'].indexOf(k) >= 0 ? ' is-card' : '') + '">' + body + scoreHTML + '</div></div>' +
        '<div class="teach__nav"><button class="tbtn" type="button" id="t-prev"' + (S.pos ? '' : ' disabled') + '>Previous</button>' +
          (revealable(it) ? '<button class="tbtn tbtn--solid" type="button" id="t-reveal">' + revealLabel + '</button>' : '') +
          ((k === 'hy' && blanksOf(it) > 1 && st.shown < blanksOf(it)) || (k === 'drug' && !st.revealed && Math.max(1, st.shown) < cluesOf(it).length) ? '<button class="tbtn" type="button" id="t-all">' + (k === 'drug' ? 'Reveal the diagnosis' : 'Reveal all') + '</button>' : '') +
          '<button class="tbtn' + (revealable(it) ? '' : ' tbtn--solid') + '" type="button" id="t-next">' + (last ? 'Finish' : 'Next') + '</button></div>' +
        '<p class="teach__keys" aria-hidden="true">Space reveal · ← → move · ' + (k === 'mcq' && !S.teams ? (S.vote ? 'A–E add a vote · ' : 'A–E mark the group’s answer · ') : S.teams ? '1 / 2 / 0 award the point · ' : 'Y got it · N missed · ') + 'R flag · + text size · ' + (S.timer ? 'P pause · ' : '') + 'F full screen · Esc close</p>';
      if (k !== 'hy' && k !== 'drug') linkTerms(box.querySelector('.teach__inner'), { skip: '.tchoice__key, .teach__label, .teach__kicker, .teach__tally' });
      box.querySelectorAll('[data-pick]').forEach(function (b) {
        b.addEventListener('click', function () { pick(parseInt(b.getAttribute('data-pick'), 10)); });
      });
      var vr = box.querySelector('#t-vreset'); if (vr) vr.addEventListener('click', function () { delete S.votes[cur().id]; save(); draw(); });
      box.querySelectorAll('[data-blank]').forEach(function (b) {
        b.addEventListener('click', function () { var i = parseInt(b.getAttribute('data-blank'), 10); if (i >= st.shown) { st.shown = i + 1; afterReveal(); } });
      });
      box.querySelectorAll('[data-res]').forEach(function (b) { b.addEventListener('click', function () { mark(parseInt(b.getAttribute('data-res'), 10)); }); });
      box.querySelectorAll('[data-team]').forEach(function (b) { b.addEventListener('click', function () { award(b.getAttribute('data-team')); }); });
      var rv = box.querySelector('#t-reveal'); if (rv) rv.addEventListener('click', toggle);
      var ra = box.querySelector('#t-all'); if (ra) ra.addEventListener('click', revealAll);
      wireBar();
      box.querySelector('#t-prev').addEventListener('click', function () { go(-1); });
      box.querySelector('#t-next').addEventListener('click', function () { go(1); });
      var tb = box.querySelector('#t-timer'); if (tb) tb.addEventListener('click', pause);
      paintTimer();
    }
    function wireBar() {
      box.querySelector('#t-exit').addEventListener('click', close);
      box.querySelector('#t-fs').addEventListener('click', function () { if (isFullscreen()) exitFullscreen(); else enterFullscreen(); });
      box.querySelector('#t-size').addEventListener('click', bump);
      var fl = box.querySelector('#t-flag'); if (fl) fl.addEventListener('click', flag);
    }

    /* end-of-session review */
    function missedIds() {
      return S.order.filter(function (id) {
        if (!cat.byId[id] || cat.byId[id].kind === 'hyt') return false;
        return S.teams ? S.team[id] === 'none' : S.res[id] === 0;
      });
    }
    function flaggedIds() { return S.order.filter(function (id) { return S.flags[id] && cat.byId[id]; }); }
    function drawEnd() {
      stopTimer();
      var miss = missedIds(), flg = flaggedIds().filter(function (id) { return miss.indexOf(id) < 0; });
      var marked = S.order.filter(function (id) { return S.teams ? S.team[id] : S.res[id] !== undefined; }).length;
      var sc = scoreText(), headline;
      if (S.teams) headline = sc.a === sc.b ? 'It’s a tie, ' + sc.a + '–' + sc.b : (sc.a > sc.b ? 'Team A' : 'Team B') + ' wins, ' + Math.max(sc.a, sc.b) + '–' + Math.min(sc.a, sc.b);
      else { var ok = 0; S.order.forEach(function (id) { if (S.res[id] === 1) ok++; }); headline = marked ? 'The room got ' + ok + ' of ' + marked : 'Session complete'; }
      if (S.vote) {
        var vr = 0, vt = 0; Object.keys(S.votes).forEach(function (id) { var it2 = cat.byId[id]; if (!it2 || !it2.c) return; var v = S.votes[id]; v.forEach(function (n, i) { vt += n; if (i === it2.c.answer) vr += n; }); });
        if (vt) headline = Math.round(vr / vt * 100) + '% of ' + plural(vt, 'vote') + ' were right';
      }
      function list(ids) {
        return '<ol class="tend__list">' + ids.map(function (id) { var it = cat.byId[id]; return '<li><span class="tend__meta">' + esc(teachMeta(it)) + '</span><span>' + fmt(teachReviewText(it)) + '</span></li>'; }).join('') + '</ol>';
      }
      var again = miss.concat(flg);
      box.innerHTML = barHTMLs(null) +
        '<div class="teach__stage"><div class="teach__inner teach__inner--s' + size + ' tend">' +
          '<p class="teach__kicker">End of session</p><h2 class="teach__topic">' + esc(headline) + '</h2>' +
          '<p class="teach__prompt">' + plural(S.order.length, 'slide') + (marked ? ', ' + marked + ' scored' : '') + (Object.keys(S.flags).length ? ', ' + plural(flaggedIds().length, 'flag') : '') + '.</p>' +
          (miss.length ? '<h3 class="tend__h">What the group missed</h3>' + list(miss) : marked ? '<p class="tend__none">Nothing missed. Well done.</p>' : '') +
          (flg.length ? '<h3 class="tend__h">Flagged to revisit</h3>' + list(flg) : '') +
          (!marked && !flg.length ? '<p class="tend__none">Mark slides with “Got it” or “Missed” (or award team points), or flag them, and they will be listed here to review.</p>' : '') +
          '<p class="tend__msg" id="t-msg" aria-live="polite"></p>' +
        '</div></div>' +
        '<div class="teach__nav"><button class="tbtn" type="button" id="t-prev">Previous</button>' +
          (again.length ? '<button class="tbtn tbtn--solid" type="button" id="t-again">' + (again.length === 1 ? 'Present it again' : 'Present these ' + again.length + ' again') + '</button><button class="tbtn" type="button" id="t-pdf">Save review as PDF</button>' : '') +
          '<button class="tbtn' + (again.length ? '' : ' tbtn--solid') + '" type="button" id="t-setup">New session</button></div>';
      wireBar();
      box.querySelector('#t-prev').addEventListener('click', function () { go(-1); });
      box.querySelector('#t-setup').addEventListener('click', close);
      var ag = box.querySelector('#t-again');
      if (ag) ag.addEventListener('click', function () {
        S.order = again.slice(); S.pos = 0; S.res = {}; S.team = {}; S.flags = {}; save(); fresh(); draw(); startTimer();
      });
      var pdfB = box.querySelector('#t-pdf');
      if (pdfB) pdfB.addEventListener('click', function () {
        var msg = box.querySelector('#t-msg'); pdfB.disabled = true; pdfB.textContent = 'Creating…';
        var topics = [];
        if (miss.length) topics.push({ topic: 'What the group missed', items: miss.map(function (id) { return teachReviewText(cat.byId[id]); }) });
        if (flg.length) topics.push({ topic: 'Flagged to revisit', items: flg.map(function (id) { return teachReviewText(cat.byId[id]); }) });
        var chNums = {}; S.order.forEach(function (id) { var it = cat.byId[id]; if (it) chNums[it.ch.number] = 1; });
        var chList = Object.keys(chNums).map(Number).sort(function (a, b) { return a - b; });
        loadPdf().then(function (P) {
          var spec = { paper: (store.get('handoutPrefs', {}) || {}).paper || 'a4', footer: ATTRIBUTION, title: 'Teaching session review', fontSize: 10,
            chapters: [{ kicker: 'Teaching session review', title: headline, source: [BOOK, 'Chapter' + (chList.length > 1 ? 's ' : ' ') + chList.join(', ') + ' · ' + new Date().toLocaleDateString()], running: 'Teaching session review', topics: topics }] };
          return P.generate(spec).then(function (r) { P.save(r.blob, 'Teaching-session-review.pdf'); msg.textContent = 'PDF created. Check your downloads or share sheet.'; });
        }).catch(function (e) { msg.textContent = pdfErrorMsg(e); })
          .then(function () { pdfB.disabled = false; pdfB.textContent = 'Save review as PDF'; });
      });
      box.querySelector('.teach__stage').scrollTop = 0;
    }

    function votesOf(it) { var v = S.votes[it.id]; if (!v) { v = it.c.choices.map(function () { return 0; }); } return v; }
    function pick(i) {
      var it = cur();
      if (S.vote) { var v = votesOf(it).slice(); v[i]++; S.votes[it.id] = v; save(); draw(); return; }
      st.picked = st.picked === i ? null : i; draw();
    }
    var DISCUSS = {
      mcq: ['Which single detail in the stem decides the answer?', 'Change one fact in the vignette so that a different option becomes correct.', 'Why is the most tempting wrong option wrong?', 'Which criterion, time rule or exclusion is being tested?', 'What would you ask the patient next to confirm the diagnosis?', 'How would you code and record this diagnosis, with specifiers?'],
      'case': ['Which criterion or rule decides this case?', 'What is the closest look-alike diagnosis, and what rules it out?', 'What one extra question would you ask this patient?', 'How would the diagnosis change if the symptoms had lasted half as long?', 'Which specifiers apply, and how would you record them?', 'What medical or substance causes must be excluded first?']
    };
    function discussHTML(it) {
      var own = (it.c && it.c.discuss) || it.discuss, list;
      if (own && own.length) list = own;
      else { var pool = DISCUSS[it.kind] || DISCUSS.mcq, h = strHash(it.id); list = [pool[h % pool.length], pool[(h + 3) % pool.length]]; }
      return '<details class="teach__discuss" open><summary>Discuss</summary><ul>' + list.map(function (q) { return '<li>' + fmt(q) + '</li>'; }).join('') + '</ul></details>';
    }
    function mark(v) { var id = cur().id; if (S.res[id] === v) delete S.res[id]; else S.res[id] = v; save(); draw(); }
    function award(t) { var id = cur().id; if (S.team[id] === t) delete S.team[id]; else S.team[id] = t; save(); draw(); }
    function flag() { var it = cur(); if (!it) return; if (S.flags[it.id]) delete S.flags[it.id]; else S.flags[it.id] = 1; save(); draw(); }
    function bump() { size = (size + 1) % TEACH_SIZES.length; store.set('teachSize', size); draw(); }
    function afterReveal() {
      var it = cur();
      if (isDone(it)) stopTimer();
      if (it.kind === 'mcq' && st.revealed && st.picked != null && !S.teams && !S.vote) { S.res[it.id] = st.picked === it.c.answer ? 1 : 0; save(); }
      if (it.kind === 'mcq' && st.revealed && S.vote) {
        var vv = votesOf(it), tot = vv.reduce(function (a, b) { return a + b; }, 0);
        if (tot) { S.res[it.id] = vv[it.c.answer] * 2 >= tot ? 1 : 0; save(); }
      }
      draw();
      var a = box.querySelector('.teach__tally') || box.querySelector('.teach__answer'); if (a) a.scrollIntoView({ block: 'nearest', behavior: reduceMotion() ? 'auto' : 'smooth' });
    }
    function toggle() {
      var it = cur();
      if (!revealable(it)) return go(1);
      if (it.kind === 'hy') { if (st.shown >= blanksOf(it)) { st.shown = 0; draw(); return; } st.shown++; }
      else if (it.kind === 'drug') {
        if (st.revealed) { st.revealed = false; draw(); return; }
        var n = Math.max(1, st.shown);
        if (n < cluesOf(it).length) { st.shown = n + 1; draw(); var lc = box.querySelector('.tclue:last-child'); if (lc) lc.scrollIntoView({ block: 'nearest' }); return; }
        st.revealed = true;
      }
      else { st.revealed = !st.revealed; if (!st.revealed) { draw(); return; } }
      afterReveal();
    }
    function revealAll() { var it = cur(); if (it.kind === 'hy') st.shown = blanksOf(it); else { if (it.kind === 'drug') st.shown = cluesOf(it).length; st.revealed = true; } afterReveal(); }

    /* countdown */
    function stopTimer() { if (timer.iv) clearInterval(timer.iv); timer.iv = null; timer.left = 0; timer.paused = false; paintTimer(); }
    function startTimer() {
      stopTimer(); timer.out = false;
      var it = cur();
      if (!S.timer || !revealable(it) || isDone(it)) return;
      timer.left = S.timer; timer.end = Date.now() + S.timer * 1000; timer.paused = false;
      timer.iv = setInterval(tick, 200); paintTimer();
    }
    function tick() {
      if (timer.paused) return;
      timer.left = Math.max(0, (timer.end - Date.now()) / 1000);
      paintTimer();
      if (timer.left <= 0) { clearInterval(timer.iv); timer.iv = null; timer.out = true; revealAll(); }
    }
    function pause() {
      if (!timer.iv) return;
      if (timer.paused) { timer.paused = false; timer.end = Date.now() + timer.left * 1000; }
      else timer.paused = true;
      paintTimer();
    }
    function paintTimer() {
      var b = box.querySelector('#t-timer'), bar = box.querySelector('#t-clockbar');
      if (!b) return;
      var running = !!timer.iv;
      b.textContent = running ? (timer.paused ? 'Paused ' : '') + Math.ceil(timer.left) + ' s' : timer.out ? 'Time’s up' : 'Done';
      b.classList.toggle('is-low', running && timer.left <= 5);
      if (bar) { bar.style.width = (running ? timer.left / S.timer * 100 : 0) + '%'; bar.classList.toggle('is-low', running && timer.left <= 5); }
    }

    function go(d) {
      var np = S.pos + d; if (np < 0 || np > S.order.length) return;
      S.pos = np; save(); fresh(); draw(); startTimer();
      var stg = box.querySelector('.teach__stage'); if (stg) stg.scrollTop = 0;
    }
    function close() { stopTimer(); exitFullscreen(); location.hash = '#/teach'; }
    function onKey(e) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.target.closest && e.target.closest('.glpop')) return;
      var onBtn = e.target.closest && e.target.closest('button, a, .gl');
      var it = cur();
      if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); go(1); }
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); go(-1); }
      else if (e.key === 'f' || e.key === 'F') { e.preventDefault(); if (isFullscreen()) exitFullscreen(); else enterFullscreen(); }
      else if (e.key === '+' || e.key === '=') { e.preventDefault(); bump(); }
      else if (e.key === 'Escape' && !isFullscreen() && !(glPop && !glPop.hidden)) { e.preventDefault(); close(); }
      else if (!it) return;
      else if ((e.key === ' ' || e.key === 'Enter') && !onBtn) { e.preventDefault(); toggle(); }
      else if (e.key === 'p' || e.key === 'P') { e.preventDefault(); pause(); }
      else if ((e.key === 'r' || e.key === 'R') && it.kind !== 'hyt') { e.preventDefault(); flag(); }
      else if (it.kind === 'mcq' && !st.revealed && /^[a-e]$/i.test(e.key)) {
        var i = 'abcde'.indexOf(e.key.toLowerCase());
        if (i < it.c.choices.length) { e.preventDefault(); pick(i); }
      }
      else if (S.teams && isDone(it) && revealable(it) && /^[120]$/.test(e.key)) { e.preventDefault(); award({ '1': 'a', '2': 'b', '0': 'none' }[e.key]); }
      else if (!S.teams && it.kind !== 'mcq' && isDone(it) && revealable(it) && /^[yn]$/i.test(e.key)) { e.preventDefault(); mark(e.key.toLowerCase() === 'y' ? 1 : 0); }
    }
    function onFs() { var b = box.querySelector('#t-fs'); if (b) b.textContent = isFullscreen() ? 'Exit full screen' : 'Full screen'; }
    document.addEventListener('keydown', onKey);
    document.addEventListener('fullscreenchange', onFs);
    document.addEventListener('webkitfullscreenchange', onFs);
    fresh(); draw(); startTimer();
    view.cleanup = function () {
      stopTimer();
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('fullscreenchange', onFs);
      document.removeEventListener('webkitfullscreenchange', onFs);
      document.body.classList.remove('is-teaching');
    };
  }

  /* =====================================================================
     Reference library: drugs, neurotransmitters, targets, compare, circuits,
     nomenclature, post-publication updates, bookmarks and print-all.
     ===================================================================== */
  function byId(list, id) { list = list || []; for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
  function chRef(c) {
    var ch = typeof c === 'string' ? { ch: c } : c;
    var m = planned(ch.ch);
    if (!m) return '';
    var label = 'Ch ' + m.number + (ch.pages ? ', p' + (String(ch.pages).match(/[–-]/) ? 'p' : '') + '. ' + esc(ch.pages) : '');
    return m.ready ? '<a class="ref-chip" href="#/c/' + m.id + '/high-yield">' + label + '</a>' : '<span class="ref-chip">' + label + '</span>';
  }
  function factsHTML(facts) {
    if (!facts || !facts.length) return '';
    return '<ul class="facts">' + facts.map(function (f) { return '<li><span class="facts__txt">' + fmt(f.text) + '</span> ' + chRef(f) + '</li>'; }).join('') + '</ul>';
  }
  function updatesHTML(ups) {
    return (ups || []).map(function (u) { return blockHTML({ type: 'update', kind: u.kind, year: u.year, title: u.title, text: u.text, source: u.source }, ''); }).join('');
  }
  function libHead(crumbHref, crumbLabel, title, sub, extra) {
    return '<header class="page__head lib-head"><p class="crumb"><a href="#/library">Library</a>' + (crumbHref ? ' / <a href="' + crumbHref + '">' + esc(crumbLabel) + '</a>' : '') + '</p>' +
      '<div class="lib-head__row"><h1>' + title + '</h1>' + (extra || '') + '</div>' + (sub ? '<p>' + sub + '</p>' : '') + '</header>';
  }
  function emptyLib(what, when) {
    return '<div class="empty"><h2>No ' + esc(what) + ' yet</h2><p>' + esc(when) + '</p><div class="empty__actions"><a class="btn btn--solid" href="#/library">Back to the library</a></div></div>';
  }

  /* ---------- bookmarks ---------- */
  var BOOKMARKS = store.get('bookmarks', {});
  function bookmarkBtn(key, href, title, sub) {
    var on = !!BOOKMARKS[key];
    return '<button class="bm-btn' + (on ? ' is-on' : '') + '" type="button" data-bm="' + esc(key) + '" data-bm-href="' + esc(href) + '" data-bm-title="' + esc(title) + '" data-bm-sub="' + esc(sub || '') + '" aria-pressed="' + on + '" title="' + (on ? 'Remove bookmark' : 'Bookmark this') + '">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10v16l-5-4-5 4z" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/></svg><span class="sr-only">Bookmark ' + esc(title) + '</span></button>';
  }
  function bindBookmarks(root) {
    root.querySelectorAll('[data-bm]').forEach(function (b) {
      b.addEventListener('click', function () {
        var k = b.getAttribute('data-bm');
        if (BOOKMARKS[k]) delete BOOKMARKS[k];
        else BOOKMARKS[k] = { href: b.getAttribute('data-bm-href'), title: b.getAttribute('data-bm-title'), sub: b.getAttribute('data-bm-sub'), t: Date.now() };
        store.set('bookmarks', BOOKMARKS);
        var on = !!BOOKMARKS[k];
        b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', String(on)); b.title = on ? 'Remove bookmark' : 'Bookmark this';
      });
    });
  }
  function renderBookmarks() {
    var keys = Object.keys(BOOKMARKS).sort(function (a, b) { return BOOKMARKS[b].t - BOOKMARKS[a].t; });
    var html = '<div class="wrap page"><header class="page__head"><h1>Bookmarks</h1><p>Sections, disorders and diagnostic helpers you have bookmarked with the ribbon button, newest first. Saved on this device and included in progress backups.</p></header>' +
      (keys.length ? '<ul class="bm-list">' + keys.map(function (k) {
        var b = BOOKMARKS[k];
        return '<li><a href="' + esc(b.href) + '"><span class="bm-list__sub">' + esc(b.sub) + '</span><span class="bm-list__t">' + esc(b.title) + '</span></a><button class="link-btn" type="button" data-unbm="' + esc(k) + '">Remove</button></li>';
      }).join('') + '</ul>' : '<div class="empty"><h2>No bookmarks yet</h2><p>Tap the ribbon beside any section on a Cases &amp; updates page, disorder page or diagnostic helper to keep it here.</p></div>') + '</div>';
    setView('bookmarks', html);
    document.title = 'Bookmarks — ' + APP;
    main.querySelectorAll('[data-unbm]').forEach(function (b) {
      b.addEventListener('click', function () { delete BOOKMARKS[b.getAttribute('data-unbm')]; store.set('bookmarks', BOOKMARKS); renderBookmarks(); });
    });
  }

  /* ---------- disorder library ----------
     SP.disorders: one entry per DSM-5-TR diagnosis, built chapter by chapter. Each entry keeps its chapter
     and page references so the library always points back to the guide. */
  function dxList() { return (SP.disorders || []).slice(); }
  function dxBy(id) { return byId(SP.disorders, id); }
  function dxChapter(d) { return chapter(d.ch) || planned(d.ch); }
  function dxHref(d) { return '#/dx/' + d.id; }
  function dxCodeChip(d) { return d.code ? '<span class="dx-code">' + esc(d.code) + '</span>' : ''; }
  /* used by "Name that disorder" in teaching mode (grouped by chapter) */
  function familyOf(d) { var m = planned(d.ch); return { id: d.ch, label: m ? 'Chapter ' + m.number + ': ' + m.short : 'Other' }; }
  function familyCounts() { var c = {}; dxList().forEach(function (d) { c[d.ch] = (c[d.ch] || 0) + 1; }); return c; }

  /* "Name that disorder": clues from the library, with the disorder's own names hidden */
  function drugClues(d, seed) {
    var names = [d.name].concat(d.aka || []);
    names.push(String(d.name).replace(/\s*\([^)]*\)/g, ''));
    names.push(String(d.name).replace(/ disorder$/i, ''));
    names = names.map(function (n) { return n.trim(); }).filter(function (n) { return n.length > 3; }).sort(function (a, b) { return b.length - a.length; });
    function hide(s) {
      s = richText(s);
      names.forEach(function (n) { s = s.replace(new RegExp('(^|[^A-Za-z])' + escRe(n) + '(?=[^A-Za-z]|$)', 'gi'), '$1▢▢▢'); });
      return s;
    }
    var out = [];
    (d.clues || []).forEach(function (c) { out.push({ label: c[0], text: hide(c[1]) }); });
    if (!out.length) {
      if (d.essence) out.push({ label: 'Core feature', text: hide(d.essence) });
      if (d.duration) out.push({ label: 'Time criterion', text: hide(d.duration) });
      if (d.code) out.push({ label: 'ICD-10-CM code', text: d.code });
    }
    return out;
  }

  function dxIndexCard(d) {
    return '<li><a class="drug-card dx-card" href="' + dxHref(d) + '"><span class="drug-card__name">' + esc(d.name) + '</span>' +
      (d.code ? '<span class="drug-card__brand">' + esc(d.code) + '</span>' : '') +
      '<span class="drug-card__cls">' + esc(d.duration ? 'Time: ' + plain(d.duration) : '') + '</span>' +
      '<span class="drug-card__mech">' + esc(plain(d.essence || '').slice(0, 150)) + '</span></a></li>';
  }
  function renderDisorders() {
    var all = dxList();
    var prefs = store.get('dxFilter', { c: 'all', q: '' });
    var chs = plannedChapters().filter(function (m) { return all.some(function (d) { return d.ch === m.id; }); });
    if (prefs.c !== 'all' && !chs.some(function (m) { return m.id === prefs.c; })) prefs.c = 'all';
    var html = '<div class="wrap page">' + libHead(null, null, 'Disorder library', plural(all.length, 'diagnosis', 'diagnoses') + ' so far, each with its code, criteria in brief, time rules, specifiers, epidemiology, course and differential, linked back to the chapters. Entries grow as chapters are added.') +
      (all.length ? '<div class="lib-tools"><label class="gloss__search"><span class="sr-only">Filter disorders</span><input type="search" id="dq" placeholder="Filter by name, code or feature" value="' + esc(prefs.q) + '" autocomplete="off"></label>' +
        '<label class="select"><span>Chapter</span><select id="dc"><option value="all">All chapters</option>' + chs.map(function (m) { return '<option value="' + m.id + '"' + (prefs.c === m.id ? ' selected' : '') + '>Ch ' + m.number + ': ' + esc(m.short) + '</option>'; }).join('') + '</select></label>' +
        '<a class="btn btn--small" href="#/compare">Compare disorders</a><a class="btn btn--small" href="#/time">Time criteria</a></div>' +
        '<p class="gloss__count" id="dcount"></p><div id="dlist"></div>'
        : emptyLib('disorders', 'Disorder entries are added with each chapter.')) + '</div>';
    setView('dx', html);
    document.title = 'Disorder library — ' + APP;
    if (!all.length) return;
    var list = main.querySelector('#dlist');
    function draw() {
      var q = main.querySelector('#dq').value.trim().toLowerCase(), c = main.querySelector('#dc').value;
      store.set('dxFilter', { c: c, q: q });
      var shown = all.filter(function (d) {
        if (c !== 'all' && d.ch !== c) return false;
        if (q && [d.name, d.code, d.essence, d.duration, (d.aka || []).join(' ')].join(' ').toLowerCase().indexOf(q) < 0) return false;
        return true;
      });
      list.innerHTML = chs.filter(function (m) { return shown.some(function (d) { return d.ch === m.id; }); }).map(function (m) {
        return '<section class="dx-group"><h2 class="dx-group__h">Chapter ' + m.number + ': ' + esc(m.title) + '</h2><ul class="drug-grid">' +
          shown.filter(function (d) { return d.ch === m.id; }).map(dxIndexCard).join('') + '</ul></section>';
      }).join('');
      main.querySelector('#dcount').textContent = plural(shown.length, 'diagnosis', 'diagnoses') + (shown.length < all.length ? ' of ' + all.length : '');
    }
    main.querySelector('#dq').addEventListener('input', draw);
    main.querySelector('#dc').addEventListener('change', draw);
    draw();
  }
  function dxLinkName(id, label) {
    var d = dxBy(id);
    return d ? '<a href="' + dxHref(d) + '">' + esc(label || d.name) + '</a>' : esc(label || id);
  }
  function renderDisorder(id) {
    var d = dxBy(id);
    if (!d) return renderMissing();
    var m = planned(d.ch), ch = chapter(d.ch);
    function list(arr, cls) { return '<ul' + (cls ? ' class="' + cls + '"' : '') + '>' + arr.map(function (x) { return '<li>' + fmt(x) + '</li>'; }).join('') + '</ul>'; }
    function sec(title, inner) { return '<section class="lib-sec"><h2>' + title + '</h2>' + inner + '</section>'; }
    var kv = '<dl class="kv">' +
      (d.code ? '<dt>ICD-10-CM</dt><dd>' + fmt(d.code) + (d.codeNote ? ' <span class="muted">(' + fmt(d.codeNote) + ')</span>' : '') + '</dd>' : '') +
      (d.duration ? '<dt>Time criterion</dt><dd>' + fmt(d.duration) + '</dd>' : '') +
      (d.functioning ? '<dt>Functional decline</dt><dd>' + fmt(d.functioning) + '</dd>' : '') +
      (d.mood ? '<dt>Mood episodes</dt><dd>' + fmt(d.mood) + '</dd>' : '') +
      (d.aka && d.aka.length ? '<dt>Also called</dt><dd>' + esc(d.aka.join(', ')) + '</dd>' : '') +
      '</dl>';
    var html = '<div class="wrap page lib-page c-mech">' +
      libHead('#/dx', 'Disorders', esc(d.name) + (d.code ? ' <span class="lib-head__brand">' + esc(d.code) + '</span>' : ''), d.essence ? fmt(d.essence) : null,
        bookmarkBtn('dx:' + d.id, dxHref(d), d.name, 'Disorder library') + '<a class="btn btn--small" href="#/compare/' + d.id + '">Compare</a>') +
      '<div class="lib-grid"><div class="lib-main">' + kv +
        (d.criteria && d.criteria.length ? sec('Criteria in brief', blockHTML({ type: 'criteria', items: d.criteria, pages: d.critPages }, '')) : '') +
        (d.specifiers && d.specifiers.length ? sec('Specifiers', list(d.specifiers)) : '') +
        (d.epi && d.epi.length ? sec('Prevalence, development and course', '<dl class="kv">' + d.epi.map(function (r) { return '<dt>' + fmt(r[0]) + '</dt><dd>' + fmt(r[1]) + '</dd>'; }).join('') + '</dl>') : '') +
        (d.risk && d.risk.length ? sec('Risk, culture and sex/gender', list(d.risk)) : '') +
        (d.differential && d.differential.length ? sec('Differential diagnosis', '<ul class="dx-ddx">' + d.differential.map(function (x) {
          return '<li><b>' + (x.id ? dxLinkName(x.id, x.name) : esc(x.name)) + '</b><span>' + fmt(x.how) + '</span></li>';
        }).join('') + '</ul>') : '') +
        (d.pearls && d.pearls.length ? sec('Pearls and exam traps', list(d.pearls, 'pearls')) : '') +
        (d.ask && d.ask.length ? sec('How to ask it', '<p class="muted ask-intro">Plain-language questions for each criterion. Ask open questions first; use these to fill the gaps.</p><dl class="ask">' + d.ask.map(function (a) { return '<dt>' + fmt(a[0]) + '</dt><dd>' + fmt(a[1]) + (a[2] ? '<small>' + fmt(a[2]) + '</small>' : '') + '</dd>'; }).join('') + '</dl>') : '') +
        (d.tx ? '<section class="lib-sec tx-box"><h2>Treatment bridge <span class="tx-box__tag">Outside the DSM</span></h2><p class="tx-box__note">The DSM-5-TR does not cover treatment. These pointers orient you and link to the Stahl section of PsychStudy; they are not prescribing guidance. Check current guidelines and labeling.' + (d.tx.asOf ? ' Current as of ' + esc(d.tx.asOf) + '.' : '') + '</p>' +
          (d.tx.first ? '<p><b>First line:</b> ' + fmt(d.tx.first) + '</p>' : '') + (d.tx.points && d.tx.points.length ? list(d.tx.points) : '') +
          (d.tx.stahl && d.tx.stahl.length ? '<p class="tx-box__links"><span>In Stahl:</span> ' + d.tx.stahl.map(function (x) { return '<a class="ref-chip ref-chip--ext" href="' + STAHL + esc(stahlPath(x[1])) + '" target="_blank" rel="noopener">' + esc(x[0]) + ' ↗</a>'; }).join(' ') + '</p>' : '') +
          (d.tx.sources && d.tx.sources.length ? '<p class="tx-box__src"><span>Sources:</span> ' + d.tx.sources.map(function (x) { return '<a href="' + esc(x[1]) + '" target="_blank" rel="noopener">' + esc(x[0]) + '</a>'; }).join(' · ') + '</p>' : '') + '</section>' : '') +
        updatesHTML(d.updates) +
      '</div><aside class="lib-side"><h2>In the chapter</h2><div class="ref-chips">' + chRef({ ch: d.ch, pages: d.pages, sec: d.sec }) + '</div>' +
        (m && !ch ? '<p class="muted">This chapter is coming soon.</p>' : '') +
        relatedDxHTML(d) +
        ((SP.helpers || []).some(function (h) { return h.chapter === d.ch; }) ? '<h2>Diagnostic helper</h2><ul class="side-links">' + (SP.helpers || []).filter(function (h) { return h.chapter === d.ch; }).map(function (h) { return '<li><a href="#/helpers/' + h.id + '">' + esc(h.title) + '</a></li>'; }).join('') + '</ul>' : '') +
      '</aside></div></div>';
    setView('dx:' + id, html);
    bindBookmarks(main);
    linkTerms(main.querySelector('.lib-main'));
    document.title = d.name + ' — ' + APP;
  }
  function relatedDxHTML(d) {
    var same = dxList().filter(function (x) { return x.id !== d.id && x.ch === d.ch; });
    if (!same.length) return '';
    return '<h2>Same chapter</h2><ul class="side-links">' + same.map(function (x) { return '<li><a href="' + dxHref(x) + '">' + esc(x.name) + '</a></li>'; }).join('') + '</ul>';
  }

  /* ---------- compare disorders ---------- */
  var CMP_ROWS = [
    ['Code', function (d) { return fmt(d.code || '—'); }],
    ['Core feature', function (d) { return fmt(d.essence || '—'); }],
    ['Symptoms required', function (d) { return fmt(d.cmp && d.cmp.symptoms || '—'); }],
    ['Time criterion', function (d) { return fmt(d.duration || '—'); }],
    ['Functional decline', function (d) { return fmt(d.functioning || '—'); }],
    ['Mood episodes', function (d) { return fmt(d.mood || '—'); }],
    ['Key exclusions', function (d) { return fmt(d.cmp && d.cmp.exclusions || '—'); }],
    ['Specifiers', function (d) { return d.specifiers && d.specifiers.length ? '<ul>' + d.specifiers.map(function (s) { return '<li>' + fmt(s) + '</li>'; }).join('') + '</ul>' : '<span class="muted">—</span>'; }],
    ['Prevalence', function (d) { return fmt(d.cmp && d.cmp.prevalence || '—'); }],
    ['Course and outcome', function (d) { return fmt(d.cmp && d.cmp.course || '—'); }]
  ];
  function renderCompare(arg) {
    var all = dxList();
    var ids = (arg || '').split(',').filter(function (x) { return dxBy(x); }).slice(0, 3);
    if (!all.length) {
      setView('compare', '<div class="wrap page">' + libHead(null, null, 'Compare disorders', 'Put two or three diagnoses side by side.') + emptyLib('disorders to compare', 'Disorder entries are added with each chapter.') + '</div>');
      document.title = 'Compare disorders — ' + APP; return;
    }
    function slotOptions(i) {
      var cur = ids[i];
      var out = '<option value="">— choose —</option>';
      plannedChapters().forEach(function (m) {
        var ds = all.filter(function (d) { return d.ch === m.id; });
        if (!ds.length) return;
        out += '<optgroup label="Ch ' + m.number + ': ' + esc(m.short) + '">' + ds.map(function (d) { return '<option value="' + d.id + '"' + (cur === d.id ? ' selected' : '') + '>' + esc(d.name) + '</option>'; }).join('') + '</optgroup>';
      });
      return out;
    }
    function sel(i) { return '<label class="select"><span>Disorder ' + (i + 1) + '</span><select data-slot="' + i + '">' + slotOptions(i) + '</select></label>'; }
    var chosen = ids.map(dxBy);
    var table = '';
    if (chosen.length) {
      table = '<div class="table-wrap cmp-table"><table><thead><tr><th scope="col"><span class="sr-only">Feature</span></th>' + chosen.map(function (d) { return '<th scope="col"><a href="' + dxHref(d) + '">' + esc(d.name) + '</a></th>'; }).join('') + '</tr></thead><tbody>' +
        CMP_ROWS.map(function (r) { return '<tr><th scope="row">' + r[0] + '</th>' + chosen.map(function (d) { return '<td>' + r[1](d) + '</td>'; }).join('') + '</tr>'; }).join('') +
        '</tbody></table></div>';
    }
    var presets = (SP.comparePresets || []).map(function (p) { return '<a class="filter" href="#/compare/' + p.ids.join(',') + '"' + (p.ids.join(',') === ids.join(',') ? ' aria-pressed="true"' : '') + '>' + esc(p.label) + '</a>'; }).join('');
    var html = '<div class="wrap page">' + libHead(null, null, 'Compare disorders', 'Choose up to three diagnoses. Rows line up so the differences in symptoms, time rules, mood and function stand out.') +
      (presets ? '<div class="cmp-filter"><p class="cmp-filter__label">Classic look-alikes</p><div class="fam-chips">' + presets + '</div></div>' : '') +
      '<div class="lib-tools cmp-pick">' + sel(0) + sel(1) + sel(2) + '</div>' +
      (table || '<div class="empty"><h2>Pick a disorder to start</h2><p>Try a classic look-alike above, for example schizophreniform disorder against schizophrenia.</p></div>') + '</div>';
    setView('compare:' + ids.join(','), html);
    document.title = 'Compare disorders — ' + APP;
    main.querySelectorAll('[data-slot]').forEach(function (s) {
      s.addEventListener('change', function () {
        var v = [0, 1, 2].map(function (i) { return main.querySelector('[data-slot="' + i + '"]').value; }).filter(Boolean);
        location.hash = '#/compare/' + v.join(',');
      });
    });
    linkTerms(main.querySelector('.cmp-table'));
  }

  /* ---------- time criteria ---------- */
  function renderTime() {
    var rows = dxList().filter(function (d) { return d.duration; });
    var html = '<div class="wrap page">' + libHead(null, null, 'Time criteria', 'Every duration rule in one place. Many look-alike diagnoses differ only in how long the symptoms have lasted, so this is one of the most tested tables in the manual.', '<a class="btn btn--solid" href="#/time-drill">Drill these in 60 seconds</a>') +
      (SP.timeLadders || []).map(function (b) { return blockHTML(b, ''); }).join('') +
      (rows.length ? '<div class="table-wrap"><table><thead><tr><th scope="col">Disorder</th><th scope="col">Code</th><th scope="col">Time criterion</th><th scope="col">Chapter</th></tr></thead><tbody>' +
        rows.map(function (d) { var m = planned(d.ch); return '<tr><th scope="row"><a href="' + dxHref(d) + '">' + esc(d.name) + '</a></th><td>' + esc(d.code || '—') + '</td><td>' + fmt(d.duration) + '</td><td>' + (m ? 'Ch ' + m.number : '') + '</td></tr>'; }).join('') +
        '</tbody></table></div>' : emptyLib('time criteria', 'Time rules are added with each chapter.')) + '</div>';
    setView('time', html);
    linkTerms(main.querySelector('.page'));
    document.title = 'Time criteria — ' + APP;
  }

  /* ---------- ICD-10-CM codes ---------- */
  function renderCodes() {
    var rows = [];
    dxList().forEach(function (d) {
      (d.codes || (d.code ? [[d.code, d.name]] : [])).forEach(function (c) { if (!/^[A-Z]\d/.test(c[0])) return; rows.push({ code: c[0], label: c[1], note: c[2] || '', d: d }); });
    });
    var html = '<div class="wrap page">' + libHead(null, null, 'ICD-10-CM codes', 'Every code listed so far, with the coding notes residents most often get wrong. Codes follow the DSM-5-TR (2022) listing; check the current ICD-10-CM update before billing.') +
      (rows.length ? '<div class="lib-tools"><label class="gloss__search"><span class="sr-only">Filter codes</span><input type="search" id="cq" placeholder="Filter by code or disorder" autocomplete="off"></label></div>' +
        '<div class="table-wrap"><table id="ctab"><thead><tr><th scope="col">Code</th><th scope="col">Diagnosis</th><th scope="col">Coding note</th></tr></thead><tbody>' +
        rows.map(function (r) { return '<tr data-t="' + esc((r.code + ' ' + r.label + ' ' + r.note).toLowerCase()) + '"><th scope="row">' + esc(r.code) + '</th><td><a href="' + dxHref(r.d) + '">' + fmt(r.label) + '</a></td><td>' + fmt(r.note) + '</td></tr>'; }).join('') +
        '</tbody></table></div>' : emptyLib('codes', 'Codes are added with each chapter.')) + '</div>';
    setView('codes', html);
    document.title = 'ICD-10-CM codes — ' + APP;
    var q = main.querySelector('#cq');
    if (q) q.addEventListener('input', function () {
      var v = q.value.trim().toLowerCase();
      main.querySelectorAll('#ctab tbody tr').forEach(function (tr) { tr.hidden = v && tr.getAttribute('data-t').indexOf(v) < 0; });
    });
  }

  /* ---------- post-publication updates ---------- */
  function collectUpdates() {
    var out = [];
    allChapters().forEach(function (ch) {
      if (!ch.guide) return;
      ch.guide.parts.forEach(function (pt) { pt.sections.forEach(function (s) { s.blocks.forEach(function (b, i) {
        if (b.type === 'update') out.push({ b: b, where: 'Chapter ' + ch.number + ': ' + s.title, href: '#/c/' + ch.id + '/guide/' + s.id + '--' + i });
      }); }); });
    });
    (SP.disorders || []).forEach(function (e) { (e.updates || []).forEach(function (u) { out.push({ b: u, where: 'Disorder: ' + e.name, href: '#/dx/' + e.id }); }); });
    return out;
  }
  function renderUpdates() {
    var ups = collectUpdates();
    var html = '<div class="wrap page">' + libHead(null, null, 'DSM-5-TR changes & updates', 'Two kinds of labeled boxes are collected here: what the 2022 text revision changed from DSM-5, and anything newer than the 2022 manual (for example ICD-10-CM code updates), which is kept out of the manual-based content.') +
      (ups.length ? '<ul class="upd-list">' + ups.map(function (u) {
        return '<li><a class="upd-list__where" href="' + u.href + '">' + esc(u.where) + '</a>' + blockHTML({ type: 'update', kind: u.b.kind, year: u.b.year, title: u.b.title, text: u.b.text, source: u.b.source }, '') + '</li>';
      }).join('') + '</ul>' : '<div class="empty"><h2>No notes yet</h2><p>Change and update boxes appear here as chapters are added.</p></div>') + '</div>';
    setView('updates', html);
    document.title = 'DSM-5-TR changes & updates — ' + APP;
  }

  /* ---------- all high-yield summaries as one PDF ---------- */
  function renderPrintAll() {
    var chs = allChapters().filter(function (c) { return (c.highYield || []).length; });
    var prefs = store.get('printAllPrefs', { paper: 'a4' });
    if (!PAPER[prefs.paper]) prefs.paper = 'a4';
    var html = '<div class="wrap page print-all">' +
      '<header class="page__head"><h1>All high-yield summaries (PDF)</h1><p>Every chapter’s high-yield list in one two-column PDF, each chapter starting on a new page, with page numbers. For a one-page sheet or a fill-in worksheet of a single chapter, use the high-yield PDF on each chapter’s high-yield page.</p>' +
      '<div class="handout-tools" style="margin-top:14px"><div class="handout-tools__row"><span class="handout-tools__label">Paper</span><div class="seg" role="radiogroup">' +
        [['a4', 'A4'], ['letter', 'Letter']].map(function (o) { return '<label><input type="radio" name="pa-paper" value="' + o[0] + '"' + (prefs.paper === o[0] ? ' checked' : '') + '><span>' + o[1] + '</span></label>'; }).join('') + '</div></div>' +
      '<div class="handout-tools__go"><button class="btn btn--solid" type="button" id="pa-print">Create PDF of all ' + chs.length + ' chapters</button><p class="handout-fit" id="pa-msg" aria-live="polite"></p></div></div>' +
      '<div class="empty__actions" style="justify-content:flex-start;margin-top:14px">' + chs.map(function (c) { return '<a class="btn btn--small" href="#/c/' + c.id + '/handout">Ch ' + c.number + ' PDF</a>'; }).join('') + '</div></header></div>';
    setView('print-all', html);
    var btn = main.querySelector('#pa-print'), msg = main.querySelector('#pa-msg');
    main.querySelectorAll('input[name=pa-paper]').forEach(function (i) { i.addEventListener('change', function () { prefs.paper = i.value; store.set('printAllPrefs', prefs); }); });
    btn.addEventListener('click', function () {
      var label = btn.textContent; btn.disabled = true; btn.textContent = 'Creating…'; msg.className = 'handout-fit'; msg.textContent = '';
      loadPdf().then(function (P) {
        var spec = {
          paper: prefs.paper, footer: ATTRIBUTION, title: 'DSM-5-TR high-yield summaries, all chapters', fontSize: 8.6,
          chapters: chs.map(function (ch) {
            return { kicker: 'High-yield summary', title: 'Chapter ' + ch.number + ': ' + ch.title, source: [BOOK + (ch.pages ? ', pp. ' + ch.pages : '')], running: 'Chapter ' + ch.number + ': ' + ch.title + ' (high yield)',
              topics: ch.highYield.map(function (t) { return { topic: t.topic, items: t.items.map(richText) }; }) };
          })
        };
        return P.generate(spec).then(function (r) { P.save(r.blob, 'DSM5TR-high-yield-all-chapters.pdf'); msg.textContent = 'PDF created (' + r.pages + ' pages). Check your downloads or share sheet.'; });
      }).catch(function (e) { msg.className = 'handout-fit is-warn'; msg.textContent = pdfErrorMsg(e); })
        .then(function () { btn.textContent = label; btn.disabled = false; });
    });
    document.title = 'All high-yield PDF — ' + APP;
  }

  /* ---------- what's new ---------- */
  var NEWS_TYPES = { chapter: 'New chapter', feature: 'New feature', correction: 'Correction', update: 'Update', content: 'Content' };
  function verNum(v) {   // '12.0.0' -> 12000000; an old integer id n (earlier versions) -> n.0.0
    if (typeof v === 'number' && isFinite(v)) return v * 1e6;
    var m = /^(\d+)\.(\d+)\.(\d+)$/.exec(String(v == null ? '' : v));
    return m ? (+m[1]) * 1e6 + (+m[2]) * 1e3 + (+m[3]) : -1;
  }
  function verStr(v) { return typeof v === 'number' ? v + '.0.0' : String(v); }
  function newsList() { return CHANGELOG.slice().sort(function (a, b) { return verNum(b.version) - verNum(a.version); }); }
  function latestNewsVersion() { var l = newsList(); return l.length ? String(l[0].version) : ''; }
  /* seenNews: the newest version the resident has seen. Earlier versions stored the integer id of the newest entry;
     ids became versions 1:1 (id n = n.0.0), so an old integer means "seen up to n.0.0". */
  function seenNewsVersion() {
    var s = store.get('seenNews', null);
    if (typeof s === 'number' && isFinite(s)) { s = verStr(Math.floor(s)); store.set('seenNews', s); }
    if (typeof s === 'string' && verNum(s) >= 0) return s;
    // First visit with no record: returning residents (who already have progress) see everything after the
    // original release as new; brand-new visitors start fully up to date.
    var returning = store.get('last', null) || Object.keys(SRS).length;
    s = returning ? '1.0.0' : latestNewsVersion();
    store.set('seenNews', s);
    return s;
  }
  function unseenNews() { var seen = verNum(seenNewsVersion()); return newsList().filter(function (e) { return verNum(e.version) > seen; }); }
  function updatedChapters() {
    var out = {};
    unseenNews().forEach(function (e) { e.items.forEach(function (it) { if (it.ch) out[it.ch] = true; }); });
    return out;
  }
  function fmtNewsDate(d) {
    try { var p = d.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString(locale(), { month: 'long', day: 'numeric', year: 'numeric' }); } catch (e) { return d; }
  }
  function renderNews() {
    var seen = verNum(seenNewsVersion());
    var list = newsList();
    var html = '<div class="wrap page news">' +
      '<header class="page__head"><h1>What’s new</h1><p>New chapters, features and corrections, newest first. Entries marked <span class="news__new">New</span> were added since your last visit; corrections link straight to the changed content so you know what to revisit.</p></header>' +
      list.map(function (e) {
        var isNew = verNum(e.version) > seen;
        return '<article class="news__entry' + (isNew ? ' is-new' : '') + '"><div class="news__date"><time datetime="' + esc(e.date) + '">' + fmtNewsDate(e.date) + '</time><span class="news__ver">' + esc(tf('news.version', { v: e.version })) + '</span>' + (isNew ? '<span class="news__new">' + esc(t('news.new')) + '</span>' : '') + '</div>' +
          '<div class="news__body"><h2>' + esc(e.title) + '</h2>' + (e.summary ? '<p>' + fmt(e.summary) + '</p>' : '') +
          '<ul>' + (e.items || []).map(function (it) {
            var ch = it.ch && chapter(it.ch);
            return '<li><span class="news__type news__type--' + esc(it.type) + '">' + esc(NEWS_TYPES[it.type] || 'Update') + '</span>' +
              '<span class="news__text">' + fmt(it.text) + (ch && plain(it.text).indexOf('Chapter ' + ch.number) < 0 ? ' <span class="muted">(Chapter ' + ch.number + ')</span>' : '') + (it.href ? ' <a href="' + esc(it.href) + '">' + esc(it.link || 'Open') + '</a>' : '') + '</span></li>';
          }).join('') + '</ul></div></article>';
      }).join('') +
      (list.some(function (e) { return e.items.some(function (it) { return it.type === 'correction'; }); }) ? '' : '<p class="news__note">No corrections have been needed so far. If one is made, it will be listed here with a link to the corrected content.</p>') +
      '</div>';
    setView('news', html);
    document.title = 'What’s new — ' + APP;
    store.set('seenNews', latestNewsVersion());
    updateNavBadges();
  }

  /* ---------- search ---------- */
  var INDEX = null;
  var KIND = {
    guide: { label: 'Cases & updates', css: 'guide' },
    hy: { label: 'High yield', css: 'hy' },
    criteria: { label: 'Criteria card', css: 'mech' },
    differential: { label: 'Differential card', css: 'drug' },
    clinical: { label: 'Specifier/course card', css: 'clin' },
    cases: { label: 'Board question', css: 'case' },
    vignettes: { label: 'Board vignette', css: 'guide' },
    trap: { label: 'Exam trap', css: 'hy' },
    mnemonics: { label: 'Mnemonic', css: 'gloss' },
    complaint: { label: 'Complaint', css: 'guide' },
    glossary: { label: 'Glossary', css: 'gloss' },
    dx: { label: 'Disorder', css: 'mech' },
    helper: { label: 'Diagnostic helper', css: 'case' }
  };
  function buildIndex() {
    INDEX = [];
    allChapters().forEach(function (ch) {
      if (ch.guide) ch.guide.parts.forEach(function (pt) {
        pt.sections.forEach(function (s) {
          s.blocks.forEach(function (b, i) {
            var t = blockText(b);
            if (t.trim()) INDEX.push({ ch: ch, kind: 'guide', title: s.title, text: t, href: '#/c/' + ch.id + '/guide/' + s.id + '--' + i });
          });
        });
      });
      (ch.highYield || []).forEach(function (tp) {
        tp.items.forEach(function (it, i) {
          INDEX.push({ ch: ch, kind: 'hy', title: tp.topic, text: plain(it), href: '#/c/' + ch.id + '/high-yield/' + tp.id + '--' + i });
        });
      });
      DECKS.forEach(function (d) {
        (ch[d.key] || []).forEach(function (c) {
          var text = plain(c.stem || '') + ' ' + plain(c.q) + ' ' + (c.choices ? c.choices.map(plain).join(' ') + ' ' : '') + plain(c.a || '') + ' ' + plain(c.why || '');
          INDEX.push({ ch: ch, kind: d.key, title: c.tag || d.short, text: text, front: plain(c.stem || c.q), href: '#/c/' + ch.id + '/cards/' + d.key + '/' + c.id });
        });
      });
      (ch.traps || []).forEach(function (t) { INDEX.push({ ch: ch, kind: 'trap', title: t.tag || 'Exam trap', text: plain(t.trap + ' ' + t.truth), front: plain(t.trap), href: '#/c/' + ch.id + '/practice/traps' }); });
    });
    if (!GL) buildGloss();
    GL.list.forEach(function (g) { INDEX.push({ ch: null, kind: 'glossary', title: g.t, text: g.d, src: g.src, href: '#/glossary/' + g.slug }); });
    (SP.disorders || []).forEach(function (d) { INDEX.push({ ch: null, kind: 'dx', title: d.name + (d.code ? ' (' + d.code + ')' : ''), text: plain([d.code, d.essence, d.duration, (d.aka || []).join(' '), (d.criteria || []).map(function (c) { return typeof c === 'string' ? c : c[1]; }).join(' '), (d.specifiers || []).join(' ')].join(' ')), href: '#/dx/' + d.id }); });
    (SP.complaints || []).forEach(function (c) { INDEX.push({ ch: null, kind: 'complaint', title: c.title, text: plain(c.intro + ' ' + c.items.map(function (it) { return (it.name || '') + ' ' + it.when; }).join(' ')), href: '#/complaints/' + c.id }); });
    (SP.helpers || []).forEach(function (h) { INDEX.push({ ch: null, kind: 'helper', title: h.title, text: plain(h.summary), href: '#/helpers/' + h.id }); });
    INDEX.forEach(function (e) { e.lc = e.text.toLowerCase(); e.lt = e.title.toLowerCase(); });
  }
  function terms(q) { return q.toLowerCase().replace(/[^\p{L}\p{N}\-\s.]/gu, ' ').split(/\s+/).filter(function (t) { return t.length > 0; }); }
  function runSearch(q) {
    if (!INDEX) buildIndex();
    var ts = terms(q);
    if (!ts.length) return [];
    var phrase = q.toLowerCase().trim();
    var out = [];
    INDEX.forEach(function (e) {
      var score = 0;
      for (var i = 0; i < ts.length; i++) {
        var t = ts[i], inT = e.lt.indexOf(t) > -1, at = e.lc.indexOf(t);
        if (!inT && at < 0) return;
        if (inT) score += 4;
        if (at > -1) score += 1 + (at < 120 ? 1 : 0);
      }
      if (ts.length > 1 && e.lc.indexOf(phrase) > -1) score += 6;
      if (e.kind === 'hy') score += 0.5;
      if (e.kind === 'glossary' && e.lt === phrase) score += 10;
      if ((e.kind === 'dx' || e.kind === 'helper') && e.lt.indexOf(phrase) === 0) score += 12;
      if (e.kind === 'dx' && e.lt.indexOf(phrase) > -1) score += 4;
      out.push({ e: e, score: score });
    });
    out.sort(function (a, b) { return b.score - a.score; });
    return out.map(function (r) { return r.e; });
  }
  function snippet(text, ts, len) {
    len = len || 200;
    var lc = text.toLowerCase(), i = -1;
    ts.forEach(function (t) { var j = lc.indexOf(t); if (j > -1 && (i < 0 || j < i)) i = j; });
    var start = Math.max(0, (i < 0 ? 0 : i) - 70);
    if (start > 0) { var sp = text.indexOf(' ', start); if (sp > -1 && sp - start < 20) start = sp + 1; }
    var s = text.slice(start, start + len);
    return (start > 0 ? '\u2026' : '') + highlight(s, ts) + (start + len < text.length ? '\u2026' : '');
  }
  function highlight(s, ts) {
    var good = ts.filter(function (t) { return t.length > 1; });
    if (!good.length) return esc(s);
    var re = new RegExp('(' + good.map(escRe).join('|') + ')', 'gi');
    var outp = '', last = 0, m;
    while ((m = re.exec(s))) { outp += esc(s.slice(last, m.index)) + '<mark>' + esc(m[0]) + '</mark>'; last = m.index + m[0].length; if (m[0].length === 0) re.lastIndex++; }
    return outp + esc(s.slice(last));
  }
  function kindGroup(k) { return k === 'guide' ? 'guide' : k === 'hy' ? 'hy' : k === 'glossary' ? 'glossary' : (k === 'dx' || k === 'helper') ? 'library' : 'cards'; }
  function whereLabel(e, short) { return e.ch ? (short ? 'Ch ' : 'Chapter ') + e.ch.number : (e.src ? 'From ' + e.src : (e.kind === 'glossary' ? 'Glossary' : 'Library')); }

  function renderSearch(q) {
    var res = runSearch(q);
    var ts = terms(q);
    var filter = 'all';
    var counts = { all: res.length, guide: 0, hy: 0, cards: 0, glossary: 0, library: 0 };
    res.forEach(function (e) { counts[kindGroup(e.kind)]++; });
    var html = '<div class="wrap search-page"><h1>' + (q ? 'Results for \u201c' + esc(q) + '\u201d' : 'Search') + '</h1>' +
      '<p class="search-page__sub">' + (q ? res.length + ' matches across every chapter in the app' : 'Type in the search box above to search every high-yield list, case, card, question, library entry and glossary term.') + '</p>' +
      (q && res.length ? '<div class="filters" role="group" aria-label="Filter results">' +
        [['all', 'All'], ['guide', 'Cases & updates'], ['hy', 'High yield'], ['cards', 'Cards and questions'], ['library', 'Library'], ['glossary', 'Glossary']].filter(function (f) { return f[0] === 'all' || counts[f[0]]; }).map(function (f) {
          return '<button class="filter" type="button" data-f="' + f[0] + '" aria-pressed="' + (f[0] === 'all') + '">' + f[1] + ' (' + counts[f[0]] + ')</button>';
        }).join('') + '</div>' : '') +
      '<ol class="results" id="results"></ol>' +
      (q && !res.length ? '<div class="empty"><h2>No matches</h2><p>Try a shorter word or a drug name, for example \u201cCREB\u201d, \u201cvolume neurotransmission\u201d or \u201cepigenetics\u201d.</p></div>' : '') +
      '</div>';
    setView('search:' + q, html);
    document.title = (q ? q + ' — ' : '') + 'Search — ' + APP;
    var list = main.querySelector('#results');
    function draw() {
      var shown = res.filter(function (e) { return filter === 'all' || kindGroup(e.kind) === filter; }).slice(0, 250);
      list.innerHTML = shown.map(function (e) {
        var k = KIND[e.kind];
        var title = e.kind === 'guide' || e.kind === 'hy' ? e.title : e.title;
        var text = e.front && !ts.some(function (t) { return e.front.toLowerCase().indexOf(t) > -1; }) ? e.text : (e.front || e.text);
        return '<li class="result"><a href="' + e.href + '"><div class="result__meta"><span class="kind c-' + k.css + '">' + k.label + '</span><span>' + whereLabel(e) + '</span></div>' +
          '<p class="result__title">' + esc(title) + '</p><p class="result__text">' + snippet(text, ts, 240) + '</p></a></li>';
      }).join('');
    }
    draw();
    main.querySelectorAll('.filter').forEach(function (b) {
      b.addEventListener('click', function () {
        filter = b.getAttribute('data-f');
        main.querySelectorAll('.filter').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        draw();
      });
    });
  }

  /* ---------- header search suggestions ---------- */
  var sugIndex = -1, sugTimer = null;
  function closeSuggest() { suggestBox.hidden = true; qInput.setAttribute('aria-expanded', 'false'); sugIndex = -1; }
  function openSuggest(q) {
    if (!q.trim()) { closeSuggest(); return; }
    var res = runSearch(q), ts = terms(q);
    var top = res.slice(0, 7);
    var html = top.map(function (e, i) {
      var k = KIND[e.kind];
      return '<a class="suggest__item" role="option" id="sug-' + i + '" href="' + e.href + '" aria-selected="false">' +
        '<span class="suggest__meta"><span class="kind c-' + k.css + '">' + k.label + '</span><span>' + whereLabel(e, true) + '</span><span>' + esc(e.title) + '</span></span>' +
        '<span class="suggest__text">' + snippet(e.front || e.text, ts, 140) + '</span></a>';
    }).join('');
    if (res.length) html += '<a class="suggest__item suggest__all" role="option" id="sug-' + top.length + '" href="#/search/' + encodeURIComponent(q) + '" aria-selected="false">See all ' + res.length + ' results</a>';
    else html = '<div class="suggest__empty">No matches for \u201c' + esc(q) + '\u201d</div>';
    suggestBox.innerHTML = html;
    suggestBox.hidden = false;
    qInput.setAttribute('aria-expanded', 'true');
    sugIndex = -1;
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
      if (target) { if (location.hash === target) route(); else location.hash = target; qInput.blur(); }
    }
  });
  suggestBox.addEventListener('mousedown', function (e) { e.preventDefault(); });
  /* Phones: the search field lives behind the top bar's search icon and opens full screen */
  function isPhone() { return window.matchMedia('(max-width: 720px)').matches; }
  function openSearch() { document.body.classList.add('search-open'); qInput.focus(); if (qInput.value.trim()) openSuggest(qInput.value); }
  function closeSearch() { document.body.classList.remove('search-open'); closeSuggest(); }
  window.openSearch = function () { if (isPhone()) openSearch(); else { window.scrollTo(0, 0); qInput.focus(); qInput.select(); } };
  var searchBtn = document.getElementById('search-btn'), searchCancel = document.getElementById('search-cancel');
  if (searchBtn) searchBtn.addEventListener('click', function () { openSearch(); });
  if (searchCancel) searchCancel.addEventListener('click', function () { qInput.value = ''; closeSearch(); if (searchBtn) searchBtn.focus(); });
  qInput.addEventListener('keydown', function (e) { if (e.key === 'Escape' && document.body.classList.contains('search-open')) closeSearch(); });
  window.addEventListener('hashchange', function () { if (document.body.classList.contains('search-open')) closeSearch(); });
  suggestBox.addEventListener('click', function (e) {
    var a = e.target.closest('a'); if (!a) return;
    e.preventDefault(); closeSuggest(); qInput.blur();
    var h = a.getAttribute('href'); if (location.hash === h) route(); else location.hash = h;
  });
  qInput.addEventListener('blur', function () { setTimeout(closeSuggest, 120); });
  document.addEventListener('keydown', function (e) {
    if (e.key === '/' && !(e.target.matches && e.target.matches('input, textarea, select'))) { e.preventDefault(); window.openSearch(); qInput.select(); }
  });

  /* ---------- theme: match device / light / dark (no data-theme attribute = match device) ----------
     Earlier versions stored "light" or "dark" under the same key; it is read as the starting value. Nothing
     saved now means match device (earlier versions defaulted to dark). */
  var THEME_COLOR = { light: '#6E1C29', dark: '#200E11' };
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
    if (meta) meta.setAttribute('content', dark ? THEME_COLOR.dark : THEME_COLOR.light);
    var btn = document.getElementById('theme-btn');
    if (btn) {
      var label = tf('theme.label', { name: t('theme.' + mode) });
      btn.innerHTML = THEME_ICONS[mode];
      btn.setAttribute('aria-label', label);
      btn.setAttribute('title', label);
    }
    var radios = document.querySelectorAll('input[name="theme"],input[name="panelTheme"]');   // the Theme segment on the About page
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

  /* ---------- text size ---------- */
  var TEXT_SIZES = [['90', 'textsize.smaller'], ['100', 'textsize.default'], ['112.5', 'textsize.larger'], ['125', 'textsize.largest']];   // [value, strings key]
  function syncSizeRadios(v) {   // the text-size segment on the About page
    var radios = document.querySelectorAll('input[name="aboutTextSize"]');
    for (var i = 0; i < radios.length; i++) radios[i].checked = radios[i].value === v;
  }
  function applyTextSize(v) {
    var ok = TEXT_SIZES.some(function (t) { return t[0] === v; });
    document.documentElement.style.fontSize = ok && v !== '100' ? v + '%' : '';
    setTopVar();
  }
  (function () {
    var btn = document.getElementById('textSizeBtn');
    if (!btn) return;
    var panel = document.createElement('div');
    panel.className = 'text-size-panel'; panel.id = 'textSizePanel'; panel.hidden = true;
    panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', t('textsize.button'));
    document.body.appendChild(panel);
    function build() {
      var cur = String(store.get('textSize', '100'));
      panel.setAttribute('aria-label', t('textsize.button'));
      var th = document.documentElement.getAttribute('data-theme') || 'auto';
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
    panel.addEventListener('change', function (e) { if (e.target.name === 'panelTheme') setTheme(e.target.value); });
    window.openDisplayPanel = function () { setTimeout(open, 0); };
    panel.addEventListener('change', function (e) {
      if (e.target.name === 'skin' && window.Skins) Skins.set(e.target.value);
      if (e.target.name === 'textSize') { store.set('textSize', e.target.value); applyTextSize(e.target.value); syncSizeRadios(e.target.value); }
    });
    document.addEventListener('click', function (e) { if (!panel.hidden && !panel.contains(e.target) && e.target !== btn && !btn.contains(e.target)) close(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) { close(); btn.focus(); } });
    window.addEventListener('hashchange', close);
  })();

  /* ---------- backup progress (footer) ----------
     Everything the app remembers lives in localStorage under PREFIX. Export writes those entries,
     unchanged, to a JSON file; import validates a file, keeps a copy of the current progress so the
     import can be undone, replaces the entries and reloads so every view picks up the new state. */
  var BK_APP = 'dsm-study-companion', BK_UNDO = 'dsm:undo-import';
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
  function bkCount(raw) {
    try { var v = JSON.parse(raw); return Array.isArray(v) ? v.length : (v && typeof v === 'object') ? Object.keys(v).length : 0; } catch (e) { return 0; }
  }
  function bkSummary(data) {
    var parts = [], n;
    if ((n = bkCount(data.srs))) parts.push(n + ' card' + (n === 1 ? '' : 's') + ' reviewed');
    if ((n = bkCount(data.bookmarks))) parts.push(n + ' bookmark' + (n === 1 ? '' : 's'));
    if ((n = bkCount(data.mistakes))) parts.push(n + ' saved mistake' + (n === 1 ? '' : 's'));
    if ((n = bkCount(data.examHistory))) parts.push(n + ' exam' + (n === 1 ? '' : 's') + ' taken');
    if ((n = bkCount(data.notes))) parts.push(n + ' note' + (n === 1 ? '' : 's'));
    if ((n = bkCount(data.highlights))) parts.push(n + ' highlighted section' + (n === 1 ? '' : 's'));
    return parts.length ? parts.join(' · ') : 'no study progress yet';
  }
  function bkDate(iso) {
    var d = new Date(iso);
    return isNaN(d) ? '' : d.toLocaleDateString(locale(), { year: 'numeric', month: 'short', day: 'numeric' }) + ', ' + d.toLocaleTimeString(locale(), { hour: 'numeric', minute: '2-digit' });
  }
  function bkStatus(msg, isErr) {
    var el = document.getElementById('bk-status'); if (!el) return;
    el.textContent = msg || ''; el.classList.toggle('is-error', !!isErr);
  }
  function bkPaint() {
    var meta = document.getElementById('bk-meta'), undo = document.getElementById('bk-undo');
    if (!meta) return;
    var last = store.get('lastBackup', null);
    meta.textContent = tf('backup.onDevice', { summary: bkSummary(bkCollect()) }) + ' ' + (last ? tf('backup.lastExported', { date: bkDate(last) }) : t('backup.notExported'));
    var hasUndo = false; try { hasUndo = !!localStorage.getItem(BK_UNDO); } catch (e) {}
    if (undo) undo.hidden = !hasUndo;
  }
  function bkReplace(data) {
    var keys = [];
    for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf(PREFIX) === 0) keys.push(k); }
    keys.forEach(function (k) { localStorage.removeItem(k); });
    Object.keys(data).forEach(function (k) { localStorage.setItem(PREFIX + k, data[k]); });
  }
  function bkExport() {
    var now = new Date();
    store.set('lastBackup', now.toISOString());
    var data = bkCollect();
    var payload = { app: BK_APP, format: 1, exported: now.toISOString(), attribution: ATTRIBUTION, summary: bkSummary(data), data: data };
    var name = 'dsm5tr-progress-' + now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0') + '.json';
    var json = JSON.stringify(payload, null, 1);
    var standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone;
    var file = null;
    try { file = new File([json], name, { type: 'application/json' }); } catch (e) {}
    if (standalone && file && navigator.canShare && navigator.canShare({ files: [file] })) {
      // Installed apps on phones cannot always download files; the share sheet can save to Files or send it on.
      navigator.share({ files: [file], title: tf('backup.shareTitle', { app: APP }) }).then(function () {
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
    reader.onerror = function () { bkStatus(t('backup.unreadable'), true); };
    reader.onload = function () {
      var p;
      try { p = JSON.parse(reader.result); } catch (e) { bkStatus(tf('backup.notBackup', { app: APP }), true); return; }
      var ok = p && p.app === BK_APP && p.data && typeof p.data === 'object' &&
        Object.keys(p.data).every(function (k) { return typeof p.data[k] === 'string' && k.length < 80; });
      if (ok) Object.keys(p.data).forEach(function (k) { try { JSON.parse(p.data[k]); } catch (e) { ok = false; } });
      if (!ok) { bkStatus(tf('backup.notBackup', { app: APP }), true); return; }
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
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href="#backup"]');
    if (!a) return;
    e.preventDefault();
    var el = document.getElementById('backup');
    if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); var b = document.getElementById('bk-export'); if (b) b.focus({ preventScroll: true }); }
  });
  (function initBackup() {
    var ex = document.getElementById('bk-export'), fi = document.getElementById('bk-file'), un = document.getElementById('bk-undo');
    if (!ex || !fi) return;
    ex.addEventListener('click', bkExport);
    fi.addEventListener('change', function () { bkImport(fi.files && fi.files[0]); fi.value = ''; });
    if (un) un.addEventListener('click', bkUndo);
    bkPaint();
    window.addEventListener('hashchange', bkPaint);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) bkPaint(); });
  })();


  /* ---------- internal API for js/study.js (study tools added in Stage 1) ---------- */
  SP._app = {
    store: store, esc: esc, fmt: fmt, plain: plain, plural: plural, pct: pct, shuffle: shuffle, slug: slug, today: today,
    chapter: chapter, allChapters: allChapters, planned: planned, DECKS: DECKS, MODES: MODES, LETTERS: LETTERS,
    cards: function () { return CARDS; }, cardList: function () { return CARD_LIST; }, srs: function () { return SRS; },
    log: function () { return LOG; }, mistakes: function () { return MISTAKES; }, mistakeKeys: mistakeKeys,
    loadPdf: loadPdf, richText: richText, pdfErrorMsg: pdfErrorMsg,
    isDue: isDue, srsKeysDue: function (keys) { return keys.filter(isDue); }, cardStatus: cardStatus, deckKeys: deckKeys, newCardsFor: newCardsFor, reviewPrefs: reviewPrefs, dueSummary: dueSummary,
    Player: Player, setView: setView, route: route, view: view, main: main, APP: APP, BOOK: BOOK, ATTRIBUTION: ATTRIBUTION,
    linkTerms: linkTerms, blockText: blockText, chapterHead: chapterHead, libHead: libHead, dxList: dxList, chRef: chRef,
    confOn: confOn, logAnswer: logAnswer, STAHL: STAHL, blockHTML: blockHTML, bookmarkBtn: bookmarkBtn, bindBookmarks: bindBookmarks, dxBy: dxBy, focusTarget: focusTarget, kbdHelp: kbdHelp, headerH: headerH, reduceMotion: reduceMotion, updateNavBadges: updateNavBadges, fmtDate: fmtDate
  };

  /* ---------- boot ---------- */
  function setTopVar() { document.documentElement.style.setProperty('--top', headerH() + 'px'); }
  window.addEventListener('resize', setTopVar);
  setTopVar();
  /* ---------- back and forward buttons ----------
     Each history entry the app visits is stamped with its position (history.state.spIdx), so the
     buttons know whether there is an in-app page behind or ahead of the current one. */
  var HIST_KEY = 'dsm:v1:hist';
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

  /* Alt+Left / Alt+Right (ignored while typing in a field, and with other modifiers) */
  document.addEventListener('keydown', function (e) {
    var tag = (e.target.tagName || '').toLowerCase();
    var typing = tag === 'input' || tag === 'textarea' || tag === 'select' || e.target.isContentEditable;
    if (e.altKey && !typing && !e.ctrlKey && !e.metaKey && !e.shiftKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      e.preventDefault();
      if (e.key === 'ArrowLeft') history.back(); else history.forward();
    }
  });

  /* Scroll restoration: only on back/forward (popstate with a stamped entry), otherwise each page opens at the top.
     route() reads the remembered position; setView() applies it after rendering. */
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  window.addEventListener('scroll', function () {
    if (scrollPending) return;
    scrollPending = true;
    setTimeout(function () { scrollPending = false; scrollMemo[scrollKey] = window.scrollY; }, 120);
  }, { passive: true });
  window.addEventListener('popstate', function (e) { fromHistory = !!(e.state && typeof e.state.spIdx === 'number'); });

  window.addEventListener('hashchange', function () { syncHist(); route(); });

  /* ---------- About: version, settings (language, theme, text size), tips ---------- */
  function segGroup(name, label, opts, cur) {   // opts: [[value, label], ...]; radios inside the shared .seg control
    return '<fieldset class="setting"><legend>' + esc(label) + '</legend><div class="seg">' + opts.map(function (o) {
      return '<label><input type="radio" name="' + esc(name) + '" value="' + esc(o[0]) + '"' + (cur === o[0] ? ' checked' : '') + '><span>' + esc(o[1]) + '</span></label>';
    }).join('') + '</div></fieldset>';
  }
  function renderAbout() {
    var sizes = TEXT_SIZES.map(function (z) { return [z[0], t(z[1])]; });
    var html = '<div class="wrap page about-page"><header class="page__head"><h1>' + esc(t('nav.about')) + '</h1><p>' + esc(META.tagline || '') + '</p></header>' +
      '<div class="prose"><p><strong>' + esc(APP) + '</strong> · ' + esc(t('about.version')) + ' ' + esc(META.version || '') + '</p>' +
        '<p>The DSM-5-TR section of PsychStudy: high-yield summaries, criteria flashcards, board-style vignettes, diagnostic helpers and a disorder library for psychiatry residents, built chapter by chapter from the Diagnostic and Statistical Manual of Mental Disorders, Fifth Edition, Text Revision (DSM-5-TR, 2022). An independent study aid, not affiliated with or endorsed by the American Psychiatric Association; criteria are summarized in the app’s own words, so always confirm exact wording, specifiers and codes against the manual. Progress is saved only in this browser; use the backup panel in the footer to keep a copy.</p>' +
        '<p>' + esc(ATTRIBUTION) + '</p></div>' +
      '<h2>' + esc(t('about.settings')) + '</h2><div class="card">' +
        segGroup('lang', t('about.language'), [['en', t('about.langEn')], ['tl', t('about.langTl')]], lang) +
        segGroup('theme', t('theme.title'), [['auto', t('theme.auto')], ['light', t('theme.light')], ['dark', t('theme.dark')]], getTheme()) +
        segGroup('aboutTextSize', t('textsize.title'), sizes, String(store.get('textSize', '100'))) +
        (window.Skins ? Skins.pickerHTML(t('skin.title')) : '') +
      '</div>' +
      '<h2>' + esc(t('about.tips')) + '</h2><div class="card"><ul class="prose" style="margin:0;padding-left:1.2em">' +
        [1, 2, 3, 4, 5, 6].map(function (i) { return '<li>' + rich(t('about.tip' + i)) + '</li>'; }).join('') +
      '</ul></div></div>';
    setView('about', html);
    document.title = t('nav.about') + ' — ' + APP;
  }
  main.addEventListener('change', function (e) {   // About > Settings
    if (view.key !== 'about') return;
    var n = e.target && e.target.name, v = e.target && e.target.value;
    if (n === 'lang') { setLang(v); var again = main.querySelector('input[name="lang"]:checked'); if (again) again.focus(); }
    else if (n === 'theme') setTheme(v);
    else if (n === 'skin' && window.Skins) Skins.set(v);
    else if (n === 'aboutTextSize') { store.set('textSize', v); applyTextSize(v); }
  });

  /* ---------- language switching: static markup (data-i18n / data-i18n-attr in index.html), then re-render ---------- */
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
    if (brand) brand.setAttribute('aria-label', tf('brand.home', { name: APP }));
    var panel = document.getElementById('textSizePanel');
    if (panel) panel.setAttribute('aria-label', t('textsize.button'));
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
    var y = window.scrollY;
    view.key = null; route(); window.scrollTo(0, y);   // re-render the current view and the menu in the new language
  }
  applyStatic();

  loadAll().then(function () {
    (SP.onData || []).forEach(function (fn) { try { fn(); } catch (e) { if (window.console) console.error(e); } });
    indexCards();
    updateNavBadges();
    route();
    setTopVar();
  }).catch(function (err) {
    main.innerHTML = '<div class="wrap empty" style="margin-top:48px"><h2>Chapter data did not load</h2><p>' + esc(err.message) + '. Check that every file listed in data/chapters.js exists in the repository.</p></div>';
  });

  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('../sw.js', { scope: '../' }).catch(function () {}); });
  }

  /* Bottom tab bar auto-hide: slides away while scrolling down, returns on scroll up, at the top/bottom of the page, and on page change */
  (function () {
    var last = window.scrollY, ticking = false, body = document.body;
    function show() { body.classList.remove('tabbar-hidden'); }
    function hide() { body.classList.add('tabbar-hidden'); }
    function update() {
      ticking = false;
      var y = window.scrollY, d = y - last, h = document.documentElement;
      var nearEnd = y + window.innerHeight >= h.scrollHeight - 80;
      if (y < 80 || nearEnd || document.getElementById('menu-btn') && document.getElementById('menu-btn').getAttribute('aria-expanded') === 'true') show();
      else if (d > 10) { hide(); last = y; }
      else if (d < -6) { show(); last = y; }
      if (Math.abs(d) > 10 || y < 80) last = y;
    }
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    window.addEventListener('hashchange', function () { last = 0; show(); });
    document.addEventListener('focusin', function (e) { if (e.target.closest && e.target.closest('input, textarea, select')) show(); });
  })();
})();
