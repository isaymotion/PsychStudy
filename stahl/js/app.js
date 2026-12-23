/* Stahl Study Companion — app logic (no build step, no dependencies).
   The shell (theme, text size, back/forward with Alt+arrows and scroll restoration, docked menu / drawer,
   tab bar, backup panel, language hook) follows the isaymotion starter; everything else is Stahl's own. */
(function () {
  'use strict';

  var SP = window.SP;
  var main = document.getElementById('main');
  var qInput = document.getElementById('q');
  var suggestBox = document.getElementById('suggest');

  /* ---------- storage ---------- */
  var PREFIX = 'sp:v1:';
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
    { key: 'guide', label: 'Cases & updates', short: 'Cases & updates', css: 'guide', blurb: 'The chapter’s clinical vignettes, interactive diagrams and post-publication updates.' },
    { key: 'mech', label: 'Mechanism cards', short: 'Mechanisms', css: 'mech', deck: true, blurb: 'Neuroscience, receptors and how drugs act.' },
    { key: 'drugs', label: 'Drug cards', short: 'Drugs', css: 'drug', deck: true, blurb: 'Agents, binding profiles and side effects.' },
    { key: 'clinical', label: 'Clinical cards', short: 'Clinical', css: 'clin', deck: true, blurb: 'Symptoms, circuits and treatment strategy.' },
    { key: 'cases', label: 'Board questions', short: 'Board questions', css: 'case', deck: true, blurb: 'Single-best-answer questions with explanations.' },
    { key: 'vignettes', label: 'Two-step vignettes', short: 'Vignettes', css: 'vig', deck: true, blurb: 'A clinical case in two linked questions: step two builds on step one.' }
  ];
  var DECKS = MODES.filter(function (m) { return m.deck; });
  function modeBy(k) { for (var i = 0; i < MODES.length; i++) if (MODES[i].key === k) return MODES[i]; return null; }
  function modeHref(ch, m) { return m.deck ? '#/c/' + ch.id + '/cards/' + m.key : '#/c/' + ch.id + '/' + m.key; }
  function chapterModes(ch) { return MODES.filter(function (m) { return !m.deck || (ch[m.key] || []).length; }); }
  var BOOK = SP.BOOK || 'Stahl’s Essential Psychopharmacology, 5th ed.';
  var APP = META.name || 'PsychStudy Stahl';

  /* ---------- text helpers ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  /* Cross-references in content: [[drug:fluoxetine]], [[nt:dopamine|DA]], [[target:sert]], [[ch:ch02|Chapter 2]] */
  var XREF_RE = /\[\[(drug|nt|target|ch|gl|page):([^|\]]+)(?:\|([^\]]+))?\]\]/g;
  var XREF_HREF = { drug: '#/drugs/', nt: '#/nt/', target: '#/targets/', ch: '#/c/', gl: '#/glossary/', page: '#/' };
  function xrefLabel(type, id, label) {
    if (label) return label;
    var list = type === 'drug' ? SP.drugs : type === 'nt' ? SP.nts : type === 'target' ? SP.targets : null;
    if (list) for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i].name;
    return id;
  }
  function fmt(s) {
    return esc(s)
      .replace(XREF_RE, function (m, type, id, label) { return '<a class="xref xref--' + type + '" href="' + XREF_HREF[type] + id + (type === 'ch' ? '/high-yield' : '') + '">' + xrefLabel(type, id, label) + '</a>'; })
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
          if (isVig(c) && c.q == null) c.q = c.stem;
          var rec = { key: key, ch: ch, deck: d, c: c, i: i };
          CARDS[key] = rec; CARD_LIST.push(rec);
        });
      });
    });
  }
  function deckKeys(ch, deckKey) { return (ch[deckKey] || []).map(function (c) { return ch.id + '/' + deckKey + '/' + c.id; }); }
  /* Two-step vignettes (31.0.0): { id, tag, stem, steps: [q1, q2] }, each step a board-question object
     ({ q, choices, answer, why, pages, whyNot, whyNotPages }; step 2 also has `lead`). Step 2 always follows
     the correct step-1 answer. One card key per vignette; in exams each step is its own scored item ({k, s}). */
  function isVig(c) { return !!(c && c.steps); }
  function isQuestion(c) { return !!(c && (c.choices || c.steps)); }
  function qWeight(k) { var r = CARDS[k]; return r && isVig(r.c) ? r.c.steps.length : 1; }
  function examQ(x) { var c = CARDS[x.k].c; return x.s != null && c.steps ? c.steps[x.s] : c; }
  function vigConf(confs) {       // one confidence for the whole vignette: sure only if every answered step was sure
    var cs = confs.filter(function (x) { return x; });
    if (!cs.length) return null;
    return cs.indexOf('guess') > -1 ? 'guess' : cs.every(function (x) { return x === 'sure'; }) ? 'sure' : 'unsure';
  }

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
  function addMistake(key, src, conf) {
    var m = MISTAKES[key] || { n: 0 };
    m.n++; m.t = Date.now(); m.src = src;
    if (conf === 'sure') m.sure = 1; else if (conf) delete m.sure;
    MISTAKES[key] = m; saveMistakes();
  }
  function clearMistake(key) { if (MISTAKES[key]) { delete MISTAKES[key]; saveMistakes(); } }
  /* ---------- report an error (opens the user's mail app; nothing is sent by the app) ---------- */
  var REPORT_TO = 'isaymotion@gmail.com';
  function reportHref(where, hash) {
    var url = location.origin + location.pathname + (hash || location.hash || '#/');
    var body = 'What looks wrong:\n\n\nWhat it should say (with the book page, if you have it):\n\n\n---\n' +
      'Where: ' + where + '\nLink: ' + url + '\nApp: ' + APP + ' ' + (META.version || '');
    return 'mailto:' + REPORT_TO + '?subject=' + encodeURIComponent(APP + ' error report: ' + where) + '&body=' + encodeURIComponent(body);
  }
  function reportLink(where, hash) {
    return '<a class="report-link" href="' + esc(reportHref(where, hash)) + '">' + esc(t('report.link')) + '</a>';
  }
  function mistakeKeys() { return Object.keys(MISTAKES).filter(function (k) { return CARDS[k]; }).sort(function (a, b) { return MISTAKES[b].t - MISTAKES[a].t; }); }

  /* ---------- topics, attempts and confidence (practice engine, 24.0.0) ----------
     SP.topics (data/topics.js) is a fixed list of cross-chapter topics; SP.topicMap maps every card and
     board question ("chNN/deck/id") to one of them. ATT keeps the last few outcomes of every item as a short
     string, newest last: upper case = right, lower case = wrong; S/s sure, U/u unsure, G/g guess, R/w no
     confidence given. Flashcard ratings count too: Again = w, Hard = U, Good/Easy = S. */
  var TOPICS = [], TOPIC = {}, TOPIC_GROUPS = [];
  function indexTopics() {               // after data/topics.js has loaded (SP.extraFiles)
    TOPICS = SP.topics || []; TOPIC = {}; TOPIC_GROUPS = [];
    TOPICS.forEach(function (tp, i) { tp.i = i; TOPIC[tp.id] = tp; if (TOPIC_GROUPS.indexOf(tp.group) < 0) TOPIC_GROUPS.push(tp.group); });
  }
  function topicOf(key) { var id = (SP.topicMap || {})[key]; return id && TOPIC[id] ? id : null; }
  function topicKeys(id, deckFilter) {
    return CARD_LIST.filter(function (r) { return topicOf(r.key) === id && (!deckFilter || deckFilter(r.deck.key)); }).map(function (r) { return r.key; });
  }
  var ATT = store.get('att', {});
  var CONF = { S: 'sure', U: 'unsure', G: 'guess' };
  function confAsk() { return store.get('confAsk', true); }
  function recordAttempt(key, ok, conf) {
    var ch = conf === 'sure' ? 'S' : conf === 'unsure' ? 'U' : conf === 'guess' ? 'G' : (ok ? 'R' : 'W');
    if (!ok) ch = ch.toLowerCase();
    var a = ATT[key] || { h: '' };
    a.h = (a.h + ch).slice(-8); a.t = Date.now();
    ATT[key] = a; store.set('att', ATT);
  }
  function lastOutcome(key) { var a = ATT[key]; return a && a.h ? a.h.charAt(a.h.length - 1) : ''; }
  function isConfidentMiss(key) { return lastOutcome(key) === 's'; }
  /* Item score: share right over its last 3 attempts. Topic strength: mean item score over attempted items. */
  function itemScore(key) {
    var a = ATT[key]; if (!a || !a.h) return null;
    var h = a.h.slice(-3), ok = 0;
    for (var i = 0; i < h.length; i++) if (h.charAt(i) === h.charAt(i).toUpperCase()) ok++;
    return ok / h.length;
  }
  var MIN_TOPIC_DATA = 5;
  function topicStats(id) {
    var keys = topicKeys(id), s = { id: id, total: keys.length, q: 0, tried: 0, sum: 0, mastered: 0, started: 0, sureMiss: 0, due: 0, chs: {} };
    keys.forEach(function (k) {
      var r = CARDS[k]; s.chs[r.ch.number] = 1;
      if (r.deck.key === 'cases' || r.deck.key === 'vignettes') s.q += qWeight(k);
      var sc = itemScore(k); if (sc != null) { s.tried++; s.sum += sc; }
      var st = cardStatus(k); if (st !== 'new') s.started++; if (st === 'mastered') s.mastered++;
      if (isConfidentMiss(k)) s.sureMiss++;
      if (isDue(k)) s.due++;
    });
    s.chapters = Object.keys(s.chs).map(Number).sort(function (a, b) { return a - b; });
    s.strength = s.tried >= MIN_TOPIC_DATA ? s.sum / s.tried : null;
    return s;
  }
  function strengthBand(v) { return v == null ? 'none' : v >= 0.8 ? 'good' : v >= 0.6 ? 'mid' : 'low'; }
  function weakestTopics(n) {
    return TOPICS.map(function (tp) { return topicStats(tp.id); }).filter(function (s) { return s.strength != null; })
      .sort(function (a, b) { return a.strength - b.strength || b.tried - a.tried; }).slice(0, n || 3);
  }
  /* Confidence chips for a board question (Player front and exam). */
  function confChips(cur, compact) {
    return '<div class="conf' + (compact ? ' conf--compact' : '') + '" role="group" aria-label="How sure are you?"><span class="conf__label">How sure are you?</span>' +
      [['sure', 'Sure', 'S'], ['unsure', 'Unsure', 'U'], ['guess', 'Guessing', 'G']].map(function (c) {
        return '<button class="conf__b conf__b--' + c[0] + '" type="button" data-conf="' + c[0] + '" aria-pressed="' + (cur === c[0]) + '" aria-keyshortcuts="' + c[2] + '">' + c[1] + '</button>';
      }).join('') + '</div>';
  }
  function confNote(conf, ok) {
    if (!conf) return '';
    if (conf === 'sure' && !ok) return '<p class="conf-note is-warn"><b>Confident miss.</b> You were sure, so this is a misconception worth fixing: reread the explanation and the book page.</p>';
    if (conf !== 'sure' && ok) return '<p class="conf-note">Right, but you were ' + (conf === 'guess' ? 'guessing' : 'unsure') + '. It stays in your weak spots until you get it right with confidence.</p>';
    return '';
  }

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
    switch (p[0]) {
      case 'backup':
        renderHome();
        setTimeout(function () { var el = document.getElementById('backup'); if (el) el.scrollIntoView({ block: 'center' }); }, 60);
        return;
      case 'search': var q = p.slice(1).join('/'); qInput.value = q; return renderSearch(q);
      case 'library': return renderLibrary();
      case 'chapters': return renderHome('chapters');
      case 'drugs': return p[1] ? renderDrug(p[1]) : renderDrugs();
      case 'nt': return p[1] ? renderNT(p[1]) : renderNTs();
      case 'targets': return p[1] ? renderTarget(p[1]) : renderTargets();
      case 'compare': return renderCompare(p.slice(1).join('/'));
      case 'cheat': return p[1] ? renderCheat(p[1]) : renderCheats();
      case 'diagrams': return renderDiagrams(p[1], p[2]);
      case 'circuits': return renderCircuits(p[1]);
      case 'nbn': return renderNbN();
      case 'updates': return renderUpdates();
      case 'monitoring': return p[1] ? renderMonitor(p[1]) : renderMonitoring();
      case 'bookmarks': return renderBookmarks();
      case 'print-all': return renderPrintAll();
      case 'soon': return renderSoon(p[1]);
      case 'review': return renderReview(p[1]);
      case 'mistakes': return renderMistakes();
      case 'reason': return renderReason(p[1], p[2]);
      case 'warmup': return renderWarmup(p[1]);
      case 'topics': return p[1] ? (p[2] === 'cards' ? renderTopicCards(p[1]) : renderTopic(p[1])) : renderTopics();
      case 'exam':
        if (p[1] === 'run') return renderExamRun();
        if (p[1] === 'results') return renderExamResults(p[2]);
        if (p[1] === 'review') return renderExamReview(p[2], p[3] || 'missed', parseInt(p[4] || '0', 10));
        if (p[1] === 'topic') return presetExam('topics', p[2]);
        if (p[1] === 'mistakes') return presetExam('mistakes');
        return renderExamSetup();
      case 'glossary': return renderGlossary(p[1]);
      case 'helpers': if (!(SP.helpers || []).length) return renderMissing(); return p[1] ? renderHelper(p[1]) : renderHelpers();
      case 'teach': return p[1] === 'run' ? renderTeachRun() : renderTeachSetup();
      case 'whats-new': return renderNews();
      case 'about': return renderAbout();
      case 'c':
        var ch = chapter(p[1]);
        if (!ch) return planned(p[1]) ? renderSoon(p[1]) : renderMissing();
        var mode = p[2] || 'high-yield';
        if (mode === 'handout') return renderHandout(ch);
        store.set('last', { hash: location.hash, ch: ch.id, mode: mode === 'cards' ? (p[3] || 'mech') : mode });
        if (mode === 'guide') return renderGuide(ch, p[3]);
        if (mode === 'high-yield') return renderHY(ch, p[3]);
        if (mode === 'cards') return renderCards(ch, p[3] || 'mech', p[4]);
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
      '<p class="soon__kicker">Chapter ' + m.number + ' · book pages ' + esc(m.pages) + '</p>' +
      '<h1>' + esc(m.title) + '</h1><p class="soon__sum">' + esc(m.summary) + '</p>' +
      '<p class="soon__note">This chapter is being written and will appear here with its high-yield summary, flashcards, board questions and database entries. Chapters are added in book order.</p>' +
      '<div class="empty__actions" style="justify-content:flex-start">' + (ready.length ? '<a class="btn btn--solid" href="#/c/' + ready[ready.length - 1].id + '/high-yield">Open Chapter ' + ready[ready.length - 1].number + '</a>' : '') + '<a class="btn" href="#/whats-new">What’s new</a></div>' +
      '</div></div>');
    document.title = 'Chapter ' + m.number + ' (coming soon) — ' + APP;
  }

  /* ---------- site navigation ----------
     One menu for every screen size: a persistent sidebar on wide screens (collapsible) and a
     slide-in drawer on phones and tablets, opened from the menu button or the Chapters tab. */
  var LIBRARY = [
    { key: 'drugs', tkey: 'nav.drugs', href: '#/drugs', label: 'Drugs', blurb: 'Every agent: mechanism, binding profile, uses, side effects, pearls.', css: 'drug' },
    { key: 'nt', tkey: 'nav.nt', href: '#/nt', label: 'Neurotransmitters', blurb: 'Synthesis, termination, receptors, pathways and the drugs that act on each.', css: 'mech' },
    { key: 'targets', tkey: 'nav.targets', href: '#/targets', label: 'Receptors & targets', blurb: 'Receptors, transporters, enzymes and channels, and what hitting each one does.', css: 'guide' },
    { key: 'compare', tkey: 'nav.compare', href: '#/compare', label: 'Compare drugs', blurb: 'Two or three agents side by side.', css: 'case' },
    { key: 'cheat', tkey: 'nav.cheat', href: '#/cheat', label: 'Cheat sheets', blurb: 'One sheet per drug type: shared targets, binding at a glance, uses, side effects, pearls. Prints as a PDF.', css: 'drug' },
    { key: 'diagrams', tkey: 'nav.diagrams', href: '#/diagrams', label: 'Diagrams', blurb: 'Interactive drawings: agonist slider, occupancy meter, dopamine pathways, receptor ring.', css: 'mech' },
    { key: 'circuits', tkey: 'nav.circuits', href: '#/circuits', label: 'Symptoms & circuits', blurb: 'Symptom → malfunctioning circuit → targeted mechanism.', css: 'clin' },
    { key: 'nbn', tkey: 'nav.nbn', href: '#/nbn', label: 'Nomenclature (NbN)', blurb: 'Traditional class names mapped to mechanism-based names.', css: 'hy' },
    { key: 'glossary', tkey: 'nav.glossary', href: '#/glossary', label: 'Glossary', blurb: 'Terms defined in the chapters, tap-to-define everywhere.', css: 'gloss' },
    { key: 'updates', tkey: 'nav.updates', href: '#/updates', label: 'Post-publication updates', blurb: 'Every labeled update box: what changed after the 2021 edition.', css: 'upd' },
    { key: 'monitoring', tkey: 'nav.monitoring', href: '#/monitoring', label: 'Monitoring checklists', blurb: 'What to check, when, and why — lithium, valproate, clozapine, antipsychotics.', css: 'upd' }
  ];
  function navIcon(name) {
    var p = {
      home: 'M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z',
      review: 'M4 7h12v13H4z M8 4h12v12',
      exam: 'M12 6a7 7 0 1 0 0 14a7 7 0 1 0 0-14z M12 10v3.5l2.5 2 M10 3h4',
      mistakes: 'M12 4l9 16H3z M12 10v4 M12 17v.5',
      bookmarks: 'M7 4h10v16l-5-4-5 4z',
      topics: 'M4 4h7v7H4z M13 4h7v7h-7z M4 13h7v7H4z M13 13h7v7h-7z',
      teach: 'M4 5h16v11H4z M9 20h6 M12 16v4',
      print: 'M7 9V4h10v5 M6 17H4V9h16v8h-2 M7 14h10v6H7z',
      news: 'M5 5h11v14H7a2 2 0 0 1-2-2z M16 9h3v8a2 2 0 0 1-2 2',
      warm: 'M12 3.5v2 M12 18.5v2 M3.5 12h2 M18.5 12h2 M6 6l1.4 1.4 M16.6 16.6L18 18 M6 18l1.4-1.4 M16.6 7.4L18 6 M8.5 12a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0z',
      reason: 'M3 6a2 2 0 1 0 4 0a2 2 0 1 0-4 0z M10 12a2 2 0 1 0 4 0a2 2 0 1 0-4 0z M17 18a2 2 0 1 0 4 0a2 2 0 1 0-4 0z M6.6 7.4l3.8 3.2 M13.6 13.4l3.8 3.2',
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
    var chList = plannedChapters().map(function (m) {
      var ch = m.ready ? chapter(m.id) : null;
      var open = curCh === m.id && ch;
      var sub = '';
      if (open) {
        var active = cur[2] === 'cards' ? cur[3] : (cur[2] || 'high-yield');
        sub = '<ul class="nav-modes">' + chapterModes(ch).map(function (md) {
          return '<li><a class="nav-mode c-' + md.css + (md.key === active ? ' is-active' : '') + '" href="' + modeHref(ch, md) + '"' + (md.key === active ? ' aria-current="page"' : '') + '>' + esc(md.short) + '</a></li>';
        }).join('') + '<li><a class="nav-mode c-hy' + (active === 'handout' ? ' is-active' : '') + '" href="#/c/' + ch.id + '/handout">' + esc(t('nav.highYieldPdf')) + '</a></li></ul>';
      }
      var href = m.ready ? '#/c/' + m.id + '/high-yield' : '#/soon/' + m.id;
      return '<li class="nav-ch' + (m.ready ? '' : ' is-soon') + (open ? ' is-open' : '') + (curCh === m.id ? ' is-current' : '') + '">' +
        '<a href="' + href + '" data-navch="' + m.id + '"' + (curCh === m.id ? ' aria-current="true"' : '') + '><span class="nav-ch__n">' + m.number + '</span><span class="nav-ch__t"><span class="sr-only">' + esc(tf('nav.chapterN', { n: m.number })) + ': </span>' + esc(m.short) + '</span>' + (m.ready ? '' : '<span class="nav-soon">' + esc(t('nav.soon')) + '</span>') + '</a>' + sub + '</li>';
    }).join('');
    function item(href, key, label, icon, badge) {
      return '<li><a class="nav-item" href="' + href + '" data-nav="' + key + '">' + navIcon(icon) + '<span>' + esc(t(label)) + '</span>' + (badge ? '<span class="badge' + (badge === 'mistakes' ? ' badge--warn' : '') + '" data-badge="' + badge + '" hidden></span>' : '') + '</a></li>';
    }
    var html =
      '<div class="nav-group"><ul>' +
        item('#/', 'home', 'nav.home', 'home') +
        item('#/warmup', 'warmup', 'nav.warmup', 'warm') +
        item('#/review', 'review', 'nav.review', 'review', 'review') +
        item('#/exam', 'exam', 'nav.exam', 'exam') +
        item('#/mistakes', 'mistakes', 'nav.mistakes', 'mistakes', 'mistakes') +
        item('#/reason', 'reason', 'nav.reason', 'reason') +
        item('#/topics', 'topics', 'nav.topics', 'topics') +
        item('#/bookmarks', 'bookmarks', 'nav.bookmarks', 'bookmarks') +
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
    if (key === 'helpers') key = '';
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
    return '<img class="bloom__soma" src="icons/home-brain.png" alt="" width="120" height="120">';
  }


  /* Home: overall progress (cards, exams, mistakes) and a per-chapter strip. Exam accuracy counts every
     answered question in the saved exam history (the last 20 exams), grouped by the question's chapter. */
  function examStats() {
    var hist = store.get('examHistory', []), byCh = {}, all = { right: 0, n: 0 }, recent = { right: 0, n: 0 };
    hist.forEach(function (rec, hi) {
      (rec.items || []).forEach(function (x) {
        var r = CARDS[x.k]; if (!r || x.a == null) return;
        var ok = x.a === examQ(x).answer ? 1 : 0;
        var b = byCh[r.ch.id] || (byCh[r.ch.id] = { right: 0, n: 0 });
        b.n++; b.right += ok; all.n++; all.right += ok;
        if (hi < 5) { recent.n++; recent.right += ok; }
      });
    });
    return { exams: hist.length, byCh: byCh, all: all, recent: recent };
  }
  function progressHTML(chs) {
    var tAll = tallyKeys(CARD_LIST.map(function (r) { return r.key; }));
    var ex = examStats(), mk = mistakeKeys().length;
    if (tAll.total === tAll.fresh && !ex.exams && !Object.keys(ATT).length) {
      return '<section class="wrap home-section prog" aria-labelledby="prog-h"><h2 id="prog-h">Your progress</h2>' +
        '<p class="prog__empty">Nothing yet. Rate a few flashcards or sit a short exam and your progress across all ' + chs.length + ' chapters shows up here.</p></section>';
    }
    var started = tAll.total - tAll.fresh;
    var tile = function (n, label, sub, href) {
      return '<a class="prog__tile" href="' + href + '"><span class="prog__n">' + n + '</span><span class="prog__label">' + label + '</span><span class="prog__sub">' + sub + '</span></a>';
    };
    var tiles =
      tile(tAll.mastered, 'mastered', pct(tAll.mastered, tAll.total) + '% of ' + tAll.total.toLocaleString('en-US') + ' cards and questions', '#/review') +
      tile(started - tAll.mastered, 'in progress', plural(started, 'card') + ' started in all', '#/review') +
      tile(ex.recent.n ? pct(ex.recent.right, ex.recent.n) + '%' : '–', 'exam accuracy', ex.recent.n ? 'Last ' + plural(Math.min(ex.exams, 5), 'exam') + ', ' + plural(ex.recent.n, 'question') : 'No exams yet', '#/exam') +
      tile(mk, 'to revisit', mk ? 'Missed questions in your mistakes pile' : 'Mistakes pile is clear', '#/mistakes');
    var weak = null;
    chs.forEach(function (ch) { var b = ex.byCh[ch.id]; if (b && b.n >= 5 && (!weak || b.right / b.n < weak.right / weak.n)) weak = { ch: ch, right: b.right, n: b.n }; });
    var cells = chs.map(function (ch) {
      var keys = []; DECKS.forEach(function (d) { keys = keys.concat(deckKeys(ch, d.key)); });
      var t = tallyKeys(keys), b = ex.byCh[ch.id];
      var mPct = pct(t.mastered, t.total), lPct = pct(t.learning, t.total);
      var exTxt = b ? pct(b.right, b.n) + '% on exams' : 'no exam yet';
      return '<li><a class="prog__ch' + (weak && weak.ch.id === ch.id ? ' is-weak' : '') + '" href="#/review/' + ch.id + '" aria-label="Chapter ' + ch.number + ': ' + mPct + '% mastered, ' + lPct + '% in progress, ' + exTxt + '">' +
        '<span class="prog__chn">' + ch.number + '</span>' +
        '<span class="prog__col" aria-hidden="true"><span class="prog__mast" style="height:' + mPct + '%"></span><span class="prog__learn" style="height:' + lPct + '%"></span></span>' +
        '<span class="prog__pct">' + mPct + '%</span>' +
        '<span class="prog__ex">' + (b ? pct(b.right, b.n) + '%' : '–') + '</span></a></li>';
    }).join('');
    var wt = weakestTopics(3);
    var tTip = wt.length
      ? '<p class="prog__tip">Weakest topics: ' + wt.map(function (w) { return '<a href="#/topics/' + w.id + '">' + esc(TOPIC[w.id].label) + '</a> (' + Math.round(w.strength * 100) + '%)'; }).join(', ') + '. <a href="#/topics">Open the weak-spot map</a>.</p>'
      : '<p class="prog__tip"><a href="#/topics">Topics and weak spots</a>: your strength by topic, across chapters, fills in as you practise.</p>';
    var tip = weak
      ? '<p class="prog__tip">Weakest on exams: <a href="#/c/' + weak.ch.id + '/high-yield">Chapter ' + weak.ch.number + ', ' + esc(weak.ch.short || weak.ch.title) + '</a> (' + weak.right + ' of ' + weak.n + ' right). Reread its high-yield page, then sit a short exam on it.</p>'
      : '';
    return '<section class="wrap home-section prog" aria-labelledby="prog-h"><h2 id="prog-h">Your progress</h2>' +
      '<div class="prog__tiles">' + tiles + '</div>' + tip + tTip +
      '<div class="prog__chart"><p class="prog__legend"><span class="prog__key prog__key--mast"></span>Mastered <span class="prog__key prog__key--learn"></span>In progress <span class="prog__key prog__key--ex">%</span>Exam accuracy</p>' +
      '<ul class="prog__chs">' + cells + '</ul></div></section>';
  }

  /* iPhone / iPad in the browser (not installed): one dismissible hint on the home page. */
  function iosHintHTML() {
    var ua = navigator.userAgent || '';
    var ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    var installed = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone;
    if (!ios || installed || store.get('iosHintDone', false)) return '';
    var device = /iPad/.test(ua) || /Macintosh/.test(ua) ? 'iPad' : 'iPhone';
    return '<div class="wrap ios-hint-wrap"><div class="ios-hint" role="note">' +
      '<svg class="ios-hint__icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3m0 0L8 7m4-4l4 4M7 10H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2h-1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
      '<div><p class="ios-hint__title">' + esc(tf('ios.title', { device: device })) + '</p><p class="ios-hint__text">' + rich(t('ios.text')) + '</p></div>' +
      '<button type="button" class="btn btn--small" id="ios-hint-ok">' + esc(t('ios.dismiss')) + '</button></div></div>';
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
    var nDrugs = (SP.drugs || []).length, nNT = (SP.nts || []).length, nT = (SP.targets || []).length;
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
          '<a class="tool" href="#/exam"><span class="tool__name">Board-style exam</span><span class="tool__meta">' + (lastExam ? 'Last score ' + pct(lastExam.score, lastExam.total) + '%' : 'Timed questions from the chapters you choose') + '</span></a>' +
          '<a class="tool" href="#/mistakes"><span class="tool__name">Mistakes</span><span class="tool__meta">' + (mk ? plural(mk, 'question') + ' to revisit' : 'Questions you miss collect here') + '</span></a>' +
          '<a class="tool c-drug" href="#/drugs"><span class="tool__name">Drug database</span><span class="tool__meta">' + (nDrugs ? plural(nDrugs, 'agent') + ' so far' : 'Fills in from Chapter 2 onward') + '</span></a>' +
          '<a class="tool c-mech" href="#/reason"><span class="tool__name">Mechanism reasoning</span><span class="tool__meta">' + (reasonMissed().length ? plural(reasonMissed().length, 'chain') + ' to retry' : 'Drug → action → effect, from the library') + '</span></a>' +
          '<a class="tool c-clin" href="#/topics"><span class="tool__name">Topics and weak spots</span><span class="tool__meta">Your strength by topic, across chapters</span></a>' +
          '<a class="tool c-mech" href="#/nt"><span class="tool__name">Neurotransmitters</span><span class="tool__meta">' + plural(nNT, 'messenger') + ', ' + plural(nT, 'target') + '</span></a>' +
        '</div>' +
      '</section>';

    var unseen = unseenNews(), upd = updatedChapters();
    var newsStrip = unseen.length
      ? '<div class="wrap news-strip-wrap"><a class="news-strip" href="#/whats-new"><span class="news-strip__tag">New</span><span class="news-strip__text">' + esc(unseen[0].title) + (unseen.length > 1 ? ' and ' + plural(unseen.length - 1, 'more update') : '') + '</span><span class="news-strip__go">See what changed</span></a></div>'
      : '';
    var rows = plannedChapters().map(function (m) {
      if (!m.ready) {
        return '<li><a class="chapter-row is-soon" href="#/soon/' + m.id + '"><span class="chapter-row__num" aria-hidden="true">' + m.number + '</span>' +
          '<div><h3><span class="sr-only">Chapter ' + m.number + ': </span>' + esc(m.title) + ' <span class="soon-tag">Coming soon</span></h3><p>' + esc(m.summary) + '</p></div><span></span></a></li>';
      }
      var ch = chapter(m.id);
      var keys = [];
      DECKS.forEach(function (d) { keys = keys.concat(deckKeys(ch, d.key)); });
      var t = tallyKeys(keys);
      var started = t.total - t.fresh;
      return '<li><a class="chapter-row" href="#/c/' + ch.id + '/high-yield">' +
        '<span class="chapter-row__num" aria-hidden="true">' + ch.number + '</span>' +
        '<div><h3><span class="sr-only">Chapter ' + ch.number + ': </span>' + esc(ch.title) + (upd[ch.id] ? ' <span class="upd">Updated</span>' : '') + '</h3><p>' + esc(ch.summary) + '</p>' +
        '<div class="chapter-row__stats"><span><b>' + sectionCount(ch) + '</b> cases, diagrams &amp; updates</span><span><b>' + hyCount(ch) + '</b> high-yield points</span><span><b>' + t.total + '</b> cards and questions</span><span>Book pp. ' + esc(ch.pages) + '</span></div></div>' +
        '<div class="meter"><div class="meter__label">' + t.mastered + ' mastered, ' + started + ' started</div><div class="meter__bar"><span style="width:' + pct(t.mastered, t.total) + '%"></span><span class="meter__learn" style="width:' + pct(t.learning, t.total) + '%"></span></div></div>' +
        '</a></li>';
    }).join('');

    if (page === 'chapters') {
      var chHtml = '<div class="wrap page"><header class="page__head"><h1>Chapters</h1><p>Every chapter from Stahl’s Essential Psychopharmacology, 5th edition, with your progress.</p></header></div>' + progressHTML(chs) + '<section class="wrap home-section"><ul class="chapter-list">' + rows + '</ul></section>' +
      '<section class="wrap home-section"><h2>Reference library</h2><div class="tools tools--lib">' +
        LIBRARY.map(function (l) { return '<a class="tool tool--lib c-' + l.css + '" href="' + l.href + '"><span class="tool__name">' + esc(l.label) + '</span><span class="tool__meta">' + esc(l.blurb) + '</span></a>'; }).join('') +
      '</div></section>' +
      '<section class="wrap home-section"><h2>How to study a chapter</h2><div class="howto">' +
        '<div><h3>Start with high yield</h3><p>Read the chapter’s high-yield list once, end to end. Tap any dotted term for its definition, and follow drug and receptor links into the library.</p></div>' +
        '<div><h3>Test yourself on high yield</h3><p>Switch on “Hide key facts” and recall each blank before you tap it. Make a one-page PDF summary for the night before.</p></div>' +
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
    lib = lib;
    var html =
      '<div class="wrap home2 home2--study">' +
        '<div class="home2__head"><p class="home2__eyebrow">Essential Psychopharmacology · 5th edition</p><h1 class="home2__h">Stahl, one chapter at a time</h1></div>' +
        '<button type="button" class="home2__search" data-open-search><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15.5 15.5L20 20" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span>' + esc(t('search.placeholder')) + '</span></button>' +
      '</div>' +
      iosHintHTML() + newsStrip +
      '<div class="wrap home2 home2--study">' +
        '<section class="cont" aria-label="' + esc(contK) + '"><p class="cont__k">' + esc(contK) + '</p><h2 class="cont__t"><a href="#/c/' + focus.id + '/high-yield">' + esc(focus.short || focus.title) + '</a></h2>' +
          '<p class="cont__m">' + (ft.total ? ft.mastered + ' of ' + ft.total + ' cards and questions mastered · ' + (ft.total - ft.fresh) + ' started' : esc(focus.title)) + '</p>' +
          '<div class="cont__bar" aria-hidden="true"><span style="width:' + pct(ft.mastered, ft.total || 1) + '%"></span></div>' +
          '<a class="btn btn--solid cont__go" href="' + esc(contHref) + '">' + contBtn + '</a></section>' +
        '<div class="duo">' +
          '<a class="duo__card" href="#/review"><span class="duo__k">Today’s review</span><span class="duo__v"><b>' + s.due + '</b> due' + (s.newToday ? ' · <b>' + s.newToday + '</b> new' : '') + '</span></a>' +
          '<a class="duo__card" href="#/warmup"><span class="duo__k">Daily warm-up</span><span class="duo__s">Six quick items, about five minutes</span><span class="duo__week" aria-hidden="true">' + warmWeek().map(function (x, i) { return '<span class="' + (x ? 'is-done' : '') + (weekStart() + i === today() ? ' is-today' : '') + '">' + 'MTWTFSS'.charAt(i) + '</span>'; }).join('') + '</span></a>' +
        '</div>' +
        '<h2 class="home2__label">In this chapter</h2><div class="hubs hubs--modes">' + tiles + '</div>' +
        '<h2 class="home2__label">Library and practice</h2><div class="swipe">' + lib + '</div>' +
        '<a class="home2__more" href="#/chapters">All chapters, your progress and how to study a chapter</a>' +
      '</div>';
    setView('home', html);
    var osb = main.querySelector('[data-open-search]');
    if (osb) osb.addEventListener('click', function () { if (window.openSearch) window.openSearch(); });
    var iosOk = main.querySelector('#ios-hint-ok');
    if (iosOk) iosOk.addEventListener('click', function () { store.set('iosHintDone', true); var w = main.querySelector('.ios-hint-wrap'); if (w) w.remove(); });
    document.title = APP;
  }

  /* ---------- library hub ---------- */
  function renderLibrary() {
    var counts = { drugs: (SP.drugs || []).length, nt: (SP.nts || []).length, targets: (SP.targets || []).length, circuits: (SP.circuits || []).length, glossary: (SP.glossary || []).length, updates: collectUpdates().length, nbn: (SP.drugs || []).filter(function (d) { return d.nbn; }).length, compare: (SP.drugs || []).length, monitoring: (SP.monitoring || []).length, cheat: (SP.drugFamilies || []).filter(function (f) { return familyCounts()[f.id]; }).length, diagrams: SP.dia ? SP.dia.list().length : 0 };
    var unit = { drugs: 'agent', nt: 'messenger', targets: 'target', circuits: 'symptom map', glossary: 'term', updates: 'update', nbn: 'mapped agent', compare: 'agent', monitoring: 'checklist', cheat: 'drug type', diagrams: 'diagram' };
    var html = '<div class="wrap page"><header class="page__head"><h1>Reference library</h1><p>Cross-linked databases built from all 13 chapters. Every entry cites the chapter and book pages it comes from; anything from outside the book is boxed as a post-publication update.</p></header>' +
      '<div class="tools tools--lib">' + LIBRARY.map(function (l) {
        return '<a class="tool tool--lib c-' + l.css + '" href="' + l.href + '"><span class="tool__name">' + esc(l.label) + '</span><span class="tool__meta">' + esc(l.blurb) + '</span><span class="tool__ch">' + plural(counts[l.key] || 0, unit[l.key]) + (l.key === 'compare' ? ' to compare' : '') + '</span></a>';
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
      '<div class="ch-head__title"><span class="ch-num" aria-hidden="true">' + ch.number + '</span><div><h1><span class="sr-only">Chapter ' + ch.number + ': </span>' + esc(ch.title) + '</h1><p class="ch-head__pages">Book pages ' + esc(ch.pages) + ((ch.cases || []).length ? ' · <a class="ch-head__warm" href="#/warmup/' + ch.id + '">' + esc(pretestLine(ch) || 'Test yourself first') + '</a>' : '') + '</p></div></div>' +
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
        var titles = { pearl: 'Clinical pearl', exam: 'Exam tip', caution: 'Watch for', analogy: 'Stahl’s analogy', mnemonic: 'Memory hook', key: 'Take-home point' };
        return '<aside class="g-block callout callout--' + b.kind + '" id="' + id + '"><p class="callout__title">' + esc(b.title || titles[b.kind]) + '</p><p>' + fmt(b.text) + '</p></aside>';
      case 'update':
        return '<aside class="g-block update-box" id="' + id + '"><p class="update-box__tag">Post-publication update' + (b.year ? ' · ' + esc(b.year) : '') + '</p>' +
          (b.title ? '<p class="update-box__title">' + fmt(b.title) + '</p>' : '') + '<p>' + fmt(b.text) + '</p>' +
          '<p class="update-box__note">Not from the 2021 book. ' + (b.source ? 'Source: ' + fmt(b.source) + '. ' : '') + 'Confirm against current labeling.</p></aside>';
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
      case 'diagram':
        return '<div class="g-block g-dia" id="' + id + '">' + (SP.dia ? SP.dia.html(b.dia) : '') + '</div>';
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
      case 'update': return plain('Post-publication update ' + (b.title || '') + ' ' + b.text);
      case 'flow': return plain((b.title || '') + ' ' + b.steps.map(function (s) { return s[0] + ' ' + (s[1] || ''); }).join(' ') + ' ' + (b.note || ''));
      case 'compare': return plain((b.title || '') + ' ' + b.items.map(function (it) { return it.title + ' ' + it.points.join(' '); }).join(' '));
      case 'diagram': return plain('Interactive diagram ' + (b.label || ''));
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
            (s.pages ? '<p class="g-pages">Book p' + (String(s.pages).match(/[–-]/) ? 'p' : '') + '. ' + esc(s.pages) + '</p>' : '') +
            s.blocks.map(function (b, i) { return blockHTML(b, s.id + '--' + i); }).join('') +
            '<p class="report-row">' + reportLink('Chapter ' + ch.number + ' cases & updates, ' + ch.number + '.' + n + ' ' + s.title, '#/c/' + ch.id + '/guide/' + s.id) + '</p></section>';
        }).join('');
    }).join('');
    var g = ch.guide;
    var intro = '<p class="reading__intro">' + (sectionCount(ch) ? 'The chapter’s clinical vignettes, interactive diagrams and post-publication updates, section by section. Read each vignette, decide what you would do, then compare with the teaching point.' : 'This chapter has no clinical vignettes, diagrams or post-publication updates. Its high-yield list, cards and board questions are in the chapter menu.') + '</p>';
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
    document.title = 'Ch ' + ch.number + ' cases & updates — PsychStudy Stahl';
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
        '<a class="btn hy-tools__print" href="#/c/' + ch.id + '/handout">Create PDF</a><a class="btn" href="#/teach" id="hy-teach">Present</a></div>' +
        '<div class="hy-grid">' + topics + '</div>' +
      '</div>';
    setView(key, html, focusTarget);
    document.title = 'Ch ' + ch.number + ' high yield — PsychStudy Stahl';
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
    var st = { pos: o.pos || 0, flipped: false, chosen: null, conf: null, step: 0, picks: [null, null], confs: [null, null], xw: null, xwText: '', xwPts: null, xwTicks: {}, xwRated: null, xwOrig: '' };
    function resetSt() { st.flipped = false; st.chosen = null; st.conf = null; st.step = 0; st.picks = [null, null]; st.confs = [null, null]; st.xw = null; st.xwText = ''; st.xwPts = null; st.xwTicks = {}; st.xwRated = null; st.xwOrig = ''; }
    /* "Explain why" (33.0.0): st.xw is null, 'ask' (the explanation waits behind the prompt) or 'done'. */
    function xwQ(c) { return isVig(c) ? c.steps[c.steps.length - 1] : c; }
    function xwBlock(c, q, key, chosen, isLast) {
      if (!isLast || !st.xw) return choiceList(q, chosen) + whyBlock(q);
      if (st.xw === 'ask') return '<div class="xw-hold">' + choiceList(q, chosen) + '</div>' + explainAskHTML(key, q, isVig(c) ? c.steps.length : 0);
      return choiceList(q, chosen) + whyBlock(q) + explainDoneHTML({ text: st.xwText, pts: st.xwPts || [], ticks: st.xwTicks, rated: st.xwRated });
    }
    function grabText() { var ta = area.querySelector('#xw-text'); if (ta) st.xwText = ta.value.trim(); }
    function xwShow() { var r = cur(); grabText(); st.xw = 'done'; st.xwPts = keyPoints(xwQ(r.c)); st.xwTicks = {}; st.xwRated = null; if (st.xwText) saveExplain(r.key, st.xwText); draw(); refocus(); }
    function xwRate() {
      var r = cur(), n = (st.xwPts || []).length, got = Object.keys(st.xwTicks).length;
      if (n && st.xwRated !== 'missed') st.xwRated = got === 0 ? null : got === n ? 'matched' : 'partly';
      if (st.xwRated) saveExplain(r.key, st.xwText, st.xwRated);
      if (okNow(r.c) && st.xwOrig) setLastOutcome(r.key, st.xwRated === 'missed' ? 'G' : st.xwOrig);   // right answer, wrong reasoning = a guess
      draw();
    }
    function xwClick(e) {
      if (e.target.closest('#xw-show')) return xwShow();
      var cb = e.target.closest('[data-xp]');
      if (cb) { var i = cb.getAttribute('data-xp'); if (cb.checked) st.xwTicks[i] = 1; else delete st.xwTicks[i]; if (st.xwRated === 'missed') st.xwRated = null; xwRate(); return; }
      var rb = e.target.closest('[data-xr]');
      if (rb) { var v = rb.getAttribute('data-xr'); if ((st.xwPts || []).length) { st.xwTicks = {}; st.xwRated = st.xwRated === 'missed' ? null : 'missed'; } else st.xwRated = st.xwRated === v ? null : v; xwRate(); }
    }
    function vigRight(c) { var n = 0; c.steps.forEach(function (s, i) { if (st.picks[i] === s.answer) n++; }); return n; }
    function okNow(c) { return isVig(c) ? vigRight(c) === c.steps.length : st.chosen === c.answer; }
    function choiceButtons(q) {
      return '<ul class="choices">' + q.choices.map(function (ch2, i) {
        return '<li><button class="choice" type="button" data-choice="' + i + '"><span class="choice__key">' + LETTERS[i] + '</span><span>' + fmt(ch2) + '</span></button></li>';
      }).join('') + '</ul>';
    }
    function vigResLine(q, p) {
      var ok = p === q.answer;
      return '<p class="vig__res ' + (p == null ? 'is-skip' : ok ? 'is-right' : 'is-wrong') + '"><b>' + (p == null ? 'Not answered.' : ok ? 'Correct.' : 'Not quite.') + '</b> Answer: ' + LETTERS[q.answer] + '. ' + fmt(q.choices[q.answer]) + (p != null && !ok ? ' <span class="vig__mine">You chose ' + LETTERS[p] + '.</span>' : '') + '</p>';
    }
    function vigStep(n) { return '<p class="vig__step">Step ' + n + ' of 2</p>'; }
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
        if (again) again.addEventListener('click', function () { st.pos = 0; resetSt(); draw(); });
        var rr = area.querySelector('[data-rerender]');
        if (rr) rr.addEventListener('click', function () { route(); });
        return;
      }
      var r = cur(), c = r.c, key = r.key, isCase = isQuestion(c), vig = isVig(c);
      var front, back;
      if (vig) {
        var s0 = c.steps[0], s1 = c.steps[1], p0 = st.picks[0];
        front = '<p class="vig__stem">' + fmt(c.stem) + '</p>';
        if (st.step === 0) {
          front += vigStep(1) + '<p class="face__q">' + fmt(s0.q) + '</p>' + (p0 == null ?
            (confAsk() ? confChips(st.conf) : '') + choiceButtons(s0) + '<p class="face__hint">Step 2 builds on the correct answer to step 1.</p>' :
            '<div class="vig__done">' + vigResLine(s0, p0) + (p0 !== s0.answer ? whyNotLine(s0, p0, true) : '') + whyBlock(s0) + '</div>' +
            '<p class="vig__go"><button class="btn btn--solid" type="button" id="vig-next">Continue to step 2</button></p>');
        } else {
          front += '<div class="vig__prev"><p class="vig__step">Step 1</p><p class="vig__pq">' + fmt(s0.q) + '</p>' + vigResLine(s0, p0) + '</div>' +
            '<p class="vig__lead">' + fmt(s1.lead) + '</p>' + vigStep(2) + '<p class="face__q">' + fmt(s1.q) + '</p>' +
            (confAsk() ? confChips(st.conf) : '') + choiceButtons(s1) + '<p class="face__hint">Choose an answer to see the full review.</p>';
        }
        var nRight = vigRight(c), anyPick = st.picks.some(function (x) { return x != null; });
        var vVerdict = !anyPick ? '<p class="verdict">Answers</p>' : nRight === c.steps.length ? '<p class="verdict is-right">Both steps right</p>' :
          '<p class="verdict is-wrong">' + (nRight ? 'One of two steps right' : 'Neither step right') + '</p>';
        back = vVerdict + '<p class="vig__stem vig__stem--recap">' + fmt(c.stem) + '</p>' + c.steps.map(function (q, i) {
          var p = st.picks[i];
          return '<section class="vig__rev"><p class="vig__step">Step ' + (i + 1) + '</p>' + (q.lead ? '<p class="vig__lead">' + fmt(q.lead) + '</p>' : '') +
            '<p class="face__recap">' + fmt(q.q) + '</p>' + (p != null ? confNote(st.confs[i], p === q.answer) : '') + xwBlock(c, q, key, p, i === c.steps.length - 1) + '</section>';
        }).join('');
      } else if (isCase) {
        front = '<p class="face__q">' + fmt(c.q) + '</p>' + (confAsk() ? confChips(st.conf) : '') + '<ul class="choices">' + c.choices.map(function (ch2, i) {
          return '<li><button class="choice" type="button" data-choice="' + i + '"><span class="choice__key">' + LETTERS[i] + '</span><span>' + fmt(ch2) + '</span></button></li>';
        }).join('') + '</ul><p class="face__hint">' + (confAsk() ? 'Optional: mark how sure you are first, then choose an answer.' : 'Choose an answer to turn the card.') + '</p>';
        var right = st.chosen === c.answer;
        var verdict = st.chosen == null ? '<p class="verdict">Answer</p>' :
          '<p class="verdict ' + (right ? 'is-right">Correct' : 'is-wrong">Not quite. You chose ' + LETTERS[st.chosen]) + '</p>';
        back = verdict + (st.chosen != null ? confNote(st.conf, right) : '') + '<p class="face__recap">' + fmt(c.q) + '</p>' + xwBlock(c, c, key, st.chosen, true);
      } else {
        var xLast = EXPL[key] && EXPL[key].t;
        front = '<p class="face__q">' + fmt(c.q) + '</p>' + (explainFlashDue(key) ? '<div class="xw xw--front"><label class="xw__label" for="xw-text">Explain it first, then flip (optional)</label>' +
          (xLast ? '<p class="xw__last"><b>Last time you wrote:</b> ' + esc(xLast) + '</p>' : '') +
          '<textarea class="xw__text" id="xw-text" rows="2" maxlength="400" placeholder="How does it work? One line is enough.">' + esc(st.xwText) + '</textarea></div>' : '') +
          '<p class="face__hint">Tap the card or press Space to see the answer.</p>';
        back = '<p class="face__q face__q--small">' + fmt(c.q) + '</p>' + (st.xwText ? '<div class="xw xw--done"><p class="xw__mine"><b>Your explanation:</b> ' + esc(st.xwText) + '</p></div>' : '') + '<p class="face__a">' + fmt(c.a) + '</p>' + (c.why ? '<p class="face__why">' + fmt(c.why) + '</p>' : '');
      }
      var src = o.source ? '<span class="face__src">Ch ' + r.ch.number + ', ' + esc(r.deck.short) + '</span>' : '';
      var tpId = topicOf(key), tpTag = o.topicTag !== false && tpId ? '<a class="face__topic" href="#/topics/' + tpId + '">' + esc(TOPIC[tpId].label) + '</a>' : '';
      var mStat = o.mode === 'mistakes' ? 'Missed ' + plural((MISTAKES[key] || { n: 1 }).n, 'time') + ((MISTAKES[key] || {}).sure ? ', confident' : '') : statusLabel(key);
      var top = '<div class="face__top"><span class="face__tag c-' + r.deck.css + '">' + esc(c.tag || r.deck.short) + '</span>' + src + tpTag + '<span class="face__status">' + esc(mStat) + '</span></div>';

      var controls;
      if (st.flipped && st.xw === 'ask') {
        controls = '<p class="xw__wait">Explain it to yourself, then show the reasoning.</p>';
      } else if (!st.flipped) {
        controls = '<button class="btn btn--solid" type="button" id="flip">' + (isCase ? 'Show answer' : 'Flip card') + '</button>';
      } else if (o.mode === 'mistakes') {
        var ok = okNow(c);
        controls = '<p class="cleared ' + (ok ? 'is-right' : 'is-wrong') + '">' + (ok ? 'Cleared from your mistakes.' : 'This question stays in your mistakes.') + '</p><button class="btn btn--solid" type="button" id="next-m">Next question</button>';
      } else {
        var s = SRS[key];
        var suggest = vig ? (st.picks.some(function (x) { return x != null; }) ? [1, 2, 3][vigRight(c)] - (vigRight(c) === 2 && vigConf(st.confs) && vigConf(st.confs) !== 'sure' ? 1 : 0) : 0) :
          isCase && st.chosen != null ? (st.chosen === c.answer ? (st.conf && st.conf !== 'sure' ? 2 : 3) : 1) : 0;
        controls = '<div class="rate" role="group" aria-label="How well did you know this?">' + [[1, 'Again'], [2, 'Hard'], [3, 'Good'], [4, 'Easy']].map(function (g) {
          return '<button class="btn rate__b rate__b--' + g[0] + (suggest === g[0] ? ' is-suggested' : '') + '" type="button" data-rate="' + g[0] + '"><span>' + g[1] + '</span><small>' + ivLabel(srsNext(s, g[0]).i) + '</small></button>';
        }).join('') + '</div>';
      }
      var canPrev = !o.consume && st.pos > 0;
      var canNext = !o.consume && st.pos < o.queue.length - 1;
      area.innerHTML =
        '<div class="stage"><div class="flashcard' + (st.flipped ? ' is-flipped' : '') + (vig ? ' is-vig' : '') + '" id="fc" tabindex="0" role="group" aria-roledescription="flashcard" aria-label="Card ' + (st.pos + 1) + ' of ' + o.queue.length + (st.flipped ? ', answer side' : ', question side') + '">' +
          '<div class="face face--front c-' + r.deck.css + '"' + (st.flipped ? ' aria-hidden="true"' : '') + '>' + top + front + '</div>' +
          '<div class="face face--back c-' + r.deck.css + '"' + (st.flipped ? '' : ' aria-hidden="true"') + '>' + top + back + '</div>' +
        '</div></div>' +
        '<div class="card-nav">' +
          (o.consume ? '<span class="card-nav__pos">' + plural(o.queue.length - st.pos, 'card') + ' left</span>' :
            '<button class="btn" type="button" id="prev"' + (canPrev ? '' : ' disabled') + '>Previous</button><span class="card-nav__pos">Card ' + (st.pos + 1) + ' of ' + o.queue.length + '</span>') +
          '<div class="card-nav__main">' + controls + '</div>' +
          (o.consume ? '' : '<button class="btn" type="button" id="next"' + (canNext ? '' : ' disabled') + '>Next</button>') +
        '</div>' +
        (st.flipped ? '<p class="report-row">' + reportLink('Chapter ' + r.ch.number + ' ' + (vig ? 'vignette' : r.deck.short + ' card') + ' ' + c.id + (c.tag ? ' (' + c.tag + ')' : ''), '#/c/' + r.ch.id + '/cards/' + r.deck.key + '/' + c.id) + '</p>' : '');
      area.querySelectorAll('.face').forEach(function (f) { linkTerms(f, { skip: '.choice, .face__top, .verdict, .vig__res' }); });

      var fc = area.querySelector('#fc');
      fc.addEventListener('click', function (e) {
        if (e.target.closest('.gl, .face__topic, .pg-chip')) return;
        if (e.target.closest('.xw')) { xwClick(e); return; }
        if (st.xw === 'ask') return;
        if (e.target.closest('#vig-next')) { vigNext(); return; }
        var tg = e.target.closest('.whynot-tg');
        if (tg) { toggleWhyNot(tg); return; }
        var cb = e.target.closest('[data-conf]');
        if (cb) { setConf(cb.getAttribute('data-conf')); return; }
        var b = e.target.closest('[data-choice]');
        if (b) { choose(parseInt(b.getAttribute('data-choice'), 10)); return; }
        if (isCase && !st.flipped) return;
        if (o.mode === 'mistakes' && st.flipped) return;
        flip();
      });
      bind('#prev', function () { go(-1); });
      bind('#next', function () { go(1); });
      bind('#flip', function () { if (isCase && !st.flipped) { st.flipped = true; st.chosen = null; if (vig) st.step = 1; draw(); refocus(); } else flip(); });
      bind('#next-m', advanceMistake);
      area.querySelectorAll('[data-rate]').forEach(function (b) { b.addEventListener('click', function () { rate(parseInt(b.getAttribute('data-rate'), 10)); }); });
    }
    function choiceList(c, chosen) {
      var answer = c.answer, wn = hasWhyNot(c), others = 0;
      var list = '<ul class="choices choices--static' + (wn && store.get('whyNotOpen', false) ? ' wn-open' : '') + '">' + c.choices.map(function (ch2, i) {
        var cls = i === answer ? ' is-correct' : (i === chosen ? ' is-wrong' : '');
        var note = i === answer ? '<span class="choice__note">Correct answer</span>' : (i === chosen ? '<span class="choice__note">Your answer</span>' : '');
        var line = i === answer ? '' : whyNotLine(c, i, i === chosen);
        if (line && i !== chosen) { others++; line = line.replace('class="whynot', 'class="whynot whynot--other'); }
        return '<li><div class="choice' + cls + '"><span class="choice__key">' + LETTERS[i] + '</span><span class="choice__body"><span>' + fmt(ch2) + note + '</span>' + line + '</span></div></li>';
      }).join('') + '</ul>';
      return list + (others ? '<button class="btn btn--small whynot-tg" type="button" aria-expanded="' + !!store.get('whyNotOpen', false) + '" data-n="' + others + '">' + (store.get('whyNotOpen', false) ? 'Hide the other reasons' : (chosen != null && chosen !== answer ? 'Why not the others (' + others + ')' : 'Why not the wrong answers (' + others + ')')) + '</button>' : '');
    }
    function toggleWhyNot(b) {
      var open = !store.get('whyNotOpen', false); store.set('whyNotOpen', open);
      var ul = b.previousElementSibling; if (ul) ul.classList.toggle('wn-open', open);
      b.setAttribute('aria-expanded', String(open));
      b.textContent = open ? 'Hide the other reasons' : (/is-wrong/.test(ul ? ul.innerHTML : '') ? 'Why not the others (' : 'Why not the wrong answers (') + b.getAttribute('data-n') + ')';
    }
    function bind(sel, fn) { var el = area.querySelector(sel); if (el) el.addEventListener('click', fn); }
    function setConf(v) {
      st.conf = st.conf === v ? null : v;
      area.querySelectorAll('.face--front [data-conf]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-conf') === st.conf)); });
    }
    function flip() { grabText(); if (!st.flipped && st.xwText && !isQuestion(cur().c)) saveExplain(cur().key, st.xwText); st.flipped = !st.flipped; draw(); refocus(); }
    function vigNext() { if (st.step === 0 && st.picks[0] != null) { st.step = 1; st.conf = null; draw(); refocus(); } }
    function choose(i) {
      var r = cur();
      if (isVig(r.c)) {
        if (st.picks[st.step] != null) return;
        st.picks[st.step] = i; st.confs[st.step] = st.conf;
        if (st.step < r.c.steps.length - 1) { draw(); refocus(); return; }
        st.chosen = i; st.flipped = true; st.conf = vigConf(st.confs);
        if (st.confs.some(function (cf, j) { return cf === 'sure' && st.picks[j] !== r.c.steps[j].answer; })) st.conf = 'sure';
      } else { st.chosen = i; st.flipped = true; }
      var ok = okNow(r.c);
      if (ok) stats.right++; else stats.wrong++;
      if (!ok && st.conf === 'sure') stats.sureMiss = (stats.sureMiss || 0) + 1;
      recordAttempt(r.key, ok, st.conf);
      if (o.mode === 'mistakes') {
        if (ok) { clearMistake(r.key); stats.cleared++; rateCard(r.key, st.conf && st.conf !== 'sure' ? 2 : 3); }
        else { addMistake(r.key, 'mistakes', st.conf); rateCard(r.key, 1); }
      } else if (!ok) addMistake(r.key, 'cards', st.conf);
      if (explainDue(ok, st.conf)) { st.xw = 'ask'; st.xwOrig = lastOutcome(r.key); }
      draw(); refocus();
    }
    function go(d) {
      var np = st.pos + d;
      if (np < 0 || np >= o.queue.length) return;
      st.pos = np; resetSt(); draw(); refocus();
    }
    function rate(g) {
      var r = cur(); if (!r) return;
      rateCard(r.key, g);
      if (!isQuestion(r.c)) recordAttempt(r.key, g > 1, g === 1 ? null : g === 2 ? 'unsure' : 'sure');
      stats.rated++; if (g === 1) stats.again++;
      resetSt();
      if (o.consume) {
        var k = o.queue.splice(st.pos, 1)[0];
        if (g === 1) o.queue.splice(Math.min(st.pos + 4, o.queue.length), 0, k);
      } else {
        st.pos++;
      }
      draw(); refocus();
    }
    function advanceMistake() {
      resetSt();
      o.queue.splice(st.pos, 1);
      draw(); refocus();
    }
    function refocus() { var fc = area.querySelector('#fc'); if (fc) fc.focus({ preventScroll: true }); }

    function onKey(e) {
      if (e.target.matches && e.target.matches('input, textarea, select')) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      var r = cur(); if (!r) return;
      var c = r.c, k = e.key;
      if (k === ' ' || k === 'Enter') {
        if (e.target.closest && e.target.closest('button, a, .gl') && e.target.id !== 'fc') return;
        if (st.flipped && st.xw === 'ask') { e.preventDefault(); xwShow(); return; }
        if (o.mode === 'mistakes' && st.flipped) { e.preventDefault(); advanceMistake(); return; }
        if (isVig(c) && !st.flipped) { if (st.step === 0 && st.picks[0] != null) { e.preventDefault(); vigNext(); } return; }
        if (c.choices && !st.flipped) return;
        e.preventDefault(); flip();
      } else if (k === 'ArrowRight') {
        if (st.xw === 'ask') return;
        if (o.mode === 'mistakes' && st.flipped) { e.preventDefault(); advanceMistake(); }
        else if (!o.consume) { e.preventDefault(); go(1); }
      } else if (k === 'ArrowLeft' && !o.consume) { e.preventDefault(); go(-1); }
      else if (isQuestion(c) && !st.flipped && /^[a-e]$/i.test(k)) {
        var qq = isVig(c) ? c.steps[st.step] : c, i = 'abcde'.indexOf(k.toLowerCase());
        if (i < qq.choices.length && !(isVig(c) && st.picks[st.step] != null)) { e.preventDefault(); choose(i); }
      } else if (isQuestion(c) && !st.flipped && confAsk() && /^[sug]$/i.test(k)) {
        e.preventDefault(); setConf({ s: 'sure', u: 'unsure', g: 'guess' }[k.toLowerCase()]);
      } else if (st.flipped && st.xw !== 'ask' && o.mode !== 'mistakes' && /^[1-4]$/.test(k)) { e.preventDefault(); rate(parseInt(k, 10)); }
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
    return '<p class="kbd-help"><kbd>Space</kbd> flip' + (cases ? ' <kbd>A</kbd>\u2013<kbd>E</kbd> answer' + (confAsk() ? ' <kbd>S</kbd> <kbd>U</kbd> <kbd>G</kbd> sure, unsure, guessing' : '') : '') + ' <kbd>1</kbd>\u2013<kbd>4</kbd> rate Again, Hard, Good, Easy</p>';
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
        '<div id="card-area" aria-live="polite"></div>' + kbdHelp(deck.key === 'cases' || deck.key === 'vignettes') +
      '</div>';
    setView(key, html, null, { keepScroll: view.key === key });
    document.title = 'Ch ' + ch.number + ' ' + deck.label.toLowerCase() + ' — PsychStudy Stahl';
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
    if (tl) tl.addEventListener('click', function () { var tp = teachPrefs(); tp.chs = [ch.id]; tp.counts = {}; tp.counts[deck.key === 'cases' ? 'mcq' : deck.key === 'vignettes' ? 'vig' : deck.key] = 'all'; tp.order = 'order'; tp.timer = 0; store.set('teachPrefs', tp); });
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
    document.title = 'Daily review — PsychStudy Stahl';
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
    var sureN = keys.filter(function (k) { return MISTAKES[k].sure; }).length;
    var list = keys.map(function (k) {
      var r = CARDS[k];
      var tp = topicOf(k);
      return '<li class="mk"><div class="mk__meta"><span class="kind c-case">Ch ' + r.ch.number + ', ' + esc(r.c.tag || 'Case') + '</span>' + (tp ? '<a href="#/topics/' + tp + '">' + esc(TOPIC[tp].label) + '</a>' : '') + '<span>Missed ' + plural(MISTAKES[k].n, 'time') + '</span>' + (MISTAKES[k].sure ? '<span class="tp__warn">Confident miss</span>' : '') + '</div>' +
        '<p class="mk__q">' + esc(plain(r.c.q)) + '</p><button class="link-btn" type="button" data-remove="' + esc(k) + '">Remove</button></li>';
    }).join('');
    var html = '<div class="wrap page">' +
      '<header class="page__head"><h1>Mistakes</h1><p>Every board question you answer incorrectly, in the decks, daily review or an exam, lands here. Answer it correctly to clear it. Questions you got wrong while sure come first: those are misconceptions, not slips.</p></header>' +
      (keys.length ? '<div class="deck-bar"><span class="deck-bar__count">' + plural(keys.length, 'question') + ' to revisit' + (sureN ? ', ' + plural(sureN, 'confident miss', 'confident misses') : '') + '</span><div class="deck-bar__right"><a class="btn btn--small" href="#/exam/mistakes">Quiz them as an exam</a><button class="link-btn" type="button" id="mk-clear">Clear all mistakes</button></div></div><div id="card-area" aria-live="polite"></div>' +
        '<details class="mk-list"><summary>See all ' + plural(keys.length, 'missed question') + '</summary><ul>' + list + '</ul></details>'
        : '<div class="empty"><h2>No mistakes yet</h2><p>Questions you get wrong will collect here so you can come back to them.</p><div class="empty__actions"><a class="btn btn--solid" href="#/exam">Take a practice exam</a><a class="btn" href="#/review">Daily review</a></div></div>') +
      '</div>';
    setView('mistakes', html);
    document.title = 'Mistakes — PsychStudy Stahl';
    if (!keys.length) return;
    var queue = shuffle(keys.slice()).sort(function (a, b) { return (MISTAKES[b].sure ? 1 : 0) - (MISTAKES[a].sure ? 1 : 0); });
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

  /* ---------- "explain why" prompts (33.0.0) ----------
     After a board question or vignette is answered in practice, the explanation can wait behind one prompt:
     say (or type) why the answer is right, then compare with the book's reasoning by ticking its key points.
     Pref explainAsk: 'smart' (default: when you were right but unsure or guessing, plus one in four of the
     rest), 'always', 'off'. A right answer whose reasoning matched none of the key points is re-recorded as a
     guess, so it stays in the weak spots. Typed text is kept per item in localStorage `explain`
     ({ t: text, d: day, r: matched|partly|missed }) and shown the next time the item comes up. */
  var EXPL = store.get('explain', {});
  var EXPL_MODES = [['smart', 'Smart'], ['always', 'Always'], ['off', 'Off']];
  function explainMode() { var m = store.get('explainAsk', 'smart'); return m === 'off' || m === 'always' ? m : 'smart'; }
  function explainDue(ok, conf) {
    var m = explainMode();
    if (m === 'off') return false;
    if (m === 'always') return true;
    if (!ok) return false;
    if (conf === 'unsure' || conf === 'guess') return true;
    var n = (store.get('explainN', 0) || 0) + 1; store.set('explainN', n);
    return n % 4 === 0;
  }
  function explainFlashDue(key) {          // mechanism flashcards: explain before flipping
    var m = explainMode(), r = CARDS[key];
    if (m === 'off' || !r || r.deck.key !== 'mech') return false;
    if (m === 'always') return true;
    var lo = lastOutcome(key);
    return !!lo && lo === lo.toLowerCase();   // smart: only cards you last got wrong
  }
  function saveExplain(key, text, rating) {
    var e = EXPL[key] || {};
    if (text) e.t = String(text).slice(0, 400);
    if (rating) e.r = rating;
    if (!e.t && !e.r) return;
    e.d = today(); EXPL[key] = e; store.set('explain', EXPL);
  }
  function setLastOutcome(key, ch) { var a = ATT[key]; if (!a || !a.h || !ch) return; a.h = a.h.slice(0, -1) + ch; store.set('att', ATT); }
  /* Up to three things the book's reasoning turns on: its bold terms first, then library names it mentions;
     terms already in the question are used only to fill up. */
  var KP_NAMES = null;
  function keyPoints(q) {
    var stem = plain(q.q).toLowerCase(), why = String(q.why || ''), text = plain(why), fresh = [], inStem = [], seen = {};
    function add(s) {
      s = plain(s).trim().replace(/[.,;:]+$/, ''); var k = s.toLowerCase();
      if (s.length < 2 || s.length > 70 || seen[k]) return;
      if (fresh.concat(inStem).some(function (x) { x = x.toLowerCase(); return x.indexOf(k) > -1 || k.indexOf(x) > -1; })) return;   // not "D2" beside "D2 antagonism"
      seen[k] = 1; (stem.indexOf(k) > -1 ? inStem : fresh).push(s);
    }
    why.replace(/\*\*(.+?)\*\*/g, function (m, b) { add(b); return m; });
    why.replace(XREF_RE, function (m, type, id, label) { if (type === 'drug' || type === 'target' || type === 'nt') add(xrefLabel(type, id, label)); return m; });
    if (fresh.length < 3) {
      if (!KP_NAMES) {
        KP_NAMES = [];
        (SP.targets || []).forEach(function (x) { if (x.short && x.short.length > 1) KP_NAMES.push(x.short); });
        (SP.nts || []).forEach(function (x) { KP_NAMES.push(x.name); });
        (SP.drugs || []).forEach(function (x) { KP_NAMES.push(String(x.name).replace(/\s*\([^)]*\)/g, '')); });
        KP_NAMES = KP_NAMES.filter(function (n) { return n && n.length > 1; }).sort(function (a, b) { return b.length - a.length; });
      }
      for (var i = 0; i < KP_NAMES.length && fresh.length < 3; i++) {
        var n = KP_NAMES[i];
        if (new RegExp('(^|[^A-Za-z0-9])' + escRe(n) + '(?![A-Za-z0-9])', 'i').test(text)) add(n);
      }
    }
    return fresh.concat(inStem).slice(0, 3);
  }
  SP.keyPoints = keyPoints;   // for tests
  function explainAskHTML(key, q, step) {
    var last = EXPL[key] && EXPL[key].t;
    return '<div class="xw xw--ask"><p class="xw__q"><b>Explain why.</b> Before the explanation: why is <b>' + LETTERS[q.answer] + '</b> the answer' + (step ? ' to step ' + step : '') + '?</p>' +
      (last ? '<p class="xw__last"><b>Last time you wrote:</b> ' + esc(last) + '</p>' : '') +
      '<textarea class="xw__text" id="xw-text" rows="3" maxlength="400" aria-label="Your explanation (optional)" placeholder="Say it to yourself, or type a line (optional)"></textarea>' +
      '<p class="xw__go"><button class="btn btn--solid" type="button" id="xw-show">Show the book’s reasoning</button></p></div>';
  }
  /* x: { text, pts: key points, ticks: {i: 1}, rated: matched|partly|missed|null } */
  function explainDoneHTML(x) {
    var n = x.pts.length, got = Object.keys(x.ticks || {}).length;
    var verdict = !x.rated ? '' : x.rated === 'matched' ? 'Your reasoning matched.' : x.rated === 'partly' ? 'Partly there' + (n ? ' (' + got + ' of ' + n + ')' : '') + '.' : 'Reasoning missed: this one is recorded as a guess, so it stays in your weak spots.';
    return '<div class="xw xw--done">' + (x.text ? '<p class="xw__mine"><b>Your explanation:</b> ' + esc(x.text) + '</p>' : '') +
      (n ? '<p class="xw__label">Did your reasoning include these?</p><ul class="xw__pts">' + x.pts.map(function (p, i) {
          return '<li><label><input type="checkbox" data-xp="' + i + '"' + (x.ticks && x.ticks[i] ? ' checked' : '') + '><span>' + esc(p) + '</span></label></li>';
        }).join('') + '</ul><p class="xw__rate"><button class="btn btn--small" type="button" data-xr="missed" aria-pressed="' + (x.rated === 'missed') + '">None of these</button></p>'
        : '<p class="xw__label">How did your reasoning compare?</p><p class="xw__rate">' + [['matched', 'Matched'], ['partly', 'Partly'], ['missed', 'Missed']].map(function (o) {
          return '<button class="btn btn--small" type="button" data-xr="' + o[0] + '" aria-pressed="' + (x.rated === o[0]) + '">' + o[1] + '</button>';
        }).join('') + '</p>') +
      '<p class="xw__verdict' + (x.rated === 'missed' ? ' is-missed' : '') + '" aria-live="polite">' + verdict + '</p></div>';
  }

  /* ---------- quiz runner (33.0.0): reasoning drill and warm-ups ----------
     A plain, one-at-a-time runner. Items:
       { type: 'mcq', q: { q, choices, answer, why, whyNot, pages, chain, stem, lead }, tag, src, key }
       { type: 'flash', card: { q, a }, key, tag, src }      rated Again/Hard/Good/Easy (o.rate)
       { type: 'blank', text, tag, src }                     a high-yield point with its bold facts hidden
     o.answer(item, ok, pick) is called once per item; o.done(results) returns the closing HTML. */
  function Quiz(area, items, o) {
    var pos = 0, st = { pick: null, shown: false }, results = [];
    function cur() { return items[pos]; }
    function chainHTML(ch) { return ch && ch.length ? '<ol class="chain" aria-label="Reasoning chain">' + ch.map(function (x) { return '<li>' + fmt(x) + '</li>'; }).join('') + '</ol>' : ''; }
    function settle(ok, extra) { var it = cur(); results[pos] = { it: it, ok: ok }; if (o.answer) o.answer(it, ok, extra); }
    function draw() {
      if (pos >= items.length) { area.innerHTML = o.done(results); if (o.bindDone) o.bindDone(area, results); return; }
      var it = cur(), body = '', nav = '';
      var meta = '<p class="exam-q__meta">' + (pos + 1) + ' of ' + items.length + (it.tag ? ' · ' + esc(it.tag) : '') + (it.src ? ' · ' + esc(it.src) : '') + '</p>';
      if (it.type === 'mcq') {
        var q = it.q, done = st.pick != null;
        body = (q.stem ? '<p class="exam-q__stem vig__stem">' + fmt(q.stem) + '</p>' : '') + (q.lead ? '<p class="vig__lead">' + fmt(q.lead) + '</p>' : '') + '<p class="exam-q__stem">' + fmt(q.q) + '</p>';
        if (!done) {
          body += '<ul class="choices">' + q.choices.map(function (c, i) { return '<li><button class="choice" type="button" data-pick="' + i + '"><span class="choice__key">' + LETTERS[i] + '</span><span>' + fmt(c) + '</span></button></li>'; }).join('') + '</ul>';
        } else {
          var ok = st.pick === q.answer;
          body += '<p class="verdict ' + (ok ? 'is-right">Correct' : 'is-wrong">Not quite. You chose ' + LETTERS[st.pick]) + '</p><ul class="choices choices--static wn-open">' + q.choices.map(function (c, i) {
            var cls = i === q.answer ? ' is-correct' : (i === st.pick ? ' is-wrong' : '');
            var note = i === q.answer ? '<span class="choice__note">Correct answer</span>' : (i === st.pick ? '<span class="choice__note">Your answer</span>' : '');
            return '<li><div class="choice' + cls + '"><span class="choice__key">' + LETTERS[i] + '</span><span class="choice__body"><span>' + fmt(c) + note + '</span>' + (i === q.answer ? '' : whyNotLine(q, i, i === st.pick)) + '</span></div></li>';
          }).join('') + '</ul>' + chainHTML(q.chain) + whyBlock(q);
        }
      } else if (it.type === 'flash') {
        body = '<p class="exam-q__stem">' + fmt(it.card.q) + '</p>' + (st.shown ? '<div class="quiz__a"><p class="face__a">' + fmt(it.card.a) + '</p></div>' : '');
        nav = st.shown ? '<div class="rate" role="group" aria-label="How well did you know this?">' + [[1, 'Again'], [2, 'Hard'], [3, 'Good'], [4, 'Easy']].map(function (g) {
          return '<button class="btn rate__b rate__b--' + g[0] + '" type="button" data-rate="' + g[0] + '"><span>' + g[1] + '</span><small>' + ivLabel(srsNext(SRS[it.key], g[0]).i) + '</small></button>';
        }).join('') + '</div>' : '<button class="btn btn--solid" type="button" id="qz-show">Show answer</button>';
      } else {
        body = '<p class="exam-q__stem quiz__blank' + (st.shown ? ' is-open' : '') + '">' + fmt(it.text) + '</p>' +
          (st.shown ? '' : '<p class="face__hint">Recall each hidden fact, then tap it or press Space to check.</p>');
        nav = st.shown ? '<div class="quiz__self"><button class="btn" type="button" data-self="0">Missed it</button><button class="btn btn--solid" type="button" data-self="1">Got it</button></div>' : '<button class="btn btn--solid" type="button" id="qz-show">Show the hidden facts</button>';
      }
      if (it.type === 'mcq' && st.pick != null) nav = '<button class="btn btn--solid" type="button" id="qz-next">' + (pos < items.length - 1 ? 'Next' : 'Finish') + '</button>';
      area.innerHTML = '<div class="exam-q quiz c-' + (it.css || 'case') + '" id="qz" tabindex="-1">' + meta + body + (nav ? '<div class="quiz__nav">' + nav + '</div>' : '') + '</div>';
      var box = area.querySelector('#qz');
      linkTerms(box, { skip: '.choice, .verdict, .exam-q__meta, .chain, .quiz__blank' });
      box.addEventListener('click', onClick);
    }
    function next() { pos++; st = { pick: null, shown: false }; draw(); var b = area.querySelector('#qz'); if (b) { b.focus({ preventScroll: true }); var top = b.getBoundingClientRect().top + window.pageYOffset - headerH() - 12; if (window.pageYOffset > top) window.scrollTo(0, top); } }
    function pick(i) { var it = cur(); if (it.type !== 'mcq' || st.pick != null || i >= it.q.choices.length) return; st.pick = i; settle(i === it.q.answer, i); draw(); var b = area.querySelector('#qz-next'); if (b) b.focus({ preventScroll: true }); }
    function show() { st.shown = true; draw(); }
    function rate(g) { var it = cur(); settle(g > 1, g); next(); }
    function self(v) { settle(!!v); next(); }
    function onClick(e) {
      var b;
      if ((b = e.target.closest('[data-pick]'))) return pick(parseInt(b.getAttribute('data-pick'), 10));
      if (e.target.closest('#qz-next')) return next();
      if (e.target.closest('#qz-show') || (cur().type === 'blank' && !st.shown && e.target.closest('.quiz__blank strong'))) return show();
      if ((b = e.target.closest('[data-rate]'))) return rate(parseInt(b.getAttribute('data-rate'), 10));
      if ((b = e.target.closest('[data-self]'))) return self(b.getAttribute('data-self') === '1');
    }
    function onKey(e) {
      if (e.target.matches && e.target.matches('input, textarea, select')) return;
      if (e.metaKey || e.ctrlKey || e.altKey || pos >= items.length) return;
      var it = cur(), k = e.key;
      if (it.type === 'mcq' && st.pick == null && /^[a-e]$/i.test(k)) { e.preventDefault(); pick('abcde'.indexOf(k.toLowerCase())); }
      else if (k === ' ' || k === 'Enter' || k === 'ArrowRight') {
        if ((k === ' ' || k === 'Enter') && e.target.closest && e.target.closest('button, a, .gl')) return;
        if (it.type === 'mcq') { if (st.pick != null) { e.preventDefault(); next(); } }
        else if (!st.shown) { e.preventDefault(); show(); }
      }
      else if (it.type === 'flash' && st.shown && /^[1-4]$/.test(k)) { e.preventDefault(); rate(parseInt(k, 10)); }
      else if (it.type === 'blank' && st.shown && /^[yn]$/i.test(k)) { e.preventDefault(); self(k.toLowerCase() === 'y'); }
    }
    document.addEventListener('keydown', onKey);
    draw();
    return { destroy: function () { document.removeEventListener('keydown', onKey); } };
  }
  function scoreLine(results) { var r = 0; results.forEach(function (x) { if (x && x.ok) r++; }); return { right: r, n: results.length }; }

  /* ---------- mechanism-reasoning drill (33.0.0) ----------
     Questions come from js/reason.js (built from the library and data/mechgrid.js). localStorage `reason` keeps
     the last 8 outcomes of every question as a string of R (right) and W (wrong), newest last. Missed questions
     stay out of the book-question Mistakes pile: they have their own "Retry missed" and feed the daily warm-up. */
  var REASON = store.get('reason', {});
  function reasonBank() { return SP.reason ? SP.reason.all() : { items: [], byKey: {}, mechs: [], kinds: [] }; }
  function recordReason(key, ok) { REASON[key] = ((REASON[key] || '') + (ok ? 'R' : 'W')).slice(-8); store.set('reason', REASON); }
  function reasonLast(key) { var h = REASON[key]; return h ? h.charAt(h.length - 1) : ''; }
  function reasonMissed() { return reasonBank().items.filter(function (it) { return reasonLast(it.key) === 'W'; }); }
  function reasonStats(list) { var s = { total: list.length, tried: 0, right: 0 }; list.forEach(function (it) { var l = reasonLast(it.key); if (l) { s.tried++; if (l === 'R') s.right++; } }); return s; }
  function reasonItem(it) { return { type: 'mcq', q: it, key: it.key, tag: it.tag, css: 'mech', reason: true }; }
  function reasonPrefs() {
    var p = store.get('reasonPrefs', null) || {};
    if (!Array.isArray(p.kinds) || !p.kinds.length) p.kinds = reasonBank().kinds.map(function (k) { return k.id; });
    p.fam = p.fam || 'all'; p.ch = p.ch || 'all'; p.n = p.n === 20 ? 20 : 10;
    return p;
  }
  function reasonPool(p) {
    return reasonBank().items.filter(function (it) {
      if (p.kinds.indexOf(it.kind) < 0) return false;
      if (p.ch !== 'all' && it.chs.indexOf(p.ch) < 0) return false;
      if (p.fam !== 'all') { var d = it.drug && byId(SP.drugs, it.drug); if (!d || familyOf(d).id !== p.fam) return false; }
      return true;
    });
  }
  /* A session: missed questions first (up to half), then unseen, then the rest; kinds take turns, and one
     mechanism-and-effect pairing appears once (twelve tricyclics would otherwise ask the same thing). */
  function reasonPick(pool, n) {
    var byKind = {}, order = [], out = [], sig = {};
    function rank(it) { var l = reasonLast(it.key); return l === 'W' ? 0 : !l ? 1 : 2; }
    shuffle(pool.slice()).sort(function (a, b) { return rank(a) - rank(b); }).forEach(function (it) { (byKind[it.kind] = byKind[it.kind] || []).push(it); if (order.indexOf(it.kind) < 0) order.push(it.kind); });
    shuffle(order);
    var guard = 0, missed = 0;
    while (out.length < n && guard++ < 4000) {
      var k = order[guard % order.length], list = byKind[k];
      if (!list || !list.length) { if (order.every(function (x) { return !byKind[x].length; })) break; continue; }
      var it = list.shift(), s = it.kind + '|' + (it.mech || it.target || it.circuit) + '|' + (it.kind === 'se' || it.kind === 'cmp' ? it.key.split('/')[3] || '' : it.kind === 'spot' ? it.key.split('/')[2] : it.key);
      if (sig[s]) continue;
      if (reasonLast(it.key) === 'W') { if (missed >= Math.ceil(n / 2)) { list.push(it); if (list.every(function (x) { return reasonLast(x.key) === 'W'; })) byKind[k] = []; continue; } missed++; }
      sig[s] = 1; out.push(it);
    }
    return shuffle(out);
  }
  var reasonSession = null;
  function reasonDoneHTML(results) {
    var s = scoreLine(results), wrong = results.filter(function (x) { return x && !x.ok; });
    return '<div class="empty"><h2>' + s.right + ' of ' + s.n + ' right</h2><p>' + (wrong.length ? plural(wrong.length, 'question') + ' to retry: ' + wrong.slice(0, 4).map(function (x) { return esc(plain(x.it.q.chain ? x.it.q.chain.slice(0, 2).join(' → ') : x.it.tag)); }).join('; ') + (wrong.length > 4 ? '…' : '') + '.' : 'Every chain held. Try a different kind or drug type next.') + '</p>' +
      '<div class="empty__actions"><a class="btn btn--solid" href="#/reason" data-rs-again>Another round</a>' + (reasonMissed().length ? '<a class="btn" href="#/reason/missed">Retry missed (' + reasonMissed().length + ')</a>' : '') + '<a class="btn" href="#/topics">Weak-spot map</a></div></div>';
  }
  function renderReason(arg, arg2) {
    var bank = reasonBank(), p = reasonPrefs();
    if (!bank.items.length) return renderMissing();
    var preset = null;
    if (arg === 'missed') preset = { label: 'Retry missed', items: shuffle(reasonMissed()).slice(0, 20) };
    else if (arg === 'drug' && byId(SP.drugs, arg2)) preset = { label: byId(SP.drugs, arg2).name, items: shuffle(bank.items.filter(function (it) { return it.drug === arg2 || it.drug2 === arg2; })).slice(0, 20) };
    var fams = (SP.drugFamilies || []).filter(function (f) { return bank.items.some(function (it) { var d = it.drug && byId(SP.drugs, it.drug); return d && familyOf(d).id === f.id; }); });
    var missed = reasonMissed().length, all = reasonStats(bank.items);
    function kindRows() {
      return bank.kinds.map(function (k) {
        var s = reasonStats(bank.items.filter(function (it) { return it.kind === k.id; })), v = s.tried >= 3 ? s.right / s.tried : null;
        return '<li class="rs-row is-' + strengthBand(v) + '"><span class="rs-row__name">' + esc(k.label) + '</span><span class="rs-row__bar" aria-hidden="true"><span style="width:' + (v == null ? 0 : Math.round(v * 100)) + '%"></span></span><span class="rs-row__n">' + (v == null ? (s.tried ? s.tried + ' tried' : 'Not tried') : Math.round(v * 100) + '% of ' + s.tried) + '</span></li>';
      }).join('');
    }
    function mechRows() {
      var rows = bank.mechs.map(function (m) {
        var s = reasonStats(bank.items.filter(function (it) { return it.mech === m.id; }));
        return { m: m, s: s, v: s.tried >= 3 ? s.right / s.tried : null };
      }).filter(function (x) { return x.v != null; }).sort(function (a, b) { return a.v - b.v; });
      if (!rows.length) return '<p class="muted">Strength by mechanism appears once you have answered at least three questions on a mechanism.</p>';
      return '<ul class="rs-rows">' + rows.map(function (x) {
        return '<li class="rs-row is-' + strengthBand(x.v) + '"><span class="rs-row__name">' + esc(x.m.label) + '</span><span class="rs-row__bar" aria-hidden="true"><span style="width:' + Math.round(x.v * 100) + '%"></span></span><span class="rs-row__n">' + Math.round(x.v * 100) + '% of ' + x.s.tried + '</span></li>';
      }).join('') + '</ul>';
    }
    var html = '<div class="wrap page reason-page">' +
      '<header class="page__head"><h1>Mechanism reasoning</h1><p>Practise the chain the book teaches: drug → action at a target → pathway → effect. ' + bank.items.length + ' questions built from the drug, receptor and circuit libraries; every answer shows its chain and a book page. These do not touch your Mistakes pile or review schedule.</p></header>' +
      '<div class="tb rs-setup"' + (preset ? ' hidden' : '') + '>' +
        '<section class="tb__sec"><h2 class="tb__h">Question kinds</h2><div class="fam-chips rs-kinds">' + bank.kinds.map(function (k) {
          return '<button type="button" class="filter" data-kind="' + k.id + '" aria-pressed="' + (p.kinds.indexOf(k.id) > -1) + '" title="' + esc(k.blurb) + '">' + esc(k.label) + '</button>'; }).join('') + '</div></section>' +
        '<section class="tb__sec rs-opts"><label class="select"><span>Drug type</span><select id="rs-fam"><option value="all">All types</option>' + fams.map(function (f) { return '<option value="' + f.id + '"' + (p.fam === f.id ? ' selected' : '') + '>' + esc(f.label) + '</option>'; }).join('') + '</select></label>' +
          '<label class="select"><span>Chapter</span><select id="rs-ch"><option value="all">All chapters</option>' + allChapters().map(function (ch) { return '<option value="' + ch.id + '"' + (p.ch === ch.id ? ' selected' : '') + '>Chapter ' + ch.number + '</option>'; }).join('') + '</select></label>' +
          '<div class="seg" role="radiogroup" aria-label="Questions">' + [10, 20].map(function (n) { return '<label><input type="radio" name="rs-n" value="' + n + '"' + (p.n === n ? ' checked' : '') + '><span>' + n + ' questions</span></label>'; }).join('') + '</div></section>' +
        '<div class="tb__go"><button class="btn btn--solid" type="button" id="rs-start">Start</button>' + (missed ? '<a class="btn" href="#/reason/missed" id="rs-missed">Retry missed (' + missed + ')</a>' : '') + '<p class="tb__sum" id="rs-count" aria-live="polite"></p></div>' +
      '</div>' +
      '<div id="rs-area" aria-live="polite"></div>' +
      '<section class="rs-stats"' + (preset ? ' hidden' : '') + '><h2>Your reasoning so far</h2><p class="muted">' + (all.tried ? all.tried + ' of ' + all.total + ' questions tried; ' + pct(all.right, all.tried) + '% right on the last attempt.' : 'Nothing answered yet.') + '</p><ul class="rs-rows">' + kindRows() + '</ul><h3>By mechanism, weakest first</h3>' + mechRows() + '</section></div>';
    setView('reason:' + (arg || '') + (arg2 || ''), html);
    document.title = 'Mechanism reasoning — ' + APP;
    var area = main.querySelector('#rs-area'), quiz = null;
    function count() { var n = reasonPool(p).length; main.querySelector('#rs-count').textContent = plural(n, 'question') + ' match'; main.querySelector('#rs-start').disabled = !n; }
    function run(items) {
      if (!items.length) { area.innerHTML = '<div class="empty"><h2>Nothing to ask</h2><p>' + (arg === 'missed' ? 'No missed reasoning questions right now.' : 'No questions for that choice yet.') + '</p><a class="btn btn--solid" href="#/reason">Open the drill</a></div>'; return; }
      main.querySelector('.rs-setup').hidden = true; main.querySelector('.rs-stats').hidden = true;
      if (quiz) quiz.destroy();
      quiz = Quiz(area, items.map(reasonItem), {
        answer: function (it, ok) { recordReason(it.key, ok); },
        done: reasonDoneHTML,
        bindDone: function (el) { var a = el.querySelector('[data-rs-again]'); if (a) a.addEventListener('click', function (e) { if (location.hash === '#/reason') { e.preventDefault(); view.key = null; route(); } }); }
      });
      window.scrollTo(0, 0);
    }
    view.cleanup = function () { if (quiz) quiz.destroy(); };
    if (preset) { run(preset.items); return; }
    function savePrefs() { store.set('reasonPrefs', p); count(); }
    main.querySelectorAll('[data-kind]').forEach(function (b) {
      b.addEventListener('click', function () {
        var k = b.getAttribute('data-kind'), i = p.kinds.indexOf(k);
        if (i > -1) { if (p.kinds.length === 1) return; p.kinds.splice(i, 1); } else p.kinds.push(k);
        b.setAttribute('aria-pressed', String(p.kinds.indexOf(k) > -1)); savePrefs();
      });
    });
    main.querySelector('#rs-fam').addEventListener('change', function (e) { p.fam = e.target.value; savePrefs(); });
    main.querySelector('#rs-ch').addEventListener('change', function (e) { p.ch = e.target.value; savePrefs(); });
    main.querySelectorAll('input[name="rs-n"]').forEach(function (i) { i.addEventListener('change', function () { p.n = parseInt(i.value, 10); savePrefs(); }); });
    main.querySelector('#rs-start').addEventListener('click', function () { run(reasonPick(reasonPool(p), p.n)); });
    count();
  }

  /* ---------- warm-ups (33.0.0) ----------
     Daily warm-up (#/warmup): six quick items — two flashcards (due first; rated into the review schedule),
     one high-yield point with its facts hidden, two board questions (mistakes, then weakest topics) and one
     reasoning question (missed first). Chapter warm-up (#/warmup/chNN): five board questions to try before
     reading; kept apart from attempts, mistakes and the schedule, with a before/after line once the same five
     are retaken. localStorage `warm`: { days: { dayNumber: [right, n] }, pre: { chNN: { d, keys, right, n, re: [right, n, d] } } }. */
  function warmData() { var w = store.get('warm', null) || {}; w.days = w.days || {}; w.pre = w.pre || {}; return w; }
  function weekStart() { return today() - ((new Date().getDay() + 6) % 7); }           // Monday
  function warmWeek() { var w = warmData(), s = weekStart(), out = []; for (var i = 0; i < 7; i++) out.push(w.days[s + i] || null); return out; }
  function practisedChapters() {
    var seen = {};
    Object.keys(SRS).concat(Object.keys(ATT)).forEach(function (k) { seen[k.split('/')[0]] = 1; });
    var chs = allChapters().filter(function (ch) { return seen[ch.id]; });
    return chs.length ? chs : allChapters();
  }
  function warmBuild() {
    var chs = practisedChapters(), ids = {}, items = [];
    chs.forEach(function (ch) { ids[ch.id] = 1; });
    function src(r) { return 'Ch ' + r.ch.number + ', ' + r.deck.short; }
    var flash = CARD_LIST.filter(function (r) { return ids[r.ch.id] && !isQuestion(r.c); });
    var due = shuffle(flash.filter(function (r) { return isDue(r.key); })).sort(function (a, b) { return SRS[a.key].d - SRS[b.key].d; });
    var fresh = shuffle(flash.filter(function (r) { return !SRS[r.key]; }));
    due.concat(fresh).concat(shuffle(flash.slice())).slice(0, 2).forEach(function (r) { items.push({ type: 'flash', card: r.c, key: r.key, tag: r.c.tag || r.deck.short, src: src(r), css: r.deck.css }); });
    var hy = [];
    chs.forEach(function (ch) { (ch.highYield || []).forEach(function (tp) { tp.items.forEach(function (txt) { if (/\*\*.+?\*\*/.test(txt)) hy.push({ type: 'blank', text: txt, tag: tp.topic, src: 'Ch ' + ch.number + ', High yield', css: 'hy' }); }); }); });
    if (hy.length) items.push(hy[Math.floor(Math.random() * hy.length)]);
    var qs = [], used = {};
    function addQ(k) { var r = CARDS[k]; if (qs.length >= 2 || used[k] || !r || r.deck.key !== 'cases') return; used[k] = 1; qs.push({ type: 'mcq', q: r.c, key: k, tag: r.c.tag || 'Board question', src: src(r), css: 'case' }); }
    mistakeKeys().forEach(addQ);
    weakestTopics(3).forEach(function (w) { shuffle(topicKeys(w.id, function (d) { return d === 'cases'; })).sort(function (a, b) { return (itemScore(a) == null ? 0.5 : itemScore(a)) - (itemScore(b) == null ? 0.5 : itemScore(b)); }).forEach(addQ); });
    shuffle(CARD_LIST.filter(function (r) { return ids[r.ch.id] && r.deck.key === 'cases'; })).forEach(function (r) { addQ(r.key); });
    items = items.concat(qs);
    var bank = reasonBank().items.filter(function (it) { return it.chs.some(function (c) { return ids[c]; }); });
    var pool = shuffle(bank.filter(function (it) { return reasonLast(it.key) === 'W'; }));
    if (!pool.length) pool = shuffle(bank.filter(function (it) { return !reasonLast(it.key); }));
    if (!pool.length) pool = shuffle(bank.slice());
    if (pool.length) items.push(reasonItem(pool[0]));
    return items;
  }
  function warmCardHTML() {
    var w = warmData(), t0 = w.days[today()], wk = warmWeek(), n = wk.filter(function (x) { return x; }).length, s = weekStart();
    var dots = wk.map(function (x, i) {
      return '<li class="' + (x ? 'is-done' : '') + (s + i === today() ? ' is-today' : '') + '"><span aria-hidden="true">' + 'MTWTFSS'.charAt(i) + '</span><span class="sr-only">' + ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][i] + (x ? ': done' : ': not done') + '</span></li>';
    }).join('');
    return '<section class="wrap home-section warm-card-wrap" aria-labelledby="warm-h"><div class="warm-card">' +
      '<div class="warm-card__txt"><h2 id="warm-h">Daily warm-up</h2><p>' + (t0 ? 'Done today: <b>' + t0[0] + ' of ' + t0[1] + '</b>. ' : 'Six quick items, about five minutes: flashcards, a high-yield fact, two board questions and one reasoning chain. ') + '<span class="warm-card__wk">' + plural(n, 'day') + ' this week</span></p></div>' +
      '<ol class="warm-week" aria-label="Warm-ups this week">' + dots + '</ol>' +
      '<a class="btn btn--solid" href="#/warmup">' + (t0 ? 'Go again' : 'Start warm-up') + '</a></div></section>';
  }
  function renderWarmup(chId) {
    if (chId) return renderPretest(chId);
    var items = warmBuild();
    var html = '<div class="wrap page warm-page"><header class="page__head"><h1>Daily warm-up</h1><p>Six quick items from the chapters you have been studying. Flashcard ratings go into your review schedule; a missed board question joins your mistakes.</p></header><div id="wu-area" aria-live="polite"></div></div>';
    setView('warmup', html);
    document.title = 'Daily warm-up — ' + APP;
    var quiz = Quiz(main.querySelector('#wu-area'), items, {
      answer: function (it, ok, extra) {
        if (it.type === 'flash') { rateCard(it.key, extra); recordAttempt(it.key, extra > 1, extra === 1 ? null : extra === 2 ? 'unsure' : 'sure'); }
        else if (it.reason) recordReason(it.key, ok);
        else if (it.type === 'mcq') { recordAttempt(it.key, ok, null); if (!ok) addMistake(it.key, 'warmup'); }
      },
      done: function (results) {
        var s = scoreLine(results), w = warmData();
        w.days[today()] = [s.right, s.n];
        Object.keys(w.days).forEach(function (d) { if (Number(d) < today() - 60) delete w.days[d]; });
        store.set('warm', w);
        var n = warmWeek().filter(function (x) { return x; }).length;
        return '<div class="empty"><h2>Warm-up done: ' + s.right + ' of ' + s.n + '</h2><p>' + plural(n, 'day') + ' this week. ' + (s.right === s.n ? 'A clean round.' : 'Anything you missed comes back in review, mistakes or the reasoning drill.') + '</p>' +
          '<div class="empty__actions"><a class="btn btn--solid" href="#/review">Daily review</a><a class="btn" href="#/reason">Reasoning drill</a><a class="btn" href="#/">Home</a></div></div>';
      }
    });
    view.cleanup = function () { quiz.destroy(); };
  }
  function chapterQStats(ch) {            // this chapter's board questions and vignettes: last outcome of each one tried
    var s = { tried: 0, right: 0 };
    deckKeys(ch, 'cases').concat(deckKeys(ch, 'vignettes')).forEach(function (k) { var l = lastOutcome(k); if (l) { s.tried++; if (l === l.toUpperCase()) s.right++; } });
    return s;
  }
  function pretestLine(ch) { var p = warmData().pre[ch.id]; return p ? 'Pre-test ' + p.right + '/' + p.n + (p.re ? ' → ' + p.re[0] + '/' + p.re[1] : '') : ''; }
  function renderPretest(chId) {
    var ch = chapter(chId);
    if (!ch || !(ch.cases || []).length) return renderMissing();
    var w = warmData(), pre = w.pre[ch.id], keys = deckKeys(ch, 'cases');
    function summary() {
      var p = warmData().pre[ch.id], now = chapterQStats(ch);
      if (!p) return '';
      return '<div class="pre-sum"><p class="pre-sum__row"><span class="pre-sum__cell"><span class="pre-sum__n">' + p.right + '/' + p.n + '</span><span>Before reading<br><small>' + esc(fmtDate(p.d * 86400000)) + '</small></span></span>' +
        (p.re ? '<span class="pre-sum__arrow" aria-hidden="true">→</span><span class="pre-sum__cell"><span class="pre-sum__n">' + p.re[0] + '/' + p.re[1] + '</span><span>Same five, retaken<br><small>' + esc(fmtDate(p.re[2] * 86400000)) + '</small></span></span>' : '') + '</p>' +
        '<p class="muted">' + (now.tried ? 'Now: ' + pct(now.right, now.tried) + '% on this chapter’s board questions and vignettes (' + now.tried + ' tried).' : 'Practise this chapter’s board questions and your current score will show here.') + '</p></div>';
    }
    var html = '<div class="wrap page warm-page"><header class="page__head"><p class="crumb"><a href="#/c/' + ch.id + '/high-yield">Chapter ' + ch.number + ': ' + esc(ch.short || ch.title) + '</a></p><h1>Test yourself first</h1>' +
      '<p>Five board questions from Chapter ' + ch.number + ' to try <b>before</b> you read it. Expect to miss some: trying first makes the reading stick. Nothing here counts toward your mistakes, weak spots or review schedule.</p></header>' +
      '<div id="pt-sum">' + summary() + '</div><div class="empty__actions pre-actions" id="pt-actions">' +
        (pre ? '<button class="btn btn--solid" type="button" id="pt-retake">Retake the same five</button><button class="btn" type="button" id="pt-new">Start a new pre-test</button>' : '<button class="btn btn--solid" type="button" id="pt-new">Start the pre-test</button>') +
        '<a class="btn" href="#/c/' + ch.id + '/high-yield">Chapter high yield</a></div><div id="pt-area" aria-live="polite"></div></div>';
    setView('pretest:' + ch.id, html);
    document.title = 'Ch ' + ch.number + ' pre-test — ' + APP;
    var quiz = null;
    function run(ks, retake) {
      main.querySelector('#pt-actions').hidden = true; main.querySelector('#pt-sum').hidden = true;
      if (quiz) quiz.destroy();
      quiz = Quiz(main.querySelector('#pt-area'), ks.map(function (k) { var r = CARDS[k]; return { type: 'mcq', q: r.c, key: k, tag: r.c.tag || 'Board question', src: 'Ch ' + ch.number + ' pre-test', css: 'case' }; }), {
        done: function (results) {
          var s = scoreLine(results), d = warmData();
          if (retake && d.pre[ch.id]) d.pre[ch.id].re = [s.right, s.n, today()];
          else d.pre[ch.id] = { d: today(), keys: ks, right: s.right, n: s.n };
          store.set('warm', d);
          return '<div class="empty"><h2>' + (retake ? 'Retake' : 'Pre-test') + ': ' + s.right + ' of ' + s.n + '</h2>' + summary() +
            '<p>' + (retake ? 'That is your before and after on the same five questions.' : 'Now read the chapter with these questions in mind, then come back and retake the same five.') + '</p>' +
            '<div class="empty__actions"><a class="btn btn--solid" href="#/c/' + ch.id + '/high-yield">Read Chapter ' + ch.number + '</a><a class="btn" href="#/c/' + ch.id + '/cards/cases">Board questions</a></div></div>';
        }
      });
    }
    view.cleanup = function () { if (quiz) quiz.destroy(); };
    var nw = main.querySelector('#pt-new'), rt = main.querySelector('#pt-retake');
    if (nw) nw.addEventListener('click', function () {
      var untried = shuffle(keys.filter(function (k) { return !ATT[k]; })), rest = shuffle(keys.filter(function (k) { return ATT[k]; }));
      run(untried.concat(rest).slice(0, 5), false);
    });
    if (rt) rt.addEventListener('click', function () { run(pre.keys.filter(function (k) { return CARDS[k]; }), true); });
  }

  /* ---------- topics and weak-spot map (24.0.0) ---------- */
  function confTableHTML(byConf, sureMiss) {
    var order = [['sure', 'Sure'], ['unsure', 'Unsure'], ['guess', 'Guessing'], ['none', 'Not marked']];
    var any = order.some(function (o) { return byConf[o[0]] && o[0] !== 'none'; });
    if (!any) return '';
    return '<section class="results-sec"><h2>Confidence</h2><p class="muted">When you are sure you should nearly always be right; guesses should be near chance. ' +
      (sureMiss ? '<b>' + plural(sureMiss, 'confident miss', 'confident misses') + '</b>: these are the misconceptions to fix first.' : 'No confident misses this time.') + '</p>' +
      '<div class="table-wrap"><table class="score-table"><thead><tr><th scope="col">You marked</th><th scope="col">Correct</th><th scope="col">Score</th></tr></thead><tbody>' +
      order.filter(function (o) { return byConf[o[0]]; }).map(function (o) {
        var v = byConf[o[0]], p = pct(v.ok, v.n);
        return '<tr><th scope="row">' + o[1] + '</th><td>' + v.ok + ' of ' + v.n + '</td><td class="bar-cell"><span class="score-bar"><span style="width:' + p + '%" class="' + (p >= 70 ? 'is-good' : p >= 50 ? 'is-mid' : 'is-low') + '"></span></span><span class="score-pct">' + p + '%</span></td></tr>';
      }).join('') + '</tbody></table></div></section>';
  }
  function chList(nums) { return nums.length ? 'Ch ' + nums.join(', ') : ''; }
  function topicTileHTML(s) {
    var tp = TOPIC[s.id], band = strengthBand(s.strength), v = s.strength == null ? null : Math.round(s.strength * 100);
    return '<li><a class="tp tp--' + band + '" href="#/topics/' + s.id + '" aria-label="' + esc(tp.label) + ': ' + (v == null ? 'not enough practice yet' : 'strength ' + v + '%') + ', ' + s.tried + ' of ' + s.total + ' practised' + (s.sureMiss ? ', ' + s.sureMiss + ' confident misses' : '') + '">' +
      '<span class="tp__name">' + esc(tp.label) + '</span>' +
      '<span class="tp__bar" aria-hidden="true"><span style="width:' + (v == null ? 0 : v) + '%"></span></span>' +
      '<span class="tp__meta"><b>' + (v == null ? '–' : v + '%') + '</b> · ' + s.tried + ' of ' + s.total + ' practised</span>' +
      '<span class="tp__chs">' + chList(s.chapters) + (s.sureMiss ? ' <span class="tp__warn">' + s.sureMiss + ' confident ' + (s.sureMiss === 1 ? 'miss' : 'misses') + '</span>' : '') + '</span></a></li>';
  }
  function renderTopics() {
    var sort = store.get('topicSort', 'book');
    var all = TOPICS.map(function (tp) { return topicStats(tp.id); });
    var weak = weakestTopics(3), tried = all.filter(function (s) { return s.tried; }).length;
    var body;
    if (sort === 'weak') {
      var sorted = all.slice().sort(function (a, b) {
        var x = a.strength == null ? 2 : a.strength, y = b.strength == null ? 2 : b.strength;
        return x - y || b.tried - a.tried || TOPIC[a.id].i - TOPIC[b.id].i;
      });
      body = '<ul class="tp-grid">' + sorted.map(topicTileHTML).join('') + '</ul>';
    } else {
      body = TOPIC_GROUPS.map(function (g) {
        return '<section class="tp-group"><h2>' + esc(g) + '</h2><ul class="tp-grid">' + all.filter(function (s) { return TOPIC[s.id].group === g; }).map(topicTileHTML).join('') + '</ul></section>';
      }).join('');
    }
    var lead = weak.length
      ? '<div class="banner tp-weak"><p><b>Weakest right now:</b> ' + weak.map(function (w) { return '<a href="#/topics/' + w.id + '">' + esc(TOPIC[w.id].label) + '</a> (' + Math.round(w.strength * 100) + '%)'; }).join(', ') + '.</p>' +
        '<div class="empty__actions"><a class="btn btn--solid" href="#/topics/' + weak[0].id + '/cards">Practise the weakest</a><button class="btn" type="button" id="tp-exam-weak">Exam on these topics</button></div></div>'
      : '<div class="banner tp-weak"><p>' + (tried ? 'Keep going: a topic gets a strength score once you have practised ' + MIN_TOPIC_DATA + ' of its items.' : 'Nothing practised yet. Rate flashcards or answer board questions anywhere in the app and this map fills in by topic, across all chapters.') + '</p></div>';
    var html = '<div class="wrap page topics-page">' +
      '<header class="page__head"><h1>Topics and weak spots</h1><p>The book teaches by chapter; boards and wards ask by topic. Every card and board question belongs to one of ' + TOPICS.length + ' topics that run across chapters. ' +
        'Strength is the share you got right on your last three tries of each item you have practised (flashcard ratings count: Again is a miss). Practising a topic mixes its chapters together, which makes the review stick better.</p></header>' +
      lead +
      '<div class="deck-bar"><div class="deck-bar__opts"><label class="select"><span>Order</span><select id="tp-sort"><option value="book"' + (sort === 'book' ? ' selected' : '') + '>By group</option><option value="weak"' + (sort === 'weak' ? ' selected' : '') + '>Weakest first</option></select></label></div>' +
        '<p class="tp-legend" aria-hidden="true"><span class="str-dot str-dot--low"></span>Below 60% <span class="str-dot str-dot--mid"></span>60–79% <span class="str-dot str-dot--good"></span>80% and up <span class="str-dot str-dot--none"></span>Not enough practice</p></div>' +
      body + '</div>';
    setView('topics', html);
    document.title = 'Topics and weak spots — PsychStudy Stahl';
    main.querySelector('#tp-sort').addEventListener('change', function (e) { store.set('topicSort', e.target.value); renderTopics(); });
    var we = main.querySelector('#tp-exam-weak');
    if (we) we.addEventListener('click', function () {
      var p = store.get('examPrefs', null) || {}; p.by = 'topics'; p.topics = weak.map(function (w) { return w.id; });
      store.set('examPrefs', p); location.hash = '#/exam';
    });
  }
  function renderTopic(id) {
    var tp = TOPIC[id]; if (!tp) return renderMissing();
    var s = topicStats(id), keys = topicKeys(id);
    var v = s.strength == null ? null : Math.round(s.strength * 100);
    var byCh = {};
    keys.forEach(function (k) {
      var r = CARDS[k], b = byCh[r.ch.id] || (byCh[r.ch.id] = { ch: r.ch, n: 0, tried: 0, sum: 0, decks: {} });
      b.n++; b.decks[r.deck.short] = (b.decks[r.deck.short] || 0) + 1;
      var sc = itemScore(k); if (sc != null) { b.tried++; b.sum += sc; }
    });
    var chRows = Object.keys(byCh).map(function (cid) { return byCh[cid]; }).sort(function (a, b) { return a.ch.number - b.ch.number; }).map(function (b) {
      var p = b.tried ? Math.round(b.sum / b.tried * 100) : null;
      return '<tr><th scope="row"><a href="#/c/' + b.ch.id + '/high-yield">Chapter ' + b.ch.number + ': ' + esc(b.ch.short || b.ch.title) + '</a></th><td>' + Object.keys(b.decks).map(function (d) { return b.decks[d] + ' ' + esc(d.toLowerCase()); }).join(', ') + '</td><td>' + b.tried + ' of ' + b.n + '</td>' +
        '<td class="bar-cell">' + (p == null ? '<span class="muted">–</span>' : '<span class="score-bar"><span style="width:' + p + '%" class="' + (p >= 80 ? 'is-good' : p >= 60 ? 'is-mid' : 'is-low') + '"></span></span><span class="score-pct">' + p + '%</span>') + '</td></tr>';
    }).join('');
    var fix = keys.filter(function (k) { var sc = itemScore(k); return sc != null && sc < 1; }).sort(function (a, b) {
      return (isConfidentMiss(b) - isConfidentMiss(a)) || itemScore(a) - itemScore(b) || ATT[b].t - ATT[a].t;
    }).slice(0, 12);
    var fixList = fix.map(function (k) {
      var r = CARDS[k];
      return '<li class="mk"><div class="mk__meta"><span class="kind c-' + r.deck.css + '">Ch ' + r.ch.number + ', ' + esc(r.deck.short) + '</span>' + (isConfidentMiss(k) ? '<span class="tp__warn">Confident miss</span>' : '<span>' + Math.round(itemScore(k) * 100) + '% on last tries</span>') + '</div>' +
        '<p class="mk__q"><a href="#/c/' + r.ch.id + '/cards/' + r.deck.key + '/' + r.c.id + '">' + esc(plain(r.c.q)) + '</a></p></li>';
    }).join('');
    var mkHere = mistakeKeys().filter(function (k) { return topicOf(k) === id; }).length;
    var html = '<div class="wrap page topic-page">' +
      '<header class="page__head"><p class="crumb"><a href="#/topics">Topics and weak spots</a> · ' + esc(tp.group) + '</p><h1>' + esc(tp.label) + '</h1>' +
        '<p>Covers ' + esc(tp.scope) + '. ' + plural(s.total, 'item') + ' from ' + (s.chapters.length === 1 ? 'Chapter ' + s.chapters[0] : 'Chapters ' + s.chapters.join(', ')) + ', including ' + plural(s.q, 'board question') + '.</p></header>' +
      '<div class="prog__tiles tp-tiles">' +
        '<div class="prog__tile tp--' + strengthBand(s.strength) + '"><span class="prog__n">' + (v == null ? '–' : v + '%') + '</span><span class="prog__label">strength</span><span class="prog__sub">' + (v == null ? 'Practise ' + MIN_TOPIC_DATA + ' items to see it' : 'Right on your last tries') + '</span></div>' +
        '<div class="prog__tile"><span class="prog__n">' + s.tried + '</span><span class="prog__label">practised</span><span class="prog__sub">of ' + s.total + ' items</span></div>' +
        '<div class="prog__tile"><span class="prog__n">' + s.mastered + '</span><span class="prog__label">mastered</span><span class="prog__sub">' + s.due + ' due today</span></div>' +
        '<div class="prog__tile"><span class="prog__n">' + s.sureMiss + '</span><span class="prog__label">confident misses</span><span class="prog__sub">' + plural(mkHere, 'question') + ' in mistakes</span></div>' +
      '</div>' +
      '<div class="empty__actions tp-actions"><a class="btn btn--solid" href="#/topics/' + id + '/cards">Practise this topic</a>' +
        (s.q ? '<a class="btn" href="#/exam/topic/' + id + '">Exam on this topic (' + s.q + ' questions)</a>' : '') + '</div>' +
      (fix.length ? '<section class="results-sec"><h2>Items to fix</h2><p class="muted">Confident misses first, then the items you get wrong most. Open one to see it in its deck.</p><ul class="mk-list tp-fix">' + fixList + '</ul></section>' : '') +
      '<section class="results-sec"><h2>Where it comes up</h2><div class="table-wrap"><table class="score-table"><thead><tr><th scope="col">Chapter</th><th scope="col">Items</th><th scope="col">Practised</th><th scope="col">Strength</th></tr></thead><tbody>' + chRows + '</tbody></table></div></section>' +
      '</div>';
    setView('topic:' + id, html);
    document.title = tp.label + ' — PsychStudy Stahl';
  }
  /* Topic practice: interleaved across chapters. Default session = weak items, then due, then new, shuffled
     inside each band so the chapters mix; "All, shuffled" walks the whole topic. */
  function renderTopicCards(id) {
    var tp = TOPIC[id]; if (!tp) return renderMissing();
    var prefs = store.get('topicPrefs', { mode: 'weak', size: 20 });
    var keys = topicKeys(id);
    var queue;
    if (prefs.mode === 'all') queue = shuffle(keys.slice());
    else {
      var weakK = [], dueK = [], newK = [];
      keys.forEach(function (k) { var sc = itemScore(k); if (sc != null && sc < 1) weakK.push(k); else if (isDue(k)) dueK.push(k); else if (!SRS[k]) newK.push(k); });
      weakK.sort(function (a, b) { return (isConfidentMiss(b) - isConfidentMiss(a)) || itemScore(a) - itemScore(b); });
      queue = weakK.concat(shuffle(dueK), shuffle(newK));
      if (prefs.size) queue = queue.slice(0, prefs.size);
      queue = shuffle(queue);
    }
    var sizeOpts = [10, 20, 40, 0].map(function (n) { return '<option value="' + n + '"' + (prefs.size === n ? ' selected' : '') + '>' + (n ? n + ' items' : 'No limit') + '</option>'; }).join('');
    var html = '<div class="wrap page">' +
      '<header class="page__head"><p class="crumb"><a href="#/topics">Topics and weak spots</a> · <a href="#/topics/' + id + '">' + esc(tp.label) + '</a></p><h1>Practise: ' + esc(tp.label) + '</h1>' +
        '<p>Cards and board questions from ' + (topicStats(id).chapters.length > 1 ? 'every chapter that covers this topic, mixed together' : 'this topic') + '. Ratings update your daily-review schedule as usual.</p></header>' +
      '<div class="deck-bar"><div class="deck-bar__opts">' +
        '<label class="select"><span>Show</span><select id="tc-mode"><option value="weak"' + (prefs.mode !== 'all' ? ' selected' : '') + '>Weak, due and new first</option><option value="all"' + (prefs.mode === 'all' ? ' selected' : '') + '>All items, shuffled</option></select></label>' +
        (prefs.mode !== 'all' ? '<label class="select"><span>Session</span><select id="tc-size">' + sizeOpts + '</select></label>' : '') +
      '</div><span class="deck-bar__count">' + plural(queue.length, 'item') + '</span></div>' +
      '<div id="card-area" aria-live="polite"></div>' + kbdHelp(true) + '</div>';
    setView('topic-cards:' + id, html);
    document.title = 'Practise ' + tp.label + ' — PsychStudy Stahl';
    var player = Player(main.querySelector('#card-area'), {
      queue: queue, consume: prefs.mode !== 'all', mode: 'srs', source: true, topicTag: false,
      done: function (stats) {
        var s = topicStats(id);
        return '<div class="empty"><h2>' + (stats.rated || stats.right || stats.wrong ? 'Session done' : 'Nothing to practise') + '</h2><p>' +
          (s.strength != null ? 'Strength in ' + esc(tp.label) + ' is now ' + Math.round(s.strength * 100) + '%. ' : '') +
          (stats.sureMiss ? plural(stats.sureMiss, 'confident miss', 'confident misses') + ' this round; they come back first next time. ' : '') + '</p>' +
          '<div class="empty__actions"><button class="btn btn--solid" type="button" data-rerender>Another round</button>' + (s.q ? '<a class="btn" href="#/exam/topic/' + id + '">Exam on this topic</a>' : '') + '<a class="btn" href="#/topics">All topics</a></div></div>';
      }
    });
    view.cleanup = function () { player.destroy(); };
    main.querySelector('#tc-mode').addEventListener('change', function (e) { var p = store.get('topicPrefs', { mode: 'weak', size: 20 }); p.mode = e.target.value; store.set('topicPrefs', p); renderTopicCards(id); });
    var sz = main.querySelector('#tc-size');
    if (sz) sz.addEventListener('change', function (e) { var p = store.get('topicPrefs', { mode: 'weak', size: 20 }); p.size = parseInt(e.target.value, 10); store.set('topicPrefs', p); renderTopicCards(id); });
  }

  /* ---------- exam mode ---------- */
  var SECS_PER_Q = 90;
  function examVig() { return store.get('examVig', true); }
  function examDeck(d) { return d === 'cases' || (d === 'vignettes' && examVig()); }
  function caseKeys(chIds) {
    var out = [];
    chIds.forEach(function (id) { var ch = chapter(id); if (ch) { out = out.concat(deckKeys(ch, 'cases')); if (examVig()) out = out.concat(deckKeys(ch, 'vignettes')); } });
    return out;
  }
  function weightOf(keys) { var n = 0; keys.forEach(function (k) { n += qWeight(k); }); return n; }
  function takeQ(keys, n) { var out = [], w = 0; for (var i = 0; i < keys.length && w < n; i++) { out.push(keys[i]); w += qWeight(keys[i]); } return out; }
  function renderExamSetup() {
    var chs = allChapters();
    var active = store.get('exam', null);
    var hist = store.get('examHistory', []);
    var prefs = store.get('examPrefs', null) || {};
    if (!prefs.chapters) prefs.chapters = chs.map(function (c) { return c.id; });
    if (!prefs.topics) prefs.topics = [];
    if (prefs.count == null) prefs.count = 20;
    if (prefs.timed == null) prefs.timed = true;
    if (['chapters', 'topics', 'mistakes'].indexOf(prefs.by) < 0) prefs.by = 'chapters';
    var mkQ = mistakeKeys().filter(function (k) { return examDeck(CARDS[k].deck.key); });
    var mkSure = mkQ.filter(function (k) { return MISTAKES[k].sure; }).length;
    var weak = weakestTopics(3);
    var tStats = {}; TOPICS.forEach(function (tp) { tStats[tp.id] = topicStats(tp.id); });
    var srcSeg = [['chapters', 'Chapters'], ['topics', 'Topics'], ['mistakes', 'My mistakes']].map(function (o) {
      return '<label><input type="radio" name="by" value="' + o[0] + '"' + (prefs.by === o[0] ? ' checked' : '') + '><span>' + o[1] + '</span></label>';
    }).join('');
    var topicBoxes = TOPIC_GROUPS.map(function (g) {
      return '<div class="topic-pick"><p class="topic-pick__g">' + esc(g) + '</p>' + TOPICS.filter(function (tp) { return tp.group === g; }).map(function (tp) {
        var s = tStats[tp.id], band = strengthBand(s.strength);
        return '<label class="check"><input type="checkbox" name="tp" value="' + tp.id + '"' + (prefs.topics.indexOf(tp.id) > -1 ? ' checked' : '') + (s.q ? '' : ' disabled') + '> ' + esc(tp.label) +
          ' <span class="muted">(' + plural(s.q, 'question') + ')</span>' + (band !== 'none' ? ' <span class="str-dot str-dot--' + band + '" title="Your strength: ' + Math.round(s.strength * 100) + '%"><span class="sr-only">your strength ' + Math.round(s.strength * 100) + '%</span></span>' : '') + '</label>';
      }).join('') + '</div>';
    }).join('');
    var html = '<div class="wrap page exam-setup">' +
      '<header class="page__head"><h1>Board-style exam</h1><p>Single-best-answer board questions drawn at random from the chapters or topics you choose, or from your own mistakes. Answer choices are shuffled. Timed exams allow ' + SECS_PER_Q + ' seconds per question, about board pace.</p></header>' +
      (active ? '<div class="banner"><p>You have an exam in progress: ' + plural(active.items.length, 'question') + ', ' + active.items.filter(function (x) { return x.a != null; }).length + ' answered.</p><div class="empty__actions"><a class="btn btn--solid" href="#/exam/run">Resume exam</a><button class="btn" type="button" id="ex-discard">Discard it</button></div></div>' : '') +
      '<form class="exam-form" id="ex-form" onsubmit="return false">' +
        '<fieldset><legend>Build the exam from</legend><div class="seg seg--src">' + srcSeg + '</div></fieldset>' +
        '<fieldset data-src="chapters"><legend>Chapters</legend>' + chs.map(function (ch) {
          return '<label class="check"><input type="checkbox" name="ch" value="' + ch.id + '"' + (prefs.chapters.indexOf(ch.id) > -1 ? ' checked' : '') + '> Chapter ' + ch.number + ': ' + esc(ch.short || ch.title) + ' <span class="muted">(' + (ch.cases || []).length + ' questions' + ((ch.vignettes || []).length ? ', ' + plural(ch.vignettes.length, 'vignette') : '') + ')</span></label>';
        }).join('') + '</fieldset>' +
        '<fieldset data-src="topics"><legend>Topics</legend><p class="muted fs-note">Each topic pulls questions from every chapter that covers it, so one exam mixes chapters.' +
          (weak.length ? '' : ' Your strength per topic appears here once you have answered a few questions on it.') + '</p>' +
          '<div class="topic-tools">' + (weak.length ? '<button class="btn btn--small" type="button" id="ex-weak">Pick my ' + plural(weak.length, 'weakest topic') + '</button>' : '') +
          '<button class="link-btn" type="button" id="ex-tp-none">Clear</button><a class="link-btn" href="#/topics">See the weak-spot map</a></div>' + topicBoxes + '</fieldset>' +
        '<fieldset data-src="mistakes"><legend>Mistakes</legend>' +
          (mkQ.length ? '<p>' + plural(mkQ.length, 'missed question') + ' in your pile' + (mkSure ? ', ' + mkSure + ' of them confident misses' : '') + '. A correct answer in this exam clears the question from the pile.</p>' +
            '<label class="check"><input type="checkbox" id="ex-related"' + (prefs.related !== false ? ' checked' : '') + '> Add new questions on the same topics, so you meet the idea again in a different question</label>'
            : '<p>Your mistakes pile is empty. Questions you miss in the decks, daily review or an exam collect there.</p>') + '</fieldset>' +
        '<fieldset><legend>Questions</legend><div class="seg">' + [10, 20, 40, 0].map(function (n) {
          return '<label><input type="radio" name="count" value="' + n + '"' + (prefs.count === n ? ' checked' : '') + '><span>' + (n ? n : 'All') + '</span></label>';
        }).join('') + '</div></fieldset>' +
        '<fieldset><legend>Timing</legend><div class="seg">' +
          '<label><input type="radio" name="timed" value="1"' + (prefs.timed ? ' checked' : '') + '><span>Timed</span></label>' +
          '<label><input type="radio" name="timed" value="0"' + (!prefs.timed ? ' checked' : '') + '><span>Untimed</span></label>' +
        '</div></fieldset>' +
        '<label class="check"><input type="checkbox" id="ex-vig"' + (examVig() ? ' checked' : '') + '> Include two-step vignettes. Each counts as two questions; step 1 locks when you move on to step 2.</label>' +
        '<label class="check"><input type="checkbox" id="ex-conf"' + (confAsk() ? ' checked' : '') + '> Ask how sure I am on each question (sure, unsure, guessing). Confident misses are flagged in the results.</label>' +
        '<p class="exam-form__sum" id="ex-sum"></p>' +
        '<button class="btn btn--solid" type="button" id="ex-start">Start exam</button>' +
      '</form>' +
      (hist.length ? '<section class="exam-hist"><h2>Past exams</h2><div class="table-wrap"><table><thead><tr><th scope="col">Date</th><th scope="col">From</th><th scope="col">Score</th><th scope="col">Time</th><th scope="col"><span class="sr-only">Results</span></th></tr></thead><tbody>' +
        hist.map(function (h) {
          return '<tr><td>' + fmtDate(h.at) + '</td><td>' + esc(examSourceLabel(h)) + '</td><td><b>' + pct(h.score, h.total) + '%</b> (' + h.score + '/' + h.total + ')</td><td>' + fmtClock(h.used) + '</td><td><a href="#/exam/results/' + h.id + '">Results</a></td></tr>';
        }).join('') + '</tbody></table></div></section>' : '') +
      '</div>';
    setView('exam', html);
    document.title = 'Exam — PsychStudy Stahl';
    var form = main.querySelector('#ex-form');
    function checked(name) { return Array.prototype.map.call(form.querySelectorAll('input[name=' + name + ']:checked'), function (i) { return i.value; }); }
    function read() {
      var by = form.querySelector('input[name=by]:checked').value;
      var count = parseInt(form.querySelector('input[name=count]:checked').value, 10);
      var timed = form.querySelector('input[name=timed]:checked').value === '1';
      var rel = form.querySelector('#ex-related');
      var r = { by: by, chapters: checked('ch'), topics: checked('tp'), count: count, timed: timed, related: rel ? rel.checked : false, first: [], rest: [] };
      if (by === 'chapters') r.rest = caseKeys(r.chapters);
      else if (by === 'topics') r.topics.forEach(function (id) { r.rest = r.rest.concat(topicKeys(id, examDeck)); });
      else {
        r.first = mkQ.slice();
        if (r.related) {
          var seen = {}; mkQ.forEach(function (k) { seen[k] = 1; });
          var tps = {}; mkQ.forEach(function (k) { var tp = topicOf(k); if (tp) tps[tp] = 1; });
          Object.keys(tps).forEach(function (id) { topicKeys(id, examDeck).forEach(function (k) { if (!seen[k]) { seen[k] = 1; r.rest.push(k); } }); });
        }
      }
      r.pool = weightOf(r.first) + weightOf(r.rest);
      r.n = count ? Math.min(count, r.pool) : r.pool;
      return r;
    }
    function summary() {
      var r = read();
      form.querySelectorAll('[data-src]').forEach(function (f) { f.hidden = f.getAttribute('data-src') !== r.by; });
      var from = r.by === 'chapters' ? plural(r.chapters.length, 'chapter') : r.by === 'topics' ? plural(r.topics.length, 'topic') : 'your mistakes' + (r.related && r.rest.length ? ' and related questions' : '');
      var none = r.by === 'chapters' ? 'Choose at least one chapter.' : r.by === 'topics' ? 'Choose at least one topic.' : 'No missed questions to quiz yet.';
      main.querySelector('#ex-sum').textContent = r.pool ? plural(r.n, 'question') + ' from ' + from + (r.timed ? ', ' + fmtClock(r.n * SECS_PER_Q) + ' on the clock.' : ', no time limit.') : none;
      main.querySelector('#ex-start').disabled = !r.pool;
    }
    form.addEventListener('change', summary); summary();
    var wk = main.querySelector('#ex-weak');
    if (wk) wk.addEventListener('click', function () {
      var ids = weak.map(function (w) { return w.id; });
      form.querySelectorAll('input[name=tp]').forEach(function (i) { i.checked = ids.indexOf(i.value) > -1; });
      summary();
    });
    main.querySelector('#ex-tp-none').addEventListener('click', function () { form.querySelectorAll('input[name=tp]').forEach(function (i) { i.checked = false; }); summary(); });
    main.querySelector('#ex-conf').addEventListener('change', function (e) { store.set('confAsk', e.target.checked); });
    main.querySelector('#ex-vig').addEventListener('change', function (e) { store.set('examVig', e.target.checked); renderExamSetup(); });
    main.querySelector('#ex-start').addEventListener('click', function () {
      var r = read(); if (!r.pool) return;
      if (store.get('exam', null) && !window.confirm('Starting a new exam discards the one in progress. Continue?')) return;
      store.set('examPrefs', { by: r.by, chapters: r.by === 'chapters' ? r.chapters : prefs.chapters, topics: r.by === 'topics' ? r.topics : prefs.topics, count: r.count, timed: r.timed, related: r.related });
      var picks = takeQ(shuffle(r.first.slice()), r.n);
      picks = shuffle(picks.concat(takeQ(shuffle(r.rest.slice()), r.n - weightOf(picks))));
      var items = [];
      picks.forEach(function (k) {
        var c = CARDS[k].c;
        if (isVig(c)) c.steps.forEach(function (q, si) { items.push({ k: k, s: si, o: shuffle(q.choices.map(function (_, i) { return i; })), a: null, f: false }); });
        else items.push({ k: k, o: shuffle(c.choices.map(function (_, i) { return i; })), a: null, f: false });
      });
      var chIds = r.by === 'chapters' ? r.chapters : chs.filter(function (ch) { return picks.some(function (k) { return CARDS[k].ch.id === ch.id; }); }).map(function (ch) { return ch.id; });
      var exam = {
        id: 'e' + Date.now().toString(36), at: Date.now(), chapters: chIds, timed: r.timed,
        src: { by: r.by, topics: r.by === 'topics' ? r.topics : undefined, related: r.by === 'mistakes' ? r.related : undefined }, conf: confAsk(),
        limit: r.timed ? items.length * SECS_PER_Q : 0, cur: 0,
        items: items
      };
      store.set('exam', exam);
      location.hash = '#/exam/run';
    });
    var dis = main.querySelector('#ex-discard');
    if (dis) dis.addEventListener('click', function () { if (window.confirm('Discard the exam in progress?')) { store.del('exam'); renderExamSetup(); } });
  }
  function examSourceLabel(h) {
    var src = h.src || { by: 'chapters' };
    if (src.by === 'mistakes') return 'Mistakes' + (src.related ? ' and related questions' : '');
    if (src.by === 'topics') {
      var names = (src.topics || []).map(function (id) { return TOPIC[id] ? TOPIC[id].label : id; });
      return names.length > 2 ? names.slice(0, 2).join('; ') + ' and ' + (names.length - 2) + ' more' : names.join('; ');
    }
    return 'Ch ' + h.chapters.map(function (id) { var c = chapter(id); return c ? c.number : id; }).join(', ');
  }
  /* Preset links: #/exam/topic/<id> (from a topic page) and #/exam/mistakes. */
  function presetExam(by, id) {
    var p = store.get('examPrefs', null) || {};
    p.by = by; if (by === 'topics' && TOPIC[id]) p.topics = [id];
    store.set('examPrefs', p);
    location.replace('#/exam');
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
    document.title = 'Exam in progress — PsychStudy Stahl';
    function save() { store.set('exam', ex); }
    function remaining() { return ex.limit - (Date.now() - ex.at) / 1000; }
    /* vignette steps: item s:1 follows its s:0 item; leaving an answered step 1 locks it (lk), step 2 opens only then */
    function gated(i) { var x = ex.items[i]; return x.s > 0 && !(ex.items[i - 1] && ex.items[i - 1].lk); }
    function frozen(i) { var x = ex.items[i]; return !!x.lk || gated(i); }
    function goTo(i) {
      if (i < 0 || i >= ex.items.length || i === ex.cur) return;
      var x = ex.items[ex.cur];
      if (x.s === 0 && x.a != null && !x.lk && ex.items[ex.cur + 1] && ex.items[ex.cur + 1].k === x.k) x.lk = true;
      ex.cur = i; save(); draw();
    }
    function draw() {
      var it = ex.items[ex.cur], r = CARDS[it.k], c = examQ(it), vg = it.s != null, fz = frozen(ex.cur), gt = gated(ex.cur);
      main.querySelector('#ex-pos').innerHTML = '<span class="lg">Question </span>' + (ex.cur + 1) + ' of ' + ex.items.length;
      var flag = main.querySelector('#ex-flag');
      flag.setAttribute('aria-pressed', String(it.f)); flag.textContent = it.f ? 'Flagged' : 'Flag';
      main.querySelector('#ex-q').innerHTML =
        '<p class="exam-q__meta">Chapter ' + r.ch.number + (vg ? ' · Two-step vignette, step ' + (it.s + 1) + ' of ' + r.c.steps.length : '') + '</p>' +
        (vg ? '<p class="exam-q__stem vig__stem">' + fmt(r.c.stem) + '</p>' : '') +
        (gt ? '<div class="vig__gate"><p>Answer step 1 of this vignette first. Step 2 builds on its answer, so step 1 locks once you move on.</p><button class="btn" type="button" data-go="' + (ex.cur - 1) + '">Go to step 1</button></div>' :
        (vg && c.lead ? '<p class="vig__lead">' + fmt(c.lead) + '</p>' : '') +
        '<p class="exam-q__stem">' + fmt(c.q) + '</p>' +
        '<ul class="choices" role="radiogroup" aria-label="Answer choices">' + it.o.map(function (orig, i) {
          var on = it.a === orig;
          return '<li><button class="choice' + (on ? ' is-picked' : '') + '" type="button" role="radio" aria-checked="' + on + '"' + (fz ? ' disabled' : '') + ' data-pick="' + orig + '"><span class="choice__key">' + LETTERS[i] + '</span><span>' + fmt(c.choices[orig]) + '</span></button></li>';
        }).join('') + '</ul>' + (ex.conf && !fz ? confChips(it.c || null, true) : '') +
        (it.lk ? '<p class="vig__note">Locked: you have moved on to step 2.</p>' : vg && it.s === 0 ? '<p class="vig__note">Moving on locks this answer, because step 2 reveals it.</p>' : '')) +
        '<div class="card-nav"><button class="btn" type="button" id="ex-prev"' + (ex.cur ? '' : ' disabled') + '>Previous</button>' +
        '<button class="btn btn--solid" type="button" id="ex-next">' + (ex.cur < ex.items.length - 1 ? 'Next' : 'Review and submit') + '</button></div>';
      main.querySelectorAll('.exam-q__stem, .vig__lead').forEach(function (el) { linkTerms(el); });
      main.querySelector('#ex-nav').innerHTML = ex.items.map(function (x, i) {
        return '<button type="button" class="qn' + (x.s != null ? ' qn--vig' + (x.s ? ' qn--s2' : '') : '') + (x.a != null ? ' is-answered' : '') + (x.f ? ' is-flagged' : '') + (i === ex.cur ? ' is-current' : '') + '" data-go="' + i + '" aria-label="Question ' + (i + 1) + (x.a != null ? ', answered' : '') + (x.f ? ', flagged' : '') + '"' + (i === ex.cur ? ' aria-current="step"' : '') + '>' + (i + 1) + '</button>';
      }).join('');
      main.querySelectorAll('[data-pick]').forEach(function (b) {
        b.addEventListener('click', function () { if (fz) return; it.a = parseInt(b.getAttribute('data-pick'), 10); save(); draw(); });
      });
      main.querySelectorAll('[data-go]').forEach(function (b) { b.addEventListener('click', function () { goTo(parseInt(b.getAttribute('data-go'), 10)); }); });
      main.querySelectorAll('#ex-q [data-conf]').forEach(function (b) { b.addEventListener('click', function () { setExConf(b.getAttribute('data-conf')); }); });
      main.querySelector('#ex-prev').addEventListener('click', function () { goTo(ex.cur - 1); });
      main.querySelector('#ex-next').addEventListener('click', function () { if (ex.cur < ex.items.length - 1) goTo(ex.cur + 1); else submit(false); });
    }
    function setExConf(v) { if (frozen(ex.cur)) return; var it = ex.items[ex.cur]; it.c = it.c === v ? null : v; save(); draw(); }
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
      var fromMistakes = ex.src && ex.src.by === 'mistakes';
      var byKey = {}, order = [];
      ex.items.forEach(function (x) {
        var ok = x.a === examQ(x).answer; if (ok) score++;
        var g = byKey[x.k]; if (!g) { g = byKey[x.k] = { ok: true, any: false, confs: [], sureMiss: false }; order.push(x.k); }
        if (!ok) g.ok = false; if (x.a != null) { g.any = true; g.confs.push(x.c || null); if (!ok && x.c === 'sure') g.sureMiss = true; }
      });
      order.forEach(function (k) {   // one attempt and at most one mistake per card key (a vignette counts once here)
        var g = byKey[k], cf = g.sureMiss ? 'sure' : (g.confs.length > 1 ? vigConf(g.confs) : g.confs[0]);
        if (g.any) recordAttempt(k, g.ok, cf);
        if (g.ok) { if (fromMistakes && MISTAKES[k]) clearMistake(k); } else addMistake(k, 'exam', g.any ? cf : null);
      });
      var used = Math.round((Date.now() - ex.at) / 1000);
      if (ex.limit) used = Math.min(used, ex.limit);
      var rec = { id: ex.id, at: ex.at, chapters: ex.chapters, src: ex.src, conf: ex.conf, timed: ex.timed, limit: ex.limit, used: used, expired: !!expired, score: score, total: ex.items.length, items: ex.items.map(function (x) { var o = { k: x.k, o: x.o, a: x.a, f: x.f }; if (x.c) o.c = x.c; if (x.s != null) o.s = x.s; return o; }) };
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
      if (/^[a-e]$/i.test(e.key)) { var i = 'abcde'.indexOf(e.key.toLowerCase()); if (i < it.o.length && !frozen(ex.cur)) { e.preventDefault(); it.a = it.o[i]; save(); draw(); } }
      else if (e.key === 'ArrowRight' && ex.cur < ex.items.length - 1) { e.preventDefault(); goTo(ex.cur + 1); }
      else if (e.key === 'ArrowLeft' && ex.cur > 0) { e.preventDefault(); goTo(ex.cur - 1); }
      else if (e.key === 'f' || e.key === 'F') { e.preventDefault(); it.f = !it.f; save(); draw(); }
      else if (ex.conf && /^[sug]$/i.test(e.key)) { e.preventDefault(); setExConf({ s: 'sure', u: 'unsure', g: 'guess' }[e.key.toLowerCase()]); }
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
    var byTopic = {}, byCh = {}, topicHref = {}, byConf = {}, sureMiss = 0;
    items.forEach(function (x) {
      var r = CARDS[x.k], ok = x.a === examQ(x).answer;
      var tpId = topicOf(x.k), t = tpId ? TOPIC[tpId].label : 'Ch ' + r.ch.number + ', ' + (r.c.tag || 'General');
      if (tpId) topicHref[t] = '#/topics/' + tpId;
      (byTopic[t] = byTopic[t] || { n: 0, ok: 0 }).n++; if (ok) byTopic[t].ok++;
      if (x.a != null) { var cf = x.c || 'none'; (byConf[cf] = byConf[cf] || { n: 0, ok: 0 }).n++; if (ok) byConf[cf].ok++; }
      if (x.c === 'sure' && x.a != null && !ok) sureMiss++;
      var cKey = 'Chapter ' + r.ch.number + ': ' + (r.ch.short || r.ch.title);
      (byCh[cKey] = byCh[cKey] || { n: 0, ok: 0 }).n++; if (ok) byCh[cKey].ok++;
    });
    function rows(obj, sortWeak) {
      var ks = Object.keys(obj);
      if (sortWeak) ks.sort(function (a, b) { return obj[a].ok / obj[a].n - obj[b].ok / obj[b].n || obj[b].n - obj[a].n; });
      return ks.map(function (k) {
        var v = obj[k], p = pct(v.ok, v.n);
        var label = topicHref[k] ? '<a href="' + topicHref[k] + '">' + esc(k) + '</a>' : esc(k);
        return '<tr><th scope="row">' + label + '</th><td>' + v.ok + ' of ' + v.n + '</td><td class="bar-cell"><span class="score-bar"><span style="width:' + p + '%" class="' + (p >= 70 ? 'is-good' : p >= 50 ? 'is-mid' : 'is-low') + '"></span></span><span class="score-pct">' + p + '%</span></td></tr>';
      }).join('');
    }
    var missed = items.filter(function (x) { return x.a !== examQ(x).answer; }).length;
    var p = pct(ex.score, ex.total);
    var html = '<div class="wrap page exam-results">' +
      '<header class="page__head"><p class="crumb"><a href="#/exam">Exam mode</a></p><h1>Exam results</h1><p>' + fmtDate(ex.at) + (ex.expired ? '. Time ran out and the exam was submitted automatically.' : '.') + '</p></header>' +
      '<div class="score"><p class="score__big">' + p + '<span>%</span></p><div><p class="score__line"><b>' + ex.score + ' of ' + ex.total + '</b> correct</p><p class="score__line">' + fmtClock(ex.used) + (ex.limit ? ' of ' + fmtClock(ex.limit) : '') + ' used, ' + fmtClock(ex.total ? ex.used / ex.total : 0) + ' per question</p></div></div>' +
      '<div class="empty__actions results-actions">' +
        (missed ? '<a class="btn btn--solid" href="#/exam/review/' + ex.id + '/missed">Review what I missed (' + missed + ')</a>' : '') +
        '<a class="btn' + (missed ? '' : ' btn--solid') + '" href="#/exam/review/' + ex.id + '/all">Review all questions</a>' +
        (sureMiss ? '<a class="btn" href="#/exam/review/' + ex.id + '/sure">Confident misses (' + sureMiss + ')</a>' : '') +
        (missed ? '<a class="btn" href="#/exam/mistakes">Quiz my mistakes</a>' : '') +
        '<a class="btn" href="#/exam">New exam</a></div>' + confTableHTML(byConf, sureMiss) +
      '<section class="results-sec"><h2>Score by topic</h2><p class="muted">Weakest first. Topics run across chapters; open one to practise it.</p><div class="table-wrap"><table class="score-table"><thead><tr><th scope="col">Topic</th><th scope="col">Correct</th><th scope="col">Score</th></tr></thead><tbody>' + rows(byTopic, true) + '</tbody></table></div></section>' +
      '<section class="results-sec"><h2>Score by chapter</h2><div class="table-wrap"><table class="score-table"><thead><tr><th scope="col">Chapter</th><th scope="col">Correct</th><th scope="col">Score</th></tr></thead><tbody>' + rows(byCh, false) + '</tbody></table></div></section>' +
      '</div>';
    setView('exam-results:' + id, html);
    document.title = 'Exam results — PsychStudy Stahl';
  }

  /* ---------- wrong-answer rationales (R7) ----------
     Board questions may carry `pages` (where the right answer is taught), `whyNot` (one line per choice, '' at the
     answer) and `whyNotPages` (book page per wrong choice). Page chips open the study-guide section holding that page. */
  function chapterOfPage(n) {
    var m = null;
    SP.manifest.forEach(function (c) { var r = String(c.pages || '').split(/[–-]/).map(Number); if (n >= r[0] && n <= (r[1] || r[0])) m = c; });
    return m;
  }
  function sectionOfPage(ch, n) {
    var hit = null;
    ((ch && ch.guide && ch.guide.parts) || []).forEach(function (pt) {
      pt.sections.forEach(function (s) { if (hit || !s.pages) return; var r = String(s.pages).split(/[–-]/).map(Number); if (n >= r[0] && n <= (r[1] || r[0])) hit = s; });
    });
    return hit;
  }
  function pageChip(p, withCh) {
    if (!p) return '';
    var n = parseInt(String(p), 10), m = chapterOfPage(n), ch = m && m.ready ? chapter(m.id) : null, s = ch ? sectionOfPage(ch, n) : null;
    var label = (withCh && m ? 'Ch ' + m.number + ' · ' : '') + 'p' + p;
    if (!ch) return '<span class="ref-chip pg-chip">' + esc(label) + '</span>';
    return '<a class="ref-chip pg-chip" href="#/c/' + ch.id + '/high-yield" title="Chapter ' + m.number + ' high yield' + (s ? ' (' + esc(s.title) + ')' : '') + '">' + esc(label) + '</a>';
  }
  function whyNotLine(c, i, mine, label) {
    var w = c.whyNot && c.whyNot[i];
    if (!w) return '';
    return '<p class="whynot' + (mine ? ' is-mine' : '') + '"><span><strong>' + (label || 'Why not:') + '</strong> ' + fmt(w) + '</span>' + pageChip((c.whyNotPages || [])[i]) + '</p>';
  }
  function hasWhyNot(c) { return !!(c && c.whyNot && c.whyNot.some(function (w) { return w; })); }
  /* the answer explanation with its page chip */
  function whyBlock(c, cls) { return '<p class="' + (cls || 'face__why') + '">' + fmt(c.why) + (c.pages ? ' ' + pageChip(c.pages, true) : '') + '</p>'; }

  function renderExamReview(id, which, n) {
    var ex = findExam(id);
    if (!ex) { renderMissing(); return; }
    var items = ex.items.filter(function (x) { return CARDS[x.k]; });
    var list = which === 'all' ? items : which === 'sure' ? items.filter(function (x) { return x.c === 'sure' && x.a != null && x.a !== examQ(x).answer; }) : items.filter(function (x) { return x.a !== examQ(x).answer; });
    if (!list.length) { location.hash = '#/exam/results/' + id; return; }
    n = Math.max(0, Math.min(n || 0, list.length - 1));
    var x = list[n], r = CARDS[x.k], c = examQ(x), vg = x.s != null;
    var ok = x.a === c.answer;
    var choices = x.o.map(function (orig, i) {
      var cls = orig === c.answer ? ' is-correct' : (orig === x.a ? ' is-wrong' : '');
      var note = orig === c.answer ? '<span class="choice__note">Correct answer</span>' : (orig === x.a ? '<span class="choice__note">Your answer</span>' : '');
      return '<li><div class="choice' + cls + '"><span class="choice__key">' + LETTERS[i] + '</span><span class="choice__body"><span>' + fmt(c.choices[orig]) + note + '</span>' + (orig === c.answer ? '' : whyNotLine(c, orig, orig === x.a)) + '</span></div></li>';
    }).join('');
    var base = '#/exam/review/' + id + '/' + which + '/';
    var html = '<div class="wrap page exam-review">' +
      '<header class="page__head"><p class="crumb"><a href="#/exam/results/' + id + '">Back to results</a></p><h1>' + (which === 'all' ? 'All questions' : which === 'sure' ? 'Confident misses' : 'Questions you missed') + '</h1></header>' +
      '<div class="exam-q review-q"><p class="exam-q__meta">Question ' + (n + 1) + ' of ' + list.length + ', Chapter ' + r.ch.number + ', ' + esc(r.c.tag || '') + (vg ? ' · vignette step ' + (x.s + 1) + ' of ' + r.c.steps.length : '') + (topicOf(x.k) ? ' · <a href="#/topics/' + topicOf(x.k) + '">' + esc(TOPIC[topicOf(x.k)].label) + '</a>' : '') + '</p>' +
        '<p class="verdict ' + (ok ? 'is-right">Correct' : x.a == null ? 'is-wrong">Not answered' : 'is-wrong">Incorrect') + (x.c ? '<span class="verdict__conf"> · you marked ' + esc({ sure: 'sure', unsure: 'unsure', guess: 'guessing' }[x.c]) + '</span>' : '') + '</p>' + (x.a != null ? confNote(x.c, ok) : '') +
        (vg ? '<p class="exam-q__stem vig__stem">' + fmt(r.c.stem) + '</p>' + (c.lead ? '<p class="vig__lead">' + fmt(c.lead) + '</p>' : '') : '') +
        '<p class="exam-q__stem">' + fmt(c.q) + '</p><ul class="choices choices--static">' + choices + '</ul>' + whyBlock(c) +
        '<p class="report-row">' + reportLink('Chapter ' + r.ch.number + (vg ? ' vignette ' + r.c.id + ' step ' + (x.s + 1) : ' board question ' + r.c.id) + (r.c.tag ? ' (' + r.c.tag + ')' : '')) + '</p>' +
        '<div class="card-nav"><a class="btn' + (n ? '' : ' is-disabled') + '" ' + (n ? 'href="' + base + (n - 1) + '"' : 'aria-disabled="true"') + '>Previous</a>' +
        '<a class="btn btn--solid" href="' + (n < list.length - 1 ? base + (n + 1) : '#/exam/results/' + id) + '">' + (n < list.length - 1 ? 'Next' : 'Back to results') + '</a></div></div>' +
      '</div>';
    setView('exam-review:' + id + which + n, html);
    linkTerms(main.querySelector('.review-q'), { skip: '.choice, .verdict, .exam-q__meta' });
    document.title = 'Exam review — PsychStudy Stahl';
  }

  /* ---------- glossary engine ----------
     Builds one regular expression from every glossary term so any rendered text can link terms
     to a tap-to-define popover. Very common words are left unlinked so pages stay readable. */
  var GL = null;
  var GL_STOP = ['neuron', 'synapse', 'receptor', 'neurotransmitter', 'gene', 'protein', 'enzyme', 'dopamine', 'serotonin',
    'norepinephrine', 'glutamate', 'gaba', 'acetylcholine', 'histamine', 'anxiety', 'depression', 'psychosis', 'mania',
    'schizophrenia', 'dementia', 'pain', 'sleep', 'insomnia', 'addiction', 'dna', 'rna', 'drug', 'agonist', 'antagonist', 'same', 'camp'];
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
      '<header class="page__head"><h1>Glossary</h1><p>' + GL.list.length + ' terms defined in the chapters, each tagged with its chapter. Definitions are written in this app’s own words from the book’s explanations. Dotted terms anywhere in the app open these definitions when tapped.</p></header>' +
      '<div class="gloss__tools"><label class="gloss__search"><span class="sr-only">Filter terms</span><input type="search" id="gl-q" placeholder="Filter terms, e.g. second messenger" autocomplete="off" spellcheck="false"></label>' +
        '<label class="switch"><input type="checkbox" id="gl-links"' + (glossOn() ? ' checked' : '') + '> Tap-to-define in text</label></div>' +
      '<nav class="az" aria-label="Jump to letter">' + keys.map(function (L) { return '<a href="#gl-' + L + '" data-az="' + L + '">' + L + '</a>'; }).join('') + '</nav>' +
      '<p class="gloss__count" id="gl-count" aria-live="polite"></p>' +
      '<div class="gloss__body">' + body + '</div></div>';
    var vkey = 'glossary';
    if (view.key !== vkey) {
      setView(vkey, html);
      document.title = 'Glossary — PsychStudy Stahl';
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
    var html = '<div class="wrap page"><header class="page__head"><h1>Diagnostic helpers</h1><p>Step-by-step decision aids built from the chapters. Each one asks a few questions and shows the reasoning behind the likely diagnosis or workup.</p></header>' +
      '<ul class="helper-list">' + hs.map(function (h) {
        var ch = chapter(h.chapter);
        return '<li><a class="tool" href="#/helpers/' + h.id + '"><span class="tool__name">' + esc(h.title) + '</span><span class="tool__meta">' + esc(h.summary) + '</span>' + (ch ? '<span class="tool__ch">Chapter ' + ch.number + '</span>' : '') + '</a></li>';
      }).join('') + '</ul></div>';
    setView('helpers', html);
    document.title = 'Diagnostic helpers — PsychStudy Stahl';
  }
  function renderHelper(id) {
    var h = helperBy(id);
    if (!h) return renderMissing();
    var path = [];   // [{node, opt}]
    var html = '<div class="wrap page helper"><header class="page__head"><p class="crumb"><a href="#/helpers">Diagnostic helpers</a></p><h1>' + esc(h.title) + '</h1><p>' + esc(h.summary) + '</p></header>' +
      '<div class="helper__grid"><div id="hp-main" aria-live="polite"></div><aside class="trail" aria-label="Your reasoning"><h2>Reasoning so far</h2><ol id="hp-trail"></ol><p class="trail__empty" id="hp-empty">Your answers and what they rule in or out will appear here.</p></aside></div>' +
      '<p class="helper__caution">' + esc(h.caution) + '</p></div>';
    setView('helper:' + id, html);
    document.title = h.title + ' — PsychStudy Stahl';
    var area = main.querySelector('#hp-main'), trail = main.querySelector('#hp-trail'), empty = main.querySelector('#hp-empty');
    function current() { if (!path.length) return h.start; return path[path.length - 1].to; }
    function drawTrail() {
      trail.innerHTML = path.map(function (s, i) {
        return '<li><p class="trail__q">' + esc(h.nodes[s.node].q) + '</p><p class="trail__a">' + esc(s.label) + '</p><p class="trail__note">' + esc(s.note) + '</p>' +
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
          '<h3>Why</h3><ul class="result-card__why">' + path.map(function (s) { return '<li>' + esc(s.note) + '</li>'; }).join('') + '</ul>' +
          '<h3>Next steps and points from the chapter</h3><ul>' + res.points.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul>' +
          '<div class="empty__actions">' + link + (res.also ? '<a class="btn" href="' + esc(res.also.href) + '">' + esc(res.also.label) + '</a>' : '') + '<a class="btn" href="#/c/' + h.chapter + '/cards/cases">Practice board questions</a></div></div>' + nav;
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
        '<div class="handout-tools__row"><span class="handout-tools__label">Length</span>' + seg('pages', [[1, 'One page'], [2, 'Two pages'], [3, 'Three pages'], [4, 'Four pages']].slice(0, MAX_PAGES), prefs.pages) + '</div>' +
        '<details class="handout-topics"><summary id="ho-sum"></summary><div class="handout-topics__list">' + ch.highYield.map(function (t) {
          return '<label class="check"><input type="checkbox" data-topic="' + t.id + '" checked> ' + esc(t.topic) + ' <span class="muted">(' + t.items.length + ')</span></label>';
        }).join('') + '</div></details>' +
        '<div class="handout-tools__go"><button class="btn btn--solid" type="button" id="ho-print">Create PDF</button><p class="handout-fit" id="ho-fit" aria-live="polite"></p></div>' +
      '</div></div>';
    setView('handout:' + ch.id, html);
    document.title = 'Ch ' + ch.number + ' high-yield PDF — PsychStudy Stahl';
    var fitMsg = main.querySelector('#ho-fit'), printBtn = main.querySelector('#ho-print'), sum = main.querySelector('#ho-sum');
    var alive = true, lastPlan = null;

    function topics() { return ch.highYield.filter(function (t) { return on[t.id]; }); }
    function refresh() {
      var ts = topics();
      sum.textContent = 'Topics: ' + ts.length + ' of ' + ch.highYield.length + ' included';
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
    printBtn.addEventListener('click', function () {
      if (printBtn.disabled) return;
      var label = printBtn.textContent; printBtn.disabled = true; printBtn.textContent = 'Creating…';
      loadPdf().then(function (P) {
        var spec = chapterPdfSpec(ch, topics(), prefs); spec.maxPages = prefs.pages;
        return P.generate(spec).then(function (r) {
          P.save(r.blob, 'Stahl-Ch' + ch.number + '-high-yield' + (prefs.mode === 'blank' ? '-worksheet' : '') + '.pdf');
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
    { k: 'hy', label: 'High-yield points', unit: 'point', css: 'hy', hint: 'Each point appears with its bold facts blanked; tap a blank, or press Space, to reveal them one at a time. In book order, each topic gets a title slide.' },
    { k: 'mech', label: 'Mechanism cards', unit: 'card', css: 'mech', hint: 'Question on screen; reveal shows the answer.' },
    { k: 'drugs', label: 'Drug cards', unit: 'card', css: 'drug', hint: 'Question on screen; reveal shows the answer.' },
    { k: 'clinical', label: 'Clinical cards', unit: 'card', css: 'clin', hint: 'Question on screen; reveal shows the answer.' },
    { k: 'mcq', label: 'Board questions', unit: 'question', css: 'case', hint: 'Single best answer; mark the group’s choice, then reveal the answer and explanation.' },
    { k: 'vig', label: 'Two-step vignettes', unit: 'two-step vignette', css: 'vig', hint: 'A clinical case in two linked board questions. Mark the group’s choice and reveal step 1; Next step (or Space) then shows what happened next and step 2. Each step is scored.' },
    { k: 'rsn', label: 'Mechanism reasoning', unit: 'reasoning question', css: 'mech', hint: 'Drug → action → effect questions built from the library: explain a side effect, predict an effect, compare two drugs, spot a mechanism, or match a symptom to its circuit. Reveal shows the chain.' },
    { k: 'dia', label: 'Diagram questions', unit: 'diagram question', css: 'mech', hint: 'A board question with one of the interactive diagrams on screen: agonist slider, occupancy meter or dopamine pathways. The diagram hides the answer until you reveal it, then it can be explored with the room.' },
    { k: 'case', label: 'Clinical vignettes', unit: 'vignette', css: 'guide', hint: 'Short vignettes from each chapter; reveal shows the teaching point.' },
    { k: 'drug', label: 'Name that drug', unit: 'mystery drug', css: 'drug', hint: 'Clues from the drug library appear one at a time (mechanism, binding profile, a side effect, a use) until someone names the drug. Narrow it to one drug type below.' }
  ];
  var TEACH_COUNTS = [[0, 'Off'], [3, '3'], [5, '5'], [10, '10'], [20, '20'], ['all', 'All']];
  var TEACH_TIMERS = [[0, 'Off'], [10, '10 s'], [20, '20 s'], [30, '30 s'], [60, '60 s']];
  var TEACH_PRESETS = [
    { id: 'mcq', label: 'Board questions', counts: { mcq: 'all' }, order: 'order', timer: 0 },
    { id: 'vig', label: 'Two-step vignettes', counts: { vig: 'all' }, order: 'order', timer: 0 },
    { id: 'case', label: 'Clinical vignettes', counts: { 'case': 'all' }, order: 'order', timer: 0 },
    { id: 'hy', label: 'High-yield lecture', counts: { hy: 'all' }, order: 'order', timer: 0 },
    { id: 'cards', label: 'Flashcards', counts: { mech: 'all', drugs: 'all', clinical: 'all' }, order: 'shuffle', timer: 0 },
    { id: 'drug', label: 'Name that drug', counts: { drug: 10 }, order: 'shuffle', timer: 0 },
    { id: 'rsn', label: 'Mechanism reasoning', counts: { rsn: 10 }, order: 'shuffle', timer: 0 },
    { id: 'dia', label: 'Diagram questions', counts: { dia: 'all' }, order: 'order', timer: 0 },
    { id: 'warm', label: 'Lightning warm-up', counts: { hy: 5, drugs: 5, clinical: 5, mcq: 3 }, order: 'mix', timer: 20 }
  ];
  var TEACH_SIZES = ['Normal', 'Large', 'Huge'];
  function teachTypeBy(k) { for (var i = 0; i < TEACH_TYPES.length; i++) if (TEACH_TYPES[i].k === k) return TEACH_TYPES[i]; return null; }
  function drugChapterIds(d) { return (d.chapters || []).map(function (c) { return typeof c === 'string' ? c : c.ch; }); }
  function strHash(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }

  /* "Name that drug": clues from the library, with the drug's own names hidden */
  function drugClues(d, seed) {
    var names = [d.name, d.id.replace(/-/g, ' ')].concat(d.aka || []);
    String(d.brand || '').split(/[,;\/]| or /).forEach(function (b) { if (b.trim()) names.push(b.trim()); });
    String(d.name).replace(/\(([^)]+)\)/g, function (m, inner) { names.push(inner); return m; });
    names.push(String(d.name).replace(/\s*\([^)]*\)/g, ''));
    names = names.map(function (n) { return n.trim(); }).filter(function (n) { return n.length > 2; }).sort(function (a, b) { return b.length - a.length; });
    function hide(s) {
      s = richText(s);
      names.forEach(function (n) { s = s.replace(new RegExp('(^|[^A-Za-z])' + escRe(n) + '(?=[^A-Za-z]|$)', 'gi'), '$1▢▢▢'); });
      return s;
    }
    function pick(arr) { return arr[strHash(d.id + ':' + seed) % arr.length]; }
    var clues = [];
    var mech = d.short || d.mechanism;
    if (mech) clues.push({ label: 'Mechanism', text: hide(mech) });
    var ts = (d.targets || []).slice().sort(function (a, b) { return (b.s || 0) - (a.s || 0); }).slice(0, 4);
    if (ts.length) clues.push({ label: 'Binding profile', text: ts.map(function (x) { return targetName(x.t) + ' ' + actionOf(x.action).label.toLowerCase(); }).join('; ') });
    if ((d.sideEffects || []).length) { var se = pick(d.sideEffects); clues.push({ label: 'A side effect', text: hide(typeof se === 'string' ? se : se.e + (se.via ? ' (via ' + se.via + ')' : '')) }); }
    if ((d.uses || []).length) clues.push({ label: 'A use', text: hide(pick(d.uses)) });
    return clues;
  }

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
      ['mech', 'drugs', 'clinical'].forEach(function (k) {
        (ch[k] || []).forEach(function (c) { add(cat[k], { id: k + ':' + ch.id + '/' + c.id, kind: k, ch: ch, c: c }); });
      });
      (ch.cases || []).forEach(function (c) { add(cat.mcq, { id: 'mcq:' + ch.id + '/' + c.id, kind: 'mcq', ch: ch, c: c }); });
      (ch.vignettes || []).forEach(function (c) { add(cat.vig, { id: 'vig:' + ch.id + '/' + c.id, kind: 'vig', ch: ch, c: c }); });
      if (ch.guide) ch.guide.parts.forEach(function (pt) {
        pt.sections.forEach(function (s) {
          s.blocks.forEach(function (b, i) {
            if (b.type === 'case') add(cat['case'], { id: 'case:' + ch.id + '/' + s.id + '--' + i, kind: 'case', ch: ch, sec: s, title: String(b.title || 'Case').replace(/^(Chapter case|Clinical vignette):\s*/i, ''), text: b.text, point: b.point });
          });
        });
      });
    });
    reasonBank().items.forEach(function (q) {      // reasoning questions run as board-question slides (kind 'mcq')
      var chs = q.chs.filter(function (id) { return chapter(id) && (chIds === 'all' || chIds.indexOf(id) >= 0); });
      if (chs.length) add(cat.rsn, { id: 'rsn:' + q.key, kind: 'mcq', rsn: true, ch: chapter(chs[0]), c: q });
    });
    (SP.dia ? SP.dia.questions() : []).forEach(function (q) {      // diagram questions: board-question slides with a drawing (kind 'mcq')
      var chs = q.chs.filter(function (id) { return chapter(id) && (chIds === 'all' || chIds.indexOf(id) >= 0); });
      if (chs.length) add(cat.dia, { id: 'dia:' + q.key, kind: 'mcq', dia: true, ch: chapter(chs[0]), c: q });
    });
    (SP.drugs || []).slice().sort(function (a, b) { return a.name.localeCompare(b.name); }).forEach(function (d) {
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
    p.xw = !!p.xw;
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
    if (it.kind === 'vig') return plain(it.c.stem);
    if (it.kind === 'drug') return 'Mystery drug (' + familyOf(it.d).label + ')';
    return plain(it.c.q);
  }
  function teachMeta(it) {
    if (it.kind === 'drug') return 'Ch ' + it.ch.number + ' · Name that drug';
    if (it.rsn) return 'Mechanism reasoning · ' + it.c.tag;
    if (it.dia) return 'Ch ' + it.ch.number + ' · Diagram question · ' + it.c.tag;
    var ty = it.kind === 'hyt' ? 'High yield' : teachTypeBy(it.kind).label.replace(/s$/, '');
    var extra = it.kind === 'hy' || it.kind === 'hyt' ? it.topic : it.kind === 'case' ? it.sec.title : (it.c.tag || '');
    return 'Ch ' + it.ch.number + ' · ' + ty + (extra && it.kind !== 'hyt' ? ' · ' + extra : '');
  }
  /* one line per slide for the end-of-session review and its PDF (keeps **bold** markup) */
  function teachReviewText(it, pick) {
    switch (it.kind) {
      case 'hy': return richText(it.text);
      case 'mcq': return richText(it.c.q) + ' → **' + LETTERS[it.c.answer] + '. ' + plain(it.c.choices[it.c.answer]) + '**' + (it.c.pages ? ' (p' + it.c.pages + ')' : '') +
        (pick != null && pick !== it.c.answer && it.c.whyNot && it.c.whyNot[pick] ? '. Room chose ' + LETTERS[pick] + ': ' + richText(it.c.whyNot[pick]) : '');
      case 'case': return '**' + it.title + ':** ' + richText(it.point || '');
      case 'vig': return (it.c.tag ? '**' + it.c.tag + ':** ' : '') + richText(it.c.stem) + ' ' + it.c.steps.map(function (q, i) {
        var pk = Array.isArray(pick) ? pick[i] : null;
        return 'Step ' + (i + 1) + ': ' + richText(q.q) + ' → **' + LETTERS[q.answer] + '. ' + plain(q.choices[q.answer]) + '**' + (q.pages ? ' (p' + q.pages + ')' : '') +
          (pk != null && pk !== q.answer && q.whyNot && q.whyNot[pk] ? '. Room chose ' + LETTERS[pk] + ': ' + richText(q.whyNot[pk]) : '');
      }).join(' ');
      case 'drug': return 'Name that drug → **' + it.d.name + '**' + (it.d.nbn ? ' (' + plain(it.d.nbn) + ')' : '');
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
    var famOpts = (SP.drugFamilies || []).filter(function (f) { return familyCounts()[f.id]; });
    var html = '<div class="wrap page teach-setup">' +
      '<header class="page__head"><h1>Teaching mode</h1><p>Present slides full screen for ward rounds, journal club or a group session. Build a session from high-yield points, flashcards, board questions, vignettes and “Name that drug” from any chapters; add a countdown for a lightning round, or split the room into two teams. Nothing here affects anyone’s review schedule or mistakes.</p></header>' +
      '<div class="tb">' +
        '<section class="tb__sec"><h2 class="tb__h">Quick start</h2><div class="fam-chips tb-presets">' + TEACH_PRESETS.map(function (pr) { return '<button type="button" class="filter" data-preset="' + pr.id + '">' + esc(pr.label) + '</button>'; }).join('') + '</div></section>' +
        '<section class="tb__sec"><h2 class="tb__h">Chapters</h2><div class="fam-chips tb-chs"><button type="button" class="filter" data-ch="all">All chapters</button>' +
          chs.map(function (ch) { return '<button type="button" class="filter" data-ch="' + ch.id + '" title="' + esc(ch.title) + '">Ch ' + ch.number + '</button>'; }).join('') + '</div></section>' +
        '<section class="tb__sec"><h2 class="tb__h">What to include</h2><div class="tb-rows">' + TEACH_TYPES.map(function (t) {
          return '<div class="tb-row c-' + t.css + '"><div class="tb-row__txt"><span class="tb-row__name">' + esc(t.label) + '</span><span class="tb-row__avail" id="tb-av-' + t.k + '"></span></div>' + seg('n-' + t.k, TEACH_COUNTS, prefs.counts[t.k] || 0) +
            (t.k === 'drug' ? '<label class="select tb-row__fam" id="tb-fam-wrap"><span>Drug type</span><select id="tb-fam"><option value="all">All types</option>' + famOpts.map(function (f) { return '<option value="' + f.id + '"' + (prefs.fam === f.id ? ' selected' : '') + '>' + esc(f.label) + '</option>'; }).join('') + '</select></label>' : '') + '</div>';
        }).join('') + '</div><p class="muted tb__note" id="tb-hint"></p></section>' +
        '<section class="tb__sec tb__two"><div><h2 class="tb__h">Order</h2>' + seg('order', [['order', 'Book order'], ['shuffle', 'Shuffled'], ['mix', 'Mixed together']], prefs.order) + '</div>' +
          '<div><h2 class="tb__h">Countdown per slide</h2>' + seg('timer', TEACH_TIMERS, prefs.timer) + '</div>' +
          '<div><h2 class="tb__h">Scoring</h2>' + seg('teams', [['0', 'Whole room'], ['1', 'Two teams']], prefs.teams ? '1' : '0') + '</div>' +
          '<div><h2 class="tb__h">Explain-why pause</h2>' + seg('xw', [['0', 'Off'], ['1', 'Before each explanation']], prefs.xw ? '1' : '0') + '</div></section>' +
        '<div class="tb__go"><button class="btn btn--solid" type="button" id="t-start">Start presenting</button><button class="btn" type="button" id="t-reroll" hidden>Reshuffle</button><p class="tb__sum" id="t-count" aria-live="polite"></p></div>' +
      '</div>' +
      '<section class="teach-list"><h2>Slides in this session</h2><p class="muted">Tap any slide to start from it.</p><ol id="t-list"></ol></section></div>';
    setView('teach', html);
    document.title = 'Teaching mode — PsychStudy Stahl';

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
      prefs.teams = main.querySelector('input[name=teams]:checked').value === '1';
      prefs.xw = main.querySelector('input[name=xw]:checked').value === '1';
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
      main.querySelector('#tb-fam-wrap').hidden = !prefs.counts.drug;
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
      store.set('teach', { chs: prefs.chs, order: pending.slice(), pos: from || 0, timer: prefs.timer, teams: prefs.teams, xw: prefs.xw, res: {}, team: {}, flags: {}, seed: Math.floor(Math.random() * 1e6) });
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
    S.res = S.res || {}; S.team = S.team || {}; S.flags = S.flags || {}; S.seed = S.seed || 1;
    S.pos = Math.max(0, Math.min(S.pos || 0, S.order.length));   // order.length = the end-of-session review
    var size = Math.max(0, Math.min(2, store.get('teachSize', 0) || 0));
    var st, timer = { left: 0, end: 0, paused: false, iv: null, out: false };
    setView('teach-run', '<div class="teach" id="teach" role="region" aria-label="Teaching mode"></div>');
    document.title = 'Teaching mode — PsychStudy Stahl';
    document.body.classList.add('is-teaching');
    var box = main.querySelector('#teach');

    function atEnd() { return S.pos >= S.order.length; }
    function cur() { return atEnd() ? null : cat.byId[S.order[S.pos]]; }
    function save() { store.set('teach', S); }
    function blanksOf(it) { var m = String(it.text).match(/\*\*(.+?)\*\*/g); return m ? m.length : 0; }
    function cluesOf(it) { if (!it._clues) it._clues = drugClues(it.d, S.seed); return it._clues; }
    function fresh() { st = { revealed: false, picked: null, shown: 0, others: false, step: 0, hold: false }; }
    /* room marks and team points: one value per slide, or an array with one value per step for two-step vignettes */
    function resList(id) { var v = S.res[id]; return v === undefined ? [] : Array.isArray(v) ? v.filter(function (x) { return x != null; }) : [v]; }
    function teamList(id) { var v = S.team[id]; return !v ? [] : Array.isArray(v) ? v.filter(function (x) { return x; }) : [v]; }
    function stepVal(o, id) { var v = o[id]; return Array.isArray(v) ? v[st.step] : undefined; }
    function setStepVal(o, id, val) { var v = Array.isArray(o[id]) ? o[id] : [null, null]; v[st.step] = v[st.step] === val ? null : val; if (v.every(function (x) { return x == null; })) delete o[id]; else o[id] = v; }
    function nextStep() { var it = cur(); if (!it || it.kind !== 'vig' || st.step || !st.revealed) return; st.step = 1; st.revealed = false; st.hold = false; st.picked = null; st.others = false; draw(); startTimer(); var stg = box.querySelector('.teach__stage'); if (stg) stg.scrollTop = 0; }
    function mcqHTML(c) {
      return '<ul class="teach__choices">' + c.choices.map(function (ch2, i) {
          var cls = st.revealed ? (i === c.answer ? ' is-correct' : (i === st.picked ? ' is-wrong' : ' is-dim')) : (i === st.picked ? ' is-picked' : '');
          return '<li><button type="button" class="tchoice' + cls + '" data-pick="' + i + '"' + (st.revealed ? ' disabled' : '') + ' aria-pressed="' + (i === st.picked) + '"><span class="tchoice__key">' + LETTERS[i] + '</span><span>' + fmt(ch2) + '</span></button></li>';
        }).join('') + '</ul>' +
        (st.revealed ? '<div class="teach__answer"><p class="teach__label">Answer: ' + LETTERS[c.answer] + (st.picked == null ? '' : st.picked === c.answer ? ', the group got it' : ', the group chose ' + LETTERS[st.picked]) + '</p>' +
          (st.hold ? '<p class="teach__prompt teach__xw">Explain-why pause: ask the room why <b>' + LETTERS[c.answer] + '</b> is the answer, then press Space for the reasoning.</p>' : '<div class="teach__reason">' +
          (st.picked != null && st.picked !== c.answer ? whyNotLine(c, st.picked, true, 'Why not ' + LETTERS[st.picked] + ':') : '') + whyBlock(c, 'teach__why') +
          (hasWhyNot(c) ? (st.others ? '<div class="teach__others">' + c.choices.map(function (x, i) { return i === c.answer || i === st.picked ? '' : whyNotLine(c, i, false, 'Why not ' + LETTERS[i] + ':'); }).join('') + '</div>' :
            '<button type="button" class="tbtn tbtn--small teach__discuss" id="t-others">Discuss the other choices (' + c.choices.filter(function (x, i) { return i !== c.answer && i !== st.picked && c.whyNot[i]; }).length + ')</button>') : '') + '</div>') + '</div>' : '');
    }
    function revealable(it) { return !!it && it.kind !== 'hyt' && !(it.kind === 'hy' && !blanksOf(it)); }
    function isDone(it) {
      if (it.kind === 'hy') return st.shown >= blanksOf(it);
      if (it.kind === 'drug') return st.revealed;
      if (it.kind === 'vig') return st.revealed && st.step === it.c.steps.length - 1;
      return st.revealed;
    }
    function scoreText() {
      if (S.teams) { var a = 0, b = 0; Object.keys(S.team).forEach(function (k) { teamList(k).forEach(function (t) { if (t === 'a') a++; if (t === 'b') b++; }); }); return { a: a, b: b }; }
      var n = 0, ok = 0; Object.keys(S.res).forEach(function (k) { if (cat.byId[k]) resList(k).forEach(function (v) { n++; if (v) ok++; }); });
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
        body = '<p class="teach__stem">' + fmt(it.c.q) + '</p>' + (it.dia ? teachDiagram(it.c, st.revealed && !st.hold) : '') + mcqHTML(it.c);
      } else if (k === 'vig') {
        var vq = it.c.steps[st.step], v0 = it.c.steps[0];
        body = '<p class="teach__kicker">Two-step vignette · Step ' + (st.step + 1) + ' of ' + it.c.steps.length + (it.c.tag ? ' · ' + esc(it.c.tag) : '') + '</p><p class="teach__stem teach__vstem">' + fmt(it.c.stem) + '</p>' +
          (st.step ? '<p class="teach__vprev"><span class="teach__label">Step 1 answer:</span> ' + LETTERS[v0.answer] + '. ' + fmt(v0.choices[v0.answer]) + '</p><p class="teach__stem teach__vlead">' + fmt(vq.lead || '') + '</p>' : '') +
          '<p class="teach__stem">' + fmt(vq.q) + '</p>' + mcqHTML(vq);
      } else if (k === 'case') {
        body = '<h2 class="teach__title">' + esc(it.title) + '</h2><p class="teach__stem">' + fmt(it.text) + '</p>' +
          (st.revealed ? '<div class="teach__answer"><p class="teach__label">Teaching point</p><p>' + fmt(it.point || '') + '</p></div>' : '<p class="teach__prompt">What mechanism is at work, and what does this vignette teach?</p>');
      } else if (k === 'hyt') {
        body = '<div class="teach__cover"><p class="teach__kicker">High yield · Chapter ' + it.ch.number + '</p><h2 class="teach__topic">' + esc(it.topic) + '</h2><p class="teach__prompt">' + plural(it.n, 'point') + ' in this topic. What do you already know?</p></div>';
      } else if (k === 'hy') {
        var nb = blanksOf(it);
        body = '<p class="teach__kicker">' + esc(it.topic) + '</p><p class="teach__stem teach__stem--hy">' + hyHTML(it) + '</p>' +
          (nb ? '<p class="teach__prompt">' + (st.shown >= nb ? 'All facts revealed.' : plural(nb - st.shown, 'hidden fact') + ' left. Tap a blank or press Space.') + '</p>' : '');
      } else if (k === 'drug') {
        var cl = cluesOf(it), shown = st.revealed ? cl.length : Math.max(1, st.shown);
        body = '<p class="teach__kicker">Name that drug</p><ol class="tclues">' + cl.slice(0, shown).map(function (x, i) {
          return '<li class="tclue"><span class="tclue__n">' + (i + 1) + '</span><div><p class="tclue__label">' + esc(x.label) + '</p><p class="tclue__text">' + fmt(x.text) + '</p></div></li>';
        }).join('') + '</ol>' +
          (st.revealed ? '<div class="teach__answer"><p class="teach__label">The drug</p><p class="tdrug"><a href="#/drugs/' + it.d.id + '" target="_blank" rel="noopener">' + esc(it.d.name) + '</a>' + (it.d.brand ? ' <span class="tdrug__brand">' + esc(it.d.brand) + '</span>' : '') + '</p><p>' + fmt(it.d.nbn || it.d.cls || '') + '</p></div>'
            : '<p class="teach__prompt">' + (shown < cl.length ? 'Clue ' + shown + ' of ' + cl.length + '. Who can name it?' : 'All clues shown. Final guesses?') + '</p>');
      } else {
        body = '<p class="teach__kicker">' + esc(teachTypeBy(k).label) + (it.c.tag ? ' · ' + esc(it.c.tag) : '') + '</p><p class="teach__stem">' + fmt(it.c.q) + '</p>' +
          (st.revealed ? '<div class="teach__answer"><p class="teach__label">Answer</p><p>' + fmt(it.c.a) + '</p></div>' : '');
      }
      var scoreable = (k === 'vig' ? st.revealed && S.teams : done && revealable(it) && (S.teams || k !== 'mcq'));
      var scoreHTML = '';
      if (scoreable && S.teams) {
        var w = k === 'vig' ? stepVal(S.team, it.id) : S.team[it.id];
        scoreHTML = '<div class="teach__tally" role="group" aria-label="Who gets the point?"><span>Point to:</span>' +
          '<button type="button" class="tbtn tbtn--small tteam-btn--a' + (w === 'a' ? ' is-on' : '') + '" data-team="a">Team A</button><button type="button" class="tbtn tbtn--small tteam-btn--b' + (w === 'b' ? ' is-on' : '') + '" data-team="b">Team B</button><button type="button" class="tbtn tbtn--small' + (w === 'none' ? ' is-on is-miss' : '') + '" data-team="none">Nobody</button></div>';
      } else if (scoreable) {
        var res = S.res[it.id];
        scoreHTML = '<div class="teach__tally" role="group" aria-label="How did the room do?"><span>Did the room get it?</span>' +
          '<button type="button" class="tbtn tbtn--small' + (res === 1 ? ' is-on' : '') + '" data-res="1">Got it</button><button type="button" class="tbtn tbtn--small' + (res === 0 ? ' is-on is-miss' : '') + '" data-res="0">Missed</button></div>';
      }
      var revealLabel = k === 'hy' ? (st.shown >= blanksOf(it) ? 'Hide facts' : st.shown ? 'Reveal next fact' : 'Reveal first fact')
        : k === 'drug' ? (st.revealed ? 'Hide the drug' : Math.max(1, st.shown) < cluesOf(it).length ? 'Next clue' : 'Reveal the drug')
        : (k === 'mcq' || k === 'vig') && st.revealed && st.hold ? 'Show the reasoning'
        : k === 'vig' && st.revealed && !st.step ? 'Next step'
        : st.revealed ? 'Hide answer' : k === 'case' ? 'Reveal teaching point' : 'Reveal answer';
      var last = S.pos === S.order.length - 1;
      box.innerHTML = barHTMLs(it) +
        (S.timer && revealable(it) ? '<div class="teach__clock"><span id="t-clockbar"></span></div>' : '') +
        '<div class="teach__stage"><div class="teach__inner teach__inner--s' + size + (st.revealed || (k === 'hy' && st.shown) ? ' is-revealed' : '') + (k === 'hy' ? ' is-hy' : '') + (['mech', 'drugs', 'clinical'].indexOf(k) >= 0 ? ' is-card' : '') + '">' + body + scoreHTML + '</div></div>' +
        '<div class="teach__nav"><button class="tbtn" type="button" id="t-prev"' + (S.pos ? '' : ' disabled') + '>Previous</button>' +
          (revealable(it) ? '<button class="tbtn tbtn--solid" type="button" id="t-reveal">' + revealLabel + '</button>' : '') +
          ((k === 'hy' && blanksOf(it) > 1 && st.shown < blanksOf(it)) || (k === 'drug' && !st.revealed && Math.max(1, st.shown) < cluesOf(it).length) ? '<button class="tbtn" type="button" id="t-all">' + (k === 'drug' ? 'Reveal the drug' : 'Reveal all') + '</button>' : '') +
          '<button class="tbtn' + (revealable(it) ? '' : ' tbtn--solid') + '" type="button" id="t-next">' + (last ? 'Finish' : 'Next') + '</button></div>' +
        '<p class="teach__keys" aria-hidden="true">Space reveal · ← → move · ' + ((k === 'mcq' || k === 'vig') && !S.teams ? 'A–E mark the group’s answer · ' : S.teams ? '1 / 2 / 0 award the point · ' : 'Y got it · N missed · ') + 'R flag · + text size · ' + (S.timer ? 'P pause · ' : '') + 'F full screen · Esc close</p>';
      if (k !== 'hy' && k !== 'drug') linkTerms(box.querySelector('.teach__inner'), { skip: '.tchoice__key, .teach__label, .teach__kicker, .teach__tally' });
      box.querySelectorAll('[data-pick]').forEach(function (b) {
        b.addEventListener('click', function () { var i = parseInt(b.getAttribute('data-pick'), 10); st.picked = st.picked === i ? null : i; draw(); });
      });
      var tOth = box.querySelector('#t-others'); if (tOth) tOth.addEventListener('click', function () { st.others = true; draw(); });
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
        return S.teams ? teamList(id).indexOf('none') > -1 : resList(id).indexOf(0) > -1;
      });
    }
    function flaggedIds() { return S.order.filter(function (id) { return S.flags[id] && cat.byId[id]; }); }
    function drawEnd() {
      stopTimer();
      var miss = missedIds(), flg = flaggedIds().filter(function (id) { return miss.indexOf(id) < 0; });
      var marked = 0; S.order.forEach(function (id) { if (cat.byId[id]) marked += (S.teams ? teamList(id) : resList(id)).length; });
      var sc = scoreText(), headline;
      if (S.teams) headline = sc.a === sc.b ? 'It’s a tie, ' + sc.a + '–' + sc.b : (sc.a > sc.b ? 'Team A' : 'Team B') + ' wins, ' + Math.max(sc.a, sc.b) + '–' + Math.min(sc.a, sc.b);
      else { var ok = 0; S.order.forEach(function (id) { resList(id).forEach(function (v) { if (v === 1) ok++; }); }); headline = marked ? 'The room got ' + ok + ' of ' + marked : 'Session complete'; }
      function list(ids) {
        return '<ol class="tend__list">' + ids.map(function (id) { var it = cat.byId[id]; return '<li><span class="tend__meta">' + esc(teachMeta(it)) + '</span><span>' + fmt(teachReviewText(it, (S.pk || {})[id])) + '</span></li>'; }).join('') + '</ol>';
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
        if (miss.length) topics.push({ topic: 'What the group missed', items: miss.map(function (id) { return teachReviewText(cat.byId[id], (S.pk || {})[id]); }) });
        if (flg.length) topics.push({ topic: 'Flagged to revisit', items: flg.map(function (id) { return teachReviewText(cat.byId[id], (S.pk || {})[id]); }) });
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

    function mark(v) { var id = cur().id; if (cur().kind === 'vig') setStepVal(S.res, id, v); else if (S.res[id] === v) delete S.res[id]; else S.res[id] = v; save(); draw(); }
    function award(t) { var id = cur().id; if (cur().kind === 'vig') setStepVal(S.team, id, t); else if (S.team[id] === t) delete S.team[id]; else S.team[id] = t; save(); draw(); }
    function flag() { var it = cur(); if (!it) return; if (S.flags[it.id]) delete S.flags[it.id]; else S.flags[it.id] = 1; save(); draw(); }
    function bump() { size = (size + 1) % TEACH_SIZES.length; store.set('teachSize', size); draw(); }
    function afterReveal() {
      var it = cur();
      if (isDone(it) || (it.kind === 'vig' && st.revealed)) stopTimer();
      if (it.kind === 'mcq' && st.revealed && st.picked != null) { S.pk = S.pk || {}; S.pk[it.id] = st.picked; if (!S.teams) S.res[it.id] = st.picked === it.c.answer ? 1 : 0; save(); }
      if (it.kind === 'vig' && st.revealed && st.picked != null) {
        S.pk = S.pk || {}; var pk = Array.isArray(S.pk[it.id]) ? S.pk[it.id] : [null, null]; pk[st.step] = st.picked; S.pk[it.id] = pk;
        if (!S.teams) { var rv = Array.isArray(S.res[it.id]) ? S.res[it.id] : [null, null]; rv[st.step] = st.picked === it.c.steps[st.step].answer ? 1 : 0; S.res[it.id] = rv; }
        save();
      }
      draw();
      var a = box.querySelector('.teach__tally') || box.querySelector('.teach__answer'); if (a) a.scrollIntoView({ block: 'nearest', behavior: reduceMotion() ? 'auto' : 'smooth' });
    }
    function toggle() {
      var it = cur();
      if (!revealable(it)) return go(1);
      if ((it.kind === 'mcq' || it.kind === 'vig') && st.revealed && st.hold) { st.hold = false; draw(); var w = box.querySelector('.teach__reason'); if (w) w.scrollIntoView({ block: 'nearest' }); return; }
      if (it.kind === 'hy') { if (st.shown >= blanksOf(it)) { st.shown = 0; draw(); return; } st.shown++; }
      else if (it.kind === 'vig' && st.revealed && !st.step) { nextStep(); return; }
      else if (it.kind === 'drug') {
        if (st.revealed) { st.revealed = false; draw(); return; }
        var n = Math.max(1, st.shown);
        if (n < cluesOf(it).length) { st.shown = n + 1; draw(); var lc = box.querySelector('.tclue:last-child'); if (lc) lc.scrollIntoView({ block: 'nearest' }); return; }
        st.revealed = true;
      }
      else { st.revealed = !st.revealed; st.hold = st.revealed && !!S.xw && (it.kind === 'mcq' || it.kind === 'vig'); if (!st.revealed) { draw(); return; } }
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
      else if ((it.kind === 'mcq' || it.kind === 'vig') && !st.revealed && /^[a-e]$/i.test(e.key)) {
        var i = 'abcde'.indexOf(e.key.toLowerCase());
        if (i < (it.kind === 'vig' ? it.c.steps[st.step] : it.c).choices.length) { e.preventDefault(); st.picked = st.picked === i ? null : i; draw(); }
      }
      else if (S.teams && (isDone(it) || (it.kind === 'vig' && st.revealed)) && revealable(it) && /^[120]$/.test(e.key)) { e.preventDefault(); award({ '1': 'a', '2': 'b', '0': 'none' }[e.key]); }
      else if (!S.teams && it.kind !== 'mcq' && it.kind !== 'vig' && isDone(it) && revealable(it) && /^[yn]$/i.test(e.key)) { e.preventDefault(); mark(e.key.toLowerCase() === 'y' ? 1 : 0); }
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
    return (ups || []).map(function (u) { return blockHTML({ type: 'update', year: u.year, title: u.title, text: u.text, source: u.source }, ''); }).join('');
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
    var html = '<div class="wrap page"><header class="page__head"><h1>Bookmarks</h1><p>Guide sections, drugs, neurotransmitters and targets you have bookmarked with the ribbon button. Saved on this device.</p></header>' +
      (keys.length ? '<ul class="bm-list">' + keys.map(function (k) {
        var b = BOOKMARKS[k];
        return '<li><a href="' + esc(b.href) + '"><span class="bm-list__sub">' + esc(b.sub) + '</span><span class="bm-list__t">' + esc(b.title) + '</span></a><button class="link-btn" type="button" data-unbm="' + esc(k) + '">Remove</button></li>';
      }).join('') + '</ul>' : '<div class="empty"><h2>No bookmarks yet</h2><p>Tap the ribbon beside any section on a Cases &amp; updates page or any library entry to keep it here.</p></div>') + '</div>';
    setView('bookmarks', html);
    document.title = 'Bookmarks — ' + APP;
    main.querySelectorAll('[data-unbm]').forEach(function (b) {
      b.addEventListener('click', function () { delete BOOKMARKS[b.getAttribute('data-unbm')]; store.set('bookmarks', BOOKMARKS); renderBookmarks(); });
    });
  }

  /* ---------- action vocabulary (binding profiles) ---------- */
  var ACTIONS = {
    'inhibitor': { css: 'block', label: 'Inhibitor' }, 'antagonist': { css: 'block', label: 'Antagonist' }, 'blocker': { css: 'block', label: 'Blocker' },
    'inverse agonist': { css: 'block', label: 'Inverse agonist' },
    'agonist': { css: 'stim', label: 'Agonist' }, 'full agonist': { css: 'stim', label: 'Full agonist' }, 'releaser': { css: 'stim', label: 'Releaser' },
    'partial agonist': { css: 'partial', label: 'Partial agonist' },
    'modulator': { css: 'mod', label: 'Modulator' }, 'positive allosteric modulator': { css: 'mod', label: 'Positive allosteric modulator' },
    'negative allosteric modulator': { css: 'block', label: 'Negative allosteric modulator' }, 'substrate': { css: 'mod', label: 'Substrate' }, 'binds': { css: 'mod', label: 'Binds' }, 'inducer': { css: 'stim', label: 'Inducer' }
  };
  function actionOf(a) { return ACTIONS[(a || '').toLowerCase()] || { css: 'mod', label: a || 'Acts at' }; }
  function barHTML(x) {
    var a = actionOf(x.action), known = x.s != null;
    return '<span class="pbar pbar--' + a.css + (known ? '' : ' pbar--unk') + '" style="width:' + (known ? Math.max(1, Math.min(4, x.s)) * 25 : 100) + '%"' + (known ? '' : ' title="Relative strength not yet described"') + '></span>';
  }
  function targetName(id) { var t = byId(SP.targets, id); return t ? (t.short || t.name) : id; }
  function profileHTML(d) {
    if (!d.targets || !d.targets.length) return '';
    var rows = d.targets.slice().sort(function (a, b) { return (b.s || 0) - (a.s || 0); });
    return '<div class="profile" role="table" aria-label="Binding profile of ' + esc(d.name) + '">' + rows.map(function (t) {
      var a = actionOf(t.action);
      var tgt = byId(SP.targets, t.t);
      var name = tgt ? '<a href="#/targets/' + tgt.id + '">' + esc(tgt.short || tgt.name) + '</a>' : esc(t.t);
      return '<div class="profile__row" role="row"><span class="profile__t" role="rowheader">' + name + '</span>' +
        '<span class="profile__bar" role="cell">' + barHTML(t) + '</span>' +
        '<span class="profile__a" role="cell">' + esc(a.label) + (t.note ? '<small>' + fmt(t.note) + '</small>' : '') + '</span></div>';
    }).join('') + '<p class="profile__key"><span class="pkey pkey--block"></span>Blocks or inhibits <span class="pkey pkey--stim"></span>Stimulates <span class="pkey pkey--partial"></span>Partial agonist <span class="pkey pkey--mod"></span>Modulates. Bar length shows relative strength as the book describes it (longest = most potent action; for drugs for psychosis it follows the plus signs on the book’s binding strips, from + to ++++). Striped bars mean the strength has not been described yet.</p></div>';
  }

  /* ---------- drug families (the "type of drug" filter) ---------- */
  var FAM_MAP = null;
  function famIndex() {
    if (FAM_MAP) return FAM_MAP;
    FAM_MAP = { groups: {}, order: {} };
    (SP.drugFamilies || []).forEach(function (f, fi) { f.groups.forEach(function (g, gi) { FAM_MAP.groups[g] = f; FAM_MAP.order[g] = gi; }); FAM_MAP.order[f.id] = fi; });
    return FAM_MAP;
  }
  var FAM_OTHER = { id: 'other', label: 'Adjuncts and other agents', groups: [] };
  function familyOf(d) { return famIndex().groups[d.group] || (SP.drugFamilies || []).filter(function (f) { return f.id === 'other'; })[0] || FAM_OTHER; }
  function familyCounts() {
    var c = {}; (SP.drugs || []).forEach(function (d) { var f = familyOf(d); c[f.id] = (c[f.id] || 0) + 1; }); return c;
  }
  function familyChips(active, counts, attr) {
    var total = (SP.drugs || []).length;
    return '<div class="fam-chips" role="group" aria-label="Drug type">' +
      '<button type="button" class="filter" ' + attr + '="all" aria-pressed="' + (active === 'all') + '">All <span class="muted">' + total + '</span></button>' +
      (SP.drugFamilies || []).filter(function (f) { return counts[f.id]; }).map(function (f) {
        return '<button type="button" class="filter" ' + attr + '="' + f.id + '" aria-pressed="' + (active === f.id) + '">' + esc(f.label) + ' <span class="muted">' + counts[f.id] + '</span></button>';
      }).join('') + '</div>';
  }

  /* ---------- drugs ---------- */
  function drugGroups() { var g = {}; (SP.drugs || []).forEach(function (d) { g[d.group || 'Other'] = 1; }); return Object.keys(g).sort(); }
  function renderDrugs() {
    var drugs = (SP.drugs || []).slice().sort(function (a, b) { return a.name.localeCompare(b.name); });
    var prefs = store.get('drugFilter', { g: 'all', t: 'all', q: '' });
    var fams = (SP.drugFamilies || []).filter(function (f) { return f.groups.some(function (g) { return drugs.some(function (d) { return d.group === g; }); }); });
    if (prefs.g !== 'all' && !fams.some(function (f) { return f.id === prefs.g; })) prefs.g = 'all';
    var tUsed = {}; drugs.forEach(function (d) { (d.targets || []).forEach(function (t) { tUsed[t.t] = 1; }); });
    var html = '<div class="wrap page">' + libHead(null, null, 'Drug database', plural(drugs.length, 'agent') + ' so far, each with mechanism, binding profile, uses, side effects and pearls, linked to the chapters that discuss it. Entries grow as chapters are added.') +
      (drugs.length ? '<div class="lib-tools"><label class="gloss__search"><span class="sr-only">Filter drugs</span><input type="search" id="dq" placeholder="Filter by name, brand or class" value="' + esc(prefs.q) + '" autocomplete="off"></label>' +
        '<label class="select"><span>Drug type</span><select id="dg"><option value="all">All types</option>' + fams.map(function (f) { return '<option value="' + f.id + '"' + (prefs.g === f.id ? ' selected' : '') + '>' + esc(f.label) + '</option>'; }).join('') + '</select></label>' +
        '<label class="select"><span>Acts at</span><select id="dt"><option value="all">Any target</option>' + Object.keys(tUsed).sort(function (a, b) { return targetName(a).localeCompare(targetName(b)); }).map(function (t) { return '<option value="' + esc(t) + '"' + (prefs.t === t ? ' selected' : '') + '>' + esc(targetName(t)) + '</option>'; }).join('') + '</select></label>' +
        '<a class="btn btn--small" href="#/compare">Compare drugs</a><a class="btn btn--small" id="dcheat" href="#/cheat">Cheat sheets</a></div>' +
        '<p class="gloss__count" id="dcount"></p><ul class="drug-grid" id="dlist"></ul>'
        : emptyLib('drugs', 'Drug entries begin with Chapter 2 (transporters, receptors and enzymes as drug targets) and fill in with every clinical chapter.')) + '</div>';
    setView('drugs', html);
    document.title = 'Drug database — ' + APP;
    if (!drugs.length) return;
    var list = main.querySelector('#dlist');
    function draw() {
      var q = main.querySelector('#dq').value.trim().toLowerCase(), g = main.querySelector('#dg').value, t = main.querySelector('#dt').value;
      store.set('drugFilter', { g: g, t: t, q: q });
      var shown = drugs.filter(function (d) {
        if (g !== 'all' && familyOf(d).id !== g) return false;
        if (t !== 'all' && !(d.targets || []).some(function (x) { return x.t === t; })) return false;
        if (q && [d.name, d.brand, d.cls, d.group, familyOf(d).label, (d.aka || []).join(' ')].join(' ').toLowerCase().indexOf(q) < 0) return false;
        return true;
      });
      list.innerHTML = shown.map(function (d) {
        return '<li><a class="drug-card" href="#/drugs/' + d.id + '"><span class="drug-card__name">' + esc(d.name) + '</span>' + (d.brand ? '<span class="drug-card__brand">' + esc(d.brand) + '</span>' : '') +
          '<span class="drug-card__cls">' + esc(d.cls || d.group || '') + '</span><span class="drug-card__mech">' + esc(plain(d.short || d.mechanism || '').slice(0, 120)) + '</span></a></li>';
      }).join('');
      main.querySelector('#dcount').textContent = plural(shown.length, 'agent') + (shown.length < drugs.length ? ' of ' + drugs.length : '');
      var cl = main.querySelector('#dcheat'); if (cl) { cl.setAttribute('href', g === 'all' ? '#/cheat' : '#/cheat/' + g); cl.textContent = g === 'all' ? 'Cheat sheets' : 'Cheat sheet'; }
    }
    ['#dq', '#dg', '#dt'].forEach(function (sel) { main.querySelector(sel).addEventListener(sel === '#dq' ? 'input' : 'change', draw); });
    draw();
  }
  function renderDrug(id) {
    var d = byId(SP.drugs, id);
    if (!d) return renderMissing();
    var se = (d.sideEffects || []).map(function (x) { return '<tr><th scope="row">' + fmt(x.e) + '</th><td>' + fmt(x.via || '') + '</td></tr>'; }).join('');
    var html = '<div class="wrap page lib-page c-drug">' +
      libHead('#/drugs', 'Drugs', esc(d.name) + (d.brand ? ' <span class="lib-head__brand">' + esc(d.brand) + '</span>' : ''), null,
        bookmarkBtn('d:' + d.id, '#/drugs/' + d.id, d.name, 'Drug') + '<a class="btn btn--small" href="#/compare/' + d.id + '">Compare</a>' + monButtons(d)) +
      '<div class="lib-grid"><div class="lib-main">' +
        '<dl class="kv">' + (d.cls ? '<dt>Class</dt><dd>' + fmt(d.cls) + '</dd>' : '') + (d.nbn ? '<dt>Mechanism-based name</dt><dd>' + fmt(d.nbn) + '</dd>' : '') + (d.aka && d.aka.length ? '<dt>Also known as</dt><dd>' + esc(d.aka.join(', ')) + '</dd>' : '') + '</dl>' +
        (d.mechanism ? '<section class="lib-sec"><h2>Mechanism of action</h2><p>' + fmt(d.mechanism) + '</p></section>' : '') +
        (d.targets && d.targets.length ? '<section class="lib-sec"><h2>Binding profile</h2>' + profileHTML(d) + '</section>' : '') +
        (SP.dia && SP.dia.hasRing(d.id) ? '<section class="lib-sec lib-sec--dia"><h2>Receptor ring</h2>' + SP.dia.html({ kind: 'ring', drug: d.id, title: ' ' }) + '</section>' : '') +
        (d.uses && d.uses.length ? '<section class="lib-sec"><h2>Uses discussed in the book</h2><ul>' + d.uses.map(function (u) { return '<li>' + fmt(u) + '</li>'; }).join('') + '</ul></section>' : '') +
        (se ? '<section class="lib-sec"><h2>Side effects and why</h2><div class="table-wrap"><table><thead><tr><th scope="col">Effect</th><th scope="col">Mechanism</th></tr></thead><tbody>' + se + '</tbody></table></div></section>' : '') +
        (d.pearls && d.pearls.length ? '<section class="lib-sec"><h2>Pearls</h2><ul class="pearls">' + d.pearls.map(function (u) { return '<li>' + fmt(u) + '</li>'; }).join('') + '</ul></section>' : '') +
        (d.facts && d.facts.length ? '<section class="lib-sec"><h2>From the chapters</h2>' + factsHTML(d.facts) + '</section>' : '') +
        updatesHTML(d.updates) +
      '</div><aside class="lib-side"><h2>Discussed in</h2><div class="ref-chips">' + (d.chapters || []).map(chRef).join('') + '</div>' +
        relatedDrugsHTML(d) + '<p class="report-row report-row--side">' + reportLink('Drug database, ' + d.name, '#/drugs/' + d.id) + '</p></aside></div></div>';
    setView('drug:' + id, html);
    bindBookmarks(main);
    linkTerms(main.querySelector('.lib-main'));
    document.title = d.name + ' — ' + APP;
  }
  function monButtons(d) {
    var ms = monFor(d);
    return ms.map(function (e) { return '<a class="btn btn--small btn--mon" href="#/monitoring/' + encodeURIComponent(e.id) + '">' + (ms.length > 1 ? 'Monitoring: ' + esc(e.name) : 'Monitoring') + '</a>'; }).join('');
  }
  function relatedDrugsHTML(d) {
    var same = (SP.drugs || []).filter(function (x) { return x.id !== d.id && x.group && x.group === d.group; }).slice(0, 10);
    var fam = familyOf(d), cheat = famById(fam.id) ? '<p class="side-cheat"><a class="btn btn--small" href="#/cheat/' + fam.id + '">Cheat sheet: ' + esc(fam.label) + '</a></p>' : '';
    var nRs = reasonBank().items.filter(function (it) { return it.drug === d.id || it.drug2 === d.id; }).length;
    if (nRs) cheat += '<p class="side-reason"><a class="btn btn--small" href="#/reason/drug/' + d.id + '">Reasoning questions (' + nRs + ')</a></p>';
    if (!same.length) return cheat ? '<h2>Same class</h2>' + cheat : '';
    return '<h2>Same class</h2><ul class="side-links">' + same.map(function (x) { return '<li><a href="#/drugs/' + x.id + '">' + esc(x.name) + '</a></li>'; }).join('') + '</ul>' + cheat;
  }

  /* ---------- diagrams (34.0.0) ----------
     The drawings and their handlers live in js/diagrams.js (SP.dia), the content in data/diagrams.js.
     Here: the Diagrams page (#/diagrams, #/diagrams/<kind>/<arg>), the embeds on target pages, search rows
     and the teaching-mode slide. Guide sections embed one with a block { type: 'diagram', dia: {spec}, label }. */
  if (SP.dia) SP.dia.fmt = fmt;
  function diaSpec(kind, arg) {
    var spec = { kind: kind, full: true, pick: true };
    if (kind === 'spectrum') spec.preset = arg || null;
    if (kind === 'occupancy') spec.target = arg || 'd2';
    if (kind === 'pathways') spec.state = arg || null;
    if (kind === 'ring') { var ids = String(arg || '').split(','); spec.drug = ids[0] || null; spec.vs = ids[1] || null; }
    return spec;
  }
  function renderDiagrams(kind, arg) {
    var list = SP.dia ? SP.dia.list() : [], cur = kind ? list.filter(function (d) { return d.kind === kind; })[0] : null;
    if (kind && !cur) return renderMissing();
    if (!cur) {
      setView('diagrams', '<div class="wrap page">' + libHead(null, null, 'Diagrams', 'Four interactive drawings to move, tap and compare. Each is an original schematic built from the chapters and the drug library, with the book pages it rests on. They also appear on the chapters’ Cases &amp; updates pages, on drug and target pages, and as Diagram questions in Teaching mode.') +
        '<ul class="cheat-grid dia-grid">' + list.map(function (d) {
          return '<li><a class="cheat-card c-' + d.css + '" href="#/diagrams/' + d.kind + '"><span class="cheat-card__name">' + esc(d.title) + '</span><span class="cheat-card__groups">' + esc(d.blurb) + '</span></a></li>';
        }).join('') + '</ul><p class="dia-teach"><a class="btn" href="#/teach">Use them in Teaching mode</a></p></div>');
      document.title = 'Diagrams — ' + APP;
      return;
    }
    var more = '';
    if (kind === 'spectrum') {
      var pre = SP.diagrams.spectrum.presets || {};
      more = '<p class="dia-switch">' + [['', 'Any receptor']].concat(Object.keys(pre).map(function (k) { return [k, pre[k].title]; })).map(function (x) {
        return '<a class="filter' + ((arg || '') === x[0] ? ' is-on' : '') + '" href="#/diagrams/spectrum' + (x[0] ? '/' + x[0] : '') + '"' + ((arg || '') === x[0] ? ' aria-current="page"' : '') + '>' + esc(x[1]) + '</a>';
      }).join('') + '</p>';
    }
    setView('diagrams:' + kind + '/' + (arg || ''), '<div class="wrap page lib-page dia-page c-' + cur.css + '">' + libHead('#/diagrams', 'Diagrams', esc(cur.title), esc(cur.blurb)) + more +
      SP.dia.html(diaSpec(kind, arg)) + '</div>');
    document.title = cur.title + ' — ' + APP;
  }
  function targetDiagrams(t) {
    if (!SP.dia || !SP.diagrams) return '';
    var out = '';
    if ((SP.diagrams.occupancy || {})[t.id]) out += SP.dia.html({ kind: 'occupancy', target: t.id });
    Object.keys((SP.diagrams.spectrum || {}).presets || {}).forEach(function (k) { if (k === t.id) out += SP.dia.html({ kind: 'spectrum', preset: k }); });
    return out ? '<section class="lib-sec lib-sec--dia"><h2>Diagrams</h2>' + out + '</section>' : '';
  }
  function diagramIndex() {
    if (!SP.dia) return [];
    return SP.dia.list().map(function (d) { return { ch: null, kind: 'diagram', title: d.title, text: plain(d.blurb + ' ' + d.text), href: '#/diagrams/' + d.kind }; });
  }
  /* teaching slide: the drawing hides the answer (blind) until the slide is revealed */
  function teachDiagram(q, open) {
    var spec = {}, k;
    for (k in q.dia) if (has(q.dia, k)) spec[k] = q.dia[k];
    spec.blind = !open; spec.teach = true; spec.full = true; spec.pick = false;
    return '<div class="teach__dia">' + SP.dia.html(spec) + '</div>';
  }

  /* ---------- drug-class cheat sheets (28.0.0) ----------
     One sheet per drug type in SP.drugFamilies, built only from the library fields (class, NbN name,
     binding profile, uses, side effects, pearls), so it stays in step with the drug database.
     Routes: #/cheat (index) and #/cheat/<familyId>. "Key points" trims each drug to its highest-yield rows. */
  var CHEAT_KEY = { targets: 4, uses: 3, se: 3, pearls: 2 };
  function famById(id) { return (SP.drugFamilies || []).filter(function (f) { return f.id === id; })[0] || null; }
  function famDrugs(f) {
    var ix = famIndex();
    return (SP.drugs || []).filter(function (d) { return familyOf(d).id === f.id; }).sort(function (a, b) {
      var ga = has(ix.order, a.group) && ix.groups[a.group] === f ? ix.order[a.group] : 99, gb = has(ix.order, b.group) && ix.groups[b.group] === f ? ix.order[b.group] : 99;
      return ga - gb || a.name.localeCompare(b.name);
    });
  }
  function sortedTargets(d) {
    return (d.targets || []).map(function (x, i) { return { x: x, i: i }; }).sort(function (a, b) {
      var sa = a.x.s == null ? -1 : a.x.s, sb = b.x.s == null ? -1 : b.x.s; return sb - sa || a.i - b.i;
    }).map(function (o) { return o.x; });
  }
  function cheatRows(d, full) {
    function cut(arr, n) { arr = arr || []; return { list: full ? arr : arr.slice(0, n), more: full ? 0 : Math.max(0, arr.length - n) }; }
    return { targets: cut(sortedTargets(d), CHEAT_KEY.targets), uses: cut(d.uses, CHEAT_KEY.uses), se: cut(d.sideEffects, CHEAT_KEY.se), pearls: cut(d.pearls, CHEAT_KEY.pearls) };
  }
  function famChapters(ds) {
    var seen = {}; ds.forEach(function (d) { (d.chapters || []).forEach(function (c) { seen[c.ch] = 1; }); });
    return Object.keys(seen).map(function (id) { return planned(id); }).filter(Boolean).sort(function (a, b) { return a.number - b.number; });
  }
  // targets that at least half of the class (and at least two drugs) act on, with the most common action
  function sharedTargets(ds) {
    var c = {};
    ds.forEach(function (d) {
      var done = {};
      (d.targets || []).forEach(function (x) {
        if (done[x.t]) return; done[x.t] = 1;
        var e = c[x.t] = c[x.t] || { t: x.t, n: 0, acts: {} };
        e.n++; var a = actionOf(x.action).label; e.acts[a] = (e.acts[a] || 0) + 1;
      });
    });
    var need = Math.max(2, Math.ceil(ds.length / 2));
    return Object.keys(c).map(function (k) { return c[k]; }).filter(function (e) { return e.n >= need; }).sort(function (a, b) { return b.n - a.n || targetName(a.t).localeCompare(targetName(b.t)); })
      .map(function (e) {
        var ks = Object.keys(e.acts).sort(function (a, b) { return e.acts[b] - e.acts[a]; });
        e.action = ks[0]; e.same = e.acts[ks[0]];
        e.other = ks.slice(1).map(function (k) { return k.toLowerCase() + ' ' + e.acts[k]; }).join(', ');
        return e;
      });
  }
  function famGroups(f, ds) {
    var out = [];
    f.groups.concat(ds.map(function (d) { return d.group; })).forEach(function (g) {
      if (!g || out.some(function (o) { return o.g === g; })) return;
      var n = ds.filter(function (d) { return d.group === g; }).length;
      if (n) out.push({ g: g, n: n });
    });
    return out;
  }
  function dots(s) { return s == null ? '' : '<span class="sdots" aria-label="strength ' + s + ' of 4">' + [1, 2, 3, 4].map(function (i) { return '<i' + (i <= s ? ' class="on"' : '') + '></i>'; }).join('') + '</span>'; }
  function targetText(x) { var a = actionOf(x.action); return targetName(x.t) + ' ' + a.label.toLowerCase() + (x.s != null ? ' (' + x.s + '/4)' : ''); }
  function seText(x) { return x.e + (x.via ? ' (' + x.via + ')' : ''); }

  function renderCheats() {
    var fams = (SP.drugFamilies || []).map(function (f) { return { f: f, ds: famDrugs(f) }; }).filter(function (o) { return o.ds.length; });
    var html = '<div class="wrap page">' + libHead(null, null, 'Drug-class cheat sheets', 'One sheet per type of drug: what the class shares, binding at a glance, and each agent’s key targets, uses, side effects and pearls. Every sheet prints as a two-column PDF. Built from the drug database, so page references live on each drug’s entry.') +
      '<ul class="cheat-grid">' + fams.map(function (o) {
        var gs = famGroups(o.f, o.ds);
        return '<li><a class="cheat-card" href="#/cheat/' + o.f.id + '"><span class="cheat-card__name">' + esc(o.f.label) + '</span><span class="cheat-card__meta">' + plural(o.ds.length, 'drug') + ' · ' + famChapters(o.ds).map(function (c) { return 'Ch ' + c.number; }).join(', ') + '</span>' +
          '<span class="cheat-card__groups">' + esc(gs.map(function (g) { return g.g; }).join(' · ')) + '</span></a></li>';
      }).join('') + '</ul></div>';
    setView('cheats', html);
    document.title = 'Cheat sheets — ' + APP;
  }

  function cheatPdfSpec(f, ds, prefs, glance) {
    var full = prefs.detail === 'all', chs = famChapters(ds);
    var topics = [{ topic: 'Class at a glance', items: glance }];
    ds.forEach(function (d) {
      var r = cheatRows(d, full), items = [];
      items.push('*' + (d.cls || d.group || '') + '*' + (d.nbn ? '. NbN: ' + d.nbn : ''));
      if (d.short) items.push('**Mechanism:** ' + d.short);
      if (r.targets.list.length) items.push('**Key targets:** ' + r.targets.list.map(targetText).join('; ') + (r.targets.more ? '; +' + r.targets.more + ' more' : ''));
      if (r.uses.list.length) items.push('**Uses:** ' + r.uses.list.join('; '));
      if (r.se.list.length) items.push('**Side effects:** ' + r.se.list.map(seText).join('; '));
      r.pearls.list.forEach(function (p) { items.push('Pearl: ' + p); });
      topics.push({ topic: d.name + (d.brand ? ' (' + d.brand + ')' : ''), items: items.map(richText) });
    });
    return {
      paper: prefs.paper, footer: ATTRIBUTION, title: f.label + ' cheat sheet', minPt: 7, maxPt: 9.5,
      chapters: [{ kicker: 'Drug-class cheat sheet' + (full ? '' : ' (key points)'), title: f.label, source: [BOOK, chs.length ? (chs.length > 1 ? 'Chapters ' : 'Chapter ') + chs.map(function (c) { return c.number; }).join(', ') : ''],
        running: f.label + ' cheat sheet', topics: topics }]
    };
  }

  function renderCheat(id) {
    var f = famById(id);
    if (!f) return renderMissing();
    var ds = famDrugs(f);
    if (!ds.length) return renderMissing();
    var prefs = store.get('cheatPrefs', { detail: 'key', paper: 'a4', g: 'all' });
    if (prefs.detail !== 'all') prefs.detail = 'key';
    if (!PAPER[prefs.paper]) prefs.paper = 'a4';
    var groups = famGroups(f, ds), chs = famChapters(ds), shared = sharedTargets(ds);
    var gFilter = prefs.gf && prefs.gf[f.id] && groups.some(function (g) { return g.g === prefs.gf[f.id]; }) ? prefs.gf[f.id] : 'all';
    var glance = [];
    glance.push('**' + plural(ds.length, 'drug') + '**' + (groups.length > 1 ? ': ' + groups.map(function (g) { return g.g + ' ' + g.n; }).join(', ') : ''));
    if (shared.length) glance.push('**Shared targets:** ' + shared.slice(0, 6).map(function (e) { return targetName(e.t) + ' ' + e.action.toLowerCase() + ' (' + e.same + '/' + ds.length + (e.other ? '; also ' + e.other : '') + ')'; }).join('; '));
    else glance.push('**Shared targets:** none common to half the class; the agents work by different mechanisms.');
    // binding matrix: drugs with any described strength × targets used by 2+ of them
    var mx = ds.filter(function (d) { return (d.targets || []).some(function (x) { return x.s != null; }); });
    var matrix = '';
    if (mx.length >= 3) {
      var tc = {}; mx.forEach(function (d) { (d.targets || []).forEach(function (x) { if (x.s != null) tc[x.t] = (tc[x.t] || 0) + 1; }); });
      var cols = Object.keys(tc).filter(function (k) { return tc[k] >= 2; }).sort(function (a, b) { return tc[b] - tc[a] || targetName(a).localeCompare(targetName(b)); }).slice(0, 12);
      if (cols.length >= 2) matrix = '<section class="lib-sec"><h2>Binding at a glance</h2><p class="muted cheat-note">The ' + plural(mx.length, 'agent') + ' whose binding strength the book describes. Darker = stronger (1–4); colour = action; blank = not described as acting there.</p>' +
        '<div class="table-wrap cheat-mx"><table><thead><tr><th scope="col">Drug</th>' + cols.map(function (c) { return '<th scope="col"><a href="#/targets/' + c + '">' + esc(targetName(c)) + '</a></th>'; }).join('') + '</tr></thead><tbody>' +
        mx.map(function (d) {
          return '<tr><th scope="row"><a href="#/drugs/' + d.id + '">' + esc(d.name) + '</a></th>' + cols.map(function (c) {
            var x = null; (d.targets || []).forEach(function (y) { if (y.t === c) x = y; });
            if (!x) return '<td></td>';
            var a = actionOf(x.action);
            return '<td><span class="mx mx--' + a.css + (x.s == null ? ' mx--unk' : ' mx--s' + Math.max(1, Math.min(4, x.s))) + '" title="' + esc(a.label + (x.s != null ? ', strength ' + x.s + ' of 4' : ', strength not described')) + '">' + (x.s != null ? x.s : '?') + '</span></td>';
          }).join('') + '</tr>';
        }).join('') + '</tbody></table></div>' +
        '<p class="profile__key"><span class="pkey pkey--block"></span>Blocks or inhibits <span class="pkey pkey--stim"></span>Stimulates <span class="pkey pkey--partial"></span>Partial agonist <span class="pkey pkey--mod"></span>Modulates</p></section>';
    }
    function seg(name, opts, cur) {
      return '<div class="seg" role="radiogroup">' + opts.map(function (o) { return '<label><input type="radio" name="' + name + '" value="' + o[0] + '"' + (o[0] === cur ? ' checked' : '') + '><span>' + o[1] + '</span></label>'; }).join('') + '</div>';
    }
    var html = '<div class="wrap page lib-page c-drug cheat-page">' +
      libHead('#/cheat', 'Cheat sheets', esc(f.label), null, '<a class="btn btn--small" href="#/compare/' + f.id + '">Compare</a><a class="btn btn--small" href="#cheat-pdf" id="cheat-jump">PDF</a>') +
      '<section class="cheat-glance"><dl class="kv">' +
        '<dt>Drugs</dt><dd>' + plural(ds.length, 'agent') + (groups.length > 1 ? ' in ' + groups.length + ' subgroups' : '') + '</dd>' +
        '<dt>Discussed in</dt><dd><span class="ref-chips">' + chs.map(function (c) { return chRef({ ch: c.id }); }).join('') + '</span></dd>' +
        '<dt>Shared targets</dt><dd>' + (shared.length ? '<ul class="cheat-shared">' + shared.slice(0, 6).map(function (e) {
          return '<li><a href="#/targets/' + e.t + '">' + esc(targetName(e.t)) + '</a> <span class="muted">' + esc(e.action.toLowerCase()) + ', ' + e.same + ' of ' + ds.length + (e.other ? ' (also ' + esc(e.other) + ')' : '') + '</span></li>';
        }).join('') + '</ul>' : '<span class="muted">None common to half the class: these agents work by different mechanisms.</span>') + '</dd>' +
      '</dl></section>' + matrix +
      '<section class="lib-sec"><h2>Drug by drug</h2>' +
        '<div class="cheat-tools"><div class="handout-tools__row"><span class="handout-tools__label">Detail</span>' + seg('detail', [['key', 'Key points'], ['all', 'Everything']], prefs.detail) + '</div>' +
        (groups.length > 1 ? '<div class="fam-chips" role="group" aria-label="Subgroup"><button type="button" class="filter" data-cg="all" aria-pressed="' + (gFilter === 'all') + '">All <span class="muted">' + ds.length + '</span></button>' +
          groups.map(function (g) { return '<button type="button" class="filter" data-cg="' + esc(g.g) + '" aria-pressed="' + (gFilter === g.g) + '">' + esc(g.g) + ' <span class="muted">' + g.n + '</span></button>'; }).join('') + '</div>' : '') +
        '</div><div id="cheat-body"></div></section>' +
      '<section class="lib-sec handout-tools" id="cheat-pdf"><h2>Download PDF</h2><p class="muted cheat-note">A two-column sheet of this class with the detail level chosen above (all subgroups). The type size is the largest that keeps it to the fewest pages.</p>' +
        '<div class="handout-tools__row"><span class="handout-tools__label">Paper</span>' + seg('paper', [['a4', 'A4'], ['letter', 'Letter']], prefs.paper) + '</div>' +
        '<div class="handout-tools__go"><button class="btn btn--solid" type="button" id="cheat-print">Create PDF</button><p class="handout-fit" id="cheat-fit" aria-live="polite"></p></div></section>' +
      '<p class="report-row">' + reportLink('Cheat sheet, ' + f.label, '#/cheat/' + f.id) + '</p></div>';
    setView('cheat:' + f.id, html);
    document.title = f.label + ' cheat sheet — ' + APP;
    var body = main.querySelector('#cheat-body'), fit = main.querySelector('#cheat-fit'), btn = main.querySelector('#cheat-print');
    var alive = true;
    function cell(label, inner) { return '<td data-label="' + label + '">' + inner + '</td>'; }
    function more(n) { return n ? '<li class="muted">+' + n + ' more on the drug page</li>' : ''; }
    function draw() {
      var full = prefs.detail === 'all', cur = null, rows = '';
      ds.filter(function (d) { return gFilter === 'all' || d.group === gFilter; }).forEach(function (d) {
        if (groups.length > 1 && gFilter === 'all' && d.group !== cur) { cur = d.group; rows += '<tr class="table-group"><td colspan="5">' + esc(cur || 'Other') + '</td></tr>'; }
        var r = cheatRows(d, full);
        rows += '<tr><th scope="row"><a href="#/drugs/' + d.id + '">' + esc(d.name) + '</a>' + (d.brand ? '<span class="muted cheat-brand">' + esc(d.brand) + '</span>' : '') + (d.nbn ? '<small>' + fmt(d.nbn) + '</small>' : '') + '</th>' +
          cell('Key targets', r.targets.list.length ? '<ul class="cheat-t">' + r.targets.list.map(function (x) { var a = actionOf(x.action); return '<li><span class="cheat-t__n">' + esc(targetName(x.t)) + '</span> <span class="act act--' + a.css + '">' + esc(a.label) + '</span> ' + dots(x.s) + '</li>'; }).join('') + more(r.targets.more) + '</ul>' : '<span class="muted">—</span>') +
          cell('Uses', r.uses.list.length ? '<ul>' + r.uses.list.map(function (u) { return '<li>' + fmt(u) + '</li>'; }).join('') + more(r.uses.more) + '</ul>' : '<span class="muted">—</span>') +
          cell('Side effects (why)', r.se.list.length ? '<ul>' + r.se.list.map(function (x) { return '<li>' + fmt(x.e) + (x.via ? ' <span class="muted">— ' + fmt(x.via) + '</span>' : '') + '</li>'; }).join('') + more(r.se.more) + '</ul>' : '<span class="muted">—</span>') +
          cell('Pearls', r.pearls.list.length ? '<ul>' + r.pearls.list.map(function (p) { return '<li>' + fmt(p) + '</li>'; }).join('') + more(r.pearls.more) + '</ul>' : '<span class="muted">—</span>') + '</tr>';
      });
      body.innerHTML = '<div class="table-wrap cheat-table"><table><thead><tr><th scope="col">Drug</th><th scope="col">Key targets</th><th scope="col">Uses</th><th scope="col">Side effects (why)</th><th scope="col">Pearls</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
      linkTerms(body);
    }
    function spec() { return cheatPdfSpec(f, ds, prefs, glance); }
    function planFit(P) { var s = spec(), first = P.layout(s, s.minPt); s.maxPages = first.count; return { s: s, pl: P.plan(s) }; }
    function refresh() {
      btn.disabled = true; fit.className = 'handout-fit'; fit.textContent = 'Checking the fit…';
      return loadPdf().then(function (P) {
        if (!alive) return;
        var r = planFit(P); btn.disabled = false;
        fit.textContent = plural(r.pl.count, 'page') + ' at ' + (Math.round(r.pl.size * 10) / 10) + ' pt (' + (prefs.detail === 'all' ? 'everything' : 'key points') + ').';
      }).catch(function (e) { fit.className = 'handout-fit is-warn'; fit.textContent = pdfErrorMsg(e); btn.disabled = false; });
    }
    main.querySelectorAll('input[name=detail], input[name=paper]').forEach(function (i) {
      i.addEventListener('change', function () { prefs[i.name] = i.value; store.set('cheatPrefs', prefs); if (i.name === 'detail') draw(); refresh(); });
    });
    main.querySelectorAll('[data-cg]').forEach(function (b) {
      b.addEventListener('click', function () {
        gFilter = b.getAttribute('data-cg'); prefs.gf = prefs.gf || {}; prefs.gf[f.id] = gFilter; store.set('cheatPrefs', prefs);
        main.querySelectorAll('[data-cg]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        draw();
      });
    });
    main.querySelector('#cheat-jump').addEventListener('click', function (e) { e.preventDefault(); main.querySelector('#cheat-pdf').scrollIntoView({ block: 'start', behavior: 'smooth' }); });
    btn.addEventListener('click', function () {
      if (btn.disabled) return;
      var label = btn.textContent; btn.disabled = true; btn.textContent = 'Creating…';
      loadPdf().then(function (P) {
        var r = planFit(P);
        return P.generate(r.s).then(function (out) {
          P.save(out.blob, 'Stahl-cheat-sheet-' + f.id + (prefs.detail === 'all' ? '-full' : '') + '.pdf');
          fit.className = 'handout-fit'; fit.textContent = 'PDF created (' + plural(out.pages, 'page') + '). Check your downloads or share sheet.';
        });
      }).catch(function (e) { fit.className = 'handout-fit is-warn'; fit.textContent = pdfErrorMsg(e); })
        .then(function () { btn.textContent = label; btn.disabled = false; });
    });
    draw(); refresh();
    view.cleanup = function () { alive = false; };
  }

  /* ---------- neurotransmitters ---------- */
  function renderNTs() {
    var nts = SP.nts || [];
    var fams = {}; nts.forEach(function (n) { (fams[n.family || 'Other'] = fams[n.family || 'Other'] || []).push(n); });
    var order = ['Monoamine', 'Amino acid', 'Acetylcholine', 'Neuropeptide', 'Lipid (endocannabinoid)', 'Gas', 'Neurotrophin', 'Hormone', 'Other'];
    var keys = Object.keys(fams).sort(function (a, b) { return (order.indexOf(a) + 99) % 99 - (order.indexOf(b) + 99) % 99; });
    var html = '<div class="wrap page">' + libHead(null, null, 'Neurotransmitters', 'The brain’s chemical messengers. The six that most psychotropic drugs target are marked <span class="key6">Key six</span>. Each entry gathers what every chapter says about it, with page references.') +
      (nts.length ? keys.map(function (k) {
        return '<section class="nt-fam"><h2>' + esc(k) + '</h2><ul class="nt-grid">' + fams[k].map(function (n) {
          return '<li><a class="nt-card" href="#/nt/' + n.id + '"><span class="nt-card__abbr">' + esc(n.abbr || n.name.slice(0, 3)) + '</span><span class="nt-card__name">' + esc(n.name) + (n.key6 ? ' <span class="key6">Key six</span>' : '') + '</span><span class="nt-card__sum">' + esc(plain(n.summary || '').slice(0, 130)) + '</span></a></li>';
        }).join('') + '</ul></section>';
      }).join('') : emptyLib('neurotransmitters', 'Entries arrive with the chapters.')) + '</div>';
    setView('nts', html);
    document.title = 'Neurotransmitters — ' + APP;
  }
  function renderNT(id) {
    var n = byId(SP.nts, id);
    if (!n) return renderMissing();
    var recs = (SP.targets || []).filter(function (t) { return t.nt === n.id; });
    var drugs = (SP.drugs || []).filter(function (d) { return (d.targets || []).some(function (x) { var t = byId(SP.targets, x.t); return t && t.nt === n.id; }) || (d.nts || []).indexOf(n.id) > -1; });
    function list(title, arr) { return arr && arr.length ? '<section class="lib-sec"><h2>' + title + '</h2><ul>' + arr.map(function (x) { return '<li>' + fmt(x) + '</li>'; }).join('') + '</ul></section>' : ''; }
    var html = '<div class="wrap page lib-page c-mech">' +
      libHead('#/nt', 'Neurotransmitters', esc(n.name) + (n.abbr ? ' <span class="lib-head__brand">' + esc(n.abbr) + '</span>' : ''), null, bookmarkBtn('n:' + n.id, '#/nt/' + n.id, n.name, 'Neurotransmitter')) +
      '<div class="lib-grid"><div class="lib-main">' +
        '<dl class="kv"><dt>Family</dt><dd>' + esc(n.family || '') + (n.key6 ? ' <span class="key6">Key six</span>' : '') + '</dd></dl>' +
        (n.summary ? '<p class="lib-lede">' + fmt(n.summary) + '</p>' : '') +
        (n.synthesis && n.synthesis.length ? '<section class="lib-sec"><h2>Synthesis</h2>' + blockHTML({ type: 'flow', steps: n.synthesis.map(function (s) { return typeof s === 'string' ? [s] : s; }) }, '') + '</section>' : '') +
        list('Termination of action', n.termination) +
        (n.pathways && n.pathways.length ? '<section class="lib-sec"><h2>Pathways</h2><div class="table-wrap"><table><thead><tr><th scope="col">Pathway</th><th scope="col">From → to</th><th scope="col">Role</th></tr></thead><tbody>' +
          n.pathways.map(function (p) { return '<tr><th scope="row">' + fmt(p.name) + '</th><td>' + fmt(p.route || '') + '</td><td>' + fmt(p.role || '') + '</td></tr>'; }).join('') + '</tbody></table></div></section>' : '') +
        list('Functions', n.roles) + list('Clinical relevance', n.clinical) +
        (n.facts && n.facts.length ? '<section class="lib-sec"><h2>From the chapters</h2>' + factsHTML(n.facts) + '</section>' : '') +
        updatesHTML(n.updates) +
      '</div><aside class="lib-side">' +
        '<h2>Receptors and targets</h2>' + (recs.length ? '<ul class="side-links">' + recs.map(function (t) { return '<li><a href="#/targets/' + t.id + '">' + esc(t.short || t.name) + '</a> <span class="muted">' + esc(t.family) + '</span></li>'; }).join('') + '</ul>' : '<p class="muted">Added with Chapters 2 and 3 onward.</p>') +
        (drugs.length ? '<h2>Drugs acting here</h2><ul class="side-links">' + drugs.map(function (d) { return '<li><a href="#/drugs/' + d.id + '">' + esc(d.name) + '</a></li>'; }).join('') + '</ul>' : '') +
        '<h2>Discussed in</h2><div class="ref-chips">' + uniqChapters(n.facts).map(chRef).join('') + '</div></aside></div></div>';
    setView('nt:' + id, html);
    bindBookmarks(main);
    linkTerms(main.querySelector('.lib-main'));
    document.title = n.name + ' — ' + APP;
  }
  function uniqChapters(facts) { var seen = {}, out = []; (facts || []).forEach(function (f) { if (!seen[f.ch]) { seen[f.ch] = 1; out.push({ ch: f.ch }); } }); return out; }

  /* ---------- receptors and other targets ---------- */
  var TARGET_FAMS = ['G-protein-linked receptor', 'Ligand-gated ion channel', 'Voltage-sensitive ion channel', 'Transporter', 'Enzyme', 'Intracellular receptor', 'Neurotrophin receptor', 'Other'];
  function drugsAt(tid) {
    var out = [];
    (SP.drugs || []).forEach(function (d) { (d.targets || []).forEach(function (x) { if (x.t === tid) out.push({ d: d, x: x }); }); });
    return out.sort(function (a, b) { return (b.x.s || 0) - (a.x.s || 0); });
  }
  function renderTargets() {
    var ts = SP.targets || [];
    var fams = {}; ts.forEach(function (t) { (fams[t.family || 'Other'] = fams[t.family || 'Other'] || []).push(t); });
    var html = '<div class="wrap page">' + libHead(null, null, 'Receptors and drug targets', 'Receptors, transporters, enzymes and ion channels. Open any target to see what stimulating or blocking it does clinically (the side-effect mapper) and which drugs act there most strongly.') +
      (ts.length ? TARGET_FAMS.filter(function (f) { return fams[f]; }).map(function (f) {
        return '<section class="nt-fam"><h2>' + esc(f) + 's</h2><ul class="target-grid">' + fams[f].map(function (t) {
          var nt = byId(SP.nts, t.nt), n = drugsAt(t.id).length;
          return '<li><a class="target-card" href="#/targets/' + t.id + '"><span class="target-card__name">' + esc(t.short || t.name) + '</span><span class="target-card__meta">' + esc(nt ? nt.name : (t.ntLabel || '')) + (n ? ' · ' + plural(n, 'drug') : '') + '</span></a></li>';
        }).join('') + '</ul></section>';
      }).join('') : emptyLib('targets', 'Targets arrive with the chapters.')) + '</div>';
    setView('targets', html);
    document.title = 'Receptors and targets — ' + APP;
  }
  function renderTarget(id) {
    var t = byId(SP.targets, id);
    if (!t) return renderMissing();
    var nt = byId(SP.nts, t.nt);
    var ds = drugsAt(t.id);
    function effects(title, arr, css) { return arr && arr.length ? '<div class="fx fx--' + css + '"><h3>' + title + '</h3><ul>' + arr.map(function (x) { return '<li>' + fmt(x) + '</li>'; }).join('') + '</ul></div>' : ''; }
    var html = '<div class="wrap page lib-page c-guide">' +
      libHead('#/targets', 'Receptors & targets', esc(t.name), null, bookmarkBtn('t:' + t.id, '#/targets/' + t.id, t.name, 'Target')) +
      '<div class="lib-grid"><div class="lib-main">' +
        '<dl class="kv"><dt>Type</dt><dd>' + esc(t.family) + '</dd>' + (nt ? '<dt>Neurotransmitter</dt><dd><a href="#/nt/' + nt.id + '">' + esc(nt.name) + '</a></dd>' : '') + (t.coupling ? '<dt>Coupling</dt><dd>' + fmt(t.coupling) + '</dd>' : '') + (t.location ? '<dt>Location</dt><dd>' + fmt(t.location) + '</dd>' : '') + '</dl>' +
        (t.summary ? '<p class="lib-lede">' + fmt(t.summary) + '</p>' : '') +
        ((t.stim && t.stim.length) || (t.block && t.block.length) ? '<section class="lib-sec"><h2>Side-effect mapper</h2><div class="fx-grid">' + effects('Stimulating it', t.stim, 'stim') + effects('Blocking or inhibiting it', t.block, 'block') + '</div></section>' : '') +
        targetDiagrams(t) +
        (t.facts && t.facts.length ? '<section class="lib-sec"><h2>From the chapters</h2>' + factsHTML(t.facts) + '</section>' : '') +
        updatesHTML(t.updates) +
      '</div><aside class="lib-side"><h2>Drugs acting here</h2>' +
        (ds.length ? '<ul class="side-links side-links--bars">' + ds.map(function (r) { var a = actionOf(r.x.action); return '<li><a href="#/drugs/' + r.d.id + '">' + esc(r.d.name) + '</a><span class="mini">' + barHTML(r.x) + '</span><span class="muted">' + esc(a.label) + '</span></li>'; }).join('') + '</ul>' : '<p class="muted">Drug entries for this target arrive with later chapters.</p>') +
        '<h2>Discussed in</h2><div class="ref-chips">' + uniqChapters(t.facts).map(chRef).join('') + '</div></aside></div></div>';
    setView('target:' + id, html);
    bindBookmarks(main);
    linkTerms(main.querySelector('.lib-main'));
    document.title = t.name + ' — ' + APP;
  }

  /* ---------- compare ---------- */
  function renderCompare(arg) {
    var drugs = (SP.drugs || []).slice().sort(function (a, b) { return a.name.localeCompare(b.name); });
    // route: #/compare/<ids> or #/compare/<family>/<ids>
    var parts = (arg || '').split('/').filter(Boolean), famArg = null, idArg = '';
    var isFam = function (x) { return x === 'all' || (SP.drugFamilies || []).some(function (f) { return f.id === x; }); };
    if (parts.length && isFam(parts[0])) { famArg = parts[0]; idArg = parts[1] || ''; }
    else idArg = parts[0] || '';
    var ids = idArg.split(',').filter(function (x) { return byId(SP.drugs, x); }).slice(0, 3);
    var famList = (SP.drugFamilies || []).filter(function (f) { return familyCounts()[f.id]; });
    var fam = 'all';
    if (famArg && (famArg === 'all' || famList.some(function (f) { return f.id === famArg; }))) fam = famArg;
    else if (ids.length) fam = familyOf(byId(SP.drugs, ids[0])).id;
    if (!drugs.length) {
      setView('compare', '<div class="wrap page">' + libHead(null, null, 'Compare drugs', 'Put two or three agents side by side.') + emptyLib('drugs to compare', 'Drug entries begin with Chapter 2.') + '</div>');
      document.title = 'Compare drugs — ' + APP; return;
    }
    function slotOptions(i, q) {
      var cur = ids[i], seen = {}, groups = {}, order = [];
      drugs.forEach(function (d) {
        var inFam = fam === 'all' || familyOf(d).id === fam;
        var hit = !q || [d.name, d.brand, d.cls, d.group, (d.aka || []).join(' ')].join(' ').toLowerCase().indexOf(q) >= 0;
        if (!(d.id === cur || (inFam && hit))) return;
        var lab = fam === 'all' ? familyOf(d).label : (d.group || 'Other');
        if (!groups[lab]) { groups[lab] = []; order.push(lab); }
        groups[lab].push(d);
      });
      var out = '<option value="">' + (order.length ? '— choose —' : 'No match') + '</option>';
      order.forEach(function (lab) {
        out += '<optgroup label="' + esc(lab) + '">' + groups[lab].map(function (d) { return '<option value="' + d.id + '"' + (cur === d.id ? ' selected' : '') + '>' + esc(d.name) + '</option>'; }).join('') + '</optgroup>';
      });
      return out;
    }
    function sel(i) { return '<label class="select"><span>Drug ' + (i + 1) + '</span><select data-slot="' + i + '"></select></label>'; }
    function famHash(f, list) { return '#/compare/' + f + (list.length ? '/' + list.join(',') : ''); }
    var chosen = ids.map(function (x) { return byId(SP.drugs, x); });
    var table = '';
    if (chosen.length) {
      var tset = {}; chosen.forEach(function (d) { (d.targets || []).forEach(function (x) { tset[x.t] = Math.max(tset[x.t] || 0, x.s || 0); }); });
      var tids = Object.keys(tset).sort(function (a, b) { return tset[b] - tset[a]; });
      function row(label, fn) { return '<tr><th scope="row">' + label + '</th>' + chosen.map(function (d) { return '<td>' + fn(d) + '</td>'; }).join('') + '</tr>'; }
      function ul(arr) { return arr && arr.length ? '<ul>' + arr.map(function (x) { return '<li>' + fmt(typeof x === 'string' ? x : x.e + (x.via ? ' — ' + x.via : '')) + '</li>'; }).join('') + '</ul>' : '<span class="muted">—</span>'; }
      table = '<div class="table-wrap cmp-table"><table><thead><tr><th scope="col"><span class="sr-only">Attribute</span></th>' + chosen.map(function (d) { return '<th scope="col"><a href="#/drugs/' + d.id + '">' + esc(d.name) + '</a>' + (d.brand ? '<br><span class="muted">' + esc(d.brand) + '</span>' : '') + '</th>'; }).join('') + '</tr></thead><tbody>' +
        row('Class', function (d) { return fmt(d.cls || d.group || '—'); }) +
        row('Mechanism-based name', function (d) { return fmt(d.nbn || '—'); }) +
        row('Mechanism', function (d) { return fmt(d.short || d.mechanism || '—'); }) +
        (tids.length ? '<tr class="table-group"><td colspan="' + (chosen.length + 1) + '">Binding profile</td></tr>' + tids.map(function (tid) {
          return row(esc(targetName(tid)), function (d) {
            var x = null; (d.targets || []).forEach(function (y) { if (y.t === tid) x = y; });
            if (!x) return '<span class="muted">—</span>';
            var a = actionOf(x.action);
            return '<span class="mini">' + barHTML(x) + '</span><small>' + esc(a.label) + '</small>';
          });
        }).join('') : '') +
        row('Uses', function (d) { return ul(d.uses); }) +
        row('Side effects', function (d) { return ul(d.sideEffects); }) +
        row('Pearls', function (d) { return ul(d.pearls); }) +
        row('Chapters', function (d) { return (d.chapters || []).map(chRef).join(' '); }) +
        '</tbody></table></div>';
    }
    var html = '<div class="wrap page">' + libHead(null, null, 'Compare drugs', 'Choose up to three agents. Rows line up so differences in mechanism, binding and side effects stand out.') +
      '<div class="cmp-filter"><p class="cmp-filter__label">Filter by drug type' + (fam !== 'all' && famById(fam) ? ' <a class="cmp-cheat" href="#/cheat/' + fam + '">Cheat sheet for ' + esc(famById(fam).label) + ' →</a>' : '') + '</p>' + familyChips(fam, familyCounts(), 'data-fam') + '</div>' +
      '<div class="lib-tools cmp-pick"><label class="gloss__search"><span class="sr-only">Search drugs</span><input type="search" id="cmp-q" placeholder="Type to narrow the lists" autocomplete="off"></label>' + sel(0) + sel(1) + sel(2) + '</div>' +
      (table || '<div class="empty"><h2>Pick a drug to start</h2><p>Comparisons work best within a class, for example two SSRIs or two partial agonists.</p></div>') + '</div>';
    setView('compare:' + fam + ':' + ids.join(','), html);
    document.title = 'Compare drugs — ' + APP;
    var qBox = main.querySelector('#cmp-q');
    function fill() {
      var q = qBox.value.trim().toLowerCase();
      main.querySelectorAll('[data-slot]').forEach(function (s) {
        var i = parseInt(s.getAttribute('data-slot'), 10);
        s.innerHTML = slotOptions(i, q);
      });
    }
    fill();
    qBox.addEventListener('input', fill);
    main.querySelectorAll('[data-slot]').forEach(function (s) {
      s.addEventListener('change', function () {
        var v = [0, 1, 2].map(function (i) { return main.querySelector('[data-slot="' + i + '"]').value; }).filter(Boolean);
        location.hash = famHash(fam, v);
      });
    });
    main.querySelectorAll('[data-fam]').forEach(function (b) {
      b.addEventListener('click', function () { location.hash = famHash(b.getAttribute('data-fam'), ids); });
    });
    var act = main.querySelector('.fam-chips [aria-pressed="true"]');
    if (act && act.parentNode.scrollWidth > act.parentNode.clientWidth) act.parentNode.scrollLeft = Math.max(0, act.offsetLeft - 16);
  }

  /* ---------- symptoms and circuits ---------- */
  function renderCircuits(target) {
    var cs = SP.circuits || [];
    var groups = {}; cs.forEach(function (c) { (groups[c.disorder] = groups[c.disorder] || []).push(c); });
    var html = '<div class="wrap page">' + libHead(null, null, 'Symptoms and circuits', 'Stahl’s symptom-based approach: deconstruct a disorder into symptoms, match each symptom to a hypothetically malfunctioning brain circuit and its neurotransmitters, then choose mechanisms that target that circuit.') +
      blockHTML({ type: 'flow', steps: [['Diagnosis', 'deconstructed into symptoms', 'guide'], ['Symptom', 'e.g. insomnia, apathy', 'hy'], ['Circuit', 'hypothetically malfunctioning region', 'mech'], ['Neurotransmitters', 'that regulate the circuit', 'drug'], ['Mechanism', 'chosen to target it', 'clin']] }, '') +
      (cs.length ? Object.keys(groups).map(function (g) {
        return '<section class="nt-fam"><h2>' + esc(g) + '</h2><div class="table-wrap"><table><thead><tr><th scope="col">Symptom</th><th scope="col">Circuit</th><th scope="col">Neurotransmitters</th><th scope="col">Targeted mechanisms</th><th scope="col">Source</th></tr></thead><tbody>' +
          groups[g].map(function (c) { return '<tr id="cx-' + c.id + '"><th scope="row">' + fmt(c.symptom) + '</th><td>' + fmt(c.circuit || '') + '</td><td>' + fmt((c.nts || []).join(', ')) + '</td><td>' + fmt((c.treat || []).join('; ')) + '</td><td>' + chRef(c) + '</td></tr>'; }).join('') +
          '</tbody></table></div></section>';
      }).join('') : emptyLib('circuit maps', 'Symptom-to-circuit maps arrive with the clinical chapters, starting with Chapter 4 (psychosis) and Chapter 6 (mood disorders).')) + '</div>';
    setView('circuits', html);
    document.title = 'Symptoms and circuits — ' + APP;
    if (target) { var el = document.getElementById('cx-' + target); if (el) { setTimeout(function () { window.scrollTo({ top: el.getBoundingClientRect().top + window.pageYOffset - headerH() - 24 }); el.classList.add('is-flash'); }, 30); } }
  }

  /* ---------- nomenclature ---------- */
  function renderNbN() {
    var ds = (SP.drugs || []).filter(function (d) { return d.nbn; });
    var idx = famIndex();
    var fams = (SP.drugFamilies || []).map(function (f) {
      var mine = ds.filter(function (d) { return familyOf(d).id === f.id; }).sort(function (a, b) {
        return (idx.order[a.group] || 0) - (idx.order[b.group] || 0) || a.name.localeCompare(b.name);
      });
      return { f: f, drugs: mine };
    }).filter(function (x) { return x.drugs.length; });
    function table(x) {
      var multi = {}; x.drugs.forEach(function (d) { multi[d.group] = 1; });
      var showGroups = Object.keys(multi).length > 1, last = null, rows = '';
      x.drugs.forEach(function (d) {
        if (showGroups && d.group !== last) { rows += '<tr class="table-group"><td colspan="3">' + esc(d.group || 'Other') + '</td></tr>'; last = d.group; }
        rows += '<tr><th scope="row"><a href="#/drugs/' + d.id + '">' + esc(d.name) + '</a></th><td data-label="Traditional class">' + fmt(d.cls || d.group || '') + '</td><td data-label="Mechanism-based name">' + fmt(d.nbn) + '</td></tr>';
      });
      return '<section class="nbn-fam" id="nbn-' + x.f.id + '"><h2>' + esc(x.f.label) + ' <span class="muted">' + x.drugs.length + '</span></h2><div class="table-wrap"><table><thead><tr><th scope="col">Drug</th><th scope="col">Traditional class</th><th scope="col">Mechanism-based name</th></tr></thead><tbody>' + rows + '</tbody></table></div></section>';
    }
    var html = '<div class="wrap page">' + libHead(null, null, 'Nomenclature: traditional class vs mechanism', 'The 5th edition moves toward naming drugs by their pharmacology rather than the disorder they were first approved for, which is why the book says “so-called antipsychotics” and “so-called antidepressants.” A drug named for one use is often used for several others. Each agent below is listed under its drug type with its traditional class and its mechanism-based name.') +
      (ds.length ? '<nav class="fam-chips nbn-jump" aria-label="Jump to a drug type">' + fams.map(function (x) { return '<a class="filter" href="#/nbn" data-jump="nbn-' + x.f.id + '">' + esc(x.f.label) + ' <span class="muted">' + x.drugs.length + '</span></a>'; }).join('') + '</nav>' +
        fams.map(table).join('')
        : emptyLib('mapped agents', 'Mechanism-based names are added with each drug entry, mainly from Chapter 2 onward.')) + '</div>';
    setView('nbn', html);
    document.title = 'Nomenclature — ' + APP;
    main.querySelectorAll('[data-jump]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        var el = document.getElementById(a.getAttribute('data-jump'));
        if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.pageYOffset - headerH() - 16, behavior: 'smooth' });
      });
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
    [['drugs', SP.drugs, 'Drug'], ['nt', SP.nts, 'Neurotransmitter'], ['targets', SP.targets, 'Target']].forEach(function (g) {
      (g[1] || []).forEach(function (e) { (e.updates || []).forEach(function (u) { out.push({ b: u, where: g[2] + ': ' + e.name, href: '#/' + g[0] + '/' + e.id }); }); });
    });
    return out;
  }
  function renderUpdates() {
    var ups = collectUpdates();
    var html = '<div class="wrap page">' + libHead(null, null, 'Post-publication updates', 'The book went to press in 2021. Anything from after that (new approvals, label changes, new evidence) is kept out of the book-based content and shown only in clearly labeled boxes. All of them are collected here.') +
      (ups.length ? '<ul class="upd-list">' + ups.map(function (u) {
        return '<li><a class="upd-list__where" href="' + u.href + '">' + esc(u.where) + '</a>' + blockHTML({ type: 'update', year: u.b.year, title: u.b.title, text: u.b.text, source: u.b.source }, '') + '</li>';
      }).join('') + '</ul>' : '<div class="empty"><h2>No updates yet</h2><p>Chapter 1 covers foundational neuroscience that has not changed since publication. Update boxes begin where drugs are discussed.</p></div>') + '</div>';
    setView('updates', html);
    document.title = 'Post-publication updates — ' + APP;
  }

  /* ---------- monitoring checklists ----------
     Two layers, kept visibly apart: what the book says (with pages) and the standard schedule
     (baseline, early, ongoing, act on), which comes from product labeling and consensus guidelines,
     not from the book. Tick boxes are a self-check only: kept in the page, never saved. */
  var MON_SCHED_KEY = 'monSchedules';
  function monList() { return SP.monitoring || []; }
  function monDrugs(e) {
    var seen = {}, out = [];
    function add(d) { if (d && !seen[d.id]) { seen[d.id] = 1; out.push(d); } }
    (e.drugs || []).forEach(function (id) { add(byId(SP.drugs, id)); });
    if (e.groups && e.groups.length) (SP.drugs || []).forEach(function (d) { if (d.group && e.groups.indexOf(d.group) > -1) add(d); });
    return out;
  }
  function monFor(d) {
    return monList().filter(function (e) {
      return (e.drugs || []).indexOf(d.id) > -1 || (e.scope === 'class' && d.group && (e.groups || []).indexOf(d.group) > -1);
    }).sort(function (a, b) { return (a.scope === 'class') - (b.scope === 'class'); });
  }
  function monPages(pages) { return pages ? (String(pages).match(/[–-]/) ? 'pp. ' : 'p. ') + pages : ''; }
  function monChip(r) {
    if (!r || !r.ch) return '';
    var m = planned(r.ch);
    var label = (m ? 'Ch ' + m.number : r.ch) + (r.pages ? ' · ' + monPages(r.pages) : '');
    return m && m.ready ? '<a class="ref-chip" href="#/c/' + m.id + '/high-yield">' + esc(label) + '</a>' : '<span class="ref-chip">' + esc(label) + '</span>';
  }
  function monRef(r) { var m = r && planned(r.ch); return r ? '(' + (m ? 'Ch ' + m.number : r.ch) + (r.pages ? ', ' + monPages(r.pages) : '') + ')' : ''; }
  function monCell(v) {
    var s = String(v == null ? '' : v).trim();
    if (!s) return '<span class="muted">—</span>';
    if (s === 'Yes') return '<span class="mon-yes">Yes</span>';
    if (s === 'No') return '<span class="mon-no">No</span>';
    return fmt(s);
  }
  function monLayers() {
    return '<div class="mon-layers">' +
      '<div class="mon-layer mon-layer--book"><p class="mon-layer__tag">From the book</p><p>What Stahl says about why each check matters, with the chapter and book pages. Tap a page chip to open that chapter’s high-yield list.</p></div>' +
      '<div class="mon-layer mon-layer--sched"><p class="mon-layer__tag">Standard schedule</p><p><b>Not from the book.</b> Baseline, early, ongoing and act-on columns summarize product labeling and published consensus guidelines, with the source named on each row. Confirm against your hospital’s protocol.</p></div>' +
      '</div>';
  }
  function renderMonitoring() {
    var list = monList();
    var html = '<div class="wrap page mon c-upd">' + libHead(null, null, 'Monitoring checklists', 'What to check, when, and why, for the drugs that need laboratory or clinical monitoring.') +
      monLayers() +
      (list.length ? '<div class="mon-tools-row"><button class="btn btn--small" type="button" id="mon-print-all">Print all checklists (PDF)</button><p class="handout-fit" id="mon-msg" aria-live="polite"></p></div>' +
        '<ul class="mon-cards">' + list.map(function (e) {
          var ds = monDrugs(e);
          return '<li class="mon-card"><h2><a href="#/monitoring/' + encodeURIComponent(e.id) + '">' + esc(e.name) + '</a></h2>' +
            '<p class="mon-card__meta">' + plural((e.rows || []).length, 'item') + ' · ' + (e.scope === 'class' ? 'drug class' : 'single drug') + ((e.bookWhy || []).length ? ' · book pages cited' : '') + '</p>' +
            (ds.length ? '<p class="mon-card__drugs"><span class="mon-card__lbl">Covers</span> ' + ds.map(function (d) { return '<a href="#/drugs/' + d.id + '">' + esc(d.name) + '</a>'; }).join(', ') + '</p>' : '') +
            '<a class="btn btn--small mon-card__go" href="#/monitoring/' + encodeURIComponent(e.id) + '">Open checklist</a></li>';
        }).join('') + '</ul>' +
        '<p class="mon-caution">Schedules are a study aid summarizing published recommendations; follow your hospital’s protocol and current product labeling.</p>'
        : emptyLib('monitoring checklists', 'Checklists are being written.')) + '</div>';
    setView('monitoring', html);
    document.title = 'Monitoring checklists — ' + APP;
    var pa = main.querySelector('#mon-print-all');
    if (pa) pa.addEventListener('click', function () { monPrint(list, store.get(MON_SCHED_KEY, true), pa, main.querySelector('#mon-msg'), 'Stahl-monitoring-checklists.pdf'); });
  }
  function renderMonitor(id) {
    var e = byId(monList(), id);
    if (!e) return renderMissing();
    var sched = store.get(MON_SCHED_KEY, true) !== false;
    var ds = monDrugs(e);
    var rows = (e.rows || []).map(function (r, i) {
      var b = r.book;
      return '<tr>' +
        '<td class="mon-chk"><input type="checkbox" id="mon-c-' + i + '" aria-label="Checked: ' + esc(plain(r.param)) + '"></td>' +
        '<th scope="row" class="mon-param"><label for="mon-c-' + i + '">' + fmt(r.param) + '</label></th>' +
        '<td class="mon-book" data-label="Why (from the book)">' + (b ? fmt(b.text) + ' ' + monChip(b) : '<span class="muted">Not covered in the book.</span>') + '</td>' +
        '<td class="mon-s mon-s--first" data-label="Baseline">' + monCell(r.baseline) + '</td>' +
        '<td class="mon-s" data-label="Early">' + monCell(r.early) + '</td>' +
        '<td class="mon-s" data-label="Ongoing">' + monCell(r.ongoing) + (r.source ? '<span class="mon-src">' + esc(r.source) + '</span>' : '') + '</td>' +
        '<td class="mon-s mon-s--last" data-label="Act on">' + monCell(r.act) + '</td></tr>';
    }).join('');
    var html = '<div class="wrap page mon c-upd">' +
      libHead('#/monitoring', 'Monitoring checklists', esc(e.name) + ' <span class="lib-head__brand">monitoring</span>', null, '<button class="btn btn--small" type="button" id="mon-print">Print checklist</button>') +
      (e.intro ? '<p class="lib-lede">' + fmt(e.intro) + '</p>' : '') +
      (ds.length ? '<p class="mon-card__drugs mon-applies"><span class="mon-card__lbl">Applies to</span> ' + ds.map(function (d) { return '<a href="#/drugs/' + d.id + '">' + esc(d.name) + '</a>'; }).join(', ') + '</p>' : '') +
      ((e.bookWhy || []).length ? '<section class="lib-sec mon-why"><h2>Why (from the book)</h2><ul>' + e.bookWhy.map(function (w) { return '<li>' + fmt(w.text) + ' ' + monChip(w) + '</li>'; }).join('') + '</ul></section>' : '') +
      '<section class="lib-sec"><h2>Checklist</h2>' +
      '<div class="hy-tools mon-tools"><label class="switch"><input type="checkbox" id="mon-sched"' + (sched ? ' checked' : '') + '> Show standard schedules</label>' +
        '<p class="mon-note">Self-check only; nothing is saved. Not a patient record.</p><p class="handout-fit" id="mon-msg" aria-live="polite"></p></div>' +
      '<div class="mon-key" aria-hidden="true"><span class="mon-key__book">From the book (with pages)</span><span class="mon-key__sched">Standard schedule: not from the book</span></div>' +
      '<div class="table-wrap mon-wrap"><table class="mon-table mon-sched' + (sched ? '' : ' is-book-only') + '">' +
        '<caption class="sr-only">' + esc(e.name) + ' monitoring checklist. The Baseline, Early, Ongoing and Act on columns are standard schedules from product labeling and consensus guidelines, not from the book.</caption>' +
        '<thead><tr class="mon-legend"><th colspan="3" scope="colgroup" class="mon-legend__book">From the book</th><th colspan="4" scope="colgroup" class="mon-s mon-legend__sched">Standard schedule, not from the book (source under Ongoing)</th></tr>' +
        '<tr><th scope="col" class="mon-chk"><span class="sr-only">Checked</span></th><th scope="col">Parameter</th><th scope="col">Why (book, pages)</th><th scope="col" class="mon-s mon-s--first">Baseline</th><th scope="col" class="mon-s">Early</th><th scope="col" class="mon-s">Ongoing</th><th scope="col" class="mon-s mon-s--last">Act on</th></tr></thead>' +
        '<tbody>' + rows + '</tbody></table></div></section>' +
      ((e.sources || []).length ? '<section class="lib-sec mon-sources"><h2>Sources for the schedules</h2><ul>' + e.sources.map(function (s) { return '<li><b>' + esc(s.label) + '</b>' + (s.detail ? ': ' + fmt(s.detail) : '') + '</li>'; }).join('') + '</ul></section>' : '') +
      (e.reviewNote ? '<p class="mon-review muted">' + fmt(e.reviewNote) + '</p>' : '') +
      '<p class="mon-caution">Schedules are a study aid summarizing published recommendations; follow your hospital’s protocol and current product labeling.</p>' +
      '</div>';
    setView('monitoring:' + id, html);
    document.title = e.name + ' monitoring — ' + APP;
    linkTerms(main.querySelector('.lib-lede') || main);
    var tbl = main.querySelector('.mon-table'), tg = main.querySelector('#mon-sched');
    tg.addEventListener('change', function () { store.set(MON_SCHED_KEY, tg.checked); tbl.classList.toggle('is-book-only', !tg.checked); main.querySelector('.mon-key').classList.toggle('is-book-only', !tg.checked); });
    if (!sched) main.querySelector('.mon-key').classList.add('is-book-only');
    var pb = main.querySelector('#mon-print');
    pb.addEventListener('click', function () { monPrint([e], tg.checked, pb, main.querySelector('#mon-msg'), 'Stahl-monitoring-' + e.id + '.pdf'); });
  }
  /* Printable version: the app's PDF generator, one checklist per page (A4), with tick boxes. */
  function monPdfSpec(list, sched) {
    return {
      paper: 'a4', footer: ATTRIBUTION, title: list.length === 1 ? list[0].name + ' monitoring checklist' : 'Monitoring checklists', maxPages: list.length, maxPt: 9.5, minPt: 6.5,
      chapters: list.map(function (e) {
        var topics = [];
        var about = [];
        if (e.intro) about.push(richText(e.intro));
        about.push(sched ? '**From the book** items cite chapter and pages. **Baseline, Early, Ongoing, Act on** are standard schedules from product labeling and consensus guidelines, *not from the book*; confirm against your hospital’s protocol.' : 'Book layer only (standard schedules hidden).');
        about.push('Self-check study aid. Not a patient record.');
        topics.push({ topic: 'About this checklist', items: about });
        if ((e.bookWhy || []).length) topics.push({ topic: 'Why (from the book)', items: e.bookWhy.map(function (w) { return richText(w.text) + ' ' + monRef(w); }) });
        (e.rows || []).forEach(function (r) {
          var items = [r.book ? '**Book** ' + monRef(r.book) + ': ' + richText(r.book.text) : '**Book:** not covered in the book.'];
          if (sched) {
            items.push('**Baseline:** ' + richText(r.baseline || '—'));
            items.push('**Early:** ' + richText(r.early || '—'));
            items.push('**Ongoing:** ' + richText(r.ongoing || '—'));
            items.push('**Act on:** ' + richText(r.act || '—'));
            if (r.source) items.push('*Schedule source: ' + plain(r.source) + '*');
          }
          topics.push({ topic: plain(r.param), box: true, items: items });
        });
        var src = (e.sources || []).map(function (s) { return '**' + plain(s.label) + '**' + (s.detail ? ': ' + richText(s.detail) : ''); });
        src.push('Schedules are a study aid summarizing published recommendations; follow your hospital’s protocol and current product labeling.');
        topics.push({ topic: 'Sources', items: src });
        return { kicker: 'Monitoring checklist', title: e.name, source: [BOOK, sched ? 'Schedules: labeling and guidelines (not from the book)' : 'Book layer only'], running: e.name + ' (monitoring checklist)', topics: topics };
      })
    };
  }
  function monPrint(list, sched, btn, msg, filename) {
    var label = btn.textContent; btn.disabled = true; btn.textContent = 'Creating…';
    if (msg) { msg.className = 'handout-fit'; msg.textContent = ''; }
    loadPdf().then(function (P) {
      return P.generate(monPdfSpec(list, sched !== false)).then(function (r) { P.save(r.blob, filename); if (msg) msg.textContent = 'PDF created (' + plural(r.pages, 'page') + '). Check your downloads or share sheet.'; });
    }).catch(function (err) { if (msg) { msg.className = 'handout-fit is-warn'; msg.textContent = pdfErrorMsg(err); } })
      .then(function () { btn.textContent = label; btn.disabled = false; });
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
          paper: prefs.paper, footer: ATTRIBUTION, title: 'Stahl high-yield summaries, all chapters', fontSize: 8.6,
          chapters: chs.map(function (ch) {
            return { kicker: 'High-yield summary', title: 'Chapter ' + ch.number + ': ' + ch.title, source: [BOOK + (ch.pages ? ', pp. ' + ch.pages : '')], running: 'Chapter ' + ch.number + ': ' + ch.title + ' (high yield)',
              topics: ch.highYield.map(function (t) { return { topic: t.topic, items: t.items.map(richText) }; }) };
          })
        };
        return P.generate(spec).then(function (r) { P.save(r.blob, 'Stahl-high-yield-all-chapters.pdf'); msg.textContent = 'PDF created (' + r.pages + ' pages). Check your downloads or share sheet.'; });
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
    document.title = 'What’s new — PsychStudy Stahl';
    store.set('seenNews', latestNewsVersion());
    updateNavBadges();
  }

  /* ---------- search ---------- */
  var INDEX = null;
  var KIND = {
    guide: { label: 'Cases & updates', css: 'guide' },
    hy: { label: 'High yield', css: 'hy' },
    mech: { label: 'Mechanism card', css: 'mech' },
    drugs: { label: 'Drug card', css: 'drug' },
    clinical: { label: 'Clinical card', css: 'clin' },
    cases: { label: 'Board question', css: 'case' },
    vignettes: { label: 'Two-step vignette', css: 'vig' },
    glossary: { label: 'Glossary', css: 'gloss' },
    drug: { label: 'Drug', css: 'drug' },
    nt: { label: 'Neurotransmitter', css: 'mech' },
    target: { label: 'Target', css: 'guide' },
    circuit: { label: 'Symptom & circuit', css: 'clin' },
    monitoring: { label: 'Monitoring', css: 'upd' },
    cheat: { label: 'Cheat sheet', css: 'drug' },
    diagram: { label: 'Diagram', css: 'mech' }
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
          var qText = function (q) { return plain(q.lead || '') + ' ' + plain(q.q) + ' ' + (q.choices ? q.choices.map(plain).join(' ') + ' ' : '') + plain(q.a || '') + ' ' + plain(q.why || '') + (q.whyNot ? ' ' + q.whyNot.map(plain).join(' ') : ''); };
          var text = isVig(c) ? plain(c.stem) + ' ' + c.steps.map(qText).join(' ') : qText(c);
          INDEX.push({ ch: ch, kind: d.key, title: c.tag || d.short, text: text, front: plain(c.q), href: '#/c/' + ch.id + '/cards/' + d.key + '/' + c.id });
        });
      });
    });
    if (!GL) buildGloss();
    GL.list.forEach(function (g) { INDEX.push({ ch: null, kind: 'glossary', title: g.t, text: g.d, src: g.src, href: '#/glossary/' + g.slug }); });
    (SP.drugs || []).forEach(function (d) { INDEX.push({ ch: null, kind: 'drug', title: d.name + (d.brand ? ' (' + d.brand + ')' : ''), text: plain([d.cls, d.nbn, d.mechanism, (d.uses || []).join(' '), (d.pearls || []).join(' '), (d.aka || []).join(' ')].join(' ')), href: '#/drugs/' + d.id }); });
    (SP.nts || []).forEach(function (n) { INDEX.push({ ch: null, kind: 'nt', title: n.name + (n.abbr ? ' (' + n.abbr + ')' : ''), text: plain([n.summary, n.family, (n.facts || []).map(function (f) { return f.text; }).join(' ')].join(' ')), href: '#/nt/' + n.id }); });
    (SP.targets || []).forEach(function (t) { INDEX.push({ ch: null, kind: 'target', title: t.name, text: plain([t.family, t.summary, (t.facts || []).map(function (f) { return f.text; }).join(' ')].join(' ')), href: '#/targets/' + t.id }); });
    (SP.circuits || []).forEach(function (c) { INDEX.push({ ch: null, kind: 'circuit', title: c.symptom + ' (' + c.disorder + ')', text: plain([c.circuit, (c.nts || []).join(' '), (c.treat || []).join(' ')].join(' ')), href: '#/circuits/' + c.id }); });
    (SP.drugFamilies || []).forEach(function (f) { var ds = famDrugs(f); if (ds.length) INDEX.push({ ch: null, kind: 'cheat', title: f.label + ' cheat sheet', text: plain([f.groups.join(' '), ds.map(function (d) { return d.name; }).join(' ')].join(' ')), href: '#/cheat/' + f.id }); });
    diagramIndex().forEach(function (e) { INDEX.push(e); });
    (SP.monitoring || []).forEach(function (m) { INDEX.push({ ch: null, kind: 'monitoring', title: m.name + ' monitoring', text: plain([m.intro || '', (m.rows || []).map(function (r) { return r.param; }).join(', '), (m.bookWhy || []).map(function (w) { return w.text; }).join(' ')].join(' ')), href: '#/monitoring/' + m.id }); });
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
      if ((e.kind === 'drug' || e.kind === 'nt' || e.kind === 'target') && e.lt.indexOf(phrase) === 0) score += 12;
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
  function kindGroup(k) { return k === 'guide' ? 'guide' : k === 'hy' ? 'hy' : k === 'glossary' ? 'glossary' : (k === 'drug' || k === 'nt' || k === 'target' || k === 'circuit' || k === 'monitoring') ? 'library' : 'cards'; }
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
    document.title = (q ? q + ' — ' : '') + 'Search — PsychStudy Stahl';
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
  var THEME_COLOR = { light: '#1C6E4C', dark: '#0E2018' };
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
  var BK_APP = 'stahl-study-companion', BK_UNDO = 'sp:undo-import';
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
    var name = 'stahl-progress-' + now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0') + '.json';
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


  /* ---------- boot ---------- */
  function setTopVar() { document.documentElement.style.setProperty('--top', headerH() + 'px'); }
  window.addEventListener('resize', setTopVar);
  setTopVar();
  /* ---------- back and forward buttons ----------
     Each history entry the app visits is stamped with its position (history.state.spIdx), so the
     buttons know whether there is an in-app page behind or ahead of the current one. */
  var HIST_KEY = 'sp:v1:hist';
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
  var reportFoot = document.getElementById('report-foot');
  if (reportFoot) reportFoot.addEventListener('click', function () {
    var where = (document.title || APP).replace(new RegExp('\\s*—\\s*' + APP.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$'), '') || 'Home';
    reportFoot.setAttribute('href', reportHref(where === APP ? 'Home' : where));
  });

  function renderAbout() {
    var sizes = TEXT_SIZES.map(function (z) { return [z[0], t(z[1])]; });
    var html = '<div class="wrap page about-page"><header class="page__head"><h1>' + esc(t('nav.about')) + '</h1><p>' + esc(META.tagline || '') + '</p></header>' +
      '<div class="prose"><p><strong>' + esc(APP) + '</strong> · ' + esc(t('about.version')) + ' ' + esc(META.version || '') + '</p>' +
        '<p>The Stahl section of PsychStudy: high-yield summaries, flashcards, board-style questions and linked drug, neurotransmitter and receptor databases for psychiatry residents, built chapter by chapter from Stahl’s Essential Psychopharmacology, 5th edition (2021). An independent study aid, not affiliated with or endorsed by the author or publisher. Progress is saved only in this browser; use the backup panel in the footer to keep a copy.</p>' +
        '<p>' + esc(ATTRIBUTION) + '</p></div>' +
      '<h2>' + esc(t('about.settings')) + '</h2><div class="card">' +
        segGroup('lang', t('about.language'), [['en', t('about.langEn')], ['tl', t('about.langTl')]], lang) +
        segGroup('theme', t('theme.title'), [['auto', t('theme.auto')], ['light', t('theme.light')], ['dark', t('theme.dark')]], getTheme()) +
        segGroup('aboutTextSize', t('textsize.title'), sizes, String(store.get('textSize', '100'))) +
        (window.Skins ? Skins.pickerHTML(t('skin.title')) : '') +
        segGroup('explainAsk', t('about.explain'), EXPL_MODES.map(function (m) { return [m[0], t('explain.' + m[0])]; }), explainMode()) +
        '<p class="setting__hint">' + esc(t('explain.hint')) + '</p>' +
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
    else if (n === 'explainAsk') store.set('explainAsk', v);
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
    indexCards();
    indexTopics();
    updateNavBadges();
    route();
    setTopVar();
  }).catch(function (err) {
    main.innerHTML = '<div class="wrap empty" style="margin-top:48px"><h2>Chapter data did not load</h2><p>' + esc(err.message) + '. Check that every file listed in data/chapters.js exists in the repository.</p></div>';
  });

  /* Auto-hiding bottom tab bar (phones and tablets): slides away while reading down, returns on any scroll up. */
  (function initTabbarAutoHide() {
    var bar = document.querySelector('.tabbar');
    if (!bar) return;
    var body = document.body, lastY = 0, down = 0, up = 0, ticking = false, fieldFocus = false, holdUntil = 0;
    function barShown() { return window.getComputedStyle(bar).display !== 'none'; }
    function show() { if (body.classList.contains('tabbar-hidden')) body.classList.remove('tabbar-hidden'); }
    function hide() { if (barShown() && !body.classList.contains('tabbar-hidden')) body.classList.add('tabbar-hidden'); }
    function isField(el) { return !!(el && el.matches && el.matches('input, textarea, select, [contenteditable="true"]')); }
    function mustShow(y) {
      var doc = document.documentElement, h = Math.max(doc.scrollHeight, body.scrollHeight);
      return y < 80 || y + window.innerHeight >= h - 80 || body.classList.contains('drawer-open') || body.classList.contains('is-teaching') || fieldFocus;
    }
    function update() {
      ticking = false;
      var y = Math.max(0, window.pageYOffset || document.documentElement.scrollTop || 0), dy = y - lastY;
      lastY = y;
      if (mustShow(y)) { show(); down = up = 0; return; }
      if (Date.now() < holdUntil) return;      // route changes may scroll the page themselves
      if (dy > 0) { down += dy; up = 0; if (down > 10) hide(); }
      else if (dy < 0) { up -= dy; down = 0; if (up > 6) show(); }
    }
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    window.addEventListener('hashchange', function () { lastY = 0; down = up = 0; holdUntil = Date.now() + 700; show(); });
    document.addEventListener('focusin', function (e) { if (isField(e.target)) { fieldFocus = true; show(); } else if (bar.contains(e.target)) show(); });
    document.addEventListener('focusout', function (e) { if (isField(e.target)) fieldFocus = false; });
    new MutationObserver(function () { if (mustShow(window.pageYOffset || 0)) show(); }).observe(body, { attributes: true, attributeFilter: ['class'] });
  })();

  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('../sw.js', { scope: '../' }).catch(function () {}); });
  }
})();
