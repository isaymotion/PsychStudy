/* PsychStudy cross-book study tools (pass 5a). Loaded with review/index.js and review/review.css when one of these
   hub routes opens:
     #/review                  Daily review: due flashcards from every book, rated Again/Hard/Good/Easy
     #/exam                    Board exam setup, history;  #/exam/go  the exam;  #/exam/r/<id>  results and review
     #/mistakes                open mistakes from every book;  #/mistakes/go/<book|all>  redo them
     #/weak                    weakest chapters across the books, from everything this browser already keeps
   Rules:
   - Study text is never copied here. Each book's own data files (kaplan/data/chNN/cards-*.js, mi/data/chNN.js,
     shea/content/partN-chapters.js) are fetched and read when needed; a downloaded book therefore works offline.
   - Progress is read from each book's own keys (ks:v1:, sp:v1:, dsm:v1:, mt:v1:, pit.progress.v1) and written back
     only in that book's own format: SM-2 records in <prefix>srs (Kaplan adds its `n`), newToday {day,n},
     mistakes {n,t,src}, MI qstat [right, wrong], Shea Leitner boxes {box,due,reps}. Everything else (exam history,
     settings, Shea quiz misses) lives under the hub prefix p:v1:.
   Plain ES5, no dependencies. */
(function () {
  'use strict';
  var X = window.PSX, BK = X.books, ORDER = X.order, HUB = 'p:v1:';
  function raw(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function rget(k, d) { var v = raw(k); if (v == null) return d; try { return JSON.parse(v); } catch (e) { return d; } }
  function rset(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function hget(k, d) { return rget(HUB + k, d); }
  function hset(k, v) { rset(HUB + k, v); }
  function bget(b, k, d) { return rget(BK[b].prefix + k, d); }
  function bset(b, k, v) { rset(BK[b].prefix + k, v); }

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var XREF = /\[\[([a-z]+):([^|\]]+)(?:\|([^\]]+))?\]\]/g;
  function md(s) {
    return esc(String(s == null ? '' : s).replace(XREF, function (m, t, id, label) { return label || id.replace(/-/g, ' '); }))
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/(^|[^*])\*([^*\s][^*]*?)\*/g, '$1<em>$2</em>');
  }
  /* MI keeps simple HTML (<strong>, <em>) in answers and explanations, exactly as its own app shows them. */
  function miHtml(s) { return String(s == null ? '' : s).replace(/<(?!\/?(strong|em|b|i|br)\b)[^>]*>/gi, ''); }
  function fmt(b, s, rich) { var f = BK[b].fmt; return f === 'md' ? md(s) : f === 'html' && rich ? miHtml(s) : esc(s); }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : (many || one + 's')); }
  function pct(a, n) { return n ? Math.round(a / n * 100) : 0; }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function today() { var d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000); }
  function fmtDate(t) { try { return new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }); } catch (e) { return ''; } }
  function clock(sec) { sec = Math.max(0, Math.round(sec)); var m = Math.floor(sec / 60), s = sec % 60; return m + ':' + (s < 10 ? '0' : '') + s; }
  function dot(b) { return '<span class="x-dot" aria-hidden="true" style="background:' + esc(BK[b].dot) + '"></span>'; }
  function tagB(b) { return '<span class="x-book">' + dot(b) + esc(BK[b].name) + '</span>'; }
  var LET = 'ABCDEFGH';
  function crumb() { return '<p class="crumb"><a href="#/"><svg class="crumb__ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>Home</a></p>'; }
  function bookUrl(b, tpl, ch, deck, id) { return b + '/' + tpl.replace('{ch}', encodeURIComponent(ch)).replace('{deck}', deck || '').replace('{id}', encodeURIComponent(id || '')); }
  var CH = {};   // b -> chId -> [id, num, title, files]
  ORDER.forEach(function (b) { CH[b] = {}; BK[b].ch.forEach(function (c) { CH[b][c[0]] = c; }); });
  function chLabel(b, ch) { var c = CH[b][ch]; return c ? 'Ch ' + c[1] + ' · ' + c[2] : ch; }

  /* ===== Loading each book's own data files ===== */
  var REG = {}, FILES = {};
  ORDER.forEach(function (b) { REG[b] = { chapters: {}, list: [], trainer: { parts: {} } }; });
  function loadFile(b, path) {
    var url = b + '/' + path;
    if (FILES[url]) return FILES[url];
    var R = REG[b];
    FILES[url] = fetch(url).then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); }).then(function (txt) {
      var ns = { add: function (id, k, v) { (R.chapters[id] = R.chapters[id] || {})[k] = v; } };
      var win = { MI_CHAPTERS: R.list, TRAINER: R.trainer };
      new Function('window', 'KS', 'SP', txt)(win, ns, ns);   // the book's own file, read into REG[b] only
    });
    FILES[url].catch(function () { delete FILES[url]; });
    return FILES[url];
  }
  function fileFor(b, ch, deck) {
    var c = CH[b][ch]; if (!c) return null;
    var f = c[3];
    return BK[b].kind === 'companion' ? (f[deck] ? f[deck][0] : null) : f.file;
  }
  /* Load what a list of refs {b, ch, deck} needs; resolves to the list of books that could not be loaded. */
  function ensure(refs) {
    var want = {}, failed = {};
    refs.forEach(function (r) { var f = fileFor(r.b, r.ch, r.deck); if (f) want[r.b + '|' + f] = [r.b, f]; });
    return Promise.all(Object.keys(want).map(function (k) { return loadFile(want[k][0], want[k][1]).catch(function () { failed[want[k][0]] = 1; }); }))
      .then(function () { return Object.keys(failed); });
  }
  /* Raw item from the loaded data, or null. */
  function rawItem(b, ch, deck, id) {
    var K = BK[b].kind, R = REG[b];
    if (K === 'companion') { var c = R.chapters[ch], a = c && c[deck] || []; for (var i = 0; i < a.length; i++) if (a[i].id === id) return a[i]; return null; }
    if (K === 'mi') {
      var m = null; R.list.forEach(function (x) { if (String(x.id) === String(ch)) m = x; }); if (!m) return null;
      var arr = m[deck] || []; for (var j = 0; j < arr.length; j++) if (arr[j].id === id) return arr[j]; return null;
    }
    var sc = sheaCh(ch); if (!sc) return null;
    if (deck === 'glossary') { for (var g = 0; g < (sc.glossary || []).length; g++) if (sc.glossary[g].term === id) return sc.glossary[g]; return null; }
    return (sc.quiz || [])[+String(id).slice(1)] || null;
  }
  function sheaCh(ch) { var out = null, P = REG.shea.trainer.parts; Object.keys(P).forEach(function (p) { (P[p].chapters || []).forEach(function (c) { if (c.id === ch) out = c; }); }); return out; }
  function sheaItems(ch, deck) { var c = sheaCh(ch); if (!c) return []; return deck === 'glossary' ? (c.glossary || []).map(function (g) { return g.term; }) : (c.quiz || []).map(function (q, i) { return 'q' + i; }); }

  /* ===== Keys: each book's own format ===== */
  function cardKey(r) { var K = BK[r.b].kind; return K === 'companion' ? r.ch + '/' + r.deck + '/' + r.id : K === 'mi' ? r.ch + '/' + r.id : (r.deck === 'glossary' ? r.ch + ':' + r.id : r.ch + '/' + r.id); }
  function parseKey(b, key) {
    var K = BK[b].kind, p;
    if (K === 'companion') { p = key.split('/'); return p.length === 3 ? { b: b, ch: p[0], deck: p[1], id: p[2] } : null; }
    if (K === 'mi') { p = key.split('/'); return p.length === 2 ? { b: b, ch: p[0], deck: /^q/.test(p[1]) ? 'quiz' : 'cards', id: p[1] } : null; }
    var i = key.indexOf(':'); if (i > 0) return { b: b, ch: key.slice(0, i), deck: 'glossary', id: key.slice(i + 1) };
    p = key.split('/'); return p.length === 2 ? { b: b, ch: p[0], deck: 'quiz', id: p[1] } : null;
  }

  /* Normalised view of an item: steps (questions) or front/back (flashcard). */
  function view(r) {
    var c = r.c, b = r.b;
    if (BK[b].kind === 'shea') {
      if (r.deck === 'glossary') return { front: esc(c.term), back: esc(c.def) };
      return { steps: [{ q: c.q, choices: c.opts, answer: c.a, why: c.w }] };
    }
    if (c.steps) return { stem: c.stem, steps: c.steps };
    if (c.choices) return { stem: c.stem, steps: c.then ? [c, c.then] : [c] };
    if (c.letters) return { front: md('**' + (c.name || '') + '**: ' + (c['for'] || '')), back: '<ul class="x-mn">' + c.letters.map(function (l) { return '<li><b>' + esc(l[0]) + '</b> ' + md(l[1]) + (l[2] ? ' <span class="muted">' + md(l[2]) + '</span>' : '') + '</li>'; }).join('') + '</ul>' + (c.short ? '<p class="muted">' + md(c.short) + '</p>' : '') };
    return { front: fmt(b, c.q), back: fmt(b, c.a, true) + (c.why ? '<p class="x-why2">' + fmt(b, c.why, true) + '</p>' : '') };
  }
  function tagOf(r) { return r.c && (r.c.tag || r.c.short) || ''; }

  /* ===== SRS: SM-2 exactly as Kaplan/Stahl/DSM/MI; Shea's Leitner boxes ===== */
  function srsNext(s, g, withN) {
    s = s || { i: 0, e: 2.5, r: 0, l: 0 };
    var e = s.e, i, r = s.r, l = s.l || 0;
    if (g === 1) { e = Math.max(1.3, e - 0.2); i = 0; r = 0; l++; }
    else if (g === 2) { e = Math.max(1.3, e - 0.15); i = r === 0 ? 1 : Math.max(s.i + 1, Math.round(s.i * 1.2)); r++; }
    else if (g === 3) { i = r === 0 ? 2 : r === 1 ? 5 : Math.max(s.i + 1, Math.round(s.i * e)); r++; }
    else { e = e + 0.15; i = r === 0 ? 4 : Math.max(s.i + 2, Math.round(s.i * e * 1.3)); r++; }
    var o = { i: i, e: Math.round(e * 100) / 100, r: r, l: l, d: today() + i };
    if (withN) o.n = (s ? (typeof s.n === 'number' ? s.n : (s.r || 0) + (s.l || 0)) : 0) + 1;
    return o;
  }
  var LEIT = [0, 1, 3, 7, 14, 30], DAY = 86400000;
  function sheaProg() { var p = rget(BK.shea.progKey, null); p = p && typeof p === 'object' ? p : {}; ['practice', 'quiz', 'sims', 'cards', 'drills', 'bookmarks'].forEach(function (k) { if (!p[k]) p[k] = {}; }); return p; }
  function endOfDay() { var d = new Date(); d.setHours(23, 59, 59, 999); return d.getTime(); }
  function srsOf(b) { return b === 'shea' ? sheaProg().cards : bget(b, 'srs', {}) || {}; }
  function ivLabel(i) { return i === 0 ? 'Today' : i === 1 ? '1 day' : i < 30 ? i + ' days' : i < 365 ? Math.round(i / 30) + ' mo' : (i / 365).toFixed(1) + ' yr'; }
  function nextLabel(r, g) {
    if (r.b === 'shea') { var e = srsOf('shea')[cardKey(r)] || { box: 0 }; return ivLabel(LEIT[g === 1 ? 0 : Math.min(5, e.box + (g === 4 ? 2 : 1))]); }
    return ivLabel(srsNext(srsOf(r.b)[cardKey(r)], g).i);
  }
  function rate(r, g) {
    var key = cardKey(r);
    if (r.b === 'shea') {
      var p = sheaProg(), e = p.cards[key] && typeof p.cards[key] === 'object' ? p.cards[key] : { box: 0, due: 0, reps: 0 };
      var box = g === 1 ? 0 : Math.min(5, e.box + (g === 4 ? 2 : 1));
      p.cards[key] = { box: box, due: Date.now() + LEIT[box] * DAY, reps: (e.reps || 0) + 1 };
      rset(BK.shea.progKey, p); return;
    }
    var S = bget(r.b, 'srs', {}) || {}, wasNew = !S[key];
    S[key] = srsNext(S[key], g, !!BK[r.b].nKey); bset(r.b, 'srs', S);
    if (wasNew) { var n = bget(r.b, 'newToday', null); bset(r.b, 'newToday', { day: today(), n: (n && n.day === today() ? n.n : 0) + 1 }); }
  }

  /* ===== Mistakes: the book's own mistakes store (Shea quiz misses: p:v1:xMistakes) ===== */
  function mkStore(b) { return b === 'shea' ? hget('xMistakes', {}) || {} : bget(b, 'mistakes', {}) || {}; }
  function mkSave(b, M) { if (b === 'shea') hset('xMistakes', M); else bset(b, 'mistakes', M); }
  function addMistake(r, src) {
    var M = mkStore(r.b), k = cardKey(r), m = M[k] || { n: 0 };
    m.n++; m.t = Date.now(); if (r.b !== 'mi' && r.b !== 'shea') m.src = src;
    M[k] = m; mkSave(r.b, M);
  }
  function clearMistake(r) { var M = mkStore(r.b), k = cardKey(r); if (M[k]) { delete M[k]; mkSave(r.b, M); } }
  function logMiQuiz(r, ok) { if (r.b !== 'mi' || r.deck !== 'quiz') return; var Q = bget('mi', 'qstat', {}) || {}, k = cardKey(r), v = Q[k] || (Q[k] = [0, 0]); v[ok ? 0 : 1]++; bset('mi', 'qstat', Q); }
  function openMistakes() {
    var out = [];
    ORDER.forEach(function (b) {
      var M = mkStore(b);
      Object.keys(M).forEach(function (k) {
        var r = parseKey(b, k);
        if (r && CH[b][r.ch] && (BK[b].kind !== 'companion' || CH[b][r.ch][3][r.deck])) { r.n = M[k].n || 1; r.t = M[k].t || 0; out.push(r); }
      });
    });
    return out.sort(function (a, b) { return b.t - a.t; });
  }

  /* ===== Shared question card ===== */
  function choiceList(b, st, picked, done) {
    return '<div class="dq__opts" role="group" aria-label="Answer choices">' + st.choices.map(function (ch, i) {
      var cls = !done ? (picked === i ? ' is-picked' : '') : (i === st.answer ? ' is-right' : (i === picked ? ' is-wrong' : ''));
      return '<button type="button" class="dq__opt' + cls + '" data-pick="' + i + '"' + (done ? ' disabled' : '') + '><span class="x-let">' + LET[i] + '</span><span>' + fmt(b, ch) + '</span></button>';
    }).join('') + '</div>';
  }
  function whyBlock(b, st, picked) {
    var ok = picked === st.answer, wn = st.whyNot && picked != null && !ok ? st.whyNot[picked] : '';
    return '<div class="dq__why"><p><strong>' + (picked == null ? 'Answer: ' + LET[st.answer] + '.' : ok ? 'Right.' : 'Not quite. The answer is ' + LET[st.answer] + '.') + '</strong> ' + fmt(b, st.why || '', true) + '</p>' +
      (wn ? '<p class="muted">Why not ' + LET[picked] + ': ' + fmt(b, wn, true) + '</p>' : '') + '</div>';
  }
  function metaLine(r, extra) {
    return '<p class="dq__n">' + tagB(r.b) + '<span>' + esc(chLabel(r.b, r.ch)) + '</span>' + (BK[r.b].decks[r.deck] ? '<span class="x-k">' + esc(BK[r.b].decks[r.deck] || '') + '</span>' : '') + (tagOf(r) ? '<span class="x-k">' + md(tagOf(r)) + '</span>' : '') + (extra || '') + '</p>';
  }
  function openLink(r) {
    var B = BK[r.b], href = B.kind === 'companion' ? bookUrl(r.b, B.card, r.ch, r.deck, r.id) : bookUrl(r.b, B.card, r.ch);
    return '<a class="btn btn--small" href="' + esc(href) + '">Open in ' + esc(B.name) + '</a>';
  }

  /* ===================== DAILY REVIEW ===================== */
  function revPrefs() { var p = hget('xReviewPrefs', null) || {}; return { off: p.off || [], fresh: !!p.fresh }; }
  function reviewDecksOf(b) {
    var all = Object.keys(BK[b].decks), d = (bget(b, 'reviewPrefs', {}) || {}).decks;
    d = Array.isArray(d) ? all.filter(function (k) { return d.indexOf(k) >= 0; }) : all;
    return d.length ? d : all;
  }
  function dueRefs(b) {
    var S = srsOf(b), out = [], dk = reviewDecksOf(b), now = endOfDay(), t = today();
    Object.keys(S).forEach(function (k) {
      var s = S[k], r = parseKey(b, k);
      if (!r || !CH[b][r.ch] || dk.indexOf(r.deck) < 0) return;
      if (b === 'shea' ? (s && s.due <= now) : (s && s.d <= t)) out.push(r);
    });
    return out;
  }
  function newQuota(b) {
    if (b === 'shea') return 0;   // Shea introduces new glossary cards in its own Review screen
    var n = bget(b, 'newToday', null), seen = n && n.day === today() ? n.n : 0, per = (bget(b, 'reviewPrefs', {}) || {}).newPerDay;
    return Math.max(0, (typeof per === 'number' ? per : 20) - seen);
  }
  /* New cards in book order, the way each book's own daily review picks them; loads chapters until the quota is met. */
  function newRefs(b, quota) {
    var S = srsOf(b), out = [], dk = reviewDecksOf(b), chs = BK[b].ch.slice();
    function step() {
      if (out.length >= quota || !chs.length) return Promise.resolve(out);
      var c = chs.shift(), refs = dk.filter(function (d) { return BK[b].kind !== 'companion' || c[3][d]; }).map(function (d) { return { b: b, ch: c[0], deck: d }; });
      return ensure(refs).then(function (bad) {
        if (bad.length) return out;
        refs.forEach(function (rf) {
          var ids = BK[b].kind === 'companion' ? ((REG[b].chapters[c[0]] || {})[rf.deck] || []).map(function (x) { return x.id; })
            : (function () { var m = null; REG[b].list.forEach(function (x) { if (String(x.id) === c[0]) m = x; }); return m ? (m.cards || []).map(function (x) { return x.id; }) : []; })();
          ids.forEach(function (id) { var r = { b: b, ch: c[0], deck: rf.deck, id: id }; if (out.length < quota && !S[cardKey(r)]) { r.fresh = true; out.push(r); } });
        });
        return step();
      });
    }
    return step();
  }
  var REV = null;   // { queue, done, again, right, loading, failed }
  function reviewHome() {
    var P = revPrefs(), rows = ORDER.map(function (b) {
      var due = dueRefs(b).length, on = P.off.indexOf(b) < 0, nq = P.fresh ? newQuota(b) : 0;
      return '<label class="x-row"><input type="checkbox" data-rb="' + b + '"' + (on ? ' checked' : '') + '>' + dot(b) + '<span class="x-row__t">' + esc(BK[b].name) + '<small> · ' + esc(BK[b].full) + '</small></span><span class="x-row__m"><b>' + due + '</b> due' + (nq ? ' · up to ' + nq + ' new' : '') + '</span></label>';
    }).join('');
    var total = ORDER.reduce(function (s, b) { return s + (P.off.indexOf(b) < 0 ? dueRefs(b).length : 0); }, 0);
    return '<div class="wrap page x-page">' + crumb() +
      '<header class="page__head"><h1>Daily review</h1><p>Every card that is due today in your books, in one session. Ratings are saved in each book, so Kaplan’s own daily review sees what you did here, and the other way round.</p></header>' +
      '<section class="card"><h2 class="x-h2">Books in today’s review</h2><div class="x-rows">' + rows + '</div>' +
      '<fieldset class="setting x-set"><legend>New cards</legend><div class="seg"><label><input type="radio" name="xfresh" value="0"' + (P.fresh ? '' : ' checked') + '><span>Due cards only</span></label><label><input type="radio" name="xfresh" value="1"' + (P.fresh ? ' checked' : '') + '><span>Add each book’s new cards for today</span></label></div></fieldset>' +
      '<p class="dacts"><button type="button" class="btn btn--solid" id="x-rev-go">' + (total || P.fresh ? 'Start review' + (total ? ' · ' + plural(total, 'card') + ' due' : '') : 'Nothing due today') + '</button></p>' +
      '<p class="note">New cards come in book order, at each book’s own daily allowance (set in the book’s Daily review). Shea’s glossary cards are reviewed once Shea’s Review screen has introduced them.</p></section>' +
      '<div id="x-area" aria-live="polite"></div></div>';
  }
  function afterReview(rerender) {
    var main = document.getElementById('main') || document;
    main.querySelectorAll('[data-rb]').forEach(function (c) {
      c.addEventListener('change', function () { var P = revPrefs(), b = c.getAttribute('data-rb'); P.off = P.off.filter(function (x) { return x !== b; }); if (!c.checked) P.off.push(b); hset('xReviewPrefs', P); rerender(); });
    });
    main.querySelectorAll('input[name="xfresh"]').forEach(function (c) { c.addEventListener('change', function () { var P = revPrefs(); P.fresh = c.value === '1'; hset('xReviewPrefs', P); rerender(); }); });
    var go = document.getElementById('x-rev-go');
    if (go) go.addEventListener('click', startReview);
    if (REV) drawReview();
  }
  function startReview() {
    var P = revPrefs(), books = ORDER.filter(function (b) { return P.off.indexOf(b) < 0; });
    var refs = []; books.forEach(function (b) { refs = refs.concat(dueRefs(b)); });
    REV = { queue: [], done: 0, right: 0, loading: true, failed: [] };
    drawReview();
    var fresh = P.fresh ? Promise.all(books.map(function (b) { var q = newQuota(b); return q ? newRefs(b, q) : []; })) : Promise.resolve([]);
    Promise.all([ensure(refs), fresh]).then(function (res) {
      var failed = res[0], fr = [].concat.apply([], res[1]);
      var all = shuffle(refs).concat(fr).map(function (r) { r.c = rawItem(r.b, r.ch, r.deck, r.id); return r; }).filter(function (r) { return r.c; });
      REV.queue = all; REV.failed = failed; REV.loading = false; REV.total = all.length;
      drawReview();
    });
  }
  function drawReview() {
    var area = document.getElementById('x-area'); if (!area || !REV) return;
    if (REV.loading) { area.innerHTML = '<div class="card dq"><p>Loading today’s cards from the books…</p></div>'; return; }
    var miss = REV.failed.length ? '<p class="callout x-warn">Could not load ' + REV.failed.map(function (b) { return BK[b].name; }).join(', ') + '. You may be offline: download that book on the <a href="#/books/offline">Books page</a> to review it with no connection.</p>' : '';
    var r = REV.queue[0];
    if (!r) {
      area.innerHTML = miss + '<div class="card dq"><h2>' + (REV.done ? 'Done for today' : 'Nothing due') + '</h2><p>' + (REV.done ? plural(REV.done, 'card') + ' reviewed.' : 'No cards are due in the books you picked. Cards come due after you first study them in a book.') + '</p>' +
        '<p class="dacts"><a class="btn btn--solid" href="#/exam">Take a board exam</a><a class="btn" href="#/mistakes">Mistakes</a><a class="btn" href="#/weak">Weak topics</a></p></div>';
      return;
    }
    var v = view(r), st = r.st || (r.st = { step: 0, picks: [], shown: false });
    var head = metaLine(r, r.fresh ? '<b class="x-new">new</b>' : '') ;
    var body;
    if (v.steps) {
      var s = v.steps[st.step], picked = st.picks[st.step], answered = picked != null;
      var lastDone = answered && st.step === v.steps.length - 1;
      body = (v.stem ? '<p class="x-stem">' + fmt(r.b, v.stem) + '</p>' : '') + (v.steps.length > 1 ? '<p class="x-k">Step ' + (st.step + 1) + ' of ' + v.steps.length + '</p>' : '') +
        '<p class="dq__stem">' + fmt(r.b, s.q) + '</p>' + choiceList(r.b, s, picked, answered) + (answered ? whyBlock(r.b, s, picked) : '') +
        (answered && !lastDone ? '<p class="dacts"><button type="button" class="btn btn--solid" id="x-step">Next step</button></p>' : '') +
        (lastDone ? rateBar(r) : '');
    } else {
      body = '<p class="dq__stem">' + v.front + '</p>' + (st.shown ? '<div class="dcard__a">' + v.back + '</div>' + rateBar(r) : '<p class="dacts"><button type="button" class="btn btn--solid" id="x-show">Show answer</button></p>');
    }
    area.innerHTML = miss + '<div class="card dq"><p class="x-prog">' + (REV.queue.length) + ' left · ' + REV.done + ' done</p>' + head + body + '<p class="x-foot">' + openLink(r) + '</p></div>';
    wireReview(area, r, v, st);
  }
  function rateBar(r) {
    var gs = r.b === 'shea' ? [[1, 'Again'], [3, 'Good'], [4, 'Easy']] : [[1, 'Again'], [2, 'Hard'], [3, 'Good'], [4, 'Easy']];
    return '<div class="drate x-rate x-rate--' + gs.length + '" role="group" aria-label="How well did you know it?">' + gs.map(function (g) {
      return '<button type="button" class="btn drate__b drate__b--' + g[0] + '" data-g="' + g[0] + '">' + g[1] + '<small>' + nextLabel(r, g[0]) + '</small></button>';
    }).join('') + '</div>';
  }
  function wireReview(area, r, v, st) {
    area.querySelectorAll('[data-pick]').forEach(function (bt) {
      bt.addEventListener('click', function () {
        var i = +bt.getAttribute('data-pick'); st.picks[st.step] = i;
        if (i !== v.steps[st.step].answer) { st.wrong = true; addMistake(r, 'review'); }
        drawReview(); var f = area.querySelector('#x-step') || area.querySelector('[data-g="' + (st.wrong ? 1 : 3) + '"]'); if (f) f.focus();
      });
    });
    var ns = area.querySelector('#x-step'); if (ns) ns.addEventListener('click', function () { st.step++; drawReview(); });
    var sh = area.querySelector('#x-show'); if (sh) sh.addEventListener('click', function () { st.shown = true; drawReview(); var b = area.querySelector('[data-g="3"]'); if (b) b.focus(); });
    area.querySelectorAll('[data-g]').forEach(function (bt) {
      bt.addEventListener('click', function () {
        var g = +bt.getAttribute('data-g'); rate(r, g);
        REV.queue.shift(); REV.done++;
        if (g === 1) { r.st = null; r.fresh = false; REV.queue.splice(Math.min(3, REV.queue.length), 0, r); }
        drawReview(); var top = document.getElementById('x-area'); if (top && top.getBoundingClientRect().top < 0) top.scrollIntoView();
      });
    });
  }
  function keyReview(e) {
    if (!REV || REV.loading || !REV.queue[0] || !document.getElementById('x-area')) return;
    if (e.target.matches && e.target.matches('input, textarea, select')) return;
    var k = e.key, area = document.getElementById('x-area');
    if ((k === ' ' || k === 'Enter') && area.querySelector('#x-show')) { e.preventDefault(); area.querySelector('#x-show').click(); }
    else if (/^[1-4]$/.test(k) && area.querySelector('[data-g="' + k + '"]')) { e.preventDefault(); area.querySelector('[data-g="' + k + '"]').click(); }
    else if (/^[a-e]$/i.test(k)) { var b = area.querySelector('[data-pick="' + 'abcde'.indexOf(k.toLowerCase()) + '"]:not([disabled])'); if (b) { e.preventDefault(); b.click(); } }
  }
  document.addEventListener('keydown', function (e) { if (location.hash.indexOf('#/review') === 0) keyReview(e); });

  /* ===================== BOARD EXAM ===================== */
  function qCount(b, ch) { var c = CH[b][ch], f = c[3]; return BK[b].kind === 'companion' ? (f[BK[b].q] ? f[BK[b].q][1] : 0) : f.quiz || 0; }
  function bankSize(b) { return BK[b].ch.reduce(function (s, c) { return s + qCount(b, c[0]); }, 0); }
  function exPrefs() { var p = hget('xExamPrefs', null) || {}; return { books: p.books || ['kaplan', 'stahl', 'dsm'], n: p.n || 50, timed: p.timed !== false, mix: p.mix || 'size' }; }
  function examSetup() {
    var P = exPrefs(), cur = hget('xExam', null), H = hget('xExams', []) || [];
    function seg(name, opts, v) { return '<div class="seg">' + opts.map(function (o) { return '<label><input type="radio" name="' + name + '" value="' + o[0] + '"' + (String(v) === String(o[0]) ? ' checked' : '') + '><span>' + o[1] + '</span></label>'; }).join('') + '</div>'; }
    return '<div class="wrap page x-page">' + crumb() +
      '<header class="page__head"><h1>Board exam</h1><p>Single-best-answer questions drawn from every book you tick, mixed together, with a timer if you want one. Wrong answers go to each book’s own Mistakes.</p></header>' +
      (cur && !cur.done ? '<a class="resume" href="#/exam/go"><span class="resume__body"><span class="resume__k">Exam in progress</span><span class="resume__t">' + plural(cur.items.length, 'question') + ' · ' + cur.items.filter(function (x) { return x.a != null; }).length + ' answered</span><span class="resume__m">Started ' + esc(fmtDate(cur.at)) + '</span></span></a>' : '') +
      '<section class="card"><h2 class="x-h2">Set up</h2>' +
      '<fieldset class="setting"><legend>Books</legend><div class="x-rows">' + ORDER.map(function (b) {
        return '<label class="x-row"><input type="checkbox" name="xbooks" value="' + b + '"' + (P.books.indexOf(b) >= 0 ? ' checked' : '') + '>' + dot(b) + '<span class="x-row__t">' + esc(BK[b].name) + '<small> · ' + esc(BK[b].full) + '</small></span><span class="x-row__m">' + bankSize(b).toLocaleString() + ' ' + esc(BK[b].qLabel.toLowerCase()) + '</span></label>';
      }).join('') + '</div><p class="note">The Philippine board exam is mainly Kaplan. Stahl is included until your program confirms whether the board covers it; untick it if not.</p></fieldset>' +
      '<fieldset class="setting"><legend>Questions</legend>' + seg('xn', [[20, '20'], [50, '50'], [100, '100'], [150, '150']], P.n) + '</fieldset>' +
      '<fieldset class="setting"><legend>Timer</legend>' + seg('xtimed', [['1', '1 minute per question'], ['0', 'Untimed']], P.timed ? '1' : '0') + '</fieldset>' +
      '<fieldset class="setting"><legend>Mix</legend>' + seg('xmix', [['size', 'By bank size (mostly Kaplan)'], ['equal', 'Equal from each book']], P.mix) + '</fieldset>' +
      '<p class="dacts"><button type="button" class="btn btn--solid" id="x-ex-go">Start exam</button></p></section>' +
      (H.length ? '<h2>Past exams</h2><div class="x-list">' + H.map(function (h) {
        return '<a class="x-hist" href="#/exam/r/' + esc(h.id) + '"><span class="x-hist__s">' + pct(h.score, h.total) + '%</span><span class="x-hist__b"><span class="x-hist__t">' + h.score + ' of ' + h.total + (h.kind === 'drill' ? ' · topic drill' : '') + '</span><span class="x-hist__m">' + esc(fmtDate(h.at)) + ' · ' + h.books.map(function (b) { return BK[b] ? BK[b].name : b; }).join(', ') + (h.timed ? ' · timed' : '') + '</span></span></a>';
      }).join('') + '</div>' : '') +
      '</div>';
  }
  function afterExamSetup(rerender) {
    function save() {
      var P = exPrefs();
      P.books = [].map.call(document.querySelectorAll('input[name="xbooks"]:checked'), function (c) { return c.value; });
      var n = document.querySelector('input[name="xn"]:checked'), t = document.querySelector('input[name="xtimed"]:checked'), m = document.querySelector('input[name="xmix"]:checked');
      P.n = n ? +n.value : 50; P.timed = t ? t.value === '1' : true; P.mix = m ? m.value : 'size';
      hset('xExamPrefs', P); return P;
    }
    document.querySelectorAll('input[name="xbooks"],input[name="xn"],input[name="xtimed"],input[name="xmix"]').forEach(function (c) { c.addEventListener('change', save); });
    var go = document.getElementById('x-ex-go');
    if (go) go.addEventListener('click', function () {
      var P = save();
      if (!P.books.length) { go.textContent = 'Tick at least one book'; return; }
      var cur = hget('xExam', null);
      if (cur && !cur.done && !window.confirm('You have an exam in progress. Start a new one and drop it?')) return;
      go.disabled = true; go.textContent = 'Picking questions…';
      buildExam({ books: P.books, n: P.n, timed: P.timed, mix: P.mix }).then(function (ex) {
        if (!ex.items.length) { go.disabled = false; go.textContent = 'Could not load the books (offline?)'; return; }
        hset('xExam', ex); location.hash = '#/exam/go';
      });
    });
  }
  /* Draw n questions: split across books, then uniformly within each book (so a chapter's share follows its size). */
  function buildExam(o) {
    var books = o.books.filter(function (b) { return bankSize(b) > 0; }), per = {};
    if (o.scope) { per[o.scope.b] = o.n; books = [o.scope.b]; }
    else if (o.mix === 'equal') books.forEach(function (b, i) { per[b] = Math.floor(o.n / books.length) + (i < o.n % books.length ? 1 : 0); });
    else { var tot = books.reduce(function (s, b) { return s + bankSize(b); }, 0), left = o.n; books.forEach(function (b, i) { per[b] = i === books.length - 1 ? left : Math.round(o.n * bankSize(b) / tot); left -= per[b]; }); }
    var picks = [];
    books.forEach(function (b) {
      var chs = BK[b].ch.filter(function (c) { return !o.scope || c[0] === o.scope.ch; }), slots = [];
      chs.forEach(function (c) { for (var i = 0; i < qCount(b, c[0]); i++) slots.push([c[0], i]); });
      shuffle(slots).slice(0, Math.min(per[b] || 0, slots.length)).forEach(function (s) { picks.push({ b: b, ch: s[0], deck: BK[b].q, idx: s[1] }); });
    });
    return ensure(picks).then(function () {
      var items = [];
      shuffle(picks).forEach(function (p) {
        var c = BK[p.b].kind === 'companion' ? ((REG[p.b].chapters[p.ch] || {})[p.deck] || [])[p.idx]
          : BK[p.b].kind === 'mi' ? (function () { var m = null; REG.mi.list.forEach(function (x) { if (String(x.id) === p.ch) m = x; }); return m && m.quiz[p.idx]; })()
          : (sheaCh(p.ch) || { quiz: [] }).quiz[p.idx];
        if (!c) return;
        var id = BK[p.b].kind === 'shea' ? 'q' + p.idx : c.id, n = (c.choices || c.opts || []).length;
        items.push({ b: p.b, ch: p.ch, d: p.deck, id: id, o: shuffle(Array.apply(null, Array(n)).map(function (_, i) { return i; })), a: null, f: false });
      });
      return { id: 'x' + Date.now().toString(36), at: Date.now(), books: books, timed: !!o.timed, limit: o.timed ? items.length * 60 : 0, used: 0, kind: o.scope ? 'drill' : 'exam', scope: o.scope || null, pos: 0, items: items };
    });
  }
  function itemRef(x) { return { b: x.b, ch: x.ch, deck: x.d, id: x.id }; }
  function qOf(x) { var r = itemRef(x); r.c = rawItem(r.b, r.ch, r.deck, r.id); return r.c ? r : null; }
  function stepOf(r) { var v = view(r); return v.steps[0]; }
  var TICK = null, EXLOAD = null;
  function examGo() {
    var ex = hget('xExam', null);
    if (!ex || ex.done) return '<div class="wrap page x-page">' + crumb() + '<header class="page__head"><h1>Board exam</h1><p>No exam in progress. <a href="#/exam">Set one up</a>.</p></header></div>';
    return '<div class="wrap page x-page x-exam"><div id="x-ex" aria-live="polite"><div class="card dq"><p>Loading questions…</p></div></div></div>';
  }
  function afterExamGo(rerender) {
    var ex = hget('xExam', null); if (!ex || ex.done) return;
    EXLOAD = ensure(ex.items.map(function (x) { return { b: x.b, ch: x.ch, deck: x.d }; })).then(function (bad) { drawExam(bad); });
    clearInterval(TICK);
    if (ex.timed) TICK = setInterval(function () {
      if (location.hash !== '#/exam/go') { clearInterval(TICK); return; }
      var e = hget('xExam', null); if (!e || e.done) { clearInterval(TICK); return; }
      e.used++; hset('xExam', e);
      var el = document.getElementById('x-clock'); if (el) { el.textContent = clock(e.limit - e.used); el.classList.toggle('is-low', e.limit - e.used <= 60); }
      if (e.used >= e.limit) { clearInterval(TICK); finishExam(true); }
    }, 1000);
  }
  function drawExam(bad) {
    var box = document.getElementById('x-ex'), ex = hget('xExam', null); if (!box || !ex) return;
    var x = ex.items[ex.pos], r = qOf(x);
    var answered = ex.items.filter(function (i) { return i.a != null; }).length;
    var top = '<div class="x-exbar"><span>Question ' + (ex.pos + 1) + ' of ' + ex.items.length + ' · ' + answered + ' answered</span>' + (ex.timed ? '<span class="x-clock" id="x-clock">' + clock(ex.limit - ex.used) + '</span>' : '') + '</div>';
    if (!r) { box.innerHTML = top + '<div class="card dq"><p>This question could not be loaded' + (bad && bad.length ? ' (you may be offline; download ' + esc(BK[x.b].name) + ' on the Books page)' : '') + '. It will be left unanswered.</p>' + navBtns(ex) + '</div>'; wireExam(box, ex); return; }
    var s = stepOf(r);
    box.innerHTML = top + '<div class="card dq">' + metaLine(r) + '<p class="dq__stem">' + fmt(r.b, s.q) + '</p>' +
      '<div class="dq__opts" role="radiogroup" aria-label="Answer choices">' + x.o.map(function (orig, i) {
        var on = x.a === orig;
        return '<button type="button" class="dq__opt' + (on ? ' is-picked' : '') + '" role="radio" aria-checked="' + on + '" data-xa="' + orig + '"><span class="x-let">' + LET[i] + '</span><span>' + fmt(r.b, s.choices[orig]) + '</span></button>';
      }).join('') + '</div>' + navBtns(ex) + '</div>' +
      '<details class="x-grid"><summary>All questions</summary><div class="x-grid__in">' + ex.items.map(function (it, i) {
        return '<button type="button" class="x-cell' + (it.a != null ? ' is-done' : '') + (it.f ? ' is-flag' : '') + (i === ex.pos ? ' is-cur' : '') + '" data-go="' + i + '" aria-label="Question ' + (i + 1) + (it.a != null ? ', answered' : '') + (it.f ? ', flagged' : '') + '">' + (i + 1) + '</button>';
      }).join('') + '</div></details>';
    wireExam(box, ex);
  }
  function navBtns(ex) {
    var x = ex.items[ex.pos], last = ex.pos === ex.items.length - 1;
    return '<p class="dacts x-nav"><button type="button" class="btn btn--small" id="x-prev"' + (ex.pos ? '' : ' disabled') + '>Previous</button>' +
      '<button type="button" class="btn btn--small" id="x-flag" aria-pressed="' + !!x.f + '">' + (x.f ? 'Flagged' : 'Flag') + '</button>' +
      (last ? '' : '<button type="button" class="btn btn--small btn--solid" id="x-next">Next</button>') +
      '<button type="button" class="btn btn--small' + (last ? ' btn--solid' : '') + '" id="x-end">Finish exam</button></p>';
  }
  function wireExam(box, ex) {
    function upd(fn) { var e = hget('xExam', null); fn(e); hset('xExam', e); drawExam(); }
    box.querySelectorAll('[data-xa]').forEach(function (b) { b.addEventListener('click', function () { upd(function (e) { e.items[e.pos].a = +b.getAttribute('data-xa'); }); }); });
    box.querySelectorAll('[data-go]').forEach(function (b) { b.addEventListener('click', function () { upd(function (e) { e.pos = +b.getAttribute('data-go'); }); }); });
    var p = box.querySelector('#x-prev'), n = box.querySelector('#x-next'), f = box.querySelector('#x-flag'), d = box.querySelector('#x-end');
    if (p) p.addEventListener('click', function () { upd(function (e) { e.pos = Math.max(0, e.pos - 1); }); });
    if (n) n.addEventListener('click', function () { upd(function (e) { e.pos = Math.min(e.items.length - 1, e.pos + 1); }); window.scrollTo(0, 0); });
    if (f) f.addEventListener('click', function () { upd(function (e) { e.items[e.pos].f = !e.items[e.pos].f; }); });
    if (d) d.addEventListener('click', function () {
      var e = hget('xExam', null), left = e.items.filter(function (i) { return i.a == null; }).length;
      if (left && !window.confirm(plural(left, 'question') + ' unanswered. Finish anyway?')) return;
      finishExam(false);
    });
  }
  document.addEventListener('keydown', function (e) {
    if (location.hash !== '#/exam/go' || !document.getElementById('x-ex') || (e.target.matches && e.target.matches('input, textarea, select'))) return;
    var box = document.getElementById('x-ex'), k = e.key;
    if (/^[a-e]$/i.test(k)) { var b = box.querySelectorAll('[data-xa]')['abcde'.indexOf(k.toLowerCase())]; if (b) { e.preventDefault(); b.click(); } }
    else if (k === 'ArrowRight' && !e.altKey && box.querySelector('#x-next')) { e.preventDefault(); box.querySelector('#x-next').click(); }
    else if (k === 'ArrowLeft' && !e.altKey && box.querySelector('#x-prev:not([disabled])')) { e.preventDefault(); box.querySelector('#x-prev').click(); }
  });
  function finishExam(expired) {
    clearInterval(TICK);
    var ex = hget('xExam', null); if (!ex || ex.done) return;
    (EXLOAD || Promise.resolve()).then(function () {
      var score = 0, items = ex.items.map(function (x) {
        var r = qOf(x), ok = false;
        if (r && x.a != null) {
          ok = x.a === stepOf(r).answer;
          if (ok) score++; else addMistake(r, ex.kind === 'drill' ? 'drill' : 'exam');
          logMiQuiz(r, ok);
        }
        return { b: x.b, ch: x.ch, d: x.d, id: x.id, o: x.o, a: x.a, f: x.f, ok: ok };
      });
      var rec = { id: ex.id, at: ex.at, books: ex.books, kind: ex.kind, scope: ex.scope, timed: ex.timed, limit: ex.limit, used: ex.used, expired: !!expired, score: score, total: items.length, items: items };
      var H = hget('xExams', []) || []; H.unshift(rec); hset('xExams', H.slice(0, 20));
      try { localStorage.removeItem(HUB + 'xExam'); } catch (e) {}
      location.hash = '#/exam/r/' + ex.id;
    });
  }
  function findExam(id) { var H = hget('xExams', []) || []; for (var i = 0; i < H.length; i++) if (H[i].id === id) return H[i]; return null; }
  function examResult(id) {
    var h = findExam(id);
    if (!h) return '<div class="wrap page x-page">' + crumb() + '<header class="page__head"><h1>Exam not found</h1><p>Only your last 20 exams are kept. <a href="#/exam">Back to Board exam</a>.</p></header></div>';
    var byB = {}, byC = {};
    h.items.forEach(function (x) {
      var b = byB[x.b] || (byB[x.b] = { n: 0, ok: 0 }); b.n++; if (x.ok) b.ok++;
      var k = x.b + '|' + x.ch, c = byC[k] || (byC[k] = { b: x.b, ch: x.ch, n: 0, ok: 0 }); c.n++; if (x.ok) c.ok++;
    });
    var weakCh = Object.keys(byC).map(function (k) { return byC[k]; }).filter(function (c) { return c.ok < c.n; }).sort(function (a, b) { return (b.n - b.ok) - (a.n - a.ok) || a.ok / a.n - b.ok / b.n; }).slice(0, 8);
    return '<div class="wrap page x-page"><p class="crumb"><a href="#/exam"><svg class="crumb__ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>Board exam</a></p>' +
      '<header class="page__head"><h1>' + h.score + ' of ' + h.total + ' · ' + pct(h.score, h.total) + '%</h1><p>' + esc(fmtDate(h.at)) + (h.kind === 'drill' && h.scope ? ' · topic drill, ' + esc(BK[h.scope.b].name + ' ' + chLabel(h.scope.b, h.scope.ch)) : '') + (h.timed ? ' · used ' + clock(h.used) + ' of ' + clock(h.limit) + (h.expired ? ' (time ran out)' : '') : '') + '. Wrong answers are now in each book’s Mistakes.</p></header>' +
      '<section class="card"><h2 class="x-h2">By book</h2><div class="table-wrap"><table class="x-table"><thead><tr><th scope="col">Book</th><th scope="col">Correct</th><th scope="col">Score</th></tr></thead><tbody>' +
        Object.keys(byB).map(function (b) { return '<tr><th scope="row">' + tagB(b) + '</th><td>' + byB[b].ok + ' of ' + byB[b].n + '</td><td>' + bar(byB[b].ok, byB[b].n) + '</td></tr>'; }).join('') + '</tbody></table></div>' +
        (weakCh.length ? '<h2 class="x-h2">Chapters to revisit</h2><ul class="x-chl">' + weakCh.map(function (c) { return '<li>' + tagB(c.b) + ' <a href="' + esc(bookUrl(c.b, BK[c.b].hy, c.ch)) + '">' + esc(chLabel(c.b, c.ch)) + '</a> <span class="muted">' + (c.n - c.ok) + ' of ' + c.n + ' wrong</span></li>'; }).join('') + '</ul>' : '') +
        '<p class="dacts"><a class="btn btn--solid" href="#/exam">New exam</a><a class="btn" href="#/mistakes">Redo mistakes</a><a class="btn" href="#/weak">Weak topics</a></p></section>' +
      '<h2>Every question</h2><div class="filters" role="group" aria-label="Show"><button type="button" class="filter" data-xf="all" aria-pressed="true">All</button><button type="button" class="filter" data-xf="wrong" aria-pressed="false">Wrong or skipped</button><button type="button" class="filter" data-xf="flag" aria-pressed="false">Flagged</button></div>' +
      '<div id="x-rev-list"><p>Loading the questions…</p></div></div>';
  }
  function afterExamResult(id) {
    var h = findExam(id); if (!h) return;
    ensure(h.items.map(function (x) { return { b: x.b, ch: x.ch, deck: x.d }; })).then(function () {
      var box = document.getElementById('x-rev-list'); if (!box) return;
      box.innerHTML = h.items.map(function (x, i) {
        var r = qOf(x); if (!r) return '';
        var s = stepOf(r);
        return '<div class="card dq x-ri" data-ok="' + (x.ok ? 1 : 0) + '" data-flag="' + (x.f ? 1 : 0) + '"><p class="dq__n"><b>' + (i + 1) + '.</b> ' + (x.ok ? '<span class="x-ok">Right</span>' : x.a == null ? '<span class="x-no">Skipped</span>' : '<span class="x-no">Wrong</span>') + (x.f ? '<span class="x-k">Flagged</span>' : '') + tagB(r.b) + '<span>' + esc(chLabel(r.b, r.ch)) + '</span></p>' +
          '<p class="dq__stem">' + fmt(r.b, s.q) + '</p>' + choiceList(r.b, s, x.a, true) + whyBlock(r.b, s, x.a) + '<p class="x-foot">' + openLink(r) + '</p></div>';
      }).join('');
    });
    document.querySelectorAll('[data-xf]').forEach(function (f) {
      f.addEventListener('click', function () {
        var m = f.getAttribute('data-xf');
        document.querySelectorAll('[data-xf]').forEach(function (g) { g.setAttribute('aria-pressed', String(g === f)); });
        document.querySelectorAll('.x-ri').forEach(function (el) { el.hidden = m === 'wrong' ? el.getAttribute('data-ok') === '1' : m === 'flag' ? el.getAttribute('data-flag') !== '1' : false; });
      });
    });
  }
  function bar(ok, n) { var p = pct(ok, n); return '<span class="x-bar"><span class="x-bar__t"><span style="width:' + p + '%" class="' + (p >= 70 ? 'is-good' : p >= 50 ? 'is-mid' : 'is-low') + '"></span></span><span class="x-bar__p">' + p + '%</span></span>'; }

  /* ===================== MISTAKES ===================== */
  var MK = null;
  function mistakesHome() {
    var all = openMistakes(), by = {};
    all.forEach(function (r) { (by[r.b] = by[r.b] || []).push(r); });
    return '<div class="wrap page x-page">' + crumb() +
      '<header class="page__head"><h1>Mistakes</h1><p>Questions you got wrong in any book, in exams, reviews and quizzes. Answer one correctly to clear it; it clears in the book too.</p></header>' +
      (all.length ? '<p class="dacts"><a class="btn btn--solid" href="#/mistakes/go/all">Redo all ' + plural(all.length, 'mistake') + '</a></p>' : '') +
      '<div class="x-rows x-rows--cards">' + ORDER.map(function (b) {
        var n = (by[b] || []).length;
        return '<div class="card x-mkb">' + dot(b) + '<div class="x-mkb__b"><h2>' + esc(BK[b].full) + '</h2><p class="muted">' + (n ? plural(n, 'question') + ' to redo' : 'No open mistakes') + '</p></div>' + (n ? '<a class="btn btn--small" href="#/mistakes/go/' + b + '">Redo</a>' : '') + '</div>';
      }).join('') + '</div>' +
      (all.length ? '' : '<div class="empty"><h2>No mistakes yet</h2><p>Questions you miss collect here.</p><p class="dacts"><a class="btn btn--solid" href="#/exam">Take a board exam</a></p></div>') +
      '</div>';
  }
  function mistakesGo(which) {
    return '<div class="wrap page x-page"><p class="crumb"><a href="#/mistakes"><svg class="crumb__ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>Mistakes</a></p>' +
      '<header class="page__head"><h1>Redo mistakes' + (BK[which] ? ': ' + esc(BK[which].name) : '') + '</h1></header><div id="x-mk" aria-live="polite"><div class="card dq"><p>Loading…</p></div></div></div>';
  }
  function afterMistakesGo(which) {
    var list = openMistakes().filter(function (r) { return which === 'all' || r.b === which; });
    MK = { queue: [], cleared: 0, kept: 0, which: which };
    ensure(list).then(function () {
      MK.queue = shuffle(list).map(function (r) { r.c = rawItem(r.b, r.ch, r.deck, r.id); return r; }).filter(function (r) { return r.c; });
      MK.missing = list.length - MK.queue.length;
      drawMk();
    });
  }
  function drawMk() {
    var box = document.getElementById('x-mk'); if (!box || !MK) return;
    var r = MK.queue[0];
    if (!r) {
      box.innerHTML = '<div class="card dq"><h2>' + (MK.cleared + MK.kept ? 'Round done' : 'Nothing to redo') + '</h2><p>' + (MK.cleared + MK.kept ? MK.cleared + ' cleared, ' + MK.kept + ' still open.' : 'No open mistakes here.') + (MK.missing ? ' ' + plural(MK.missing, 'mistake') + ' could not be loaded (offline, or from a book that is not downloaded).' : '') + '</p><p class="dacts"><a class="btn btn--solid" href="#/mistakes">Back to Mistakes</a><a class="btn" href="#/weak">Weak topics</a></p></div>';
      return;
    }
    var v = view(r), st = r.st || (r.st = { step: 0, picks: [], shown: false });
    var body;
    if (v.steps) {
      var s = v.steps[st.step], picked = st.picks[st.step], answered = picked != null, last = st.step === v.steps.length - 1;
      body = (v.stem ? '<p class="x-stem">' + fmt(r.b, v.stem) + '</p>' : '') + (v.steps.length > 1 ? '<p class="x-k">Step ' + (st.step + 1) + ' of ' + v.steps.length + '</p>' : '') +
        '<p class="dq__stem">' + fmt(r.b, s.q) + '</p>' + choiceList(r.b, s, picked, answered) + (answered ? whyBlock(r.b, s, picked) : '') +
        (answered ? (last ? '<p class="x-verdict ' + (st.wrong ? 'is-wrong' : 'is-right') + '">' + (st.wrong ? 'This one stays in your mistakes.' : 'Cleared from your mistakes.') + '</p><p class="dacts"><button type="button" class="btn btn--solid" id="x-mk-next">Next</button></p>' : '<p class="dacts"><button type="button" class="btn btn--solid" id="x-step">Next step</button></p>') : '');
    } else {
      body = '<p class="dq__stem">' + v.front + '</p>' + (st.shown ? '<div class="dcard__a">' + v.back + '</div><p class="dacts"><button type="button" class="btn btn--solid" data-mkg="1">I knew it: clear</button><button type="button" class="btn" data-mkg="0">Keep it</button></p>' : '<p class="dacts"><button type="button" class="btn btn--solid" id="x-show">Show answer</button></p>');
    }
    box.innerHTML = '<div class="card dq"><p class="x-prog">' + MK.queue.length + ' left · ' + MK.cleared + ' cleared</p>' + metaLine(r, '<span class="x-k">missed ' + plural(r.n, 'time') + '</span>') + body + '<p class="x-foot">' + openLink(r) + '</p></div>';
    box.querySelectorAll('[data-pick]').forEach(function (bt) {
      bt.addEventListener('click', function () {
        var i = +bt.getAttribute('data-pick'); st.picks[st.step] = i;
        var ok = i === v.steps[st.step].answer; if (!ok) st.wrong = true;
        if (st.step === v.steps.length - 1) { logMiQuiz(r, !st.wrong); if (st.wrong) { addMistake(r, 'mistakes'); MK.kept++; } else { clearMistake(r); MK.cleared++; } }
        drawMk(); var f = box.querySelector('#x-mk-next') || box.querySelector('#x-step'); if (f) f.focus();
      });
    });
    var nx = box.querySelector('#x-mk-next'); if (nx) nx.addEventListener('click', function () { MK.queue.shift(); drawMk(); });
    var ns = box.querySelector('#x-step'); if (ns) ns.addEventListener('click', function () { st.step++; drawMk(); });
    var sh = box.querySelector('#x-show'); if (sh) sh.addEventListener('click', function () { st.shown = true; drawMk(); });
    box.querySelectorAll('[data-mkg]').forEach(function (bt) { bt.addEventListener('click', function () { if (bt.getAttribute('data-mkg') === '1') { clearMistake(r); MK.cleared++; } else MK.kept++; MK.queue.shift(); drawMk(); }); });
  }

  /* ===================== WEAK TOPICS ===================== */
  /* Per chapter of each book, pooled from what the browser already keeps: each book's saved exams (Kaplan pre-tests
     left out), flashcard lapses (each Again is a miss), MI quiz stats, hub exams and drills, and open mistakes. */
  var WEAK_MIN = 5;
  function weakData() {
    var T = {};
    function t(b, ch) { var k = b + '|' + ch; return T[k] || (T[k] = { b: b, ch: ch, n: 0, miss: 0, ex: 0, exMiss: 0, fc: 0, fcMiss: 0, open: 0 }); }
    function ansOf(b, key) { var p = key.split('/'), A = BK[b].ans && BK[b].ans[p[0]]; if (!A || p[1] !== BK[b].q) return null; var m = new RegExp('(^|,)' + p[2].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '=(\\d+)').exec(A); return m ? +m[2] : null; }
    ORDER.forEach(function (b) {
      if (BK[b].kind === 'companion') (bget(b, 'examHistory', []) || []).forEach(function (ex) {
        if (!ex || ex.kind === 'pre') return;
        (ex.items || []).forEach(function (x) {
          if (typeof x.a !== 'number' || !x.k) return;
          var an = ansOf(b, x.k); if (an == null) return;
          var o = t(b, x.k.split('/')[0]); o.ex++; if (x.a !== an) o.exMiss++;
        });
      });
      var S = b === 'shea' ? {} : srsOf(b);
      Object.keys(S).forEach(function (k) {
        var r = parseKey(b, k), s = S[k]; if (!r || !CH[b][r.ch] || !s) return;
        var n = typeof s.n === 'number' ? s.n : (s.r || 0) + (s.l || 0); if (!n) return;
        var o = t(b, r.ch); o.fc += n; o.fcMiss += Math.min(s.l || 0, n);
      });
    });
    var Q = bget('mi', 'qstat', {}) || {};
    Object.keys(Q).forEach(function (k) { var ch = k.split('/')[0]; if (!CH.mi[ch]) return; var o = t('mi', ch); o.ex += Q[k][0] + Q[k][1]; o.exMiss += Q[k][1]; });
    (hget('xExams', []) || []).forEach(function (h) { (h.items || []).forEach(function (x) { if (x.a == null || x.b === 'mi' || !CH[x.b] || !CH[x.b][x.ch]) return; var o = t(x.b, x.ch); o.ex++; if (!x.ok) o.exMiss++; }); });
    openMistakes().forEach(function (r) { t(r.b, r.ch).open++; });
    var all = Object.keys(T).map(function (k) { var o = T[k]; o.n = o.ex + o.fc; o.miss = o.exMiss + o.fcMiss; return o; });
    var ranked = all.filter(function (o) { return o.n >= WEAK_MIN; }).sort(function (a, b) { return b.miss / b.n - a.miss / a.n || b.n - a.n; });
    var thin = all.filter(function (o) { return o.n < WEAK_MIN && (o.n || o.open); }).sort(function (a, b) { return b.open - a.open || b.miss - a.miss; });
    var byB = {}; all.forEach(function (o) { var v = byB[o.b] || (byB[o.b] = { n: 0, miss: 0 }); v.n += o.n; v.miss += o.miss; });
    return { ranked: ranked, thin: thin, byB: byB };
  }
  function weakHome(arg) {
    var W = weakData(), showAll = arg === 'all', list = showAll ? W.ranked : W.ranked.slice(0, 15);
    function item(o) {
      var src = [];
      if (o.ex) src.push('Questions: ' + (o.ex - o.exMiss) + ' of ' + o.ex + ' right');
      if (o.fc) src.push('Flashcards: Again ' + o.fcMiss + ' of ' + plural(o.fc, 'review'));
      if (o.open) src.push(plural(o.open, 'open mistake'));
      var nq = qCount(o.b, o.ch);
      return '<li class="card x-wk"><div class="x-wk__top"><h3>' + tagB(o.b) + ' ' + esc(chLabel(o.b, o.ch)) + '</h3><span class="x-wk__m">Missed ' + o.miss + ' of ' + plural(o.n, 'try', 'tries') + '</span></div>' + bar(o.n - o.miss, o.n) +
        '<p class="muted x-wk__s">' + src.join(' · ') + '</p><p class="dacts">' + (nq ? '<button type="button" class="btn btn--small btn--solid" data-drill="' + esc(o.b + '|' + o.ch) + '">Drill ' + plural(Math.min(10, nq), 'question') + '</button>' : '') +
        '<a class="btn btn--small" href="' + esc(bookUrl(o.b, BK[o.b].hy, o.ch)) + '">High yield</a></p></li>';
    }
    var bks = Object.keys(W.byB).filter(function (b) { return W.byB[b].n; });
    return '<div class="wrap page x-page">' + crumb() +
      '<header class="page__head"><h1>Weak topics</h1><p>Your weakest chapters across the books, worked out from what this browser already keeps: answers in each book’s exams and in PsychStudy exams, flashcard ratings (each Again is a miss), MI quiz answers, and open mistakes. A chapter needs ' + WEAK_MIN + ' tries to be ranked.</p></header>' +
      (bks.length ? '<section class="card"><h2 class="x-h2">By book</h2><div class="table-wrap"><table class="x-table"><thead><tr><th scope="col">Book</th><th scope="col">Right</th><th scope="col">Score</th></tr></thead><tbody>' + bks.map(function (b) { var v = W.byB[b]; return '<tr><th scope="row">' + tagB(b) + '</th><td>' + (v.n - v.miss) + ' of ' + v.n + '</td><td>' + bar(v.n - v.miss, v.n) + '</td></tr>'; }).join('') + '</tbody></table></div>' +
        '<p class="note">Topic-level detail (by card tag) is in each book’s own Weak topics page.</p></section>' : '') +
      (list.length ? '<h2>Weakest chapters</h2><ol class="x-wkl">' + list.map(item).join('') + '</ol>' + (!showAll && W.ranked.length > list.length ? '<p><a class="btn" href="#/weak/all">Show all ' + W.ranked.length + '</a></p>' : '')
        : '<div class="empty"><h2>Not enough answers yet</h2><p>Take a board exam or do a few days of review, and your weakest chapters will show here.</p><p class="dacts"><a class="btn btn--solid" href="#/exam">Take a board exam</a><a class="btn" href="#/review">Daily review</a></p></div>') +
      (W.thin.length ? '<h2>Too few answers to rank yet</h2><ul class="x-chl">' + W.thin.slice(0, 20).map(function (o) { return '<li>' + tagB(o.b) + ' ' + esc(chLabel(o.b, o.ch)) + ' <span class="muted">' + (o.n ? 'missed ' + o.miss + ' of ' + o.n : '') + (o.open ? (o.n ? ', ' : '') + plural(o.open, 'open mistake') : '') + '</span></li>'; }).join('') + '</ul>' : '') +
      '</div>';
  }
  function afterWeak() {
    document.querySelectorAll('[data-drill]').forEach(function (b) {
      b.addEventListener('click', function () {
        var p = b.getAttribute('data-drill').split('|');
        var cur = hget('xExam', null);
        if (cur && !cur.done && !window.confirm('You have an exam in progress. Start this drill and drop it?')) return;
        b.disabled = true; b.textContent = 'Loading…';
        buildExam({ books: [p[0]], n: Math.min(10, qCount(p[0], p[1])), timed: false, scope: { b: p[0], ch: p[1] } }).then(function (ex) {
          if (!ex.items.length) { b.textContent = 'Could not load (offline?)'; return; }
          hset('xExam', ex); location.hash = '#/exam/go';
        });
      });
    });
  }

  /* ===================== hub entry points ===================== */
  var TITLE = { review: 'Daily review', exam: 'Board exam', mistakes: 'Mistakes', weak: 'Weak topics' };
  window.PSX_VIEW = {
    html: function (key, a) {
      if (key === 'review') return reviewHome();
      if (key === 'exam') return a[0] === 'go' ? examGo() : a[0] === 'r' ? examResult(a[1]) : examSetup();
      if (key === 'mistakes') return a[0] === 'go' ? mistakesGo(a[1] || 'all') : mistakesHome();
      return weakHome(a[0]);
    },
    after: function (key, a, rerender) {
      document.title = TITLE[key] + ' — PsychStudy';
      if (key !== 'exam' || a[0] !== 'go') clearInterval(TICK);
      if (key !== 'review') REV = null;
      if (key === 'review') afterReview(rerender);
      else if (key === 'exam') { if (a[0] === 'go') afterExamGo(rerender); else if (a[0] === 'r') afterExamResult(a[1]); else afterExamSetup(rerender); }
      else if (key === 'mistakes') { if (a[0] === 'go') afterMistakesGo(a[1] || 'all'); }
      else afterWeak();
    }
  };
})();
