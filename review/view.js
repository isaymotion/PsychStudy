/* PsychStudy cross-book study tools (pass 5a). Loaded with review/index.js and review/review.css when one of these
   hub routes opens:
     #/review                  Daily review: due flashcards from every book, rated Again/Hard/Good/Easy
     #/exam                    Board exam setup, history;  #/exam/go  the exam;  #/exam/r/<id>  results and review
     #/mistakes                open mistakes from every book;  #/mistakes/go/<book|all>  redo them
     #/weak                    weakest chapters across the books, from everything this browser already keeps
     #/board                   Board countdown and plan (pass 5c): #/board/setup
     #/topic                   Topic mode (pass 5c): one topic across all five books (see TOPIC MODE below)
     #/quiz                    Monthly quiz builder (pass 5b): #/quiz/edit, #/quiz/s/<id>, and for a shared quiz
                               #/quiz/t|host|print|key/<link payload> (see MONTHLY QUIZ BUILDER below)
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
  /* Streak and daily goal (pass 6b): count a card rated ('c') or a question answered ('q') today; see js/app.js DAILY. */
  function daily(k) { try { if (window.PS_DAILY) window.PS_DAILY.log(k); } catch (e) {} }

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
    daily('c');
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
  function addMistake(r, src, auto) {
    var M = mkStore(r.b), k = cardKey(r), m = M[k] || { n: 0 };
    m.n++; m.t = Date.now(); if (r.b !== 'mi' && r.b !== 'shea') m.src = src;
    M[k] = m; mkSave(r.b, M);
    noteMiss(r, src, auto);
  }
  function clearMistake(r) { var M = mkStore(r.b), k = cardKey(r); if (M[k]) { delete M[k]; mkSave(r.b, M); } noteFixed(r); }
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
  document.addEventListener('keydown', function (e) { if (location.hash.indexOf('#/review') === 0 || /^#\/topic\/[^\/]+\/cards/.test(location.hash)) keyReview(e); });

  /* ===================== BOARD EXAM ===================== */
  function qCount(b, ch) { var c = CH[b][ch], f = c[3]; return BK[b].kind === 'companion' ? (f[BK[b].q] ? f[BK[b].q][1] : 0) : f.quiz || 0; }
  function bankSize(b) { return BK[b].ch.reduce(function (s, c) { return s + qCount(b, c[0]); }, 0); }
  function exPrefs() { var p = hget('xExamPrefs', null) || {}; return { books: p.books || ['kaplan', 'stahl', 'dsm'], n: p.n || 50, timed: p.timed !== false, mix: p.mix || 'size', unseen: !!p.unseen, chs: p.chs && typeof p.chs === 'object' ? p.chs : {} }; }
  /* Chapters chosen for a book in the exam setup: all of them unless the resident picked some (stored only when not all). */
  function exChs(P, b) { var all = BK[b].ch.map(function (c) { return c[0]; }), L = P.chs[b]; if (!Array.isArray(L)) return all; L = all.filter(function (c) { return L.indexOf(c) >= 0; }); return L.length ? L : all; }
  /* Short label for a chapter choice: "all 84", "Ch 1–20", "Ch 3, 5" or "12 of 84 chapters". */
  function chsLabel(b, L) {
    var all = BK[b].ch, n = all.length; if (L.length >= n) return 'All ' + n + ' chapters';
    var ix = L.map(function (c) { return chIdx(b, c); }).sort(function (x, y) { return x - y; }), run = ix[ix.length - 1] - ix[0] === ix.length - 1;
    if (run) return ix.length === 1 ? 'Ch ' + all[ix[0]][1] : 'Ch ' + all[ix[0]][1] + '–' + all[ix[ix.length - 1]][1];
    if (L.length <= 3) return 'Ch ' + ix.map(function (i) { return all[i][1]; }).join(', ');
    return L.length + ' of ' + n + ' chapters';
  }
  /* Questions already met in this browser, as "book|chapter|id": each book's saved exams, its mistakes, MI quiz answers,
     and PsychStudy exams, quizzes and drills. Anything else counts as unseen. */
  function seenSet() {
    var S = {};
    function add(b, ch, id) { S[b + '|' + ch + '|' + id] = 1; }
    ORDER.forEach(function (b) {
      var q = BK[b].q;
      if (BK[b].kind === 'companion') (bget(b, 'examHistory', []) || []).forEach(function (ex) { (ex && ex.items || []).forEach(function (x) { var p = String(x && x.k || '').split('/'); if (p.length === 3 && p[1] === q) add(b, p[0], p[2]); }); });
      Object.keys(mkStore(b)).forEach(function (k) { var r = parseKey(b, k); if (r && r.deck === q) add(b, r.ch, r.id); });
    });
    Object.keys(bget('mi', 'qstat', {}) || {}).forEach(function (k) { var p = k.split('/'); if (p.length === 2) add('mi', p[0], p[1]); });
    (hget('xExams', []) || []).forEach(function (h) { (h && h.items || []).forEach(function (x) { add(x.b, x.ch, x.id); }); });
    return S;
  }
  /* How many questions in the chosen chapters of a book are unseen. Kaplan, Stahl and DSM ids come from the index;
     Shea's are q0, q1, ...; MI ids are only known once its files load, so MI counts seen keys within the chapters. */
  function unseenCount(b, L, S) {
    var n = 0, seen = 0;
    L.forEach(function (ch) {
      var k = qCount(b, ch); n += k;
      if (BK[b].kind === 'companion') qIds(b, ch).forEach(function (id) { if (S[b + '|' + ch + '|' + id]) seen++; });
      else if (BK[b].kind === 'shea') { for (var i = 0; i < k; i++) if (S[b + '|' + ch + '|q' + i]) seen++; }
      else { var pre = b + '|' + ch + '|', m = 0; Object.keys(S).forEach(function (s) { if (s.indexOf(pre) === 0) m++; }); seen += Math.min(m, k); }
    });
    return Math.max(0, n - seen);
  }
  function chosenSize(b, L) { return L.reduce(function (s, ch) { return s + qCount(b, ch); }, 0); }
  function bookMeta(P, b, S) {
    var L = exChs(P, b), size = chosenSize(b, L), all = bankSize(b), lab = BK[b].qLabel.toLowerCase();
    return (size < all ? size.toLocaleString() + ' of ' + all.toLocaleString() : all.toLocaleString()) + '<span class="x-row__lab"> ' + esc(lab) + '</span>' + (P.unseen ? '<span class="x-row__un"> · ' + unseenCount(b, L, S).toLocaleString() + ' unseen</span>' : '');
  }
  function chPicker(P, b) {
    var L = exChs(P, b), all = BK[b].ch;
    function opt(sel) { return all.map(function (c, i) { return '<option value="' + i + '"' + (i === sel ? ' selected' : '') + '>Ch ' + esc(c[1]) + ' · ' + esc(c[2]) + '</option>'; }).join(''); }
    var ix = L.map(function (c) { return chIdx(b, c); }).sort(function (x, y) { return x - y; });
    return '<details class="x-chp" data-chp="' + b + '"' + (P.books.indexOf(b) < 0 ? ' hidden' : '') + '><summary>' + dot(b) + '<span class="x-chp__t">' + esc(BK[b].name) + '</span><span class="x-chp__v" data-chlab="' + b + '">' + esc(chsLabel(b, L)) + '</span></summary>' +
      '<div class="x-chp__in"><div class="x-chp__rng"><label>From <select data-from="' + b + '">' + opt(ix[0]) + '</select></label><label>to <select data-to="' + b + '">' + opt(ix[ix.length - 1]) + '</select></label>' +
      '<button type="button" class="btn btn--small" data-rng="' + b + '">Use this range</button></div>' +
      '<p class="dacts"><button type="button" class="btn btn--small" data-chall="' + b + '">All chapters</button><button type="button" class="btn btn--small" data-chnone="' + b + '">Clear</button></p>' +
      '<div class="x-chp__list">' + all.map(function (c) { return '<label class="x-chk"><input type="checkbox" data-ch="' + b + '" value="' + esc(c[0]) + '"' + (L.indexOf(c[0]) >= 0 ? ' checked' : '') + '><span><b>' + esc(c[1]) + '</b> ' + esc(c[2]) + '</span><small>' + qCount(b, c[0]) + '</small></label>'; }).join('') + '</div></div></details>';
  }
  function examSetup() {
    var P = exPrefs(), cur = hget('xExam', null), H = hget('xExams', []) || [], S = seenSet();
    function seg(name, opts, v) { return '<div class="seg">' + opts.map(function (o) { return '<label><input type="radio" name="' + name + '" value="' + o[0] + '"' + (String(v) === String(o[0]) ? ' checked' : '') + '><span>' + o[1] + '</span></label>'; }).join('') + '</div>'; }
    return '<div class="wrap page x-page">' + crumb() +
      '<header class="page__head"><h1>Board exam</h1><p>Single-best-answer questions drawn from every book you tick, mixed together, with a timer if you want one. Wrong answers go to each book’s own Mistakes.</p></header>' +
      (cur && !cur.done ? '<a class="resume" href="#/exam/go"><span class="resume__body"><span class="resume__k">Exam in progress</span><span class="resume__t">' + plural(cur.items.length, 'question') + ' · ' + cur.items.filter(function (x) { return x.a != null; }).length + ' answered</span><span class="resume__m">Started ' + esc(fmtDate(cur.at)) + '</span></span></a>' : '') +
      '<section class="card"><h2 class="x-h2">Set up</h2>' +
      '<fieldset class="setting"><legend>Books</legend><div class="x-rows">' + ORDER.map(function (b) {
        return '<label class="x-row"><input type="checkbox" name="xbooks" value="' + b + '"' + (P.books.indexOf(b) >= 0 ? ' checked' : '') + '>' + dot(b) + '<span class="x-row__t">' + esc(BK[b].name) + '<small> · ' + esc(BK[b].full) + '</small></span><span class="x-row__m" data-bmeta="' + b + '">' + bookMeta(P, b, S) + '</span></label>';
      }).join('') + '</div><p class="note">The Philippine board exam is mainly Kaplan. Stahl is included until your program confirms whether the board covers it; untick it if not.</p></fieldset>' +
      '<fieldset class="setting"><legend>Chapters</legend><p class="note x-chp__note">All chapters of each ticked book unless you choose. Open a book to pick a range (for example Kaplan Ch 1–20) or single chapters.</p><div class="x-chps">' + ORDER.map(function (b) { return chPicker(P, b); }).join('') + '</div></fieldset>' +
      '<fieldset class="setting"><legend>Questions</legend>' + seg('xn', [[20, '20'], [50, '50'], [100, '100'], [150, '150']], P.n) +
      '<label class="x-row x-row--opt"><input type="checkbox" id="x-unseen"' + (P.unseen ? ' checked' : '') + '><span class="x-row__t">Unseen questions first<small> · questions you have not met in any exam, quiz, drill or mistakes list come first; seen ones fill the rest</small></span></label>' +
        '<label class="x-row x-row--opt"><input type="checkbox" id="x-confon"' + (confOn() ? ' checked' : '') + '><span class="x-row__t">Ask “How sure?” on each question<small> · tap Guess, Unsure or Sure (optional). Right answers you guessed come back to recheck; it also works in quizzes, drills and Mistakes</small></span></label></fieldset>' +
      '<fieldset class="setting"><legend>Timer</legend>' + seg('xtimed', [['1', '1 minute per question'], ['0', 'Untimed']], P.timed ? '1' : '0') + '</fieldset>' +
      '<fieldset class="setting"><legend>Mix</legend>' + seg('xmix', [['size', 'By bank size (mostly Kaplan)'], ['equal', 'Equal from each book']], P.mix) + '</fieldset>' +
      '<p class="dacts"><button type="button" class="btn btn--solid" id="x-ex-go">Start exam</button></p></section>' +
      trendSection() +
      (H.length ? '<h2>Past exams</h2><div class="x-list">' + H.map(function (h) {
        return '<a class="x-hist" href="#/exam/r/' + esc(h.id) + '"><span class="x-hist__s">' + pct(h.score, h.total) + '%</span><span class="x-hist__b"><span class="x-hist__t">' + h.score + ' of ' + h.total + (h.kind === 'drill' ? (h.focus ? ' · weak-spot drill' : ' · topic drill') : h.kind === 'quiz' ? ' · ' + esc(h.quiz && h.quiz.t || 'quiz') : h.kind === 'topic' ? ' · topic: ' + esc(h.topic && h.topic.name || '') : '') + '</span><span class="x-hist__m">' + esc(fmtDate(h.at)) + ' · ' + h.books.map(function (b) { return BK[b] ? BK[b].name + (h.part && h.part[b] ? ' ' + h.part[b] : '') : b; }).join(', ') + (h.timed ? ' · timed' : '') + (h.fresh ? ' · ' + h.fresh + ' unseen' : '') + '</span></span></a>';
      }).join('') + '</div>' : '') +
      '</div>';
  }
  function afterExamSetup(rerender) {
    function save() {
      var P = exPrefs();
      P.books = [].map.call(document.querySelectorAll('input[name="xbooks"]:checked'), function (c) { return c.value; });
      var n = document.querySelector('input[name="xn"]:checked'), t = document.querySelector('input[name="xtimed"]:checked'), m = document.querySelector('input[name="xmix"]:checked'), u = document.getElementById('x-unseen');
      P.n = n ? +n.value : 50; P.timed = t ? t.value === '1' : true; P.mix = m ? m.value : 'size'; P.unseen = !!(u && u.checked);
      var cf = document.getElementById('x-confon'); if (cf) hset('xConfOn', cf.checked);
      var chs = {};
      ORDER.forEach(function (b) {
        var box = [].slice.call(document.querySelectorAll('input[data-ch="' + b + '"]')), on = box.filter(function (c) { return c.checked; }).map(function (c) { return c.value; });
        if (on.length && on.length < box.length) chs[b] = on;
      });
      P.chs = chs;
      hset('xExamPrefs', P); return P;
    }
    /* Update counts and labels in place, so open chapter lists stay open. */
    function refresh() {
      var P = save(), S = seenSet();
      ORDER.forEach(function (b) {
        var m = document.querySelector('[data-bmeta="' + b + '"]'); if (m) m.innerHTML = bookMeta(P, b, S);
        var l = document.querySelector('[data-chlab="' + b + '"]'); if (l) l.textContent = chsLabel(b, exChs(P, b));
        var d = document.querySelector('[data-chp="' + b + '"]'); if (d) d.hidden = P.books.indexOf(b) < 0;
      });
    }
    function setChs(b, fn) { document.querySelectorAll('input[data-ch="' + b + '"]').forEach(function (c, i) { c.checked = fn(i); }); refresh(); }
    document.querySelectorAll('input[name="xbooks"],input[name="xn"],input[name="xtimed"],input[name="xmix"],#x-unseen,input[data-ch]').forEach(function (c) { c.addEventListener('change', refresh); });
    document.querySelectorAll('[data-rng]').forEach(function (bt) {
      bt.addEventListener('click', function () {
        var b = bt.getAttribute('data-rng'), f = +document.querySelector('[data-from="' + b + '"]').value, t = +document.querySelector('[data-to="' + b + '"]').value;
        if (t < f) { var x = f; f = t; t = x; }
        setChs(b, function (i) { return i >= f && i <= t; });
      });
    });
    document.querySelectorAll('[data-chall]').forEach(function (bt) { bt.addEventListener('click', function () { setChs(bt.getAttribute('data-chall'), function () { return true; }); }); });
    document.querySelectorAll('[data-chnone]').forEach(function (bt) { bt.addEventListener('click', function () { setChs(bt.getAttribute('data-chnone'), function () { return false; }); }); });
    drawTrend();
    var go = document.getElementById('x-ex-go');
    if (go) go.addEventListener('click', function () {
      var P = save();
      if (!P.books.length) { go.textContent = 'Tick at least one book'; return; }
      var cur = hget('xExam', null);
      if (cur && !cur.done && !window.confirm('You have an exam in progress. Start a new one and drop it?')) return;
      go.disabled = true; go.textContent = 'Picking questions…';
      var chs = {}; P.books.forEach(function (b) { chs[b] = exChs(P, b); });
      buildExam({ books: P.books, chs: chs, n: P.n, timed: P.timed, mix: P.mix, unseen: P.unseen }).then(function (ex) {
        if (!ex.items.length) { go.disabled = false; go.textContent = 'Could not load the books (offline?)'; return; }
        var part = {}; P.books.forEach(function (b) { if (chs[b].length < BK[b].ch.length) part[b] = chsLabel(b, chs[b]); });
        if (Object.keys(part).length) ex.part = part;
        hset('xExam', ex); location.hash = '#/exam/go';
      });
    });
  }

  /* ===== Score trend (pass 6a): the last 20 board exams and monthly quizzes, as one line. ===== */
  /* Read from p:v1:xScoreLog (every finished exam, last 100, {id,at,s,n,k}) merged with xExams for exams finished
     before 1.7.0. Topic quizzes and 10-question drills are left out: they are small and about one chapter. */
  function trendPoints() {
    var seen = {}, out = [];
    function add(id, at, s, n, k) { if (!id || seen[id] || !n || (k !== 'exam' && k !== 'quiz')) return; seen[id] = 1; out.push({ id: id, at: at, s: s, n: n, k: k }); }
    (hget('xScoreLog', []) || []).forEach(function (e) { add(e.id, e.at, e.s, e.n, e.k); });
    (hget('xExams', []) || []).forEach(function (h) { add(h.id, h.at, h.score, h.total, h.kind); });
    return out.sort(function (a, b) { return a.at - b.at; }).slice(-20);
  }
  function trendSection() {
    var T = trendPoints(); if (T.length < 2) return '';
    var last = T[T.length - 1], best = T.reduce(function (m, e) { return Math.max(m, pct(e.s, e.n)); }, 0);
    var r5 = T.slice(-5), avg = Math.round(r5.reduce(function (s, e) { return s + e.s / e.n * 100; }, 0) / r5.length);
    function tile(v, l) { return '<div class="x-tstat"><span class="x-tstat__v">' + v + '</span><span class="x-tstat__l">' + l + '</span></div>'; }
    return '<section class="card x-trend"><h2 class="x-h2">Score trend</h2><p class="muted x-trend__sub">Your last ' + plural(T.length, 'board exam or monthly quiz', 'board exams and monthly quizzes') + ', oldest on the left.</p>' +
      '<div class="x-tstats">' + tile(pct(last.s, last.n) + '%', 'Last') + tile(avg + '%', 'Average of last ' + r5.length) + tile(best + '%', 'Best') + '</div>' +
      '<div class="x-trend__plot" id="x-trend" role="img" aria-label="Line chart of exam scores, ' + T.map(function (e) { return fmtDate(e.at) + ' ' + pct(e.s, e.n) + '%'; }).join(', ') + '"></div>' +
      '<details class="x-trend__tbl"><summary>Show as a table</summary><div class="table-wrap"><table class="x-table"><thead><tr><th scope="col">Date</th><th scope="col">Type</th><th scope="col">Right</th><th scope="col">Score</th></tr></thead><tbody>' +
      T.slice().reverse().map(function (e) { return '<tr><td>' + esc(fmtDate(e.at)) + '</td><td>' + (e.k === 'quiz' ? 'Monthly quiz' : 'Board exam') + '</td><td>' + e.s + ' of ' + e.n + '</td><td>' + pct(e.s, e.n) + '%</td></tr>'; }).join('') +
      '</tbody></table></div></details></section>';
  }
  var TREND_RS = null;
  function drawTrend() {
    var box = document.getElementById('x-trend'); if (!box) return;
    var T = trendPoints(), NS = 'http://www.w3.org/2000/svg';
    function paint() {
      var W = Math.max(260, box.clientWidth), H = 200, L = 46, R = 16, Tp = 14, B = 28, pw = W - L - R, ph = H - Tp - B;
      function x(i) { return L + (T.length === 1 ? pw / 2 : i * pw / (T.length - 1)); }
      function y(v) { return Tp + ph - v / 100 * ph; }
      var s = '<svg xmlns="' + NS + '" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true" focusable="false">';
      [0, 25, 50, 75, 100].forEach(function (v) { s += '<line class="x-tr__grid" x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v) + '" y2="' + y(v) + '"/><text class="x-tr__ax" x="' + (L - 8) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + v + '%</text>'; });
      var idx = T.length <= 2 ? [0, T.length - 1] : [0, Math.floor((T.length - 1) / 2), T.length - 1];
      idx.forEach(function (i, k) { s += '<text class="x-tr__ax" x="' + x(i) + '" y="' + (H - 8) + '" text-anchor="' + (k === 0 ? 'start' : k === idx.length - 1 ? 'end' : 'middle') + '">' + esc(new Date(T[i].at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })) + '</text>'; });
      s += '<path class="x-tr__line" d="' + T.map(function (e, i) { return (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(pct(e.s, e.n)).toFixed(1); }).join('') + '"/>';
      T.forEach(function (e, i) { s += '<circle class="x-tr__pt" data-i="' + i + '" cx="' + x(i).toFixed(1) + '" cy="' + y(pct(e.s, e.n)).toFixed(1) + '" r="4"/>'; });
      var le = T[T.length - 1], ly = y(pct(le.s, le.n));
      s += '<text class="x-tr__lab" x="' + (x(T.length - 1) - 8) + '" y="' + (ly < Tp + 18 ? ly + 18 : ly - 10) + '" text-anchor="end">' + pct(le.s, le.n) + '%</text>';
      var hw = T.length === 1 ? pw : pw / (T.length - 1);
      T.forEach(function (e, i) { s += '<rect class="x-tr__hit" data-i="' + i + '" x="' + (x(i) - hw / 2).toFixed(1) + '" y="0" width="' + hw.toFixed(1) + '" height="' + H + '"/>'; });
      s += '<line class="x-tr__cross" id="x-tr-cross" x1="0" x2="0" y1="' + Tp + '" y2="' + (Tp + ph) + '" visibility="hidden"/></svg><div class="x-tr__tip" id="x-tr-tip" hidden></div>';
      box.innerHTML = s;
      var tip = box.querySelector('#x-tr-tip'), cross = box.querySelector('#x-tr-cross');
      function show(i) {
        var e = T[i]; if (!e) return;
        box.querySelectorAll('.x-tr__pt').forEach(function (c) { c.classList.toggle('is-on', +c.getAttribute('data-i') === i); });
        cross.setAttribute('x1', x(i)); cross.setAttribute('x2', x(i)); cross.setAttribute('visibility', 'visible');
        tip.innerHTML = '<b>' + pct(e.s, e.n) + '%</b> · ' + e.s + ' of ' + e.n + '<br>' + esc(fmtDate(e.at)) + ' · ' + (e.k === 'quiz' ? 'Monthly quiz' : 'Board exam');
        tip.hidden = false;
        var tw = tip.offsetWidth, left = Math.min(Math.max(0, x(i) - tw / 2), W - tw);
        tip.style.left = left + 'px'; tip.style.top = Math.max(0, y(pct(e.s, e.n)) - tip.offsetHeight - 12) + 'px';
      }
      function hide() { tip.hidden = true; cross.setAttribute('visibility', 'hidden'); box.querySelectorAll('.x-tr__pt.is-on').forEach(function (c) { c.classList.remove('is-on'); }); }
      box.querySelectorAll('.x-tr__hit').forEach(function (r) {
        r.addEventListener('pointerenter', function () { show(+r.getAttribute('data-i')); });
        r.addEventListener('pointerdown', function () { show(+r.getAttribute('data-i')); });
      });
      box.querySelector('svg').addEventListener('pointerleave', function (ev) { if (ev.pointerType === 'mouse') hide(); });
      box.tabIndex = 0; box.onkeydown = function (ev) {
        var on = box.querySelector('.x-tr__pt.is-on'), i = on ? +on.getAttribute('data-i') : -1;
        if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') { ev.preventDefault(); show(Math.max(0, Math.min(T.length - 1, i < 0 ? T.length - 1 : i + (ev.key === 'ArrowRight' ? 1 : -1)))); }
        else if (ev.key === 'Escape') hide();
      };
      box.onblur = hide;
    }
    paint();
    if (TREND_RS) window.removeEventListener('resize', TREND_RS);
    var lastW = box.clientWidth;
    TREND_RS = function () { var b2 = document.getElementById('x-trend'); if (!b2) { window.removeEventListener('resize', TREND_RS); TREND_RS = null; return; } if (b2.clientWidth !== lastW) { lastW = b2.clientWidth; paint(); } };
    window.addEventListener('resize', TREND_RS);
  }
  /* Draw n questions: split across books, then uniformly within each book (so a chapter's share follows its size).
     o.unseen: within each book, questions not met before (seenSet) come first; seen ones fill the rest. MI ids are only
     known once its chapter files load, so those load first when unseen is on. */
  function buildExam(o) {
    function size(b) { return o.chs ? (o.chs[b] || []).reduce(function (s, ch) { return s + qCount(b, ch); }, 0) : bankSize(b); }
    var books = (o.chs ? ORDER.filter(function (b) { return o.chs[b]; }) : o.books).filter(function (b) { return size(b) > 0; }), per = {};
    if (o.scope) { per[o.scope.b] = o.n; books = [o.scope.b]; }
    else if (o.mix === 'equal') books.forEach(function (b, i) { per[b] = Math.floor(o.n / books.length) + (i < o.n % books.length ? 1 : 0); });
    else { var tot = books.reduce(function (s, b) { return s + size(b); }, 0), left = o.n; books.forEach(function (b, i) { per[b] = i === books.length - 1 ? left : Math.round(o.n * size(b) / tot); left -= per[b]; }); }
    function chsOf(b) { return BK[b].ch.filter(function (c) { return o.scope ? c[0] === o.scope.ch : !o.chs || o.chs[b].indexOf(c[0]) >= 0; }); }
    var pre = o.unseen && books.indexOf('mi') >= 0 ? ensure(chsOf('mi').map(function (c) { return { b: 'mi', ch: c[0], deck: 'quiz' }; })) : Promise.resolve();
    var picks = [], fresh = 0;
    return pre.then(function () {
      var S = o.unseen ? seenSet() : null;
      function idAt(b, ch, i) {
        if (BK[b].kind === 'companion') return qIds(b, ch)[i];
        if (BK[b].kind === 'shea') return 'q' + i;
        var m = null; REG.mi.list.forEach(function (x) { if (String(x.id) === ch) m = x; }); return m && m.quiz[i] ? m.quiz[i].id : null;
      }
      books.forEach(function (b) {
        var slots = [];
        chsOf(b).forEach(function (c) { for (var i = 0; i < qCount(b, c[0]); i++) slots.push([c[0], i]); });
        slots = shuffle(slots);
        if (S) {
          var un = [], seen = [];
          slots.forEach(function (sl) { var id = idAt(b, sl[0], sl[1]); (id != null && S[b + '|' + sl[0] + '|' + id] ? seen : un).push(sl); });
          fresh += Math.min(un.length, per[b] || 0);
          slots = un.concat(seen);
        }
        slots.slice(0, Math.min(per[b] || 0, slots.length)).forEach(function (s) { picks.push({ b: b, ch: s[0], deck: BK[b].q, idx: s[1] }); });
      });
      return ensure(picks);
    }).then(function () {
      var items = [];
      shuffle(picks).forEach(function (p) {
        var c = BK[p.b].kind === 'companion' ? ((REG[p.b].chapters[p.ch] || {})[p.deck] || [])[p.idx]
          : BK[p.b].kind === 'mi' ? (function () { var m = null; REG.mi.list.forEach(function (x) { if (String(x.id) === p.ch) m = x; }); return m && m.quiz[p.idx]; })()
          : (sheaCh(p.ch) || { quiz: [] }).quiz[p.idx];
        if (!c) return;
        var id = BK[p.b].kind === 'shea' ? 'q' + p.idx : c.id, n = (c.choices || c.opts || []).length;
        items.push({ b: p.b, ch: p.ch, d: p.deck, id: id, o: shuffle(Array.apply(null, Array(n)).map(function (_, i) { return i; })), a: null, f: false });
      });
      return { id: 'x' + Date.now().toString(36), at: Date.now(), books: books, timed: !!o.timed, limit: o.timed ? items.length * 60 : 0, used: 0, kind: o.kind || (o.scope ? 'drill' : 'exam'), scope: o.scope || null, topic: o.topic || null, fresh: o.unseen ? fresh : 0, pos: 0, items: items };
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
    var top = (ex.quiz ? '<p class="eyebrow x-qtitle">' + esc(ex.quiz.t) + '</p>' : ex.topic ? '<p class="eyebrow x-qtitle">Topic quiz · ' + esc(ex.topic.name) + '</p>' : '') + '<div class="x-exbar"><span>Question ' + (ex.pos + 1) + ' of ' + ex.items.length + ' · ' + answered + ' answered</span>' + (ex.timed ? '<span class="x-clock" id="x-clock">' + clock(ex.limit - ex.used) + '</span>' : '') + '</div>';
    if (!r) { box.innerHTML = top + '<div class="card dq"><p>This question could not be loaded' + (bad && bad.length ? ' (you may be offline; download ' + esc(BK[x.b].name) + ' on the Books page)' : '') + '. It will be left unanswered.</p>' + navBtns(ex) + '</div>'; wireExam(box, ex); return; }
    var s = stepOf(r);
    box.innerHTML = top + '<div class="card dq">' + metaLine(r) + '<p class="dq__stem">' + fmt(r.b, s.q) + '</p>' + (confOn() ? confRow(x.c) : '') +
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
    box.querySelectorAll('[data-xa]').forEach(function (b) { b.addEventListener('click', function () { upd(function (e) { var it = e.items[e.pos], v = +b.getAttribute('data-xa'); if (it.a == null) { daily('q'); it.p0 = v; } it.a = v; }); }); });
    box.querySelectorAll('[data-conf]').forEach(function (b) { b.addEventListener('click', function () { upd(function (e) { var it = e.items[e.pos], v = +b.getAttribute('data-conf'); if (it.c === v) delete it.c; else it.c = v; }); }); });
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
        var src = ex.kind === 'drill' || ex.kind === 'quiz' || ex.kind === 'topic' ? ex.kind : 'exam';
        if (r && x.a != null) {
          var ans = stepOf(r).answer;
          ok = x.a === ans;
          if (ok) score++; else addMistake(r, src, x.p0 === ans ? 'changed' : null);
          logMiQuiz(r, ok); logConf(r, ok, x.c);
        } else if (r && expired) noteMiss(r, src, 'time');
        var o = { b: x.b, ch: x.ch, d: x.d, id: x.id, o: x.o, a: x.a, f: x.f, ok: ok };
        if (x.c === 0 || x.c === 1 || x.c === 2) o.c = x.c;
        return o;
      });
      var rec = { id: ex.id, at: ex.at, books: ex.books, kind: ex.kind, scope: ex.scope, quiz: ex.quiz || null, topic: ex.topic || null, focus: ex.focus || null, part: ex.part || null, fresh: ex.fresh || 0, timed: ex.timed, limit: ex.limit, used: ex.used, expired: !!expired, score: score, total: items.length, items: items };
      var H = hget('xExams', []) || []; H.unshift(rec); hset('xExams', H.slice(0, 20));
      var LG = hget('xScoreLog', []) || []; LG.push({ id: rec.id, at: rec.at, s: score, n: items.length, k: rec.kind }); hset('xScoreLog', LG.slice(-100));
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
    var qz = h.kind === 'quiz' && h.quiz, tp = h.kind === 'topic' && h.topic;
    return '<div class="wrap page x-page"><p class="crumb"><a href="' + (qz ? '#/quiz/t/' + esc(qz.path) : tp ? '#/topic/' + esc(tp.id) : '#/exam') + '"><svg class="crumb__ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>' + (qz ? 'Back to the quiz' : tp ? esc(tp.name) : 'Board exam') + '</a></p>' +
      '<header class="page__head">' + (qz ? '<p class="eyebrow">' + esc(qz.t) + '</p>' : tp ? '<p class="eyebrow">Topic quiz · ' + esc(tp.name) + '</p>' : '') + '<h1>' + h.score + ' of ' + h.total + ' · ' + pct(h.score, h.total) + '%</h1><p>' + esc(fmtDate(h.at)) + (h.kind === 'drill' && h.scope ? ' · topic drill, ' + esc(BK[h.scope.b].name + ' ' + chLabel(h.scope.b, h.scope.ch)) : '') + (h.kind === 'drill' && h.focus ? ' · weak-spot drill: ' + esc(focusLabel(h.focus)) : '') + (h.timed ? ' · used ' + clock(h.used) + ' of ' + clock(h.limit) + (h.expired ? ' (time ran out)' : '') : '') + '. Wrong answers are now in each book’s Mistakes.</p></header>' +
      '<section class="card"><h2 class="x-h2">By book</h2><div class="table-wrap"><table class="x-table"><thead><tr><th scope="col">Book</th><th scope="col">Correct</th><th scope="col">Score</th></tr></thead><tbody>' +
        Object.keys(byB).map(function (b) { return '<tr><th scope="row">' + tagB(b) + '</th><td>' + byB[b].ok + ' of ' + byB[b].n + '</td><td>' + bar(byB[b].ok, byB[b].n) + '</td></tr>'; }).join('') + '</tbody></table></div>' + confSummary(h.items) +
        (weakCh.length ? '<h2 class="x-h2">Chapters to revisit</h2><ul class="x-chl">' + weakCh.map(function (c) { return '<li>' + tagB(c.b) + ' <a href="' + esc(bookUrl(c.b, BK[c.b].hy, c.ch)) + '">' + esc(chLabel(c.b, c.ch)) + '</a> <span class="muted">' + (c.n - c.ok) + ' of ' + c.n + ' wrong</span></li>'; }).join('') + '</ul>' : '') +
        (qz ? '<p class="dacts"><a class="btn btn--solid" href="#/quiz/key/' + esc(qz.path) + '">Answer key</a><a class="btn" href="#/mistakes">Redo mistakes</a><a class="btn" href="#/quiz">Monthly quiz builder</a></p>' : '<p class="dacts"><a class="btn btn--solid" href="#/exam">New exam</a><a class="btn" href="#/mistakes">Redo mistakes</a><a class="btn" href="#/weak">Weak topics</a></p>') + '</section>' +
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
        return '<div class="card dq x-ri" data-ok="' + (x.ok ? 1 : 0) + '" data-flag="' + (x.f ? 1 : 0) + '"><p class="dq__n"><b>' + (i + 1) + '.</b> ' + (x.ok ? '<span class="x-ok">Right</span>' : x.a == null ? '<span class="x-no">Skipped</span>' : '<span class="x-no">Wrong</span>') + (x.f ? '<span class="x-k">Flagged</span>' : '') + (x.c != null ? '<span class="x-k x-cf x-cf--' + x.c + '">' + confWord(x.c) + (x.ok && x.c === 0 ? ': lucky guess' : !x.ok && x.c === 2 ? ': sure but wrong' : '') + '</span>' : '') + tagB(r.b) + '<span>' + esc(chLabel(r.b, r.ch)) + '</span></p>' +
          '<p class="dq__stem">' + fmt(r.b, s.q) + '</p>' + choiceList(r.b, s, x.a, true) + whyBlock(r.b, s, x.a) + (x.ok ? '' : reasonBox(rKey(r))) + '<p class="x-foot">' + openLink(r) + '</p></div>';
      }).join('');
      wireNotes(box);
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
      }).join('') + luckyCard() + '</div>' +
      '<p class="dacts"><a class="btn" href="#/notebook">Mistake notebook</a></p>' +
      (all.length ? '' : '<div class="empty"><h2>No mistakes yet</h2><p>Questions you miss collect here.</p><p class="dacts"><a class="btn btn--solid" href="#/exam">Take a board exam</a></p></div>') +
      '</div>';
  }
  function mistakesGo(which) {
    return '<div class="wrap page x-page"><p class="crumb"><a href="#/mistakes"><svg class="crumb__ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>Mistakes</a></p>' +
      '<header class="page__head"><h1>' + (which === 'lucky' ? 'Recheck lucky guesses' : 'Redo mistakes' + (BK[which] ? ': ' + esc(BK[which].name) : '')) + '</h1>' + (which === 'lucky' ? '<p>Questions you got right by guessing. Answer right and tap Unsure or Sure (or nothing) to clear one; a guess keeps it here, and a wrong answer moves it to Mistakes.</p>' : '') + '</header><div id="x-mk" aria-live="polite"><div class="card dq"><p>Loading…</p></div></div></div>';
  }
  function afterMistakesGo(which) {
    var list = which === 'lucky' ? luckyRefs() : openMistakes().filter(function (r) { return which === 'all' || r.b === which; });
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
      var lucky = MK.which === 'lucky', verdict = st.wrong ? (lucky ? 'Wrong this time: it is now in your Mistakes.' : 'This one stays in your mistakes.') : st.conf === 0 ? (lucky ? 'Right, but a guess again: it stays here to recheck.' : 'Right, but a guess: it stays in your mistakes.') : lucky ? 'Cleared: no longer a lucky guess.' : 'Cleared from your mistakes.';
      body = (v.stem ? '<p class="x-stem">' + fmt(r.b, v.stem) + '</p>' : '') + (v.steps.length > 1 ? '<p class="x-k">Step ' + (st.step + 1) + ' of ' + v.steps.length + '</p>' : '') +
        '<p class="dq__stem">' + fmt(r.b, s.q) + '</p>' + (last && !answered && confOn() ? confRow(st.conf) : '') + choiceList(r.b, s, picked, answered) + (answered ? whyBlock(r.b, s, picked) : '') +
        (answered ? (last ? '<p class="x-verdict ' + (st.wrong || st.conf === 0 ? 'is-wrong' : 'is-right') + '">' + verdict + '</p>' + (st.wrong ? reasonBox(rKey(r)) : '') + '<p class="dacts"><button type="button" class="btn btn--solid" id="x-mk-next">Next</button></p>' : '<p class="dacts"><button type="button" class="btn btn--solid" id="x-step">Next step</button></p>') : '');
    } else {
      body = '<p class="dq__stem">' + v.front + '</p>' + (st.shown ? '<div class="dcard__a">' + v.back + '</div><p class="dacts"><button type="button" class="btn btn--solid" data-mkg="1">I knew it: clear</button><button type="button" class="btn" data-mkg="0">Keep it</button></p>' : '<p class="dacts"><button type="button" class="btn btn--solid" id="x-show">Show answer</button></p>');
    }
    box.innerHTML = '<div class="card dq"><p class="x-prog">' + MK.queue.length + ' left · ' + MK.cleared + ' cleared</p>' + metaLine(r, '<span class="x-k">missed ' + plural(r.n, 'time') + '</span>') + body + '<p class="x-foot">' + openLink(r) + '</p></div>';
    box.querySelectorAll('[data-pick]').forEach(function (bt) {
      bt.addEventListener('click', function () {
        var i = +bt.getAttribute('data-pick'); st.picks[st.step] = i;
        var ok = i === v.steps[st.step].answer; if (!ok) st.wrong = true;
        if (st.step === v.steps.length - 1) {
          daily('q'); logMiQuiz(r, !st.wrong); if (v.steps.length === 1) logConf(r, !st.wrong, st.conf);
          if (MK.which === 'lucky') { var LK = hget('xLucky', {}) || {}; if (st.wrong) { addMistake(r, 'mistakes'); delete LK[rKey(r)]; MK.kept++; } else if (st.conf === 0) MK.kept++; else { delete LK[rKey(r)]; MK.cleared++; } hset('xLucky', LK); }
          else if (st.wrong) { addMistake(r, 'mistakes'); MK.kept++; } else if (st.conf === 0) MK.kept++; else { clearMistake(r); MK.cleared++; }
        }
        drawMk(); var f = box.querySelector('#x-mk-next') || box.querySelector('#x-step'); if (f) f.focus();
      });
    });
    box.querySelectorAll('[data-conf]').forEach(function (bt) { bt.addEventListener('click', function () { var c = +bt.getAttribute('data-conf'); st.conf = st.conf === c ? null : c; drawMk(); }); });
    wireNotes(box);
    var nx = box.querySelector('#x-mk-next'); if (nx) nx.addEventListener('click', function () { MK.queue.shift(); drawMk(); });
    var ns = box.querySelector('#x-step'); if (ns) ns.addEventListener('click', function () { st.step++; drawMk(); });
    var sh = box.querySelector('#x-show'); if (sh) sh.addEventListener('click', function () { st.shown = true; drawMk(); });
    box.querySelectorAll('[data-mkg]').forEach(function (bt) { bt.addEventListener('click', function () { daily('c'); if (bt.getAttribute('data-mkg') === '1') { clearMistake(r); MK.cleared++; } else MK.kept++; MK.queue.shift(); drawMk(); }); });
  }

  /* ===================== WEAK TOPICS ===================== */
  /* Per chapter of each book, pooled from what the browser already keeps: each book's saved exams (Kaplan pre-tests
     left out), flashcard lapses (each Again is a miss), MI quiz stats, hub exams and drills, and open mistakes. */
  var WEAK_MIN = 5;
  /* Tries and misses per question or card (pass 6b), the one source for both the chapter list and the tag list:
     key b|ch|deck|id -> {ex, exMiss (questions), fc, fcMiss (flashcard reviews; each Again a miss), open (mistakes)}. */
  function itemStats() {
    var I = {};
    function it(b, ch, deck, id) {
      if (!CH[b] || !CH[b][ch]) return null;
      var k = b + '|' + ch + '|' + deck + '|' + id;
      return I[k] || (I[k] = { b: b, ch: ch, deck: deck, id: id, ex: 0, exMiss: 0, fc: 0, fcMiss: 0, open: 0 });
    }
    function ansOf(b, key) { var p = key.split('/'), A = BK[b].ans && BK[b].ans[p[0]]; if (!A || p[1] !== BK[b].q) return null; var m = new RegExp('(^|,)' + p[2].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '=(\\d+)').exec(A); return m ? +m[2] : null; }
    ORDER.forEach(function (b) {
      if (BK[b].kind === 'companion') (bget(b, 'examHistory', []) || []).forEach(function (ex) {
        if (!ex || ex.kind === 'pre') return;
        (ex.items || []).forEach(function (x) {
          if (typeof x.a !== 'number' || !x.k) return;
          var an = ansOf(b, x.k); if (an == null) return;
          var p = x.k.split('/'), o = it(b, p[0], p[1], p[2]); if (!o) return;
          o.ex++; if (x.a !== an) o.exMiss++;
        });
      });
      var S = b === 'shea' ? {} : srsOf(b);
      Object.keys(S).forEach(function (k) {
        var r = parseKey(b, k), s = S[k]; if (!r || !s) return;
        var n = typeof s.n === 'number' ? s.n : (s.r || 0) + (s.l || 0); if (!n) return;
        var o = it(b, r.ch, r.deck, r.id); if (!o) return;
        o.fc += n; o.fcMiss += Math.min(s.l || 0, n);
      });
    });
    var Q = bget('mi', 'qstat', {}) || {};
    Object.keys(Q).forEach(function (k) { var p = k.split('/'), o = it('mi', p[0], 'quiz', p[1]); if (!o) return; o.ex += Q[k][0] + Q[k][1]; o.exMiss += Q[k][1]; });
    (hget('xExams', []) || []).forEach(function (h) { (h.items || []).forEach(function (x) { if (x.a == null || x.b === 'mi') return; var o = it(x.b, x.ch, x.d, x.id); if (!o) return; o.ex++; if (!x.ok) o.exMiss++; }); });
    openMistakes().forEach(function (r) { var o = it(r.b, r.ch, r.deck, r.id); if (o) o.open++; });
    return I;
  }
  function weakData() {
    var T = {}, I = itemStats();
    function t(b, ch) { var k = b + '|' + ch; return T[k] || (T[k] = { b: b, ch: ch, n: 0, miss: 0, ex: 0, exMiss: 0, fc: 0, fcMiss: 0, open: 0 }); }
    Object.keys(I).forEach(function (k) { var x = I[k], o = t(x.b, x.ch); o.ex += x.ex; o.exMiss += x.exMiss; o.fc += x.fc; o.fcMiss += x.fcMiss; o.open += x.open; });
    var all = Object.keys(T).map(function (k) { var o = T[k]; o.n = o.ex + o.fc; o.miss = o.exMiss + o.fcMiss; return o; });
    var ranked = all.filter(function (o) { return o.n >= WEAK_MIN; }).sort(function (a, b) { return b.miss / b.n - a.miss / a.n || b.n - a.n; });
    var thin = all.filter(function (o) { return o.n < WEAK_MIN && (o.n || o.open); }).sort(function (a, b) { return b.open - a.open || b.miss - a.miss; });
    var byB = {}; all.forEach(function (o) { var v = byB[o.b] || (byB[o.b] = { n: 0, miss: 0 }); v.n += o.n; v.miss += o.miss; });
    return { ranked: ranked, thin: thin, byB: byB };
  }
  /* ===== Weak topics by tag (pass 6b) =====
     The deck files of the TAG_CH weakest chapters are loaded (and only those) to read each item's tag: Kaplan, Stahl
     and DSM-5-TR cards and questions carry `tag` (DSM mnemonics `short`), MI cards `tag`; MI quiz questions and Shea
     carry none and count as "General", as in Kaplan's own Weak topics. A tag is a chapter plus that tag, pooled
     over every deck of the chapter; it needs TAG_MIN tries to rank. Drills draw single-best-answer questions with
     that tag from the chapter's question deck (buildFocus). */
  var TAG_MIN = 3, TAG_CH = 5, TAG_SHOW = 10, FOCUS_N = 20, WTAG = null;
  function chDecks(b, ch) {
    if (BK[b].kind !== 'companion') return [BK[b].q].concat(Object.keys(BK[b].decks)).filter(function (d, i, a) { return a.indexOf(d) === i; });
    var f = CH[b][ch][3]; return Object.keys(f).filter(function (d) { return f[d] && f[d][0]; });
  }
  function deckArr(b, ch, deck) {
    var K = BK[b].kind;
    if (K === 'companion') return ((REG[b].chapters[ch] || {})[deck] || []).map(function (c) { return { id: c.id, c: c }; });
    if (K === 'mi') { var m = null; REG.mi.list.forEach(function (x) { if (String(x.id) === String(ch)) m = x; }); return m ? (m[deck] || []).map(function (c) { return { id: c.id, c: c }; }) : []; }
    var sc = sheaCh(ch); if (!sc) return [];
    return deck === 'glossary' ? (sc.glossary || []).map(function (g) { return { id: g.term, c: g }; }) : (sc.quiz || []).map(function (q, i) { return { id: 'q' + i, c: q }; });
  }
  function tagName(c) { return c && (c.tag || c.short) || 'General'; }
  /* Single-best-answer questions of a chapter: [{id, tag, n (choices)}]. Needs the question deck loaded. */
  function qPool(b, ch) { return deckArr(b, ch, BK[b].q).map(function (x) { return { id: x.id, tag: tagName(x.c), n: (x.c.choices || x.c.opts || []).length }; }).filter(function (x) { return x.n; }); }
  function tagRank(chs) {
    var refs = [];
    chs.forEach(function (o) { chDecks(o.b, o.ch).forEach(function (d) { refs.push({ b: o.b, ch: o.ch, deck: d }); }); });
    return ensure(refs).then(function (bad) {
      var I = itemStats(), T = {}, want = {}, tagOf = {}, qn = {};
      chs.forEach(function (o) { if (bad.indexOf(o.b) >= 0) return; want[o.b + '|' + o.ch] = 1;
        chDecks(o.b, o.ch).forEach(function (d) { deckArr(o.b, o.ch, d).forEach(function (x) { tagOf[o.b + '|' + o.ch + '|' + d + '|' + x.id] = tagName(x.c); }); });
        qPool(o.b, o.ch).forEach(function (q) { var k = o.b + '|' + o.ch + '|' + q.tag; qn[k] = (qn[k] || 0) + 1; });
      });
      Object.keys(I).forEach(function (k) {
        var x = I[k]; if (!want[x.b + '|' + x.ch] || tagOf[k] == null) return;
        var tg = tagOf[k], tk = x.b + '|' + x.ch + '|' + tg, o = T[tk] || (T[tk] = { b: x.b, ch: x.ch, tag: tg, ex: 0, exMiss: 0, fc: 0, fcMiss: 0, open: 0 });
        o.ex += x.ex; o.exMiss += x.exMiss; o.fc += x.fc; o.fcMiss += x.fcMiss; o.open += x.open;
      });
      var all = Object.keys(T).map(function (k) { var o = T[k]; o.n = o.ex + o.fc; o.miss = o.exMiss + o.fcMiss; o.q = qn[k] || 0; return o; });
      return { ranked: all.filter(function (o) { return o.n >= TAG_MIN && o.miss; }).sort(function (a, b) { return b.miss / b.n - a.miss / a.n || b.n - a.n; }), bad: bad, chs: chs.length };
    });
  }
  /* The three weakest things to drill: tags with questions first, then whole chapters (tag null) to make up three. */
  function weakest3(W, TR) {
    var out = [], have = {};
    (TR ? TR.ranked : []).forEach(function (o) { if (out.length < 3 && o.q) { out.push({ b: o.b, ch: o.ch, tag: o.tag }); have[o.b + '|' + o.ch] = 1; } });
    W.ranked.forEach(function (o) { if (out.length < 3 && !have[o.b + '|' + o.ch] && qCount(o.b, o.ch)) { out.push({ b: o.b, ch: o.ch, tag: null }); have[o.b + '|' + o.ch] = 1; } });
    return out;
  }
  function focusLabel(F) { return F.map(function (g) { return BK[g.b].name + ' Ch ' + CH[g.b][g.ch][1] + (g.tag ? ' · ' + g.tag.replace(/\*+/g, '') : ''); }).join('; '); }
  /* A drill over groups {b, ch, tag|null}: n questions shared between the groups, each from questions with its tag
     (any question of the chapter for tag null); short groups are filled from their chapters. Untimed. */
  function buildFocus(groups, n) {
    return ensure(groups.map(function (g) { return { b: g.b, ch: g.ch, deck: BK[g.b].q }; })).then(function () {
      var used = {}, picks = [];
      function add(g, q) { var k = g.b + '|' + g.ch + '|' + q.id; if (used[k]) return false; used[k] = 1; picks.push({ b: g.b, ch: g.ch, q: q }); return true; }
      /* 1: each group's tagged questions up to its share; 2: top each group up to its share from its chapter;
         3: anything still short from any group's chapter. */
      var share = groups.map(function (g, i) { return Math.floor(n / groups.length) + (i < n % groups.length ? 1 : 0); }), got = groups.map(function () { return 0; });
      groups.forEach(function (g, i) { shuffle(qPool(g.b, g.ch).filter(function (q) { return !g.tag || q.tag === g.tag; })).forEach(function (q) { if (got[i] < share[i] && add(g, q)) got[i]++; }); });
      groups.forEach(function (g, i) { shuffle(qPool(g.b, g.ch)).forEach(function (q) { if (got[i] < share[i] && add(g, q)) got[i]++; }); });
      groups.forEach(function (g) { shuffle(qPool(g.b, g.ch)).forEach(function (q) { if (picks.length < n) add(g, q); }); });
      var items = shuffle(picks).map(function (p) { return { b: p.b, ch: p.ch, d: BK[p.b].q, id: p.q.id, o: shuffle(Array.apply(null, Array(p.q.n)).map(function (_, i) { return i; })), a: null, f: false }; });
      var books = ORDER.filter(function (b) { return groups.some(function (g) { return g.b === b; }); });
      return { id: 'x' + Date.now().toString(36), at: Date.now(), books: books, timed: false, limit: 0, used: 0, kind: 'drill', scope: null, focus: groups, topic: null, fresh: 0, pos: 0, items: items };
    });
  }
  function startDrill(btn, make) {
    var cur = hget('xExam', null);
    if (cur && !cur.done && !window.confirm('You have an exam in progress. Start this drill and drop it?')) return;
    var lab = btn.textContent; btn.disabled = true; btn.textContent = 'Loading…';
    make().then(function (ex) {
      if (!ex || !ex.items.length) { btn.disabled = false; btn.textContent = 'Could not load (offline?)'; setTimeout(function () { btn.textContent = lab; }, 2500); return; }
      hset('xExam', ex); location.hash = '#/exam/go';
    });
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
      '<header class="page__head"><h1>Weak topics</h1><p>Your weakest chapters across the books, and the topics inside them, worked out from what this browser already keeps: answers in each book’s exams and in PsychStudy exams, flashcard ratings (each Again is a miss), MI quiz answers, and open mistakes. A chapter needs ' + WEAK_MIN + ' tries to be ranked, a topic ' + TAG_MIN + '.</p></header>' +
      (W.ranked.length ? '<section class="card x-w3"><h2 class="x-h2">Drill my 3 weakest</h2><p class="x-w3__what" id="x-w3-what">Finding your three weakest topics…</p>' +
        '<p class="dacts"><button type="button" class="btn btn--solid" id="x-w3-go">Drill my 3 weakest</button></p><p class="note">Up to ' + FOCUS_N + ' questions, untimed, shared between the three. Wrong answers go to each book’s Mistakes.</p></section>' : '') +
      confWeakCard() +
      (bks.length ? '<section class="card"><h2 class="x-h2">By book</h2><div class="table-wrap"><table class="x-table"><thead><tr><th scope="col">Book</th><th scope="col">Right</th><th scope="col">Score</th></tr></thead><tbody>' + bks.map(function (b) { var v = W.byB[b]; return '<tr><th scope="row">' + tagB(b) + '</th><td>' + (v.n - v.miss) + ' of ' + v.n + '</td><td>' + bar(v.n - v.miss, v.n) + '</td></tr>'; }).join('') + '</tbody></table></div></section>' : '') +
      (W.ranked.length ? '<h2>Weakest topics in your ' + plural(Math.min(TAG_CH, W.ranked.length), 'weakest chapter') + '</h2><div id="x-wtags" aria-live="polite"><p class="muted">Loading the chapters’ cards and questions…</p></div>' : '') +
      (list.length ? '<h2>Weakest chapters</h2><ol class="x-wkl">' + list.map(item).join('') + '</ol>' + (!showAll && W.ranked.length > list.length ? '<p><a class="btn" href="#/weak/all">Show all ' + W.ranked.length + '</a></p>' : '')
        : '<div class="empty"><h2>Not enough answers yet</h2><p>Take a board exam or do a few days of review, and your weakest chapters will show here.</p><p class="dacts"><a class="btn btn--solid" href="#/exam">Take a board exam</a><a class="btn" href="#/review">Daily review</a></p></div>') +
      (W.thin.length ? '<h2>Too few answers to rank yet</h2><ul class="x-chl">' + W.thin.slice(0, 20).map(function (o) { return '<li>' + tagB(o.b) + ' ' + esc(chLabel(o.b, o.ch)) + ' <span class="muted">' + (o.n ? 'missed ' + o.miss + ' of ' + o.n : '') + (o.open ? (o.n ? ', ' : '') + plural(o.open, 'open mistake') : '') + '</span></li>'; }).join('') + '</ul>' : '') +
      '</div>';
  }
  function tagItem(o) {
    var src = [];
    if (o.ex) src.push('Questions: ' + (o.ex - o.exMiss) + ' of ' + o.ex + ' right');
    if (o.fc) src.push('Flashcards: Again ' + o.fcMiss + ' of ' + plural(o.fc, 'review'));
    if (o.open) src.push(plural(o.open, 'open mistake'));
    return '<li class="card x-wk x-wt"><div class="x-wk__top"><h3>' + tagB(o.b) + ' <span class="x-wt__ch">Ch ' + esc(CH[o.b][o.ch][1]) + '</span> ' + md(o.tag) + '</h3><span class="x-wk__m">Missed ' + o.miss + ' of ' + plural(o.n, 'try', 'tries') + '</span></div>' + bar(o.n - o.miss, o.n) +
      '<p class="muted x-wk__s">' + esc(chLabel(o.b, o.ch)) + ' · ' + src.join(' · ') + '</p><p class="dacts">' +
      (o.q ? '<button type="button" class="btn btn--small btn--solid" data-tdrill="' + esc(o.b + '|' + o.ch + '|' + o.tag) + '">Drill ' + plural(Math.min(10, o.q), 'question') + '</button>' : '<span class="muted x-wt__nq">No questions carry this tag; it comes from flashcards.</span>') +
      '<a class="btn btn--small" href="' + esc(bookUrl(o.b, BK[o.b].hy, o.ch)) + '">High yield</a></p></li>';
  }
  function afterWeak(a) {
    function wire(root) {
      root.querySelectorAll('[data-drill]').forEach(function (b) {
        if (b._w) return; b._w = 1;
        b.addEventListener('click', function () {
          var p = b.getAttribute('data-drill').split('|');
          startDrill(b, function () { return buildExam({ books: [p[0]], n: Math.min(10, qCount(p[0], p[1])), timed: false, scope: { b: p[0], ch: p[1] } }); });
        });
      });
      root.querySelectorAll('[data-tdrill]').forEach(function (b) {
        if (b._w) return; b._w = 1;
        b.addEventListener('click', function () {
          var s = b.getAttribute('data-tdrill'), i = s.indexOf('|'), j = s.indexOf('|', i + 1), g = { b: s.slice(0, i), ch: s.slice(i + 1, j), tag: s.slice(j + 1) };
          var n = 0; (WTAG && WTAG.ranked || []).forEach(function (o) { if (o.b === g.b && o.ch === g.ch && o.tag === g.tag) n = o.q; });
          startDrill(b, function () { return buildFocus([g], Math.min(10, n || 10)); });
        });
      });
    }
    wire(document);
    var W = weakData(), box = document.getElementById('x-wtags'), what = document.getElementById('x-w3-what'), go = document.getElementById('x-w3-go');
    if (!W.ranked.length) return;
    var chs = W.ranked.slice(0, TAG_CH), P = tagRank(chs).then(function (TR) { WTAG = TR; return TR; }, function () { return null; });
    var showAll = false;
    function drawTags(TR) {
      var bx = document.getElementById('x-wtags'); if (!bx) return;
      if (!TR) { bx.innerHTML = '<p class="muted">The chapters could not be loaded. You may be offline: download the books on the <a href="#/books/offline">Books page</a>.</p>'; return; }
      var L = TR.ranked, shown = showAll ? L : L.slice(0, TAG_SHOW);
      bx.innerHTML = (TR.bad.length ? '<p class="callout x-warn">Could not load ' + TR.bad.map(function (b) { return BK[b].name; }).join(', ') + ' (offline?); its chapters are left out.</p>' : '') +
        (L.length ? '<ol class="x-wkl">' + shown.map(tagItem).join('') + '</ol>' + (!showAll && L.length > shown.length ? '<p><button type="button" class="btn" id="x-wt-all">Show all ' + L.length + '</button></p>' : '')
          : '<p class="muted">No topic in these chapters has ' + TAG_MIN + ' tries with a miss yet. Keep answering and the topics you miss will show here.</p>') +
        '<p class="note">A topic is a chapter plus the tag the book gives each card or question (MI quiz and Shea questions have no tags and count as “General”). Only the ' + plural(TR.chs, 'weakest chapter') + ' are looked into, so the page stays quick.</p>';
      wire(bx);
      var al = document.getElementById('x-wt-all'); if (al) al.addEventListener('click', function () { showAll = true; drawTags(TR); });
    }
    P.then(function (TR) {
      drawTags(TR);
      var w = document.getElementById('x-w3-what'); if (!w) return;
      var F = weakest3(W, TR);
      w.innerHTML = F.length ? F.map(function (g) { return '<span class="x-w3__i">' + tagB(g.b) + ' Ch ' + esc(CH[g.b][g.ch][1]) + ' · ' + (g.tag ? md(g.tag) : esc(CH[g.b][g.ch][2]) + ' <span class="muted">(whole chapter)</span>') + '</span>'; }).join('') : 'None of your weakest chapters has questions to drill.';
      var g2 = document.getElementById('x-w3-go'); if (g2 && !F.length) g2.disabled = true;
    });
    if (go) go.addEventListener('click', function () {
      startDrill(go, function () { return P.then(function (TR) { var F = weakest3(W, TR); return F.length ? buildFocus(F, FOCUS_N) : null; }); });
    });
  }

  /* ===================== MONTHLY QUIZ BUILDER (pass 5b) ===================== */
  /* A quiz is {title, secs, seed, items:[{b,ch,id}]} from the single-best-answer banks of Kaplan, Stahl and DSM-5-TR.
     Link: #/quiz/t/1/<secs>/<seed36>/<title>/<groups>/<order>
       groups  b+chapter!prefix!suffix.suffix~...   (b: k Kaplan, s Stahl, d DSM; chapter id without "ch"; ids share a prefix)
       order   for each question in turn, its index in the groups list in base 36 (1 char each up to 36 questions, else 2)
     Everyone who opens the link gets the same questions in the same order, and the same answer order: each question's
     choices are shuffled with the quiz seed and the question's own id. Answers are taken in the Board exam screen.
     Hub keys: xQuizPrefs (builder form), xQuizDraft (being edited), xQuizzes (saved, last 50), xHost (projector round). */
  var QB = ['kaplan', 'stahl', 'dsm'], QCODE = { kaplan: 'k', stahl: 's', dsm: 'd' }, QBOOK = { k: 'kaplan', s: 'stahl', d: 'dsm' };
  var QSECS = [[0, 'Untimed'], [45, '45 s'], [60, '60 s'], [90, '90 s']];
  function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function shuffleWith(a, r) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function fnv(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function newSeed() { return (Math.random() * 4294967296) >>> 0; }
  var ANS = {};
  function ansMap(b, ch) {
    var k = b + '|' + ch; if (ANS[k]) return ANS[k];
    var out = {}; String(BK[b].ans && BK[b].ans[ch] || '').split(',').forEach(function (x) { var i = x.lastIndexOf('='); if (i > 0) out[x.slice(0, i)] = +x.slice(i + 1); });
    return (ANS[k] = out);
  }
  function qIds(b, ch) { return Object.keys(ansMap(b, ch)); }
  function chIdx(b, ch) { var L = BK[b].ch; for (var i = 0; i < L.length; i++) if (L[i][0] === ch) return i; return -1; }
  function itemKey(x) { return x.b + '|' + x.ch + '|' + x.id; }
  function choiceOrder(seed, x, n) { return shuffleWith(Array.apply(null, Array(n)).map(function (_, i) { return i; }), rng((seed ^ fnv(itemKey(x))) >>> 0)); }
  function canon(items) {
    return items.slice().sort(function (p, q) {
      return QB.indexOf(p.b) - QB.indexOf(q.b) || chIdx(p.b, p.ch) - chIdx(q.b, q.ch) || qIds(p.b, p.ch).indexOf(p.id) - qIds(q.b, q.ch).indexOf(q.id);
    });
  }
  function commonPrefix(ids) {
    if (!ids.length) return '';
    var p = ids[0];
    ids.forEach(function (s) { while (s.indexOf(p) !== 0) p = p.slice(0, -1); });
    while (p && ids.some(function (s) { return s.length === p.length; })) p = p.slice(0, -1);
    return p;
  }
  function encodeQuiz(q) {
    var C = canon(q.items), groups = [], cur = null;
    C.forEach(function (x) {
      var g = QCODE[x.b] + x.ch.replace(/^ch/, '');
      if (!cur || cur.g !== g) { cur = { g: g, ids: [] }; groups.push(cur); }
      cur.ids.push(x.id);
    });
    var gs = groups.map(function (g) { var pre = commonPrefix(g.ids); return g.g + '!' + pre + '!' + g.ids.map(function (i) { return i.slice(pre.length); }).join('.'); }).join('~');
    var w = C.length > 36 ? 2 : 1, pos = {}; C.forEach(function (x, i) { pos[itemKey(x)] = i; });
    var ord = q.items.map(function (x) { var s = pos[itemKey(x)].toString(36); return w === 2 && s.length < 2 ? '0' + s : s; }).join('');
    return '1/' + (q.secs || 0) + '/' + (q.seed >>> 0).toString(36) + '/' + encodeURIComponent(q.title || 'Quiz') + '/' + gs + '/' + ord;
  }
  /* a = the route parts after 't' (or 'host', 'print', 'key'): ['1', secs, seed, title, groups, order] */
  function decodeQuiz(a) {
    if (!a || a[0] !== '1' || !a[4]) return null;
    var C = [];
    a[4].split('~').forEach(function (grp) {
      var p = grp.split('!'); if (p.length !== 3) return;
      var b = QBOOK[p[0].charAt(0)]; if (!b) return;
      var ch = 'ch' + p[0].slice(1);
      p[2].split('.').forEach(function (s) { if (s !== '' || p[1]) C.push({ b: b, ch: ch, id: p[1] + s }); });
    });
    var items = C, w = C.length > 36 ? 2 : 1, o = a[5] || '';
    if (o.length === C.length * w) {
      var seen = {}, ok = true, out = [];
      for (var i = 0; i < o.length; i += w) { var k = parseInt(o.substr(i, w), 36); if (!(k >= 0 && k < C.length) || seen[k]) { ok = false; break; } seen[k] = 1; out.push(C[k]); }
      if (ok) items = out;
    }
    var all = items.length, valid = items.filter(function (x) { return CH[x.b] && CH[x.b][x.ch] && ansMap(x.b, x.ch)[x.id] != null; });
    return { title: a[3] || 'Quiz', secs: Math.max(0, Math.min(600, parseInt(a[1], 10) || 0)), seed: parseInt(a[2], 36) >>> 0, items: valid, missing: all - valid.length, path: a.join('/') };
  }
  function quizPath(q) { return encodeQuiz(q); }
  function quizUrl(q) { return location.href.split('#')[0] + '#/quiz/t/' + quizPath(q); }
  function byBook(items) { var n = {}; items.forEach(function (x) { n[x.b] = (n[x.b] || 0) + 1; }); return QB.filter(function (b) { return n[b]; }).map(function (b) { return plural(n[b], BK[b].name + ' question'); }).join(', '); }
  function chSummary(items) {
    var by = {}; items.forEach(function (x) { (by[x.b] = by[x.b] || {})[x.ch] = 1; });
    return QB.filter(function (b) { return by[b]; }).map(function (b) {
      var nums = Object.keys(by[b]).sort(function (p, q) { return chIdx(b, p) - chIdx(b, q); }).map(function (c) { return CH[b][c][1]; });
      return BK[b].name + ' ' + (nums.length > 12 ? plural(nums.length, 'chapter') : 'Ch ' + nums.join(', '));
    }).join(' · ');
  }
  function timingText(q) { return q.secs ? 'Timed: ' + q.secs + ' s per question (' + clock(q.items.length * q.secs) + ' in all)' : 'Untimed'; }
  function qBack(href, label) { return '<p class="crumb"><a href="' + href + '"><svg class="crumb__ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>' + esc(label) + '</a></p>'; }
  function savedQuizzes() { var L = hget('xQuizzes', []); return Array.isArray(L) ? L : []; }
  function findQuiz(id) { var L = savedQuizzes(); for (var i = 0; i < L.length; i++) if (L[i].id === id) return L[i]; return null; }
  function saveQuiz(q) {
    var L = savedQuizzes().filter(function (x) { return x.id !== q.id; });
    L.unshift({ id: q.id, at: q.at || Date.now(), title: q.title, secs: q.secs, seed: q.seed, order: q.order || 'm', chapters: q.chapters || null, items: q.items.map(function (x) { return { b: x.b, ch: x.ch, id: x.id }; }) });
    hset('xQuizzes', L.slice(0, 50));
  }
  function monthTitle() { try { return new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) + ' monthly quiz'; } catch (e) { return 'Monthly quiz'; } }
  function qPrefs() {
    var p = hget('xQuizPrefs', null) || {}, bk = p.books || {}, out = { title: p.title || '', secs: p.secs != null ? p.secs : 60, order: p.order || 'm', avoid: !!p.avoid, books: {} };
    var DEF = { kaplan: 20, stahl: 10, dsm: 10 };
    QB.forEach(function (b) { var v = bk[b] || {}; out.books[b] = { on: v.on !== false, n: v.n != null ? v.n : DEF[b], chs: Array.isArray(v.chs) ? v.chs.filter(function (c) { return CH[b][c]; }) : null }; });
    return out;
  }
  function chosenChs(P, b) { return P.books[b].chs || BK[b].ch.map(function (c) { return c[0]; }); }
  function usedSet() { var u = {}; savedQuizzes().forEach(function (q) { (q.items || []).forEach(function (x) { u[itemKey(x)] = 1; }); }); return u; }
  function poolOf(b, chs, skip) { var out = []; chs.forEach(function (ch) { qIds(b, ch).forEach(function (id) { var x = { b: b, ch: ch, id: id }; if (!skip[itemKey(x)]) out.push(x); }); }); return out; }
  function arrange(items, order, seed) {
    var r = rng(seed);
    if (order === 'g') { var out = []; QB.forEach(function (b) { out = out.concat(shuffleWith(items.filter(function (x) { return x.b === b; }), r)); }); return out; }
    return shuffleWith(items, r);
  }

  /* --- builder home --- */
  function quizHome() {
    var P = qPrefs(), L = savedQuizzes(), H = (hget('xExams', []) || []).filter(function (h) { return h.kind === 'quiz'; }).slice(0, 10);
    function seg(name, opts, v) { return '<div class="seg">' + opts.map(function (o) { return '<label><input type="radio" name="' + name + '" value="' + o[0] + '"' + (String(v) === String(o[0]) ? ' checked' : '') + '><span>' + o[1] + '</span></label>'; }).join('') + '</div>'; }
    return '<div class="wrap page x-page x-qz">' + crumb() +
      '<header class="page__head"><h1>Monthly quiz builder</h1><p>Make a quiz from the Kaplan, Stahl and DSM-5-TR question banks for this month’s chapters. Check every question, then share it as a link or QR code, print it with an answer key, or run it on a projector. Everyone who opens the link gets the same questions in the same order; each person’s answers stay on their own phone.</p></header>' +
      (L.length ? '<h2>Your quizzes</h2><div class="x-list">' + L.map(function (q) {
        return '<a class="x-hist" href="#/quiz/s/' + esc(q.id) + '"><span class="x-hist__s">' + q.items.length + '</span><span class="x-hist__b"><span class="x-hist__t">' + esc(q.title) + '</span><span class="x-hist__m">' + esc(fmtDate(q.at)) + ' · ' + esc(byBook(q.items)) + (q.secs ? ' · timed' : '') + '</span></span></a>';
      }).join('') + '</div>' : '') +
      '<section class="card" id="qz-new"><h2 class="x-h2">New quiz</h2>' +
      '<label class="share__label" for="qz-title">Title</label><input id="qz-title" class="share__input" type="text" maxlength="60" value="' + esc(P.title || monthTitle()) + '">' +
      '<fieldset class="setting x-qbooks"><legend>Books, number of questions and chapters</legend>' + QB.map(function (b) {
        var B = P.books[b], chs = chosenChs(P, b);
        return '<div class="x-qb" data-qb="' + b + '"><div class="x-qb__top"><label class="x-qb__on"><input type="checkbox" data-qon="' + b + '"' + (B.on ? ' checked' : '') + '>' + dot(b) + '<span>' + esc(BK[b].full) + '</span></label>' +
          '<label class="x-qb__n"><span class="sr-only">Number of ' + esc(BK[b].name) + ' questions</span><input type="number" inputmode="numeric" min="0" max="150" step="1" data-qn="' + b + '" value="' + B.n + '"> questions</label></div>' +
          '<details class="x-qb__ch"><summary><span data-qsum="' + b + '"></span></summary>' +
            '<p class="dacts x-qb__tools"><button type="button" class="btn btn--small" data-qall="' + b + '">All chapters</button><button type="button" class="btn btn--small" data-qnone="' + b + '">None</button></p>' +
            '<div class="x-qb__list">' + BK[b].ch.map(function (c) {
              var n = qIds(b, c[0]).length; if (!n) return '';
              return '<label class="check"><input type="checkbox" data-qch="' + b + '" value="' + esc(c[0]) + '"' + (chs.indexOf(c[0]) >= 0 ? ' checked' : '') + '> Ch ' + esc(c[1]) + ': ' + esc(c[2]) + ' <span class="muted">(' + n + ')</span></label>';
            }).join('') + '</div></details></div>';
      }).join('') + '</fieldset>' +
      '<fieldset class="setting"><legend>Timer (per question)</legend>' + seg('qzsecs', QSECS, P.secs) + '</fieldset>' +
      '<fieldset class="setting"><legend>Order</legend>' + seg('qzorder', [['m', 'Mixed'], ['g', 'Grouped by book']], P.order) + '</fieldset>' +
      '<label class="check"><input type="checkbox" id="qz-avoid"' + (P.avoid ? ' checked' : '') + '> Leave out questions already used in my saved quizzes</label>' +
      '<p class="dacts"><button type="button" class="btn btn--solid" id="qz-draw">Pick the questions</button></p><p class="note" id="qz-msg" aria-live="polite"></p></section>' +
      (H.length ? '<h2>Quizzes you took</h2><div class="x-list">' + H.map(function (h) {
        return '<a class="x-hist" href="#/exam/r/' + esc(h.id) + '"><span class="x-hist__s">' + pct(h.score, h.total) + '%</span><span class="x-hist__b"><span class="x-hist__t">' + esc(h.quiz && h.quiz.t || 'Quiz') + '</span><span class="x-hist__m">' + h.score + ' of ' + h.total + ' · ' + esc(fmtDate(h.at)) + '</span></span></a>';
      }).join('') + '</div>' : '') +
      '<p class="note">Questions come only from the books’ own single-best-answer banks: ' + QB.map(function (b) { return BK[b].name + ' ' + bankSize(b).toLocaleString(); }).join(', ') + '.</p>' +
      '</div>';
  }
  function afterQuizHome() {
    var root = document.getElementById('qz-new'); if (!root) return;
    function read() {
      var P = qPrefs();
      P.title = root.querySelector('#qz-title').value.trim();
      var s = root.querySelector('input[name="qzsecs"]:checked'); if (s) P.secs = +s.value;
      var o = root.querySelector('input[name="qzorder"]:checked'); if (o) P.order = o.value;
      P.avoid = root.querySelector('#qz-avoid').checked;
      QB.forEach(function (b) {
        var B = P.books[b];
        B.on = root.querySelector('[data-qon="' + b + '"]').checked;
        B.n = Math.max(0, Math.min(150, parseInt(root.querySelector('[data-qn="' + b + '"]').value, 10) || 0));
        var all = [].map.call(root.querySelectorAll('[data-qch="' + b + '"]'), function (c) { return c; }), on = all.filter(function (c) { return c.checked; }).map(function (c) { return c.value; });
        B.chs = on.length === all.length ? null : on;
      });
      return P;
    }
    function paint() {
      var P = read(), skip = P.avoid ? usedSet() : {};
      hset('xQuizPrefs', P);
      QB.forEach(function (b) {
        var chs = chosenChs(P, b), n = poolOf(b, chs, skip).length, all = !P.books[b].chs;
        var el = root.querySelector('[data-qsum="' + b + '"]');
        if (el) el.textContent = (all ? 'All chapters' : chs.length ? plural(chs.length, 'chapter') + ': Ch ' + chs.map(function (c) { return CH[b][c][1]; }).join(', ') : 'No chapters chosen') + ' · ' + n.toLocaleString() + ' questions to draw from';
        root.querySelector('[data-qb="' + b + '"]').classList.toggle('is-off', !P.books[b].on);
      });
    }
    root.addEventListener('change', paint);
    root.querySelector('#qz-title').addEventListener('input', paint);
    root.querySelectorAll('[data-qall],[data-qnone]').forEach(function (btn) {
      btn.addEventListener('click', function () { var b = btn.getAttribute('data-qall') || btn.getAttribute('data-qnone'), on = btn.hasAttribute('data-qall'); root.querySelectorAll('[data-qch="' + b + '"]').forEach(function (c) { c.checked = on; }); paint(); });
    });
    paint();
    root.querySelector('#qz-draw').addEventListener('click', function () {
      var P = read(), skip = P.avoid ? usedSet() : {}, items = [], short = [], msg = root.querySelector('#qz-msg');
      QB.forEach(function (b) {
        var B = P.books[b]; if (!B.on || !B.n) return;
        var pool = poolOf(b, chosenChs(P, b), skip), take = shuffle(pool).slice(0, B.n);
        if (take.length < B.n) short.push(BK[b].name + ' has only ' + pool.length);
        items = items.concat(take);
      });
      if (!items.length) { msg.textContent = 'Tick a book, choose its chapters and give it a number of questions.'; return; }
      var seed = newSeed(), chs = {}; QB.forEach(function (b) { if (P.books[b].on && P.books[b].n) chs[b] = chosenChs(P, b); });
      hset('xQuizDraft', { title: P.title || monthTitle(), secs: P.secs, order: P.order, avoid: P.avoid, seed: seed, chapters: chs, items: arrange(items, P.order, seed), short: short });
      location.hash = '#/quiz/edit';
    });
  }

  /* --- one question, in the quiz's answer order --- */
  function quizQ(q, x, i, mode) {
    var r = { b: x.b, ch: x.ch, deck: 'cases', id: x.id }; r.c = rawItem(r.b, r.ch, r.deck, r.id);
    if (!r.c) return '<div class="card dq x-pq"><p class="dq__n"><b>' + (i + 1) + '.</b> ' + tagB(x.b) + '<span>' + esc(chLabel(x.b, x.ch)) + '</span></p><p class="muted">This question could not be loaded (you may be offline; download ' + esc(BK[x.b].name) + ' on the Books page).</p></div>';
    var v = view(r), s = v.steps[0], ord = choiceOrder(q.seed, x, s.choices.length), showAns = mode !== 'sheet';
    return '<div class="card dq x-pq" data-qi="' + i + '"><p class="dq__n"><b>' + (i + 1) + '.</b> ' + tagB(r.b) + '<span>' + esc(chLabel(r.b, r.ch)) + '</span>' + (tagOf(r) ? '<span class="x-k">' + md(tagOf(r)) + '</span>' : '') + '</p>' +
      (v.stem && v.stem !== s.q ? '<p class="x-stem">' + fmt(r.b, v.stem) + '</p>' : '') + '<p class="dq__stem">' + fmt(r.b, s.q) + '</p>' +
      '<ol class="x-pq__ch" type="A">' + ord.map(function (oi) { return '<li' + (showAns && oi === s.answer ? ' class="is-ans"' : '') + '>' + fmt(r.b, s.choices[oi]) + (showAns && oi === s.answer ? ' <span class="x-ok">Answer</span>' : '') + '</li>'; }).join('') + '</ol>' +
      (mode === 'edit' ? '<details class="x-pq__why"><summary>Explanation</summary><p>' + fmt(r.b, s.why || '', true) + '</p></details><p class="dacts x-pq__acts"><button type="button" class="btn btn--small" data-qswap="' + i + '">Swap for another</button><button type="button" class="btn btn--small" data-qdel="' + i + '">Remove</button>' + openLink(r) + '</p>' : '') +
      '</div>';
  }
  function letterOf(q, x) { var r = rawItem(x.b, x.ch, 'cases', x.id); if (!r) return null; var s = view({ b: x.b, c: r }).steps[0]; return LET[choiceOrder(q.seed, x, s.choices.length).indexOf(s.answer)]; }

  /* --- review the drawn questions --- */
  function quizEdit() {
    var d = hget('xQuizDraft', null);
    if (!d || !d.items) return '<div class="wrap page x-page">' + qBack('#/quiz', 'Monthly quiz builder') + '<header class="page__head"><h1>No quiz being made</h1><p><a href="#/quiz">Start a new quiz</a>.</p></header></div>';
    return '<div class="wrap page x-page x-qz">' + qBack('#/quiz', 'Monthly quiz builder') +
      '<header class="page__head"><p class="eyebrow">Check the questions</p><h1>' + esc(d.title) + '</h1><p>' + esc(byBook(d.items)) + '. ' + esc(timingText(d)) + '. Swap or remove any question, then save to get the link, QR code and printouts.</p>' +
      (d.short && d.short.length ? '<p class="callout x-warn">Fewer questions than you asked for: ' + esc(d.short.join('; ')) + ' in the chapters you chose.</p>' : '') + '</header>' +
      '<section class="card"><label class="share__label" for="qe-title">Title</label><input id="qe-title" class="share__input" type="text" maxlength="60" value="' + esc(d.title) + '">' +
      '<p class="dacts"><button type="button" class="btn btn--solid" id="qe-save">Save and share</button><button type="button" class="btn" id="qe-shuffle">Shuffle the order</button><button type="button" class="btn" id="qe-drop">Discard</button></p></section>' +
      '<div id="qe-list" aria-live="polite"><div class="card dq"><p>Loading the questions…</p></div></div>' +
      '<p class="dacts"><button type="button" class="btn btn--solid" id="qe-save2">Save and share</button></p></div>';
  }
  function afterQuizEdit() {
    var d = hget('xQuizDraft', null); if (!d || !d.items) return;
    var box = document.getElementById('qe-list');
    function draw() {
      box.innerHTML = d.items.length ? d.items.map(function (x, i) { return quizQ(d, x, i, 'edit'); }).join('') : '<div class="card dq"><p>No questions left. <a href="#/quiz">Pick again</a>.</p></div>';
      box.querySelectorAll('[data-qswap]').forEach(function (b) {
        b.addEventListener('click', function () {
          var i = +b.getAttribute('data-qswap'), x = d.items[i], skip = d.avoid ? usedSet() : {};
          d.items.forEach(function (y) { skip[itemKey(y)] = 1; });
          var pool = poolOf(x.b, (d.chapters && d.chapters[x.b]) || BK[x.b].ch.map(function (c) { return c[0]; }), skip);
          if (!pool.length) { b.textContent = 'No other questions in these chapters'; b.disabled = true; return; }
          var nx = pool[Math.floor(Math.random() * pool.length)];
          b.disabled = true; b.textContent = 'Loading…';
          ensure([{ b: nx.b, ch: nx.ch, deck: 'cases' }]).then(function () {
            d.items[i] = nx; hset('xQuizDraft', d); draw();
            var el = box.querySelector('[data-qi="' + i + '"]'); if (el) el.scrollIntoView({ block: 'nearest' });
          });
        });
      });
      box.querySelectorAll('[data-qdel]').forEach(function (b) {
        b.addEventListener('click', function () { d.items.splice(+b.getAttribute('data-qdel'), 1); hset('xQuizDraft', d); draw(); });
      });
    }
    ensure(d.items.map(function (x) { return { b: x.b, ch: x.ch, deck: 'cases' }; })).then(draw);
    var ti = document.getElementById('qe-title');
    ti.addEventListener('input', function () { d.title = ti.value.trim() || 'Quiz'; hset('xQuizDraft', d); });
    document.getElementById('qe-shuffle').addEventListener('click', function () { d.seed = newSeed(); d.items = arrange(d.items, d.order, d.seed); hset('xQuizDraft', d); draw(); });
    document.getElementById('qe-drop').addEventListener('click', function () { if (!window.confirm('Discard this quiz?')) return; try { localStorage.removeItem(HUB + 'xQuizDraft'); } catch (e) {} location.hash = '#/quiz'; });
    function save() {
      if (!d.items.length) return;
      d.id = d.id || 'q' + Date.now().toString(36); d.title = ti.value.trim() || 'Quiz';
      saveQuiz(d);
      try { localStorage.removeItem(HUB + 'xQuizDraft'); } catch (e) {}
      location.hash = '#/quiz/s/' + d.id;
    }
    document.getElementById('qe-save').addEventListener('click', save);
    document.getElementById('qe-save2').addEventListener('click', save);
  }

  /* --- share page for a saved quiz, and the landing page for a shared link --- */
  function quizActs(path, own) {
    return '<p class="dacts"><button type="button" class="btn btn--solid" id="qs-take">Take the quiz</button>' +
      '<a class="btn" href="#/quiz/host/' + path + '">Run it on a projector</a>' +
      '<a class="btn" href="#/quiz/print/' + path + '">Print the questions</a>' +
      '<a class="btn" href="#/quiz/key/' + path + '">Print the answer key</a>' + (own || '') + '</p>';
  }
  function quizShare(id) {
    var q = findQuiz(id);
    if (!q) return '<div class="wrap page x-page">' + qBack('#/quiz', 'Monthly quiz builder') + '<header class="page__head"><h1>Quiz not found</h1><p>It may have been deleted on this device. <a href="#/quiz">Back to the builder</a>.</p></header></div>';
    var path = quizPath(q);
    return '<div class="wrap page x-page x-qz">' + qBack('#/quiz', 'Monthly quiz builder') +
      '<header class="page__head"><p class="eyebrow">Saved quiz</p><h1>' + esc(q.title) + '</h1><p>' + esc(byBook(q.items)) + '. ' + esc(timingText(q)) + '.</p><p class="muted">' + esc(chSummary(q.items)) + '</p></header>' +
      quizActs(path, '<a class="btn" href="#/quiz/edit" id="qs-edit">Edit the questions</a><button type="button" class="btn" id="qs-del">Delete</button>') +
      '<div id="qs-panel"></div></div>';
  }
  function quizLanding(a) {
    var q = decodeQuiz(a);
    if (!q || !q.items.length) return '<div class="wrap page x-page">' + crumb() + '<header class="page__head"><h1>This quiz link does not work</h1><p>It may be cut off, or its questions are no longer in the app. Ask for the link again, or scan the QR code.</p></header></div>';
    var mine = savedQuizzes().some(function (s) { return quizPath(s) === q.path; });
    return '<div class="wrap page x-page x-qz">' + crumb() +
      '<header class="page__head"><p class="eyebrow">Shared quiz</p><h1>' + esc(q.title) + '</h1><p>' + esc(byBook(q.items)) + '. ' + esc(timingText(q)) + '. Everyone who opens this link gets the same questions in the same order.</p><p class="muted">' + esc(chSummary(q.items)) + '</p>' +
      (q.missing ? '<p class="note">' + plural(q.missing, 'question') + ' in this link are no longer in the app and were left out.</p>' : '') + '</header>' +
      quizActs(q.path, mine ? '' : '<button type="button" class="btn" id="qs-keep">Save to my quizzes</button>') +
      '<div id="qs-panel"></div></div>';
  }
  function startQuiz(q, btn) {
    var cur = hget('xExam', null);
    if (cur && !cur.done && !window.confirm('You have an exam in progress. Start this quiz and drop it?')) return;
    if (btn) { btn.disabled = true; btn.textContent = 'Loading…'; }
    ensure(q.items.map(function (x) { return { b: x.b, ch: x.ch, deck: 'cases' }; })).then(function (bad) {
      var items = [];
      q.items.forEach(function (x) {
        var c = rawItem(x.b, x.ch, 'cases', x.id); if (!c) return;
        var s = view({ b: x.b, c: c }).steps[0];
        items.push({ b: x.b, ch: x.ch, d: 'cases', id: x.id, o: choiceOrder(q.seed, x, s.choices.length), a: null, f: false });
      });
      if (!items.length) { if (btn) { btn.disabled = false; btn.textContent = 'Could not load (offline?)'; } return; }
      var books = QB.filter(function (b) { return items.some(function (x) { return x.b === b; }); });
      hset('xExam', { id: 'x' + Date.now().toString(36), at: Date.now(), books: books, timed: !!q.secs, limit: q.secs ? items.length * q.secs : 0, used: 0, kind: 'quiz', quiz: { t: q.title, path: quizPath(q) }, scope: null, pos: 0, items: items, skipped: q.items.length - items.length });
      location.hash = '#/exam/go';
    });
  }
  function loadQR() {
    if (window.KS && window.KS.qr) return Promise.resolve();
    return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = 'review/qr.js'; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  }
  function slug(s) { return String(s || 'quiz').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'quiz'; }
  function sharePanel(box, q) {
    var u = quizUrl(q);
    box.innerHTML = '<section class="share" aria-label="Share this quiz"><div class="share__form"><h2>Share this quiz</h2>' +
      '<label class="share__label" for="qs-link">Link</label><input id="qs-link" class="share__input" type="text" readonly value="' + esc(u) + '">' +
      '<div class="dacts"><button class="btn btn--solid" type="button" id="qs-copy">Copy link</button>' + (navigator.share ? '<button class="btn" type="button" id="qs-native">Share…</button>' : '') + '<button class="btn" type="button" id="qs-dl">Download QR code</button></div>' +
      '<p class="muted share__note">Residents open the link (or scan the code) and press Take the quiz. Show the QR code on a projector so the room can scan it. Each person needs PsychStudy online once, or the books downloaded, to open the questions.</p></div>' +
      '<div class="share__qr" id="qs-qr" aria-live="polite"></div></section>';
    loadQR().then(function () { box.querySelector('#qs-qr').innerHTML = window.KS.qr.svg(u, { label: 'QR code for the quiz link' }); })
      .catch(function () { box.querySelector('#qs-qr').innerHTML = '<p class="muted">The QR code could not be drawn. Share the link instead.</p>'; });
    var link = box.querySelector('#qs-link');
    box.querySelector('#qs-copy').addEventListener('click', function () {
      var b = this;
      (navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(u) : Promise.reject()).then(function () { b.textContent = 'Link copied'; })
        .catch(function () { link.select(); try { document.execCommand('copy'); b.textContent = 'Link copied'; } catch (e) { b.textContent = 'Select the link and copy it'; } });
    });
    var nat = box.querySelector('#qs-native'); if (nat) nat.addEventListener('click', function () { navigator.share({ title: q.title, url: u }).catch(function () {}); });
    box.querySelector('#qs-dl').addEventListener('click', function () {
      loadQR().then(function () {
        var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([window.KS.qr.svg(u)], { type: 'image/svg+xml' })); a.download = slug(q.title) + '-qr.svg';
        document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
      });
    });
  }
  function afterQuizShare(q, saved) {
    var take = document.getElementById('qs-take'); if (take) take.addEventListener('click', function () { startQuiz(q, take); });
    var panel = document.getElementById('qs-panel'); if (panel) sharePanel(panel, q);
    var ed = document.getElementById('qs-edit');
    if (ed && saved) ed.addEventListener('click', function () { hset('xQuizDraft', { id: saved.id, at: saved.at, title: saved.title, secs: saved.secs, order: saved.order || 'm', seed: saved.seed, chapters: saved.chapters, items: saved.items.slice() }); });
    var del = document.getElementById('qs-del');
    if (del && saved) del.addEventListener('click', function () { if (!window.confirm('Delete “' + saved.title + '” from this device? Links already shared keep working.')) return; hset('xQuizzes', savedQuizzes().filter(function (x) { return x.id !== saved.id; })); location.hash = '#/quiz'; });
    var keep = document.getElementById('qs-keep');
    if (keep) keep.addEventListener('click', function () { var id = 'q' + Date.now().toString(36); saveQuiz({ id: id, title: q.title, secs: q.secs, seed: q.seed, items: q.items }); location.hash = '#/quiz/s/' + id; });
  }

  /* --- printouts: question sheet and answer key --- */
  function quizPrint(a, key) {
    var q = decodeQuiz(a);
    if (!q || !q.items.length) return quizLanding(a);
    return '<div class="wrap page x-page x-print">' + '<div class="x-noprint">' + qBack('#/quiz/t/' + q.path, 'Back to the quiz') +
      '<p class="dacts"><button type="button" class="btn btn--solid" id="qp-print">Print</button>' + (key ? '<label class="check"><input type="checkbox" id="qp-why" checked> With explanations</label>' : '<a class="btn" href="#/quiz/key/' + q.path + '">Answer key</a>') + '</p></div>' +
      '<header class="x-print__head"><h1>' + esc(q.title) + (key ? ': answer key' : '') + '</h1><p>' + esc(byBook(q.items)) + (q.secs && !key ? ' · ' + clock(q.items.length * q.secs) + ' allowed' : '') + '</p>' +
      (key ? '' : '<p class="x-print__lines"><span>Name</span><span>Date</span><span>Score ______ / ' + q.items.length + '</span></p>') + '</header>' +
      '<div id="qp-body"><p>Loading the questions…</p></div></div>';
  }
  function afterQuizPrint(a, key) {
    var q = decodeQuiz(a); if (!q || !q.items.length) return;
    document.title = q.title + (key ? ' answer key' : '') + ' — PsychStudy';
    ensure(q.items.map(function (x) { return { b: x.b, ch: x.ch, deck: 'cases' }; })).then(function () {
      var box = document.getElementById('qp-body'); if (!box) return;
      if (!key) { box.innerHTML = q.items.map(function (x, i) { return quizQ(q, x, i, 'sheet'); }).join(''); }
      else {
        box.innerHTML = '<div class="table-wrap"><table class="x-table x-key"><thead><tr><th scope="col">No.</th><th scope="col">Answer</th><th scope="col">Source</th></tr></thead><tbody>' +
          q.items.map(function (x, i) {
            var c = rawItem(x.b, x.ch, 'cases', x.id), s = c ? view({ b: x.b, c: c }).steps[0] : null;
            return '<tr><td>' + (i + 1) + '</td><td><b>' + (letterOf(q, x) || '?') + '</b>' + (s ? ' ' + fmt(x.b, s.choices[s.answer]) + '<p class="x-key__why">' + fmt(x.b, s.why || '', true) + '</p>' : '') + '</td><td>' + esc(BK[x.b].name + ' ' + chLabel(x.b, x.ch)) + '</td></tr>';
          }).join('') + '</tbody></table></div>';
        var w = document.getElementById('qp-why'); if (w) w.addEventListener('change', function () { box.classList.toggle('x-key--nowhy', !w.checked); });
      }
    });
    var p = document.getElementById('qp-print'); if (p) p.addEventListener('click', function () { window.print(); });
  }

  /* --- projector round: the Kaplan Quiz Bee team round (kaplan/js/bee.js), for any quiz --- */
  var HOSTT = null;
  function stopHost() { if (HOSTT) { clearInterval(HOSTT); HOSTT = null; } }
  function quizHost(a) {
    var q = decodeQuiz(a);
    if (!q || !q.items.length) return quizLanding(a);
    var g = hget('xHost', null), live = g && g.path === q.path && g.i < g.n;
    var names = hget('xHostTeams', null) || ['Team A', 'Team B'];
    function seg(name, opts, v) { return '<div class="seg">' + opts.map(function (o) { return '<label><input type="radio" name="' + name + '" value="' + o[0] + '"' + (String(v) === String(o[0]) ? ' checked' : '') + '><span>' + o[1] + '</span></label>'; }).join('') + '</div>'; }
    return '<div class="wrap page x-page x-qz">' + qBack('#/quiz/t/' + q.path, 'Back to the quiz') +
      '<div id="qh-box"><header class="page__head"><p class="eyebrow">Projector round</p><h1>' + esc(q.title) + '</h1><p>Show the screen to the room. The timer runs, you reveal the answer, then tap the team that got it, as in the Quiz Bee team round. Leave the teams empty to run it without scores.</p></header>' +
      (live ? '<div class="banner"><p>A round of this quiz is in progress (question ' + (g.i + 1) + ' of ' + g.n + ').</p><p class="dacts"><button class="btn btn--solid" type="button" id="qh-resume">Resume</button></p></div>' : '') +
      '<section class="card"><label class="share__label" for="qh-teams">Teams (one per line)</label><textarea id="qh-teams" class="share__input" rows="4">' + esc(names.join('\n')) + '</textarea>' +
      '<fieldset class="setting"><legend>Seconds to answer</legend>' + seg('qhs', [[15, '15'], [30, '30'], [45, '45'], [60, '60']], q.secs && [15, 30, 45, 60].indexOf(q.secs) >= 0 ? q.secs : 30) + '</fieldset>' +
      '<p class="dacts"><button class="btn btn--solid" type="button" id="qh-go">Start the round</button></p></section></div></div>';
  }
  function afterQuizHost(a) {
    var q = decodeQuiz(a); if (!q || !q.items.length) return;
    var box = document.getElementById('qh-box');
    function paint() {
      stopHost();
      var g = hget('xHost', null); if (!g || g.path !== q.path) return;
      var board = g.teams.length ? '<div class="x-board">' + g.teams.map(function (t) { return '<div><span>' + esc(t.n) + '</span><strong>' + t.s + '</strong></div>'; }).join('') + '</div>' : '';
      if (g.i >= g.n) {
        var rank = g.teams.slice().sort(function (p, r) { return r.s - p.s; });
        box.innerHTML = '<header class="page__head"><p class="eyebrow">' + esc(q.title) + '</p><h1>' + (rank.length ? esc(rank.length > 1 && rank[0].s === rank[1].s ? 'It’s a tie' : rank[0].n + ' wins') : 'Round over') + '</h1><p>' + plural(g.n, 'question') + '</p></header>' +
          (rank.length ? '<ol class="x-final">' + rank.map(function (t) { return '<li><span>' + esc(t.n) + '</span><strong>' + t.s + '</strong></li>'; }).join('') + '</ol>' : '') +
          '<p class="dacts"><a class="btn btn--solid" href="#/quiz/key/' + q.path + '">Answer key</a><a class="btn" href="#/quiz/t/' + q.path + '">Back to the quiz</a></p>';
        try { localStorage.removeItem(HUB + 'xHost'); } catch (e) {}
        return;
      }
      var x = q.items[g.i], c = rawItem(x.b, x.ch, 'cases', x.id);
      if (!c) { g.i++; hset('xHost', g); return paint(); }
      var v = view({ b: x.b, c: c }), s = v.steps[0], ord = choiceOrder(q.seed, x, s.choices.length);
      box.innerHTML = '<div class="x-host"><div class="x-exbar"><span>' + esc(q.title) + '</span><span>Question ' + (g.i + 1) + ' of ' + g.n + '</span></div>' + board +
        '<div class="x-timer" aria-hidden="true"><span id="qh-bar"></span></div><p class="x-hclock" id="qh-t"></p>' +
        '<div class="card dq"><p class="dq__n">' + tagB(x.b) + '<span>' + esc(chLabel(x.b, x.ch)) + '</span></p>' + (v.stem && v.stem !== s.q ? '<p class="x-stem">' + fmt(x.b, v.stem) + '</p>' : '') +
        '<p class="dq__stem x-big">' + fmt(x.b, s.q) + '</p><ol class="x-hopts" type="A">' + ord.map(function (oi) { return '<li' + (g.shown && oi === s.answer ? ' class="is-ans"' : '') + '>' + fmt(x.b, s.choices[oi]) + '</li>'; }).join('') + '</ol>' +
        (g.shown ? '<div class="dq__why"><p><strong>Answer: ' + LET[ord.indexOf(s.answer)] + '.</strong> ' + fmt(x.b, s.why || '', true) + '</p></div>' +
          (g.teams.length ? '<p class="eyebrow">Who got it?</p><div class="dacts">' + g.teams.map(function (t, k) { return '<button type="button" class="btn btn--solid" data-team="' + k + '">' + esc(t.n) + ' +1</button>'; }).join('') + '<button type="button" class="btn" data-team="-1">No one</button></div>' : '<p class="dacts"><button type="button" class="btn btn--solid" data-team="-1">' + (g.i + 1 < g.n ? 'Next question' : 'Finish') + '</button></p>')
          : '<p class="dacts"><button type="button" class="btn btn--solid" id="qh-show">Reveal the answer</button></p>') +
        '</div><p class="dacts"><button type="button" class="btn btn--small" id="qh-end">End the round now</button></p></div>';
      window.scrollTo(0, 0);
      if (!g.shown) {
        var t0 = Date.now();
        var tick = function () {
          var left = Math.max(0, g.secs - (Date.now() - t0) / 1000), bar = document.getElementById('qh-bar'), tt = document.getElementById('qh-t');
          if (!bar || location.hash.indexOf('#/quiz/host/') !== 0) { stopHost(); return; }
          bar.style.width = (100 * left / g.secs) + '%'; bar.classList.toggle('is-low', left <= 5); tt.textContent = left > 0 ? Math.ceil(left) + ' s' : 'Time!';
          if (left <= 0) stopHost();
        };
        tick(); HOSTT = setInterval(tick, 200);
      }
      var sh = box.querySelector('#qh-show'); if (sh) sh.addEventListener('click', function () { g.shown = true; hset('xHost', g); paint(); });
      box.querySelectorAll('[data-team]').forEach(function (b) { b.addEventListener('click', function () { var k = +b.getAttribute('data-team'); if (k >= 0) g.teams[k].s++; g.i++; g.shown = false; hset('xHost', g); paint(); }); });
      box.querySelector('#qh-end').addEventListener('click', function () { if (!window.confirm('End the round and show the scores?')) return; g.n = g.i; hset('xHost', g); paint(); });
    }
    var go = document.getElementById('qh-go'), rs = document.getElementById('qh-resume');
    function load(fn) { ensure(q.items.map(function (x) { return { b: x.b, ch: x.ch, deck: 'cases' }; })).then(fn); }
    if (rs) rs.addEventListener('click', function () { rs.disabled = true; load(paint); });
    if (go) go.addEventListener('click', function () {
      var names = document.getElementById('qh-teams').value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean).slice(0, 8);
      if (names.length) hset('xHostTeams', names);
      var s = document.querySelector('input[name="qhs"]:checked');
      hset('xHost', { path: q.path, n: q.items.length, i: 0, shown: false, secs: s ? +s.value : 30, teams: names.map(function (n) { return { n: n, s: 0 }; }) });
      go.disabled = true; go.textContent = 'Loading…'; load(paint);
    });
  }

  function quizHtml(a) {
    stopHost();
    if (a[0] === 'edit') return quizEdit();
    if (a[0] === 's') return quizShare(a[1]);
    if (a[0] === 't') return quizLanding(a.slice(1));
    if (a[0] === 'print' || a[0] === 'key') return quizPrint(a.slice(1), a[0] === 'key');
    if (a[0] === 'host') return quizHost(a.slice(1));
    return quizHome();
  }
  function quizAfter(a) {
    var t = 'Monthly quiz builder';
    if (a[0] === 'edit') afterQuizEdit();
    else if (a[0] === 's') { var sq = findQuiz(a[1]); if (sq) { afterQuizShare(sq, sq); t = sq.title; } }
    else if (a[0] === 't') { var q = decodeQuiz(a.slice(1)); if (q && q.items.length) { afterQuizShare(q, null); t = q.title; } }
    else if (a[0] === 'print' || a[0] === 'key') { afterQuizPrint(a.slice(1), a[0] === 'key'); return; }
    else if (a[0] === 'host') { afterQuizHost(a.slice(1)); t = 'Projector round'; }
    else afterQuizHome();
    document.title = t + ' — PsychStudy';
  }

  /* ===================== TOPIC MODE (pass 5c) ===================== */
  /* One topic (a disorder family or theme) across all five books, from data/topics.js (window.PS_TOPICS):
     #/topic                 all topics, with how well you do in each and teach-back prompts due
     #/topic/<id>            overview: one panel per book with its chapters and their high-yield points; mixed quiz
     #/topic/<id>/cards      flashcards from the topic's chapters in every book (due first, then new), rated into each book
     #/topic/<id>/teach      teach it back: explain from memory, reveal the books' high yield, grade yourself (SM-2)
     Hub keys: xTeach {topic:book:prompt -> SM-2 record}, xTopicPrefs {n}. Quiz answers and card ratings go to the books. */
  var TCODE = { d: 'dsm', k: 'kaplan', s: 'stahl', h: 'shea', m: 'mi' }, TORDER = ['dsm', 'kaplan', 'stahl', 'shea', 'mi'];
  function topics() { return window.PS_TOPICS || []; }
  function topicById(id) { var L = topics(); for (var i = 0; i < L.length; i++) if (L[i].id === id) return L[i]; return null; }
  function tChs(t) { var by = {}; Object.keys(TCODE).forEach(function (c) { var b = TCODE[c]; (t[c] || []).forEach(function (ch) { if (CH[b] && CH[b][ch]) (by[b] = by[b] || []).push(ch); }); }); return by; }
  function tBooks(t) { var by = tChs(t); return TORDER.filter(function (b) { return by[b] && by[b].length; }); }
  function tQCount(t) { var by = tChs(t), n = 0; Object.keys(by).forEach(function (b) { by[b].forEach(function (ch) { n += qCount(b, ch); }); }); return n; }
  function cardDecks(b) { return reviewDecksOf(b).filter(function (d) { return d !== BK[b].q; }); }
  function tCardCount(b, ch) { var f = CH[b][ch][3]; return cardDecks(b).reduce(function (s, d) { var v = f[d]; return s + (Array.isArray(v) ? v[1] : typeof v === 'number' ? v : 0); }, 0); }
  function hyFile(b, ch) {
    var K = BK[b].kind, f = CH[b][ch][3];
    if (K === 'companion') { var first = null; Object.keys(f).forEach(function (d) { if (!first && Array.isArray(f[d])) first = f[d][0]; }); return first ? first.replace(/[^\/]+$/, 'highyield.js') : null; }
    if (K === 'mi') return f.file;
    return 'content/selfcheck-' + ch + '.js';
  }
  function loadTopic(t) {
    var by = tChs(t), jobs = [], failed = {};
    Object.keys(by).forEach(function (b) { by[b].forEach(function (ch) { var f = hyFile(b, ch); if (f) jobs.push(loadFile(b, f).catch(function () { failed[b] = 1; })); }); });
    return Promise.all(jobs).then(function () { return Object.keys(failed); });
  }
  /* High yield of one chapter as [{topic, items:[html]}], from the book's own high-yield data. */
  function hyOf(b, ch) {
    var K = BK[b].kind, R = REG[b];
    if (K === 'companion') return ((R.chapters[ch] || {}).highYield || []).map(function (s) { return { topic: s.topic, items: (s.items || []).map(function (x) { return md(x); }) }; });
    if (K === 'mi') {
      var m = null; R.list.forEach(function (x) { if (String(x.id) === String(ch)) m = x; }); if (!m) return [];
      var out = []; if (m.keyMessages && m.keyMessages.length) out.push({ topic: 'Key messages', items: m.keyMessages.map(function (x) { return miHtml(x); }) });
      if (m.highYield && m.highYield.length) out.push({ topic: 'High yield', items: m.highYield.map(function (x) { return miHtml(x); }) });
      return out;
    }
    var g = R.trainer.guides && R.trainer.guides[ch], h = g && g.highYield; if (!h) return [];
    var o = [];
    if (h.mustKnow && h.mustKnow.length) o.push({ topic: 'Must know', items: h.mustKnow.map(esc) });
    if (h.pitfalls && h.pitfalls.length) o.push({ topic: 'Pitfalls', items: h.pitfalls.map(esc) });
    if (h.phrases && h.phrases.length) o.push({ topic: 'Words to use', items: h.phrases.map(function (p) { return typeof p === 'string' ? esc(p) : '“' + esc(p.say) + '”' + (p.when ? ' <span class="muted">' + esc(p.when) + '</span>' : ''); }) });
    return o;
  }
  function hyCount(b, ch) { return hyOf(b, ch).reduce(function (s, x) { return s + x.items.length; }, 0); }
  function chHy(b, ch) { return bookUrl(b, BK[b].hy, ch); }
  function tBack(t) { return qBack(t ? '#/topic/' + t.id : '#/topic', t ? t.name : 'Topic mode'); }
  /* Weak-topic score: the chapter scores from Weak topics, added up over the topic's chapters. */
  function topicScores() {
    var W = weakData(), all = W.ranked.concat(W.thin), by = {}, out = {};
    all.forEach(function (o) { by[o.b + '|' + o.ch] = o; });
    topics().forEach(function (t) { var C = tChs(t), n = 0, miss = 0; Object.keys(C).forEach(function (b) { C[b].forEach(function (ch) { var o = by[b + '|' + ch]; if (o) { n += o.n; miss += o.miss; } }); }); out[t.id] = { n: n, miss: miss }; });
    return out;
  }

  /* --- teach it back: prompts and their SM-2 records --- */
  var TPROMPTS = {
    dsm: [['criteria', 'Explain the diagnostic criteria and specifiers'], ['differential', 'Explain the differential: what else could it be, and how do you tell?']],
    kaplan: [['course', 'Explain the epidemiology, causes and course'], ['treatment', 'Explain the treatment']],
    stahl: [['mechanism', 'Explain the mechanism, and how the drugs work']],
    shea: [['interview', 'How would you interview a patient about it? What would you ask, and what would you watch for?']],
    mi: [['mi', 'How would you use motivational interviewing here?']]
  };
  function tPrompts(t) { var out = []; tBooks(t).forEach(function (b) { (TPROMPTS[b] || []).forEach(function (p) { out.push({ key: t.id + ':' + b + ':' + p[0], b: b, text: p[1] }); }); }); return out; }
  function teachStore() { var S = hget('xTeach', {}); return S && typeof S === 'object' ? S : {}; }
  function teachDue(t) { var S = teachStore(), d = today(); return tPrompts(t).filter(function (p) { return S[p.key] && S[p.key].d <= d; }); }
  function teachNew(t) { var S = teachStore(); return tPrompts(t).filter(function (p) { return !S[p.key]; }); }
  function allTeachDue() { return topics().reduce(function (s, t) { return s + teachDue(t).length; }, 0); }

  /* --- topic list --- */
  function topicHome() {
    var sc = topicScores(), due = allTeachDue();
    return '<div class="wrap page x-page x-tp">' + crumb() +
      '<header class="page__head"><h1>Topic mode</h1><p>Study one disorder or theme across all five books at once: DSM-5-TR criteria, Kaplan, Stahl’s mechanisms and drugs, Shea’s interviewing and MI. Each topic has an overview of every book’s high yield, a mixed quiz, flashcards and a teach-it-back drill.</p></header>' +
      (due ? '<a class="resume" href="#/topic/due"><span class="resume__body"><span class="resume__k">Teach it back</span><span class="resume__t">' + plural(due, 'explanation') + ' due today</span><span class="resume__m">Across your topics</span></span></a>' : '') +
      '<label class="sr-only" for="tp-q">Filter topics</label><input id="tp-q" class="share__input x-tp__q" type="search" placeholder="Filter topics, e.g. lithium, PTSD, delirium" autocomplete="off">' +
      '<div class="x-tps" id="tp-list">' + topics().map(function (t) {
        var C = tChs(t), s = sc[t.id], nq = tQCount(t), td = teachDue(t).length;
        return '<a class="x-tpc" href="#/topic/' + esc(t.id) + '" data-tq="' + esc((t.name + ' ' + (t.also || '')).toLowerCase()) + '"><span class="x-tpc__t">' + esc(t.name) + '</span>' +
          '<span class="x-tpc__b">' + tBooks(t).map(function (b) { return '<span class="x-book">' + dot(b) + esc(BK[b].name) + ' <span class="muted">' + C[b].length + '</span></span>'; }).join('') + '</span>' +
          '<span class="x-tpc__m">' + nq.toLocaleString() + ' questions' + (td ? ' · ' + td + ' to teach back' : '') + '</span>' +
          (s && s.n >= WEAK_MIN ? bar(s.n - s.miss, s.n) : '') + '</a>';
      }).join('') + '</div><p class="note" id="tp-none" hidden>No topic matches. Try a disorder or drug name.</p>' +
      '<p class="note">A topic’s chapters come from each book’s own table of contents; a chapter can belong to more than one topic. Scores come from Weak topics once a topic has ' + WEAK_MIN + ' answers.</p></div>';
  }
  function afterTopicHome() {
    var q = document.getElementById('tp-q'); if (!q) return;
    q.addEventListener('input', function () {
      var v = q.value.trim().toLowerCase(), shown = 0;
      document.querySelectorAll('[data-tq]').forEach(function (a) { var ok = !v || v.split(/\s+/).every(function (w) { return a.getAttribute('data-tq').indexOf(w) >= 0; }); a.hidden = !ok; if (ok) shown++; });
      document.getElementById('tp-none').hidden = shown > 0;
    });
  }

  /* --- one topic --- */
  function topicPage(t) {
    var C = tChs(t), books = tBooks(t), gaps = TORDER.filter(function (b) { return books.indexOf(b) < 0; }), sc = topicScores()[t.id], nq = tQCount(t);
    return '<div class="wrap page x-page x-tp">' + qBack('#/topic', 'Topic mode') +
      '<header class="page__head"><p class="eyebrow">Topic</p><h1>' + esc(t.name) + '</h1><p>' + books.map(function (b) { return esc(BK[b].name) + ' ' + C[b].map(function (ch) { return CH[b][ch][1]; }).join(', '); }).join(' · ') + '</p>' +
      (gaps.length ? '<p class="muted">Not covered in ' + gaps.map(function (b) { return BK[b].name; }).join(', ') + '.</p>' : '') + '</header>' +
      '<section class="card"><h2 class="x-h2">Practice this topic</h2>' +
        (sc && sc.n >= WEAK_MIN ? '<p class="x-tp__sc">Your answers so far: ' + bar(sc.n - sc.miss, sc.n) + ' <span class="muted">' + (sc.n - sc.miss) + ' of ' + sc.n + ' right</span></p>' : '') +
        '<p class="dacts">' + (nq ? [10, 20, 40].filter(function (n, i) { return !i || n <= nq; }).map(function (n, i) { return '<button type="button" class="btn' + (i ? '' : ' btn--solid') + '" data-tquiz="' + Math.min(n, nq) + '">Quiz · ' + Math.min(n, nq) + '</button>'; }).join('') : '') +
        '<a class="btn" href="#/topic/' + esc(t.id) + '/cards">Flashcards</a><a class="btn" href="#/topic/' + esc(t.id) + '/teach">Teach it back' + (teachDue(t).length ? ' · ' + teachDue(t).length + ' due' : '') + '</a></p>' +
        '<p class="note">The quiz mixes single-best-answer questions from every book in this topic (untimed); wrong answers go to each book’s Mistakes.</p></section>' +
      '<div id="tp-panels" aria-live="polite">' + books.map(function (b) { return panel(b, C[b], false); }).join('') + '</div></div>';
  }
  function panel(b, chs, loaded) {
    return '<section class="card x-tpp" data-tpb="' + b + '"><h2 class="x-h2">' + dot(b) + ' ' + esc(BK[b].full) + '</h2>' + chs.map(function (ch) {
      var c = CH[b][ch], hy = loaded ? hyOf(b, ch) : null, nh = hy ? hy.reduce(function (s, x) { return s + x.items.length; }, 0) : 0, nc = tCardCount(b, ch), nq = qCount(b, ch);
      return '<div class="x-tpch"><h3><a href="' + esc(chHy(b, ch)) + '">Ch ' + esc(c[1]) + ' · ' + esc(c[2]) + '</a></h3>' +
        '<p class="muted x-tpch__m">' + [hy ? plural(nh, 'high-yield point') : '', nc ? plural(nc, 'card') : '', nq ? plural(nq, 'question') : ''].filter(Boolean).join(' · ') + '</p>' +
        (hy ? (hy.length ? '<details class="x-tphy"><summary>' + esc(hy.map(function (x) { return x.topic; }).join(' · ')) + '</summary>' + hy.map(function (x) { return '<h4>' + esc(x.topic) + '</h4><ul>' + x.items.map(function (i) { return '<li>' + i + '</li>'; }).join('') + '</ul>'; }).join('') + '<p><a class="btn btn--small" href="' + esc(chHy(b, ch)) + '">Open in ' + esc(BK[b].name) + '</a></p></details>' : '<p class="muted">No high-yield points in this chapter.</p>') : '<p class="muted">Loading high yield…</p>') +
        '</div>';
    }).join('') + '</section>';
  }
  function afterTopicPage(t) {
    var C = tChs(t);
    loadTopic(t).then(function (bad) {
      var box = document.getElementById('tp-panels'); if (!box) return;
      box.innerHTML = (bad.length ? '<p class="callout x-warn">Could not load ' + bad.map(function (b) { return BK[b].name; }).join(', ') + '. You may be offline: download it on the <a href="#/books/offline">Books page</a>.</p>' : '') +
        tBooks(t).map(function (b) { return panel(b, C[b], bad.indexOf(b) < 0); }).join('');
    });
    document.querySelectorAll('[data-tquiz]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var cur = hget('xExam', null);
        if (cur && !cur.done && !window.confirm('You have an exam in progress. Start this quiz and drop it?')) return;
        btn.disabled = true; btn.textContent = 'Loading…';
        buildExam({ chs: C, n: +btn.getAttribute('data-tquiz'), timed: false, kind: 'topic', topic: { id: t.id, name: t.name } }).then(function (ex) {
          if (!ex.items.length) { btn.textContent = 'Could not load (offline?)'; return; }
          hset('xExam', ex); location.hash = '#/exam/go';
        });
      });
    });
  }

  /* --- topic flashcards: the review screen, fed with this topic's cards --- */
  function topicCards(t) {
    var P = hget('xTopicPrefs', null) || {}, n = P.n || 20;
    return '<div class="wrap page x-page x-tp">' + tBack(t) +
      '<header class="page__head"><p class="eyebrow">Flashcards</p><h1>' + esc(t.name) + '</h1><p>Cards from this topic’s chapters in ' + tBooks(t).map(function (b) { return BK[b].name; }).join(', ') + ': cards due first, then cards you have not seen. Ratings are saved in each book, as in Daily review.</p></header>' +
      '<section class="card"><fieldset class="setting"><legend>How many</legend><div class="seg">' + [10, 20, 40].map(function (x) { return '<label><input type="radio" name="tcn" value="' + x + '"' + (x === n ? ' checked' : '') + '><span>' + x + '</span></label>'; }).join('') + '</div></fieldset>' +
      '<p class="dacts"><button type="button" class="btn btn--solid" id="tc-go">Start</button></p></section><div id="x-area" aria-live="polite"></div></div>';
  }
  function afterTopicCards(t) {
    var go = document.getElementById('tc-go'); if (!go) return;
    if (REV && REV.topic === t.id) { drawReview(); }
    go.addEventListener('click', function () {
      var s = document.querySelector('input[name="tcn"]:checked'), n = s ? +s.value : 20;
      hset('xTopicPrefs', { n: n });
      var C = tChs(t), refs = [];
      Object.keys(C).forEach(function (b) { C[b].forEach(function (ch) { cardDecks(b).forEach(function (d) { if (BK[b].kind !== 'companion' || CH[b][ch][3][d]) refs.push({ b: b, ch: ch, deck: d }); }); }); });
      REV = { queue: [], done: 0, right: 0, loading: true, failed: [], topic: t.id };
      drawReview();
      ensure(refs).then(function (failed) {
        var due = [], fresh = [], d0 = today(), now = endOfDay();
        refs.forEach(function (rf) {
          var b = rf.b, S = srsOf(b), ids;
          if (BK[b].kind === 'companion') ids = ((REG[b].chapters[rf.ch] || {})[rf.deck] || []).map(function (x) { return x.id; });
          else if (BK[b].kind === 'mi') ids = (function () { var m = null; REG.mi.list.forEach(function (x) { if (String(x.id) === rf.ch) m = x; }); return m ? (m[rf.deck] || []).map(function (x) { return x.id; }) : []; })();
          else ids = sheaItems(rf.ch, rf.deck);
          ids.forEach(function (id) {
            var r = { b: b, ch: rf.ch, deck: rf.deck, id: id }, s = S[cardKey(r)];
            if (!s) { r.fresh = true; fresh.push(r); } else if (b === 'shea' ? s.due <= now : s.d <= d0) due.push(r);
          });
        });
        var pick = shuffle(due).slice(0, n); pick = pick.concat(shuffle(fresh).slice(0, n - pick.length));
        REV.queue = pick.map(function (r) { r.c = rawItem(r.b, r.ch, r.deck, r.id); return r; }).filter(function (r) { return r.c; });
        REV.failed = failed; REV.loading = false; REV.total = REV.queue.length;
        drawReview();
      });
    });
  }

  /* --- teach it back --- */
  var TEACH = null;   // { t, queue:[prompt], done, shown }
  function topicTeach(t) {
    var S = teachStore(), P = t ? tPrompts(t) : [], d0 = today();
    return '<div class="wrap page x-page x-tp">' + (t ? tBack(t) : qBack('#/topic', 'Topic mode')) +
      '<header class="page__head"><p class="eyebrow">Teach it back</p><h1>' + esc(t ? t.name : 'Due today') + '</h1><p>Explain it out loud or in writing as if teaching a first year, then compare with the books’ high yield and grade yourself. Each prompt comes back on a spaced schedule: sooner if you missed it, later if you got it.</p></header>' +
      (t ? '<section class="card"><h2 class="x-h2">Prompts</h2><ul class="x-tpl">' + P.map(function (p) {
        var s = S[p.key];
        return '<li>' + tagB(p.b) + ' <span>' + esc(p.text) + '</span> <span class="muted">' + (!s ? 'new' : s.d <= d0 ? 'due' : 'next ' + esc(fmtDate(s.d * 864e5 + 432e5))) + '</span></li>';
      }).join('') + '</ul><p class="dacts"><button type="button" class="btn btn--solid" id="tt-go">Start</button></p></section>' : '') +
      '<div id="tt-area" aria-live="polite"></div></div>';
  }
  function startTeach(t) {
    var list;
    if (t) { var due = teachDue(t), fresh = teachNew(t); list = due.concat(fresh); if (!list.length) list = tPrompts(t); list = list.map(function (p) { p.t = t; return p; }); }
    else { list = []; topics().forEach(function (x) { teachDue(x).forEach(function (p) { p.t = x; list.push(p); }); }); }
    TEACH = { queue: list, done: 0, shown: false, topic: t ? t.id : 'due' };
    var need = {}; list.forEach(function (p) { need[p.t.id] = p.t; });
    var area = document.getElementById('tt-area'); if (area) area.innerHTML = '<div class="card dq"><p>Loading…</p></div>';
    Promise.all(Object.keys(need).map(function (k) { return loadTopic(need[k]); })).then(drawTeach);
  }
  function drawTeach() {
    var area = document.getElementById('tt-area'); if (!area || !TEACH) return;
    var p = TEACH.queue[0];
    if (!p) { area.innerHTML = '<div class="card dq"><h2>' + (TEACH.done ? 'Done' : 'Nothing due') + '</h2><p>' + (TEACH.done ? plural(TEACH.done, 'explanation') + ' graded.' : 'No teach-back prompts are due. Open a topic and start its prompts.') + '</p><p class="dacts"><a class="btn btn--solid" href="#/topic">All topics</a></p></div>'; return; }
    var chs = tChs(p.t)[p.b] || [], S = teachStore()[p.key];
    area.innerHTML = '<div class="card dq"><p class="x-prog">' + TEACH.queue.length + ' left · ' + TEACH.done + ' done</p><p class="dq__n">' + tagB(p.b) + '<span>' + esc(p.t.name) + '</span></p>' +
      '<p class="dq__stem x-big">' + esc(p.text) + '</p>' +
      '<label class="share__label" for="tt-txt">Your explanation (type, or use your keyboard’s dictation)</label><textarea id="tt-txt" class="share__input x-tt__txt" rows="5">' + esc(TEACH.draft || '') + '</textarea>' +
      (TEACH.shown ? '<div class="x-tt__src"><p class="eyebrow">What ' + esc(BK[p.b].name) + ' says</p>' + chs.map(function (ch) {
          var hy = hyOf(p.b, ch);
          return '<h3><a href="' + esc(chHy(p.b, ch)) + '">Ch ' + esc(CH[p.b][ch][1]) + ' · ' + esc(CH[p.b][ch][2]) + '</a></h3>' + (hy.length ? hy.map(function (x) { return '<details class="x-tphy"><summary>' + esc(x.topic) + ' <span class="muted">(' + x.items.length + ')</span></summary><ul>' + x.items.map(function (i) { return '<li>' + i + '</li>'; }).join('') + '</ul></details>'; }).join('') : '<p class="muted">High yield could not be loaded (offline?). Open the chapter instead.</p>');
        }).join('') + '</div>' +
        '<div class="drate x-rate x-rate--3" role="group" aria-label="How did you do?">' + [[3, 'Got it'], [2, 'Partly'], [1, 'Missed']].map(function (g) { return '<button type="button" class="btn drate__b drate__b--' + (g[0] === 3 ? 4 : g[0] === 1 ? 1 : 2) + '" data-tg="' + g[0] + '">' + g[1] + '<small>' + ivLabel(srsNext(S, g[0]).i) + '</small></button>'; }).join('') + '</div>'
        : '<p class="dacts"><button type="button" class="btn btn--solid" id="tt-show">Show what the book says</button></p>') + '</div>';
    var txt = area.querySelector('#tt-txt'); txt.addEventListener('input', function () { TEACH.draft = txt.value; });
    var sh = area.querySelector('#tt-show'); if (sh) sh.addEventListener('click', function () { TEACH.shown = true; drawTeach(); var f = area.querySelector('[data-tg="3"]'); if (f) f.scrollIntoView({ block: 'nearest' }); });
    area.querySelectorAll('[data-tg]').forEach(function (b) {
      b.addEventListener('click', function () {
        var g = +b.getAttribute('data-tg'), St = teachStore(); St[p.key] = srsNext(St[p.key], g); hset('xTeach', St); daily('c');
        TEACH.queue.shift(); TEACH.done++; TEACH.shown = false; TEACH.draft = '';
        if (g === 1) TEACH.queue.splice(Math.min(2, TEACH.queue.length), 0, p);
        drawTeach(); var top = document.getElementById('tt-area'); if (top && top.getBoundingClientRect().top < 0) top.scrollIntoView();
      });
    });
  }
  function afterTopicTeach(t) {
    if (TEACH && TEACH.topic === (t ? t.id : 'due')) { drawTeach(); }
    else if (!t) startTeach(null);
    var go = document.getElementById('tt-go'); if (go) go.addEventListener('click', function () { startTeach(t); });
  }

  function topicHtml(a) {
    if (!a[0]) return topicHome();
    if (a[0] === 'due') return topicTeach(null);
    var t = topicById(a[0]);
    if (!t) return '<div class="wrap page x-page">' + qBack('#/topic', 'Topic mode') + '<header class="page__head"><h1>Topic not found</h1><p><a href="#/topic">See all topics</a>.</p></header></div>';
    if (a[1] === 'cards') return topicCards(t);
    if (a[1] === 'teach') return topicTeach(t);
    return topicPage(t);
  }
  function topicAfter(a) {
    var t = a[0] && a[0] !== 'due' ? topicById(a[0]) : null;
    if (a[1] !== 'cards' && REV && REV.topic) REV = null;
    if (a[1] !== 'teach' && a[0] !== 'due') TEACH = null;
    if (!a[0]) afterTopicHome();
    else if (a[0] === 'due') afterTopicTeach(null);
    else if (t && a[1] === 'cards') afterTopicCards(t);
    else if (t && a[1] === 'teach') afterTopicTeach(t);
    else if (t) afterTopicPage(t);
    document.title = (t ? t.name : 'Topic mode') + ' — PsychStudy';
  }

  /* ===================== BOARD COUNTDOWN AND PLAN (pass 5c) ===================== */
  /* #/board: days to the Philippine board exam and a week-by-week plan to it, built from the topics (data/topics.js) so
     each week studies one disorder family across the chosen books. Kaplan is the core; Stahl is a switch (on, like the
     Board exam, until the program confirms the board covers it); DSM-5-TR chapters can be added. The last weeks are
     kept for review (board exams, Mistakes, Weak topics). Hub keys: board {date, start, stahl, dsm, skip:[b|ch]},
     boardDone {b|ch: time}. The exam date is never guessed: the resident enters it from the official announcement. */
  var BCODE = { kaplan: 'k', stahl: 's', dsm: 'd' };
  function bPrefs() { var p = hget('board', null) || {}; return { date: p.date || '', start: p.start || '', stahl: p.stahl !== false, dsm: !!p.dsm, skip: p.skip || [] }; }
  function bDone() { var d = hget('boardDone', {}); return d && typeof d === 'object' ? d : {}; }
  function dayOf(iso) { var p = String(iso).split('-'); return p.length === 3 ? Math.floor(Date.UTC(+p[0], +p[1] - 1, +p[2]) / 864e5) : null; }
  function isoOf(day) { var d = new Date(day * 864e5); return d.getUTCFullYear() + '-' + ('0' + (d.getUTCMonth() + 1)).slice(-2) + '-' + ('0' + d.getUTCDate()).slice(-2); }
  function mondayOf(day) { return day - ((new Date(day * 864e5).getUTCDay() + 6) % 7); }
  function fmtDay(day, long) { try { return new Date(day * 864e5).toLocaleDateString(undefined, long ? { weekday: 'short', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' } : { month: 'short', day: 'numeric', timeZone: 'UTC' }); } catch (e) { return isoOf(day); } }
  function chWeight(b, ch) { var f = CH[b][ch][3], n = 0; Object.keys(f).forEach(function (d) { var v = f[d]; n += Array.isArray(v) ? v[1] : typeof v === 'number' ? v : 0; }); return n || 1; }
  /* Study units in plan order: one per topic (Kaplan order), each with the not-yet-planned chapters of the chosen books. */
  function bUnits(P) {
    var books = ['kaplan'].concat(P.stahl ? ['stahl'] : []).concat(P.dsm ? ['dsm'] : []), seen = {}, units = [];
    function kIdx(t) { var k = t.k || []; return k.length ? Math.min.apply(null, k.map(function (c) { return chIdx('kaplan', c); })) : 999; }
    topics().slice().sort(function (a, b) { return kIdx(a) - kIdx(b); }).forEach(function (t) {
      var chs = [];
      books.forEach(function (b) { (t[BCODE[b]] || []).forEach(function (ch) { var k = b + '|' + ch; if (CH[b][ch] && !seen[k]) { seen[k] = 1; chs.push({ b: b, ch: ch, w: chWeight(b, ch) }); } }); });
      if (chs.length) units.push({ t: t, chs: chs, w: chs.reduce(function (s, c) { return s + c.w; }, 0) });
    });
    return units;
  }
  function bPlan(P) {
    var exam = dayOf(P.date), t0 = today(); if (exam == null) return null;
    var start = P.start ? dayOf(P.start) : mondayOf(t0); if (start == null || start > exam) start = mondayOf(t0);
    var nWeeks = Math.max(1, Math.ceil((exam - start) / 7)), reviewW = nWeeks >= 12 ? Math.min(4, Math.round(nWeeks * 0.15)) : nWeeks >= 6 ? 2 : nWeeks >= 3 ? 1 : 0, studyW = nWeeks - reviewW;
    var skip = {}; P.skip.forEach(function (k) { skip[k] = 1; });
    var units = bUnits(P).map(function (u) { u.chs = u.chs.filter(function (c) { return !skip[c.b + '|' + c.ch]; }); u.w = u.chs.reduce(function (s, c) { return s + c.w; }, 0); return u; }).filter(function (u) { return u.chs.length; });
    var total = units.reduce(function (s, u) { return s + u.w; }, 0), acc = 0, weeks = [];
    for (var i = 0; i < nWeeks; i++) weeks.push({ no: i + 1, from: start + i * 7, to: Math.min(start + i * 7 + 6, exam), units: [], review: i >= studyW });
    /* chapters go to weeks by running weight (book order within each topic), so a large topic spills into the next week;
       within a week, the chapters of one topic stay together under that topic */
    units.forEach(function (u) {
      u.chs.forEach(function (c) {
        var g = Math.max(0, Math.min(studyW - 1, Math.floor((acc + c.w / 2) / (total / Math.max(1, studyW))))), W = weeks[g], last = W.units[W.units.length - 1];
        if (!last || last.t !== u.t) { last = { t: u.t, chs: [] }; W.units.push(last); }
        last.chs.push(c); acc += c.w;
      });
    });
    return { exam: exam, start: start, weeks: weeks, studyW: studyW, reviewW: reviewW, skipped: P.skip.length };
  }
  function curWeek(plan) { var t = today(); for (var i = 0; i < plan.weeks.length; i++) if (t >= plan.weeks[i].from && t <= plan.weeks[i].to) return plan.weeks[i]; return null; }
  function planChs(plan) { var out = []; plan.weeks.forEach(function (w) { w.units.forEach(function (u) { u.chs.forEach(function (c) { out.push(c.b + '|' + c.ch); }); }); }); return out; }
  function boardStatus() {
    var P = bPrefs(), plan = bPlan(P); if (!plan) return null;
    var D = bDone(), all = planChs(plan), done = all.filter(function (k) { return D[k]; }).length, t = today(), due = 0;
    plan.weeks.forEach(function (w) { if (w.to < t) w.units.forEach(function (u) { due += u.chs.length; }); });
    return { days: Math.max(0, plan.exam - t), done: done, total: all.length, behind: Math.max(0, due - done), plan: plan };
  }
  function boardHome() {
    var P = bPrefs(), plan = bPlan(P);
    if (!plan) return boardSetup(P, true);
    var D = bDone(), st = boardStatus(), cw = curWeek(plan), past = plan.exam < today();
    function chLine(c) {
      var k = c.b + '|' + c.ch;
      return '<li><label class="check"><input type="checkbox" data-bd="' + esc(k) + '"' + (D[k] ? ' checked' : '') + '><span>' + tagB(c.b) + ' <a href="' + esc(chHy(c.b, c.ch)) + '">Ch ' + esc(CH[c.b][c.ch][1]) + ' · ' + esc(CH[c.b][c.ch][2]) + '</a></span></label></li>';
    }
    function weekHtml(w) {
      var on = cw && cw.no === w.no, n = 0, d = 0; w.units.forEach(function (u) { u.chs.forEach(function (c) { n++; if (D[c.b + '|' + c.ch]) d++; }); });
      return '<section class="card x-bw' + (on ? ' is-now' : '') + (w.to < today() ? ' is-past' : '') + '" id="bw' + w.no + '"><h2 class="x-h2">Week ' + w.no + ' <span class="muted">' + esc(fmtDay(w.from)) + ' – ' + esc(fmtDay(w.to)) + '</span>' + (on ? ' <span class="x-now">This week</span>' : '') + '</h2>' +
        (w.review ? '<p>Review week: a timed board exam, your mistakes and your weakest topics.</p><p class="dacts"><a class="btn btn--small btn--solid" href="#/exam">Board exam</a><a class="btn btn--small" href="#/mistakes">Mistakes</a><a class="btn btn--small" href="#/weak">Weak topics</a></p>'
          : (n ? '<p class="muted x-bw__m">' + d + ' of ' + plural(n, 'chapter') + ' done</p>' : '<p class="muted">Catch-up week.</p>') + w.units.map(function (u) {
            return '<div class="x-bu"><h3><a href="#/topic/' + esc(u.t.id) + '">' + esc(u.t.name) + '</a></h3><ul class="x-bul">' + u.chs.map(chLine).join('') + '</ul><p class="dacts x-bu__a"><a class="btn btn--small" href="#/topic/' + esc(u.t.id) + '">Topic overview</a><a class="btn btn--small" href="#/topic/' + esc(u.t.id) + '/teach">Teach it back</a></p></div>';
          }).join('')) + '</section>';
    }
    return '<div class="wrap page x-page x-bd">' + crumb() +
      '<header class="page__head"><h1>Board countdown and plan</h1><p>Philippine board exam on ' + esc(fmtDay(plan.exam, true)) + '. Kaplan-focused' + (P.stahl ? ', with Stahl' : '') + (P.dsm ? ', with DSM-5-TR' : '') + '; each week takes one or two topics through every chosen book, and the last ' + plural(plan.reviewW, 'week') + ' are for review.</p></header>' +
      '<div class="x-bcount"><div><strong>' + st.days + '</strong><span>' + (st.days === 1 ? 'day' : 'days') + ' to the exam</span></div>' +
        (cw ? '<div><strong>' + cw.no + '/' + plan.weeks.length + '</strong><span>plan week' + (cw.review ? ' (review)' : '') + '</span></div>' : '') +
        '<div><strong>' + st.done + '/' + st.total + '</strong><span>chapters done</span></div>' +
        '<div><strong>' + (st.behind ? st.behind : '✓') + '</strong><span>' + (st.behind ? plural(st.behind, 'chapter') + ' behind' : 'on track') + '</span></div></div>' +
      (past ? '<p class="callout">The exam date has passed. Set the next one in <a href="#/board/setup">Plan settings</a>.</p>' : '') +
      '<p class="dacts"><a class="btn btn--small" href="#/board/setup">Plan settings</a><button type="button" class="btn btn--small" id="bd-restart">Restart from this week</button>' + (cw ? '<a class="btn btn--small" href="#bw' + cw.no + '" id="bd-jump">Go to this week</a>' : '') + '</p>' +
      (plan.skipped ? '<p class="note">' + plural(plan.skipped, 'chapter') + ' you had already done when you restarted are left out of the weeks below.</p>' : '') +
      plan.weeks.map(weekHtml).join('') +
      '<p class="note">Ticks are saved on this device. The plan never adds study content of its own: each chapter link opens the book’s high yield.</p></div>';
  }
  function boardSetup(P, first) {
    return '<div class="wrap page x-page x-bd">' + (first ? crumb() : qBack('#/board', 'Board countdown and plan')) +
      '<header class="page__head"><h1>' + (first ? 'Board countdown and plan' : 'Plan settings') + '</h1><p>Enter the date of the Philippine board exam from the official announcement, and the plan spreads Kaplan (and the books you add) over the weeks until then, topic by topic, with review weeks at the end.</p></header>' +
      '<section class="card"><label class="share__label" for="bd-date">Exam date</label><input id="bd-date" class="share__input x-bd__date" type="date" value="' + esc(P.date) + '" min="' + isoOf(today()) + '">' +
      '<fieldset class="setting x-bd__books"><legend>Books</legend>' +
        '<label class="check"><input type="checkbox" checked disabled> <span><b>Kaplan & Sadock’s Synopsis</b>: the core of the board exam (always included)</span></label>' +
        '<label class="check"><input type="checkbox" id="bd-stahl"' + (P.stahl ? ' checked' : '') + '> <span><b>Stahl</b>: included until your program confirms whether the board covers it; untick it if not</span></label>' +
        '<label class="check"><input type="checkbox" id="bd-dsm"' + (P.dsm ? ' checked' : '') + '> <span><b>DSM-5-TR</b>: add its chapters to the same topics</span></label></fieldset>' +
      '<p class="dacts"><button type="button" class="btn btn--solid" id="bd-save">' + (first ? 'Make my plan' : 'Save') + '</button></p><p class="note" id="bd-msg" aria-live="polite"></p></section></div>';
  }
  function afterBoard(a, rerender) {
    var save = document.getElementById('bd-save');
    if (save) save.addEventListener('click', function () {
      var d = document.getElementById('bd-date').value, P = bPrefs();
      if (!d || dayOf(d) == null || dayOf(d) <= today()) { document.getElementById('bd-msg').textContent = 'Enter an exam date after today.'; return; }
      P.date = d; P.stahl = document.getElementById('bd-stahl').checked; P.dsm = document.getElementById('bd-dsm').checked;
      if (!P.start) P.start = isoOf(mondayOf(today()));
      hset('board', P); if (location.hash === '#/board') rerender(); else location.hash = '#/board';
    });
    document.querySelectorAll('[data-bd]').forEach(function (c) {
      c.addEventListener('change', function () { var D = bDone(), k = c.getAttribute('data-bd'); if (c.checked) D[k] = Date.now(); else delete D[k]; hset('boardDone', D); });
    });
    var rs = document.getElementById('bd-restart');
    if (rs) rs.addEventListener('click', function () {
      if (!window.confirm('Spread the chapters you have not ticked over the weeks from this week to the exam? Your ticks are kept.')) return;
      var P = bPrefs(), D = bDone(); P.start = isoOf(mondayOf(today()));
      P.skip = bUnits(P).reduce(function (o, u) { u.chs.forEach(function (c) { if (D[c.b + '|' + c.ch]) o.push(c.b + '|' + c.ch); }); return o; }, []);
      hset('board', P); rerender();
    });
    var j = document.getElementById('bd-jump');
    if (j) j.addEventListener('click', function (e) { e.preventDefault(); var el = document.getElementById(j.getAttribute('href').slice(1)); if (el) { el.scrollIntoView({ block: 'start' }); window.scrollBy(0, -70); } });
    document.title = 'Board countdown and plan — PsychStudy';
  }

  /* ===================== STREAK AND DAILY GOAL (pass 6b) ===================== */
  /* #/goal. The counting lives in js/app.js (window.PS_DAILY) so the home strip needs no module load. */
  var SRCNAME = { ps: 'PsychStudy screens (review, exams, quizzes, drills, Drugs)', kaplan: 'Kaplan', stahl: 'Stahl', dsm: 'DSM-5-TR', shea: 'Shea', mi: 'Motivational Interviewing' };
  function goalHtml() {
    var DL = window.PS_DAILY; if (!DL) return '<div class="wrap page x-page">' + crumb() + '<p>Not available.</p></div>';
    var S = DL.stats(), p = Math.min(100, Math.round(S.today / S.goal * 100)), t = S.day;
    var parts = DL.SRC.filter(function (k) { return S.parts[k]; });
    var start = mondayOf(t) - 28, cells = '';
    for (var d = start; d < start + 35; d++) {
      var n = DL.sum(S.days[d]), fut = d > t, cls = fut ? 'is-fut' : n >= S.goal ? 'is-met' : n ? 'is-some' : 'is-none';
      cells += '<li class="x-gc ' + cls + (d === t ? ' is-today' : '') + '"' + (fut ? ' aria-hidden="true"' : ' aria-label="' + esc(fmtDay(d, true)) + ': ' + n + (n >= S.goal ? ', goal reached' : '') + '"') + '><span>' + new Date(d * 864e5).getUTCDate() + '</span></li>';
    }
    return '<div class="wrap page x-page x-goal">' + crumb() +
      '<header class="page__head"><h1>Streak and daily goal</h1><p>Every flashcard you rate and every question you answer counts toward today, in PsychStudy and inside the books. Reach your goal on consecutive days to build a streak.</p></header>' +
      '<div class="x-bcount"><div><strong>' + S.today + '/' + S.goal + '</strong><span>today' + (S.met ? ': goal reached' : '') + '</span></div>' +
        '<div><strong>' + S.streak + '</strong><span>' + (S.streak === 1 ? 'day' : 'days') + ' in a row' + (S.streak && !S.met ? '; reach today’s goal to keep it' : '') + '</span></div>' +
        '<div><strong>' + S.best + '</strong><span>best streak</span></div></div>' +
      '<section class="card"><h2 class="x-h2">Today</h2><span class="x-gl__bar" role="progressbar" aria-valuemin="0" aria-valuemax="' + S.goal + '" aria-valuenow="' + Math.min(S.today, S.goal) + '" aria-label="Today’s goal"><span style="width:' + p + '%"></span></span>' +
        '<p class="muted">' + (S.met ? 'Goal reached. Anything more is a bonus.' : (S.goal - S.today) + ' more to reach your goal of ' + S.goal + '.') + '</p>' +
        (parts.length ? '<ul class="x-gl__parts">' + parts.map(function (k) { return '<li><span>' + esc(SRCNAME[k]) + '</span><b>' + S.parts[k] + '</b></li>'; }).join('') + '</ul>' : '') +
        '<p class="dacts"><a class="btn btn--solid" href="#/review">Daily review</a><a class="btn" href="#/exam">Board exam</a><a class="btn" href="#/mistakes">Mistakes</a></p></section>' +
      '<section class="card"><h2 class="x-h2">Your daily goal</h2><p class="muted">Cards rated plus questions answered per day.' + (S.set ? '' : ' It starts at 20; choose what fits your rotation.') + '</p>' +
        '<fieldset class="setting"><legend class="sr-only">Daily goal</legend><div class="seg">' + DL.GOALS.map(function (g) { return '<label><input type="radio" name="xgoal" value="' + g + '"' + (g === S.goal ? ' checked' : '') + '><span>' + g + '</span></label>'; }).join('') + '</div></fieldset>' +
        '<p class="x-gl__own"><label for="x-goal-n">Or your own number</label> <input id="x-goal-n" class="share__input" type="number" min="1" max="500" inputmode="numeric" value="' + (DL.GOALS.indexOf(S.goal) < 0 ? S.goal : '') + '"> <button type="button" class="btn btn--small" id="x-goal-set">Set</button></p>' +
        '<p class="note">Changing the goal also re-scores past days, so your streak follows the new goal.</p></section>' +
      '<section class="card"><h2 class="x-h2">Last five weeks</h2><ol class="x-gcal__h" aria-hidden="true">' + ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(function (w) { return '<li>' + w + '</li>'; }).join('') + '</ol>' +
        '<ol class="x-gcal">' + cells + '</ol>' +
        '<p class="x-gcal__key"><span><i class="x-gc is-met"></i>Goal reached</span><span><i class="x-gc is-some"></i>Some study</span><span><i class="x-gc is-none"></i>None</span></p></section>' +
      '<p class="note">What counts: ratings and answers in PsychStudy’s own screens; flashcards rated inside the Kaplan, Stahl and Shea sections; Kaplan and Stahl exam and quiz answers; every DSM-5-TR answer and rating; MI flashcards and quiz answers. Shea quiz answers inside Shea are not dated by the book, so they do not count. Everything stays on this device.</p></div>';
  }
  function goalAfter(rerender) {
    var DL = window.PS_DAILY; if (!DL) return;
    document.querySelectorAll('input[name="xgoal"]').forEach(function (c) { c.addEventListener('change', function () { DL.setGoal(+c.value); rerender(); }); });
    var b = document.getElementById('x-goal-set'), n = document.getElementById('x-goal-n');
    function set() { var v = +n.value; if (v >= 1 && v <= 500) { DL.setGoal(v); rerender(); } else n.focus(); }
    if (b) b.addEventListener('click', set);
    if (n) n.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); set(); } });
  }

  /* ===================== CONFIDENCE, MISTAKE NOTEBOOK, READINESS MAP (pass 7a) ===================== */
  /* Confidence uses DSM-5-TR's own scale and log format: c 0 Guess, 1 Unsure, 2 Sure; per question {n, ok, t, c,
     fc (sure but wrong), lg (guessed but right)}. Hub keys: xConfOn (ask "How sure?", default on), xConf (that log for
     every book, key b|ch|deck|id, last 2000), xLucky (right answers that were guesses, waiting for a recheck).
     DSM questions answered here also go into DSM's own dsm:v1:log (not its activity log, which the daily count reads). */
  var CONF = [[0, 'Guess'], [1, 'Unsure'], [2, 'Sure']];
  function confOn() { return hget('xConfOn', true) !== false; }
  function rKey(r) { return r.b + '|' + r.ch + '|' + r.deck + '|' + r.id; }
  function confWord(c) { return c === 0 ? 'Guess' : c === 1 ? 'Unsure' : c === 2 ? 'Sure' : ''; }
  function confRow(c) {
    return '<div class="x-conf" role="group" aria-label="How sure are you?"><span class="x-conf__l">How sure?</span>' + CONF.map(function (x) {
      return '<button type="button" class="x-conf__b' + (c === x[0] ? ' is-on' : '') + '" data-conf="' + x[0] + '" aria-pressed="' + (c === x[0]) + '">' + x[1] + '</button>';
    }).join('') + '</div>';
  }
  function confUpd(l, ok, c) {
    l.n = (l.n || 0) + 1; if (ok) l.ok = (l.ok || 0) + 1; else l.ok = l.ok || 0; l.t = Date.now();
    if (c === 0 || c === 1 || c === 2) {
      l.c = c;
      if (c === 2 && !ok) l.fc = (l.fc || 0) + 1;
      if (c === 0 && ok) l.lg = (l.lg || 0) + 1;
      if (c === 2 && ok && l.fc) l.fc = Math.max(0, l.fc - 1);
    } else delete l.c;
    return l;
  }
  function logConf(r, ok, c) {
    var has = c === 0 || c === 1 || c === 2;
    if (r.b === 'dsm') { var L = bget('dsm', 'log', {}) || {}, dk = cardKey(r); L[dk] = confUpd(L[dk] || { n: 0, ok: 0 }, ok, c); bset('dsm', 'log', L); }
    if (!has) return;
    var C = hget('xConf', {}) || {}, k = rKey(r); C[k] = confUpd(C[k] || { n: 0, ok: 0 }, ok, c);
    var ks = Object.keys(C); if (ks.length > 2000) ks.sort(function (a, b) { return (C[a].t || 0) - (C[b].t || 0); }).slice(0, ks.length - 2000).forEach(function (x) { delete C[x]; });
    hset('xConf', C);
    var LK = hget('xLucky', {}) || {};
    if (ok && c === 0) LK[k] = { b: r.b, ch: r.ch, d: r.deck, id: r.id, t: Date.now() }; else delete LK[k];
    hset('xLucky', LK);
  }
  function luckyRefs() {
    var LK = hget('xLucky', {}) || {};
    return Object.keys(LK).map(function (k) { var x = LK[k]; return { b: x.b, ch: x.ch, deck: x.d, id: x.id, t: x.t || 0, n: 1 }; })
      .filter(function (r) { return BK[r.b] && CH[r.b][r.ch]; }).sort(function (a, b) { return b.t - a.t; });
  }
  function luckyCard() {
    var n = luckyRefs().length;
    return '<div class="card x-mkb x-mkb--lucky"><span class="x-dot x-dot--lucky" aria-hidden="true"></span><div class="x-mkb__b"><h2>Lucky guesses</h2><p class="muted">' + (n ? plural(n, 'question') + ' you got right by guessing' : 'Right answers you mark “Guess” come here to recheck') + '</p></div>' + (n ? '<a class="btn btn--small" href="#/mistakes/go/lucky">Recheck</a>' : '') + '</div>';
  }
  /* Results page: how sure you were, as a small table (numbers carry the meaning; the bars only echo them). */
  function confSummary(items) {
    var T = { 0: { n: 0, ok: 0 }, 1: { n: 0, ok: 0 }, 2: { n: 0, ok: 0 } }, any = 0, fc = 0, lg = 0;
    items.forEach(function (x) { if (x.c == null || x.a == null) return; any++; T[x.c].n++; if (x.ok) T[x.c].ok++; if (x.c === 2 && !x.ok) fc++; if (x.c === 0 && x.ok) lg++; });
    if (!any) return '';
    return '<h2 class="x-h2">How sure you were</h2><div class="table-wrap"><table class="x-table"><thead><tr><th scope="col">You said</th><th scope="col">Right</th><th scope="col">Score</th></tr></thead><tbody>' +
      [2, 1, 0].filter(function (c) { return T[c].n; }).map(function (c) { return '<tr><th scope="row"><span class="x-cf x-cf--' + c + '">' + confWord(c) + '</span></th><td>' + T[c].ok + ' of ' + T[c].n + '</td><td>' + bar(T[c].ok, T[c].n) + '</td></tr>'; }).join('') +
      '</tbody></table></div><p class="note">' + (fc ? plural(fc, 'answer') + ' you were sure of ' + (fc === 1 ? 'was' : 'were') + ' wrong: these cost the most marks on the day. ' : '') +
      (lg ? plural(lg, 'lucky guess', 'lucky guesses') + ' (right, but guessed) ' + (lg === 1 ? 'is' : 'are') + ' waiting in <a href="#/mistakes">Mistakes › Lucky guesses</a> to recheck.' : '') + '</p>';
  }
  /* Weak topics: lucky guesses and falsely confident answers, by chapter. */
  function confWeakCard() {
    var C = hget('xConf', {}) || {}, by = {}, fcN = 0;
    Object.keys(C).forEach(function (k) {
      var l = C[k], p = k.split('|'); if (!l.fc || !BK[p[0]] || !CH[p[0]][p[1]]) return;
      fcN += l.fc; var o = by[p[0] + '|' + p[1]] || (by[p[0] + '|' + p[1]] = { b: p[0], ch: p[1], n: 0 }); o.n += l.fc;
    });
    var lk = luckyRefs().length; if (!fcN && !lk) return '';
    var top = Object.keys(by).map(function (k) { return by[k]; }).sort(function (a, b) { return b.n - a.n; }).slice(0, 5);
    return '<section class="card x-cfw"><h2 class="x-h2">Lucky guesses and false confidence</h2>' +
      '<p>' + (lk ? '<b>' + plural(lk, 'lucky guess', 'lucky guesses') + '</b>: right, but you tapped Guess. ' : '') + (fcN ? '<b>' + plural(fcN, 'answer') + ' you were sure of but got wrong</b>' + (top.length ? ', most in:' : '.') : '') + '</p>' +
      (top.length ? '<ul class="x-chl">' + top.map(function (o) { return '<li>' + tagB(o.b) + ' <a href="' + esc(bookUrl(o.b, BK[o.b].hy, o.ch)) + '">' + esc(chLabel(o.b, o.ch)) + '</a> <span class="muted">' + plural(o.n, 'time') + '</span></li>'; }).join('') + '</ul>' : '') +
      '<p class="dacts">' + (lk ? '<a class="btn btn--small btn--solid" href="#/mistakes/go/lucky">Recheck lucky guesses</a>' : '') + '<a class="btn btn--small" href="#/notebook">Mistake notebook</a></p></section>';
  }

  /* ----- Mistake notebook: p:v1:xNotes {b|ch|deck|id -> {b, ch, d, id, n (misses), t, src, r (reason), note, auto, fixed}}.
     Every missed question gets an entry (newest 500 kept); the book's own mistakes store is not touched. Two reasons are
     filled in for you from the exam: "changed" (your first pick was right) and "time" (unanswered when the timer ran out). */
  var REASONS = [['know', 'Didn’t know it'], ['misread', 'Misread the question'], ['changed', 'Changed my answer'], ['time', 'Ran out of time']];
  var RWORD = {}; REASONS.forEach(function (x) { RWORD[x[0]] = x[1]; });
  function notesAll() { var N = hget('xNotes', {}); return N && typeof N === 'object' ? N : {}; }
  function noteMiss(r, src, auto) {
    if (!r || !BK[r.b]) return;
    var N = notesAll(), k = rKey(r), e = N[k] || { b: r.b, ch: r.ch, d: r.deck, id: r.id, n: 0, r: null, note: '' };
    e.n++; e.t = Date.now(); e.src = src; delete e.fixed;
    if (auto && !e.r) { e.r = auto; e.auto = 1; }
    N[k] = e;
    var ks = Object.keys(N); if (ks.length > 500) ks.sort(function (a, b) { return (N[a].t || 0) - (N[b].t || 0); }).slice(0, ks.length - 500).forEach(function (x) { delete N[x]; });
    hset('xNotes', N);
  }
  function noteFixed(r) { var N = notesAll(), k = rKey(r); if (N[k] && !N[k].fixed) { N[k].fixed = Date.now(); hset('xNotes', N); } }
  var NBID = 0;
  function reasonBox(k) {
    var e = notesAll()[k]; if (!e) return '';
    var id = 'x-nbn-' + (++NBID);
    return '<div class="x-nb" data-nb="' + esc(k) + '"><p class="x-nb__l">Why did you miss it?</p><div class="filters x-nb__r" role="group" aria-label="Why did you miss it?">' + REASONS.map(function (x) {
      return '<button type="button" class="filter" data-nr="' + x[0] + '" aria-pressed="' + (e.r === x[0]) + '">' + esc(x[1]) + '</button>';
    }).join('') + '</div>' + (e.auto && e.r ? '<p class="note x-nb__a">Filled in from the exam; tap another reason to change it.</p>' : '') +
      '<label class="sr-only" for="' + id + '">Note to yourself</label><textarea id="' + id + '" class="x-nb__n" rows="2" placeholder="A note to yourself (optional)">' + esc(e.note || '') + '</textarea></div>';
  }
  function wireNotes(root) {
    root.querySelectorAll('[data-nb]').forEach(function (w) {
      if (w._w) return; w._w = 1;
      var k = w.getAttribute('data-nb'), ta = w.querySelector('textarea'), tm = null;
      function save(fn) { var N = notesAll(); if (!N[k]) return; fn(N[k]); hset('xNotes', N); }
      w.querySelectorAll('[data-nr]').forEach(function (b) {
        b.addEventListener('click', function () {
          var v = b.getAttribute('data-nr'), on = b.getAttribute('aria-pressed') !== 'true';
          save(function (e) { e.r = on ? v : null; delete e.auto; });
          w.querySelectorAll('[data-nr]').forEach(function (x) { x.setAttribute('aria-pressed', String(on && x === b)); });
          var a = w.querySelector('.x-nb__a'); if (a) a.remove();
          if (w._onChange) w._onChange();
        });
      });
      if (ta) {
        ta.addEventListener('input', function () { clearTimeout(tm); tm = setTimeout(function () { save(function (e) { e.note = ta.value.slice(0, 2000); }); }, 400); });
        ta.addEventListener('blur', function () { clearTimeout(tm); save(function (e) { e.note = ta.value.slice(0, 2000); }); });
      }
    });
  }
  function nbPrefs() { var p = hget('xNotebookPrefs', null) || {}; return { f: p.f || 'all' }; }
  function nbList() { var N = notesAll(); return Object.keys(N).map(function (k) { var e = N[k]; e.k = k; return e; }).filter(function (e) { return BK[e.b] && CH[e.b][e.ch]; }).sort(function (a, b) { return (b.t || 0) - (a.t || 0); }); }
  function nbCounts(L) { var c = { none: 0, open: 0 }; REASONS.forEach(function (x) { c[x[0]] = 0; }); L.forEach(function (e) { c[e.r && RWORD[e.r] ? e.r : 'none']++; if (!e.fixed) c.open++; }); return c; }
  /* One series (misses per reason), so one colour; each bar is labelled with its count and share, and the same numbers
     are in the filter buttons below, so nothing depends on colour or hover. */
  function nbChart(L, c) {
    var rows = REASONS.map(function (x) { return [x[0], x[1], c[x[0]]]; }).sort(function (a, b) { return b[2] - a[2]; });
    if (c.none) rows.push(['none', 'No reason yet', c.none]);
    var max = Math.max.apply(null, rows.map(function (r) { return r[2]; }).concat([1])), tagged = L.length - c.none;
    return '<section class="card"><h2 class="x-h2">What your misses cost</h2>' +
      (tagged ? '<p class="muted">' + (rows[0][2] && rows[0][0] !== 'none' ? '<b>' + esc(rows[0][1]) + '</b> costs you the most: ' + plural(rows[0][2], 'miss', 'misses') + ' of the ' + tagged + ' with a reason.' : '') + '</p>' : '<p class="muted">Give your misses a reason (on an exam’s results page, in Mistakes, or below) and this shows which one costs you the most.</p>') +
      '<ul class="x-nbc" aria-label="Misses by reason">' + rows.map(function (r) {
        var w = Math.round(r[2] / max * 100), share = L.length ? Math.round(r[2] / L.length * 100) : 0;
        return '<li class="x-nbc__r' + (r[0] === 'none' ? ' is-none' : '') + '" title="' + esc(r[1]) + ': ' + r[2] + ' (' + share + '%)"><span class="x-nbc__l">' + esc(r[1]) + '</span><span class="x-nbc__t"><span style="width:' + w + '%"></span></span><span class="x-nbc__v">' + r[2] + '<small> · ' + share + '%</small></span></li>';
      }).join('') + '</ul></section>';
  }
  var NB_SHOW = 30, NBMORE = 0;
  function notebookHtml() {
    var L = nbList(), c = nbCounts(L), P = nbPrefs();
    var flt = [['all', 'All', L.length], ['open', 'Still in Mistakes', c.open]].concat(REASONS.map(function (x) { return [x[0], x[1], c[x[0]]]; })).concat([['none', 'No reason yet', c.none]]);
    return '<div class="wrap page x-page x-nbpage">' + crumb() +
      '<header class="page__head"><h1>Mistake notebook</h1><p>Every question you miss in PsychStudy, with why you missed it and a note to yourself. Pick a reason for each miss and the chart shows which reason costs you the most marks. Kept on this device; the books’ own mistake lists are not changed.</p></header>' +
      (L.length ? nbChart(L, c) +
        '<div class="filters x-nbf" role="group" aria-label="Show">' + flt.map(function (f) { return '<button type="button" class="filter" data-nbf="' + f[0] + '" aria-pressed="' + (P.f === f[0]) + '">' + esc(f[1]) + ' <small>' + f[2] + '</small></button>'; }).join('') + '</div>' +
        '<div id="x-nbl" aria-live="polite"><p class="muted">Loading the questions…</p></div>'
        : '<div class="empty"><h2>No misses yet</h2><p>Questions you get wrong in exams, quizzes, drills, Daily review and Mistakes are written here, so you can note why.</p><p class="dacts"><a class="btn btn--solid" href="#/exam">Take a board exam</a></p></div>') +
      '<p class="note">“Changed my answer” is filled in when your first pick was right; “Ran out of time” when the timer ended with the question unanswered. The newest 500 misses are kept.</p></div>';
  }
  function notebookAfter(rerender) {
    var P = nbPrefs(), L = nbList();
    document.querySelectorAll('[data-nbf]').forEach(function (b) { b.addEventListener('click', function () { var p = nbPrefs(); p.f = b.getAttribute('data-nbf'); hset('xNotebookPrefs', p); NBMORE = 0; rerender(); }); });
    var sel = L.filter(function (e) { return P.f === 'all' ? true : P.f === 'open' ? !e.fixed : P.f === 'none' ? !(e.r && RWORD[e.r]) : e.r === P.f; });
    var shown = sel.slice(0, NB_SHOW + NBMORE);
    var refs = shown.map(function (e) { return { b: e.b, ch: e.ch, deck: e.d }; });
    ensure(refs).then(function () {
      var box = document.getElementById('x-nbl'); if (!box) return;
      if (!sel.length) { box.innerHTML = '<p class="muted">No misses here.</p>'; return; }
      box.innerHTML = '<ol class="x-nbl">' + shown.map(function (e) {
        var r = { b: e.b, ch: e.ch, deck: e.d, id: e.id }; r.c = rawItem(r.b, r.ch, r.deck, r.id);
        var stem = '';
        if (r.c) { var v = view(r); stem = v.steps ? '<p class="dq__stem">' + fmt(r.b, v.steps[0].q) + '</p><p class="x-nb__ans"><span class="muted">Answer:</span> ' + fmt(r.b, v.steps[0].choices[v.steps[0].answer]) + '</p>' : '<p class="dq__stem">' + v.front + '</p>'; }
        else stem = '<p class="muted">This question could not be loaded (offline, or no longer in the book).</p>';
        return '<li class="card dq x-nbi"><p class="dq__n">' + tagB(e.b) + '<span>' + esc(chLabel(e.b, e.ch)) + '</span><span class="x-k">' + esc(fmtDate(e.t)) + (e.n > 1 ? ' · missed ' + e.n + ' times' : '') + '</span>' + (e.fixed ? '<span class="x-ok">Cleared</span>' : '<span class="x-no">In Mistakes</span>') + '</p>' +
          stem + reasonBox(e.k) + '<p class="x-foot">' + (r.c ? openLink(r) : '') + '<button type="button" class="btn btn--small" data-nbdel="' + esc(e.k) + '">Remove from notebook</button></p></li>';
      }).join('') + '</ol>' + (sel.length > shown.length ? '<p><button type="button" class="btn" id="x-nb-more">Show ' + Math.min(NB_SHOW, sel.length - shown.length) + ' more of ' + (sel.length - shown.length) + '</button></p>' : '');
      wireNotes(box);
      box.querySelectorAll('[data-nb]').forEach(function (w) { w._onChange = function () { rerender(); }; });
      box.querySelectorAll('[data-nbdel]').forEach(function (b) { b.addEventListener('click', function () { var N = notesAll(); delete N[b.getAttribute('data-nbdel')]; hset('xNotes', N); rerender(); }); });
      var mo = document.getElementById('x-nb-more'); if (mo) mo.addEventListener('click', function () { NBMORE += NB_SHOW; rerender(); });
    });
    document.title = 'Mistake notebook — PsychStudy';
  }

  /* ----- Board readiness map: the 28 topics (data/topics.js) against the five books. Per cell, from itemStats() (the
     same answers Weak topics uses) plus Shea glossary cards that have been reviewed:
       covered  = cards and questions met at least once / all cards and questions in the topic's chapters of that book
       accuracy = right / all tries (questions and flashcard reviews; each Again is a miss), shown once there are 5 tries.
     Row status: Not started (nothing met) · Started (under 25% met) · Needs work (accuracy under 60%) · Ready (60%+ met
     and 75%+ right) · Building (the rest). */
  var READY_MIN = 5;
  function itemTotal(b, ch) {
    var f = CH[b][ch][3], K = BK[b].kind;
    if (K === 'companion') return Object.keys(BK[b].decks).reduce(function (s, d) { return s + (f[d] ? f[d][1] : 0); }, 0);
    if (K === 'mi') return (f.cards || 0) + (f.quiz || 0);
    return (f.glossary || 0) + (f.quiz || 0);
  }
  function readyData() {
    var I = itemStats(), per = {};
    function o(b, ch) { var k = b + '|' + ch; return per[k] || (per[k] = { seen: 0, n: 0, miss: 0 }); }
    Object.keys(I).forEach(function (k) { var x = I[k], t = x.ex + x.fc; if (!t) return; var c = o(x.b, x.ch); c.seen++; c.n += t; c.miss += x.exMiss + x.fcMiss; });
    var SC = sheaProg().cards;
    Object.keys(SC).forEach(function (k) { var e = SC[k], r = parseKey('shea', k); if (!e || !e.reps || !r || !CH.shea[r.ch] || I['shea|' + r.ch + '|' + r.deck + '|' + r.id]) return; o('shea', r.ch).seen++; });
    return topics().map(function (t) {
      var by = tChs(t), row = { t: t, cells: {}, seen: 0, total: 0, n: 0, miss: 0 };
      TORDER.forEach(function (b) {
        if (!by[b] || !by[b].length) return;
        var c = { seen: 0, total: 0, n: 0, miss: 0 };
        by[b].forEach(function (ch) { var p = per[b + '|' + ch]; c.total += itemTotal(b, ch); if (p) { c.seen += p.seen; c.n += p.n; c.miss += p.miss; } });
        c.seen = Math.min(c.seen, c.total);
        row.cells[b] = c; row.seen += c.seen; row.total += c.total; row.n += c.n; row.miss += c.miss;
      });
      row.cov = row.total ? row.seen / row.total : 0; row.acc = row.n >= READY_MIN ? (row.n - row.miss) / row.n : null;
      row.st = !row.seen ? 0 : row.cov < 0.25 ? 1 : row.acc != null && row.acc < 0.6 ? 2 : row.cov >= 0.6 && row.acc != null && row.acc >= 0.75 ? 4 : 3;
      return row;
    });
  }
  var RSTAT = ['Not started', 'Started', 'Needs work', 'Building', 'Ready'], RCLS = ['none', 'start', 'low', 'mid', 'good'];
  function pc(x) { return Math.round(x * 100) + '%'; }
  function readinessHtml() {
    var R = readyData(), sort = hget('xReadySort', 'topic');
    var rows = sort === 'least' ? R.slice().sort(function (a, b) { var ra = a.st === 2 ? -1 : a.st, rb = b.st === 2 ? -1 : b.st; return ra - rb || a.cov - b.cov; }) : R;
    var cnt = [0, 0, 0, 0, 0]; R.forEach(function (r) { cnt[r.st]++; });
    function cell(b, r) {
      var c = r.cells[b]; if (!c) return '<td class="x-rm__na"><span class="sr-only">Not in this book</span><span aria-hidden="true">—</span></td>';
      var acc = c.n >= READY_MIN ? (c.n - c.miss) / c.n : null, band = acc == null ? (c.seen ? 'start' : 'none') : acc >= 0.75 ? 'good' : acc >= 0.6 ? 'mid' : 'low';
      return '<td class="x-rm__c is-' + band + '" title="' + esc(BK[b].name + ': ' + c.seen + ' of ' + c.total + ' met' + (acc != null ? ', ' + pc(acc) + ' right in ' + c.n + ' tries' : '')) + '"><b>' + pc(c.total ? c.seen / c.total : 0) + '</b><small>' + (acc != null ? pc(acc) + '<span class="x-rm__w"> right</span>' : c.n ? plural(c.n, 'try', 'tries') : 'not met') + '</small></td>';
    }
    return '<div class="wrap page x-page x-ready">' + crumb() +
      '<header class="page__head"><h1>Board readiness map</h1><p>All ' + R.length + ' topics against the five books: how much of each topic you have met (big number) and how often you get it right (small number). Built from your answers and card reviews in this browser, the same ones Weak topics uses.</p></header>' +
      '<div class="x-bcount x-rm__sum">' + [4, 3, 2, 1, 0].map(function (s) { return '<div><strong>' + cnt[s] + '</strong><span><i class="x-rm__k is-' + RCLS[s] + '" aria-hidden="true"></i>' + RSTAT[s] + '</span></div>'; }).join('') + '</div>' +
      '<fieldset class="setting"><legend class="sr-only">Order</legend><div class="seg"><label><input type="radio" name="xrsort" value="topic"' + (sort !== 'least' ? ' checked' : '') + '><span>Topic order</span></label><label><input type="radio" name="xrsort" value="least"' + (sort === 'least' ? ' checked' : '') + '><span>Least ready first</span></label></div></fieldset>' +
      '<div class="table-wrap x-rm__wrap"><table class="x-rm"><caption class="sr-only">Readiness by topic and book</caption><thead><tr><th scope="col">Topic</th>' + TORDER.map(function (b) { return '<th scope="col">' + dot(b) + '<span class="x-rm__bn">' + esc(BK[b].name) + '</span><span class="x-rm__bs" aria-hidden="true">' + esc({ dsm: 'DSM', kaplan: 'Kap', stahl: 'Stahl', shea: 'Shea', mi: 'MI' }[b]) + '</span></th>'; }).join('') + '</tr></thead><tbody>' +
        rows.map(function (r) {
          return '<tr><th scope="row"><a href="#/topic/' + esc(r.t.id) + '">' + esc(r.t.name) + '</a><span class="x-rm__st is-' + RCLS[r.st] + '">' + RSTAT[r.st] + ' · ' + pc(r.cov) + (r.acc != null ? ' · ' + pc(r.acc) + ' right' : '') + '</span></th>' + TORDER.map(function (b) { return cell(b, r); }).join('') + '</tr>';
        }).join('') + '</tbody></table></div>' +
      '<p class="x-rm__key"><span><i class="x-rm__k is-good"></i>75%+ right</span><span><i class="x-rm__k is-mid"></i>60–74%</span><span><i class="x-rm__k is-low"></i>under 60%</span><span><i class="x-rm__k is-start"></i>fewer than ' + READY_MIN + ' tries</span><span>— not in that book</span></p>' +
      '<p class="note">Ready = at least 60% of the topic met and 75% right. Needs work = under 60% right. Started = under 25% met. Tap a topic for its overview, quiz and cards. Shea glossary cards count as met once reviewed; Shea’s own quiz answers count only when taken in PsychStudy.</p>' +
      '<p class="dacts"><a class="btn btn--solid" href="#/weak">Weak topics</a><a class="btn" href="#/board">Board plan</a><a class="btn" href="#/topic">Topic mode</a></p></div>';
  }
  function readinessAfter(rerender) {
    document.querySelectorAll('input[name="xrsort"]').forEach(function (c) { c.addEventListener('change', function () { hset('xReadySort', c.value); rerender(); }); });
  }

  /* ===================== hub entry points ===================== */
  var TITLE = { review: 'Daily review', exam: 'Board exam', mistakes: 'Mistakes', weak: 'Weak topics', quiz: 'Monthly quiz builder', topic: 'Topic mode', board: 'Board countdown and plan', goal: 'Streak and daily goal', notebook: 'Mistake notebook', readiness: 'Board readiness map' };
  window.PSX_VIEW = {
    html: function (key, a) {
      if (key === 'quiz') return quizHtml(a);
      if (key === 'goal') return goalHtml();
      if (key === 'notebook') return notebookHtml();
      if (key === 'readiness') return readinessHtml();
      if (key === 'topic') return topicHtml(a);
      if (key === 'board') return a[0] === 'setup' ? boardSetup(bPrefs(), false) : boardHome();
      if (key === 'review') return reviewHome();
      if (key === 'exam') return a[0] === 'go' ? examGo() : a[0] === 'r' ? examResult(a[1]) : examSetup();
      if (key === 'mistakes') return a[0] === 'go' ? mistakesGo(a[1] || 'all') : mistakesHome();
      return weakHome(a[0]);
    },
    after: function (key, a, rerender) {
      document.title = TITLE[key] + ' — PsychStudy';
      if (key !== 'exam' || a[0] !== 'go') clearInterval(TICK);
      if (key !== 'quiz' || a[0] !== 'host') stopHost();
      if (key === 'quiz') { REV = null; quizAfter(a); return; }
      if (key === 'topic') { topicAfter(a); return; }
      if (key === 'board') { afterBoard(a, rerender); return; }
      if (key === 'goal') { REV = null; goalAfter(rerender); return; }
      if (key === 'notebook') { REV = null; notebookAfter(rerender); return; }
      if (key === 'readiness') { REV = null; readinessAfter(rerender); return; }
      if (key !== 'review' || (REV && REV.topic)) REV = null;
      if (key === 'review') afterReview(rerender);
      else if (key === 'exam') { if (a[0] === 'go') afterExamGo(rerender); else if (a[0] === 'r') afterExamResult(a[1]); else afterExamSetup(rerender); }
      else if (key === 'mistakes') { if (a[0] === 'go') afterMistakesGo(a[1] || 'all'); }
      else afterWeak(a);
    }
  };
})();
