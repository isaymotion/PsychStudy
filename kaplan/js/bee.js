/* Kaplan Quiz Bee prep (#/bee): for the program's Annual Kaplan Quiz Bee every June, where the whole of
   Kaplan & Sadock's Synopsis is divided across the four weeks of the month (individual and group rounds).
   app.js calls KS.beeModule(api) once the chapter data has loaded. Everything stays in this browser.
   Storage (app store): beeWeeks {chId:1-4} (custom split), beePlan {start}, beeDone {chId:ts} (chapter studied),
   beeStats {chId:{n,ok}} (rapid-fire and team answers), bee {history:[...]}, beePeople [names], beeSess {weekNo:ts},
   beeTeam (game in progress). */
(function () {
  'use strict';
  var KS = window.KS = window.KS || {};
  KS.beeModule = function (A) {
    var esc = A.esc, fmt = A.fmt, store = A.store, plural = A.plural;
    var ID_DECKS = ['diagnosis', 'pharm', 'foundations'], ALL_DECKS = ['diagnosis', 'cases', 'pharm', 'foundations'];
    var WEEK_NAMES = ['', 'Week 1', 'Week 2', 'Week 3', 'Week 4'];

    /* ---------- dates ---------- */
    function today() { var d = new Date(); d.setHours(0, 0, 0, 0); return d; }
    function beeYear() { var n = new Date(); return n.getMonth() > 5 ? n.getFullYear() + 1 : n.getFullYear(); }
    function beeStart() { return new Date(beeYear(), 5, 1); }
    function iso(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
    function fromIso(s) { var p = String(s).split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
    function addDays(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
    function monday(d) { var x = new Date(d); x.setHours(0, 0, 0, 0); var w = (x.getDay() + 6) % 7; return addDays(x, -w); }
    function fmtD(d, o) { return d.toLocaleDateString(undefined, o || { month: 'short', day: 'numeric' }); }
    function daysLeft() { return Math.max(0, Math.round((beeStart() - today()) / 864e5)); }

    /* ---------- chapters and the four-week split ---------- */
    function chs() { return A.allChapters(); }
    function weight(ch) { var n = 0; ALL_DECKS.forEach(function (d) { n += (ch[d] || []).length; }); return n || 1; }
    function contiguous(list, parts) {
      var total = list.reduce(function (s, c) { return s + weight(c); }, 0), out = {}, acc = 0;
      list.forEach(function (c) { var g = Math.min(parts, Math.floor(acc / (total / parts)) + 1); out[c.id] = g; acc += weight(c); });
      return out;
    }
    function weeks() {
      var def = contiguous(chs(), 4), cus = store.get('beeWeeks', null) || {}, out = {};
      chs().forEach(function (c) { var w = +cus[c.id]; out[c.id] = w >= 1 && w <= 4 ? w : def[c.id]; });
      return out;
    }
    function customised() { var c = store.get('beeWeeks', null); return !!(c && Object.keys(c).length); }
    function chaptersOfWeek(w) { var W = weeks(); return chs().filter(function (c) { return W[c.id] === w; }); }
    function scopeChapters(scope) {
      if (/^w[1-4]$/.test(scope)) return chaptersOfWeek(+scope.slice(1));
      if (scope === 'all') return chs();
      var c = A.chapter(scope); return c ? [c] : [];
    }
    function scopeLabel(scope) {
      if (/^w[1-4]$/.test(scope)) return WEEK_NAMES[+scope.slice(1)];
      if (scope === 'all') return 'Whole book';
      var c = A.chapter(scope); return c ? 'Chapter ' + c.number + ': ' + (c.short || c.title) : scope;
    }
    function chLink(c) { return '<a href="#/c/' + c.id + '/high-yield">Ch ' + esc(c.number) + '</a> ' + esc(c.short || c.title); }

    /* ---------- progress ---------- */
    function done() { var d = store.get('beeDone', {}); return d && typeof d === 'object' ? d : {}; }
    function stats() { var s = store.get('beeStats', {}); return s && typeof s === 'object' ? s : {}; }
    function bump(chId, ok) { var s = stats(), r = s[chId] || { n: 0, ok: 0 }; r.n++; if (ok) r.ok++; s[chId] = r; store.set('beeStats', s); }
    function history() { var h = store.get('beeHistory', []); return Array.isArray(h) ? h : []; }

    /* ---------- study plan: chapters spread over the weeks until the end of May; last two weeks for review ---------- */
    function plan() {
      var p = store.get('beePlan', null), start = p && p.start ? fromIso(p.start) : monday(today());
      if (!p || !p.start || fromIso(p.start) > beeStart()) { start = monday(today()); store.set('beePlan', { start: iso(start) }); }
      var end = beeStart(), nWeeks = Math.max(1, Math.ceil((end - start) / (7 * 864e5)));
      var reviewWeeks = nWeeks >= 8 ? 2 : nWeeks >= 4 ? 1 : 0, studyWeeks = nWeeks - reviewWeeks, W = weeks();
      var order = chs().slice().sort(function (a, b) { return W[a.id] - W[b.id]; });
      var groups = contiguous(order, studyWeeks), out = [];
      for (var i = 0; i < nWeeks; i++) out.push({ no: i + 1, from: addDays(start, i * 7), to: addDays(start, i * 7 + 6), chapters: [], review: i >= studyWeeks });
      order.forEach(function (c) { out[groups[c.id] - 1].chapters.push(c); });
      return out;
    }
    function currentPlanWeek(P) { var t = today(); for (var i = 0; i < P.length; i++) if (t >= P[i].from && t <= P[i].to) return P[i]; return null; }

    /* ---------- question pools ---------- */
    function pool(scope, mode) {
      var C = A.cards(), ids = {}, out = [];
      scopeChapters(scope).forEach(function (c) { ids[c.id] = 1; });
      Object.keys(C).forEach(function (k) {
        var r = C[k]; if (!ids[r.ch.id]) return;
        if (r.deck.key === 'cases' && mode !== 'id') out.push(k);
        else if (ID_DECKS.indexOf(r.deck.key) >= 0 && mode !== 'mc') out.push(k);
      });
      return out;
    }
    function qOf(k) { var r = A.cards()[k]; return r ? { k: k, r: r, mc: r.deck.key === 'cases' } : null; }

    /* ---------- timer shared by rapid fire and team rounds ---------- */
    var TIMER = null;
    function stopTimer() { if (TIMER) { clearInterval(TIMER.h); TIMER = null; } }
    function startTimer(secs, onTick, onEnd) {
      stopTimer();
      var t0 = Date.now();
      TIMER = { h: setInterval(function () {
        var left = secs - (Date.now() - t0) / 1000;
        onTick(Math.max(0, left), secs);
        if (left <= 0) { stopTimer(); onEnd(); }
      }, 200) };
      onTick(secs, secs);
    }
    function timerBar(id) { return '<div class="bee-timer" aria-hidden="true"><span id="' + id + '"></span></div><p class="bee-clock" id="' + id + '-t" aria-live="off"></p>'; }
    function paintTimer(id, left, secs) {
      var b = document.getElementById(id), t = document.getElementById(id + '-t');
      if (b) { b.style.width = (100 * left / secs) + '%'; b.classList.toggle('is-low', left <= 5); }
      if (t) t.textContent = Math.ceil(left) + ' s';
    }

    function page(key, title, lead, body, crumb) {
      A.setView('bee:' + key, '<div class="wrap page bee">' + '<header class="page__head"><p class="crumb">' + (crumb || '<a href="#/bee">Quiz Bee prep</a>') + '</p><h1>' + esc(title) + '</h1>' + (lead ? '<p>' + lead + '</p>' : '') + '</header>' + body + '</div>');
      document.title = title + ' — Kaplan Study';
      A.setCleanup(stopTimer);
    }

    /* ---------- hub ---------- */
    function renderHub() {
      var d = daysLeft(), D = done(), S = stats(), P = plan(), cw = currentPlanWeek(P);
      var wk = [1, 2, 3, 4].map(function (w) {
        var cs = chaptersOfWeek(w), st = cs.filter(function (c) { return D[c.id]; }).length, n = 0, ok = 0;
        cs.forEach(function (c) { if (S[c.id]) { n += S[c.id].n; ok += S[c.id].ok; } });
        return '<div class="bee-week"><h3>' + WEEK_NAMES[w] + ' <span class="muted">of June</span></h3><p class="muted">' + plural(cs.length, 'chapter') + (cs.length ? ': Ch ' + esc(cs[0].number) + '–' + esc(cs[cs.length - 1].number) : '') + '</p>' +
          '<div class="bee-meter" aria-hidden="true"><span style="width:' + (cs.length ? Math.round(100 * st / cs.length) : 0) + '%"></span></div><p class="bee-sub">' + st + ' of ' + cs.length + ' studied' + (n ? ' · rapid fire ' + Math.round(100 * ok / n) + '%' : '') + '</p>' +
          '<p class="bee-acts"><a class="btn btn--small btn--solid" href="#/bee/rapid/w' + w + '/mix">Rapid fire</a> <a class="btn btn--small" href="#/bee/team/w' + w + '">Team round</a></p></div>';
      }).join('');
      var h = history()[0];
      var body =
        '<div class="bee-count"><div><strong>' + d + '</strong><span>' + (d === 1 ? 'day' : 'days') + ' to June ' + beeYear() + '</span></div>' +
          (cw ? '<div><strong>' + cw.no + '/' + P.length + '</strong><span>study-plan week' + (cw.review ? ' (review)' : '') + '</span></div>' : '') +
          '<div><strong>' + Object.keys(D).length + '/' + chs().length + '</strong><span>chapters studied</span></div>' +
          (h ? '<div><strong>' + h.ok + '/' + h.n + '</strong><span>last round</span></div>' : '') + '</div>' +
        (cw ? '<div class="bee-now"><p class="eyebrow">This week in your plan</p>' + (cw.review ? '<p>Review week: rapid fire on the whole book and your weak spots.</p><p><a class="btn btn--solid" href="#/bee/rapid/all/mix">Whole-book rapid fire</a> <a class="btn" href="#/bee/weak">Weak spots</a></p>' :
          '<ul class="bee-chlist">' + cw.chapters.map(function (c) { return '<li>' + (D[c.id] ? '✓ ' : '') + chLink(c) + '</li>'; }).join('') + '</ul><p><a class="btn btn--solid" href="#/bee/plan">Open the study plan</a></p>') + '</div>' : '') +
        '<h2>The four weeks of June</h2>' +
        '<p class="muted">The book is divided across the four weeks of the Quiz Bee. ' + (customised() ? 'You have set your own split.' : 'This is an even split in book order, so set it to match the Training Office’s division when it is announced.') + ' <a href="#/bee/weeks">Edit the weeks</a></p>' +
        '<div class="bee-weeks">' + wk + '</div>' +
        '<h2>Prepare</h2><div class="tools tools--3">' +
          '<a class="tool" href="#/bee/plan"><span class="tool__name">Study plan</span><span class="tool__meta">Every chapter spread over the weeks until June, with the last weeks kept for review</span></a>' +
          '<a class="tool" href="#/bee/rapid/all/mix"><span class="tool__name">Rapid fire</span><span class="tool__meta">Timed rounds: multiple choice (clinical cases) and identification (flashcards)</span></a>' +
          '<a class="tool" href="#/bee/team/all"><span class="tool__name">Team round</span><span class="tool__meta">Pass the phone: teams, timer and scoreboard for group practice</span></a>' +
          '<a class="tool" href="#/bee/weak"><span class="tool__name">Weak spots</span><span class="tool__meta">The chapters you miss most, from your rounds, exams and flashcards</span></a>' +
          '<a class="tool" href="#/bee/peer"><span class="tool__name">Peer review sessions</span><span class="tool__meta">A weekly session per plan week: presenter rotation, session pack and a group quiz link</span></a>' +
          '<a class="tool" href="#/bee/weeks"><span class="tool__name">Set the June weeks</span><span class="tool__meta">Match the chapters to the official week division</span></a>' +
        '</div>' +
        '<p class="muted bee-note">The Annual Kaplan Quiz Bee is held every June; standard didactics pause so residents can study. The only reference is Kaplan & Sadock’s Synopsis of Psychiatry, and it runs as both an individual and a group competition.</p>';
      page('hub', 'Kaplan Quiz Bee prep', 'Get ready for June: a study plan, timed practice in quiz-bee format, team rounds and your weak spots.', body, '<a href="#/">Home</a>');
    }

    /* ---------- week split editor ---------- */
    function renderWeeks() {
      var W = weeks();
      var body = '<p class="muted">Choose the week each chapter is tested in. Your choice is saved on this device and used by the study plan and the week rounds.</p>' +
        '<p><button class="btn btn--small" type="button" id="bw-reset">Reset to the even split</button></p>' +
        '<div class="table-wrap"><table class="bee-wtable"><thead><tr><th scope="col">Chapter</th><th scope="col">Week</th></tr></thead><tbody>' +
        chs().map(function (c) {
          return '<tr><td>' + chLink(c) + '</td><td><select data-bw="' + esc(c.id) + '" aria-label="Week for chapter ' + esc(c.number) + '">' + [1, 2, 3, 4].map(function (w) { return '<option value="' + w + '"' + (W[c.id] === w ? ' selected' : '') + '>Week ' + w + '</option>'; }).join('') + '</select></td></tr>';
        }).join('') + '</tbody></table></div>';
      page('weeks', 'The four weeks of June', '', body);
      var m = A.main();
      m.querySelectorAll('[data-bw]').forEach(function (s) {
        s.addEventListener('change', function () { var c = store.get('beeWeeks', null) || weeks(); c[s.getAttribute('data-bw')] = +s.value; store.set('beeWeeks', c); A.toast('Saved'); });
      });
      m.querySelector('#bw-reset').addEventListener('click', function () { if (!window.confirm('Go back to the even split in book order?')) return; store.set('beeWeeks', null); renderWeeks(); });
    }

    /* ---------- study plan ---------- */
    function renderPlan() {
      var P = plan(), D = done(), cw = currentPlanWeek(P);
      var body = '<p class="muted">From the week of ' + esc(fmtD(P[0].from, { month: 'long', day: 'numeric' })) + ' to the end of May: ' + plural(chs().length, 'chapter') + ' over ' + plural(P.filter(function (w) { return !w.review; }).length, 'week') + ', grouped by June week' + (P.some(function (w) { return w.review; }) ? ', then review' : '') + '. Tick a chapter when you have studied it.</p>' +
        '<p><button class="btn btn--small" type="button" id="bp-restart">Restart the plan from this week</button></p>' +
        P.map(function (w) {
          var on = cw && cw.no === w.no, past = w.to < today(), st = w.chapters.filter(function (c) { return D[c.id]; }).length;
          return '<section class="bee-pw' + (on ? ' is-now' : '') + (past ? ' is-past' : '') + '" id="pw' + w.no + '"><h2>Week ' + w.no + ' <span class="muted">' + esc(fmtD(w.from)) + ' – ' + esc(fmtD(w.to)) + '</span>' + (on ? ' <span class="badge">This week</span>' : '') + '</h2>' +
            (w.review ? '<p>Review: whole-book rapid fire, a team round with your batch, and your weak spots.</p><p class="bee-acts"><a class="btn btn--small btn--solid" href="#/bee/rapid/all/mix">Rapid fire</a> <a class="btn btn--small" href="#/bee/weak">Weak spots</a> <a class="btn btn--small" href="#/bee/team/all">Team round</a></p>' :
              '<p class="bee-sub">' + st + ' of ' + w.chapters.length + ' studied</p><ul class="bee-plist">' + w.chapters.map(function (c) {
                return '<li><label><input type="checkbox" data-bd="' + esc(c.id) + '"' + (D[c.id] ? ' checked' : '') + '><span>' + chLink(c) + '</span></label><span class="bee-plinks"><a href="#/c/' + c.id + '/high-yield">High yield</a> · <a href="#/bee/rapid/' + c.id + '/mix">Quiz</a></span></li>';
              }).join('') + '</ul>') + '</section>';
        }).join('');
      page('plan', 'Study plan to June ' + beeYear(), '', body);
      var m = A.main();
      m.querySelectorAll('[data-bd]').forEach(function (b) {
        b.addEventListener('change', function () { var d = done(); if (b.checked) d[b.getAttribute('data-bd')] = Date.now(); else delete d[b.getAttribute('data-bd')]; store.set('beeDone', d); });
      });
      m.querySelector('#bp-restart').addEventListener('click', function () { if (!window.confirm('Spread the remaining weeks again, starting this week? Your ticks are kept.')) return; store.set('beePlan', { start: iso(monday(today())) }); renderPlan(); });
      if (cw) { var el = m.querySelector('#pw' + cw.no); if (el) requestAnimationFrame(function () { el.scrollIntoView({ block: 'start' }); window.scrollBy(0, -80); }); }
    }

    /* ---------- rapid fire ---------- */
    var RUN = null;
    function renderRapidSetup(scope, mode) {
      var keys = pool(scope, mode || 'mix'), last = store.get('beeRapidPrefs', null) || { n: 20, s: 30 };
      if (!scopeChapters(scope).length) return A.renderMissing();
      var body = '<div class="bee-setup"><fieldset><legend>Questions</legend><div class="seg">' + [['mix', 'Mixed'], ['mc', 'Multiple choice'], ['id', 'Identification']].map(function (o) {
          return '<label><input type="radio" name="bm" value="' + o[0] + '"' + ((mode || 'mix') === o[0] ? ' checked' : '') + '><span>' + o[1] + '</span></label>'; }).join('') + '</div></fieldset>' +
        '<fieldset><legend>How many</legend><div class="seg">' + [10, 20, 30, 50].map(function (n) { return '<label><input type="radio" name="bn" value="' + n + '"' + (last.n === n ? ' checked' : '') + '><span>' + n + '</span></label>'; }).join('') + '</div></fieldset>' +
        '<fieldset><legend>Seconds per question</legend><div class="seg">' + [15, 30, 45, 60].map(function (n) { return '<label><input type="radio" name="bs" value="' + n + '"' + (last.s === n ? ' checked' : '') + '><span>' + n + '</span></label>'; }).join('') + '</div></fieldset>' +
        '<p class="muted">' + plural(keys.length, 'question') + ' available. Multiple choice uses the clinical cases; identification shows a flashcard prompt: say the answer before the time runs out, then reveal and mark yourself honestly.</p>' +
        '<p><button class="btn btn--solid" type="button" id="br-go">Start</button></p></div>';
      page('rapid:' + scope, 'Rapid fire: ' + scopeLabel(scope), '', body);
      var m = A.main();
      m.querySelectorAll('input[name="bm"]').forEach(function (r) { r.addEventListener('change', function () { location.hash = '#/bee/rapid/' + scope + '/' + r.value; }); });
      m.querySelector('#br-go').addEventListener('click', function () {
        var md = m.querySelector('input[name="bm"]:checked').value, n = +m.querySelector('input[name="bn"]:checked').value, s = +m.querySelector('input[name="bs"]:checked').value;
        store.set('beeRapidPrefs', { n: n, s: s });
        var ks = A.shuffle(pool(scope, md)).slice(0, n);
        if (!ks.length) { A.toast('No questions for that choice'); return; }
        RUN = { scope: scope, label: scopeLabel(scope), secs: s, items: ks.map(function (k) { var q = qOf(k); if (q.mc) q.order = A.shuffle(q.r.c.choices.map(function (_, i) { return i; })); return q; }), i: 0, ok: 0, state: 'ask', miss: [] };
        paintRun();
      });
    }
    function paintRun() {
      stopTimer();
      var m = A.main(), R = RUN;
      if (R.i >= R.items.length) {
        var h = history(); h.unshift({ t: Date.now(), label: R.label, n: R.items.length, ok: R.ok }); store.set('beeHistory', h.slice(0, 30));
        var pctv = Math.round(100 * R.ok / R.items.length);
        m.innerHTML = '<div class="wrap page bee"><header class="page__head"><p class="crumb"><a href="#/bee">Quiz Bee prep</a></p><h1>' + R.ok + ' / ' + R.items.length + '</h1><p>' + esc(R.label) + ' · ' + pctv + '%</p></header>' +
          '<p class="bee-acts"><a class="btn btn--solid" href="#/bee/rapid/' + esc(R.scope) + '/mix" id="br-again">Another round</a> <a class="btn" href="#/bee/weak">Weak spots</a> <a class="btn" href="#/bee">Quiz Bee prep</a></p>' +
          (R.miss.length ? '<h2>To review</h2>' + R.miss.map(function (q) {
            var c = q.r.c;
            return '<div class="bee-rev"><p class="muted">Chapter ' + esc(q.r.ch.number) + '</p><p>' + fmt(c.q) + '</p><p><strong>Answer:</strong> ' + (q.mc ? fmt(c.choices[c.answer]) : fmt(c.a)) + '</p>' + (q.mc && c.why ? '<p class="muted">' + fmt(c.why) + '</p>' : '') + '<p><a href="#/c/' + q.r.ch.id + '/cards/' + q.r.deck.key + '">Open the ' + esc(q.r.deck.label || q.r.deck.key) + ' deck</a></p></div>';
          }).join('') : '<p>Perfect round.</p>') + '</div>';
        var again = m.querySelector('#br-again');
        if (again) again.addEventListener('click', function (e) { if (location.hash === again.getAttribute('href')) { e.preventDefault(); renderRapidSetup(R.scope, 'mix'); } });
        window.scrollTo(0, 0); return;
      }
      var q = R.items[R.i], c = q.r.c, shown = R.state !== 'ask';
      var html = '<div class="wrap page bee bee-run"><div class="bee-prog"><span>' + esc(R.label) + '</span><span>' + (R.i + 1) + ' / ' + R.items.length + ' · score ' + R.ok + '</span></div>' + timerBar('bt') +
        '<div class="bee-q"><p class="eyebrow">Chapter ' + esc(q.r.ch.number) + ' · ' + (q.mc ? 'Multiple choice' : 'Identification') + '</p><h2 tabindex="-1" id="bq">' + fmt(c.q) + '</h2>';
      if (q.mc) {
        html += '<div class="bee-opts">' + q.order.map(function (oi, k) {
          var cls = shown ? (oi === c.answer ? ' is-right' : oi === R.picked ? ' is-wrong' : '') : '';
          return '<button type="button" class="bee-opt' + cls + '" data-o="' + oi + '"' + (shown ? ' disabled' : '') + '><span class="bee-opt__k">' + 'ABCDE'.charAt(k) + '</span><span>' + fmt(c.choices[oi]) + '</span></button>';
        }).join('') + '</div>';
        if (shown) html += '<div class="bee-fb ' + (R.picked === c.answer ? 'is-ok' : 'is-no') + '"><strong>' + (R.picked === c.answer ? 'Correct' : R.picked == null ? 'Time’s up' : 'Not quite') + '</strong>' + (c.why ? '<p>' + fmt(c.why) + '</p>' : '') + '</div>';
      } else {
        html += shown ? '<div class="bee-ans"><p class="eyebrow">Answer</p><div>' + fmt(c.a) + '</div></div><p class="bee-acts"><button type="button" class="btn btn--solid" data-self="1">I got it</button> <button type="button" class="btn" data-self="0">I missed it</button></p>' :
          '<p><button type="button" class="btn btn--solid" id="b-reveal">Reveal the answer</button></p>';
      }
      if (q.mc && shown) html += '<p class="bee-acts"><button type="button" class="btn btn--solid" id="b-next">' + (R.i + 1 < R.items.length ? 'Next' : 'See results') + '</button></p>';
      html += '</div><p class="bee-quit"><a href="#/bee">End round</a></p></div>';
      m.innerHTML = html;
      var bq = m.querySelector('#bq'); if (bq && R.state === 'ask') bq.focus({ preventScroll: true });
      window.scrollTo(0, 0);
      function finish(ok) { if (ok) R.ok++; else R.miss.push(q); bump(q.r.ch.id, ok); }
      if (R.state === 'ask') startTimer(R.secs, function (l, s) { paintTimer('bt', l, s); }, function () {
        if (q.mc) { R.picked = null; finish(false); R.state = 'shown'; paintRun(); } else { R.state = 'shown'; paintRun(); }
      });
      m.querySelectorAll('[data-o]').forEach(function (b) { b.addEventListener('click', function () { R.picked = +b.getAttribute('data-o'); finish(R.picked === c.answer); R.state = 'shown'; paintRun(); }); });
      var rv = m.querySelector('#b-reveal'); if (rv) rv.addEventListener('click', function () { R.state = 'shown'; paintRun(); });
      m.querySelectorAll('[data-self]').forEach(function (b) { b.addEventListener('click', function () { finish(b.getAttribute('data-self') === '1'); R.i++; R.state = 'ask'; R.picked = undefined; paintRun(); }); });
      var nx = m.querySelector('#b-next'); if (nx) { nx.focus({ preventScroll: true }); nx.addEventListener('click', function () { R.i++; R.state = 'ask'; R.picked = undefined; paintRun(); }); }
    }

    /* ---------- team round (pass the phone) ---------- */
    function renderTeamSetup(scope) {
      if (!scopeChapters(scope).length) return A.renderMissing();
      var g = store.get('beeTeam', null);
      var body = (g && g.i < g.qs.length ? '<div class="bee-now"><p>A team round is in progress (' + esc(g.label) + ', question ' + (g.i + 1) + ' of ' + g.qs.length + ').</p><p><button class="btn btn--solid" type="button" id="bt-resume">Resume</button></p></div>' : '') +
        '<div class="bee-setup"><label class="bee-field">Teams (one per line)<textarea id="bt-teams" rows="4">' + esc((store.get('beeTeamNames', null) || ['Team A', 'Team B']).join('\n')) + '</textarea></label>' +
        '<fieldset><legend>Questions</legend><div class="seg">' + [['mix', 'Mixed'], ['mc', 'Multiple choice'], ['id', 'Identification']].map(function (o, i) { return '<label><input type="radio" name="tm" value="' + o[0] + '"' + (!i ? ' checked' : '') + '><span>' + o[1] + '</span></label>'; }).join('') + '</div></fieldset>' +
        '<fieldset><legend>Rounds</legend><div class="seg">' + [10, 20, 30].map(function (n, i) { return '<label><input type="radio" name="tn" value="' + n + '"' + (i === 1 ? ' checked' : '') + '><span>' + n + '</span></label>'; }).join('') + '</div></fieldset>' +
        '<fieldset><legend>Seconds to answer</legend><div class="seg">' + [15, 30, 45].map(function (n, i) { return '<label><input type="radio" name="ts" value="' + n + '"' + (i === 1 ? ' checked' : '') + '><span>' + n + '</span></label>'; }).join('') + '</div></fieldset>' +
        '<p class="muted">The host reads each question aloud (or shows the screen), the timer runs, then the host reveals the answer and taps the team that got it. Like the group round in June.</p>' +
        '<p><button class="btn btn--solid" type="button" id="bt-go">Start the team round</button></p></div>';
      page('team:' + scope, 'Team round: ' + scopeLabel(scope), '', body);
      var m = A.main(), rs = m.querySelector('#bt-resume');
      if (rs) rs.addEventListener('click', function () { paintTeam(); });
      m.querySelector('#bt-go').addEventListener('click', function () {
        var names = m.querySelector('#bt-teams').value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean).slice(0, 8);
        if (names.length < 2) { A.toast('Add at least two teams'); return; }
        store.set('beeTeamNames', names);
        var md = m.querySelector('input[name="tm"]:checked').value, n = +m.querySelector('input[name="tn"]:checked').value, s = +m.querySelector('input[name="ts"]:checked').value;
        var ks = A.shuffle(pool(scope, md)).slice(0, n);
        store.set('beeTeam', { label: scopeLabel(scope), scope: scope, secs: s, teams: names.map(function (x) { return { n: x, s: 0 }; }), qs: ks, i: 0, shown: false });
        paintTeam();
      });
    }
    function paintTeam() {
      stopTimer();
      var g = store.get('beeTeam', null), m = A.main();
      if (!g) { location.hash = '#/bee'; return; }
      var board = '<div class="bee-board">' + g.teams.map(function (t, i) { return '<div><span>' + esc(t.n) + '</span><strong>' + t.s + '</strong></div>'; }).join('') + '</div>';
      if (g.i >= g.qs.length) {
        var rank = g.teams.slice().sort(function (a, b) { return b.s - a.s; });
        m.innerHTML = '<div class="wrap page bee"><header class="page__head"><p class="crumb"><a href="#/bee">Quiz Bee prep</a></p><h1>' + esc(rank[0].s === (rank[1] || {}).s ? 'It’s a tie' : rank[0].n + ' wins') + '</h1><p>' + esc(g.label) + ' · ' + plural(g.qs.length, 'question') + '</p></header>' +
          '<ol class="bee-final">' + rank.map(function (t) { return '<li><span>' + esc(t.n) + '</span><strong>' + t.s + '</strong></li>'; }).join('') + '</ol>' +
          '<p class="bee-acts"><a class="btn btn--solid" href="#/bee/team/' + esc(g.scope) + '" id="bt-new">New team round</a> <a class="btn" href="#/bee">Quiz Bee prep</a></p></div>';
        store.set('beeTeam', null);
        var nb = m.querySelector('#bt-new'); if (nb) nb.addEventListener('click', function (e) { if (location.hash === nb.getAttribute('href')) { e.preventDefault(); renderTeamSetup(g.scope); } });
        return;
      }
      var q = qOf(g.qs[g.i]);
      if (!q) { g.i++; store.set('beeTeam', g); return paintTeam(); }
      var c = q.r.c;
      var html = '<div class="wrap page bee bee-run bee-team"><div class="bee-prog"><span>' + esc(g.label) + '</span><span>Question ' + (g.i + 1) + ' / ' + g.qs.length + '</span></div>' + board + timerBar('tt') +
        '<div class="bee-q"><p class="eyebrow">Chapter ' + esc(q.r.ch.number) + ' · ' + (q.mc ? 'Multiple choice' : 'Identification') + '</p><h2 class="bee-big">' + fmt(c.q) + '</h2>' +
        (q.mc ? '<ol class="bee-teamopts" type="A">' + c.choices.map(function (ch, i) { return '<li' + (g.shown && i === c.answer ? ' class="is-right"' : '') + '>' + fmt(ch) + '</li>'; }).join('') + '</ol>' : '') +
        (g.shown ? '<div class="bee-ans"><p class="eyebrow">Answer</p><div>' + (q.mc ? fmt(c.choices[c.answer]) : fmt(c.a)) + '</div></div><p class="eyebrow">Who got it?</p><div class="bee-who">' + g.teams.map(function (t, i) { return '<button type="button" class="btn btn--solid" data-team="' + i + '">' + esc(t.n) + ' +1</button>'; }).join('') + '<button type="button" class="btn" data-team="-1">No one</button></div>' :
          '<p><button type="button" class="btn btn--solid" id="tt-show">Reveal the answer</button></p>') +
        '</div><p class="bee-quit"><button type="button" class="link-btn" id="tt-end">End the round now</button></p></div>';
      m.innerHTML = html; window.scrollTo(0, 0);
      if (!g.shown) startTimer(g.secs, function (l, s) { paintTimer('tt', l, s); }, function () { var t = document.getElementById('tt-t'); if (t) t.textContent = 'Time!'; });
      var sh = m.querySelector('#tt-show'); if (sh) sh.addEventListener('click', function () { g.shown = true; store.set('beeTeam', g); paintTeam(); });
      m.querySelectorAll('[data-team]').forEach(function (b) { b.addEventListener('click', function () { var k = +b.getAttribute('data-team'); if (k >= 0) g.teams[k].s++; g.i++; g.shown = false; store.set('beeTeam', g); paintTeam(); }); });
      m.querySelector('#tt-end').addEventListener('click', function () { if (!window.confirm('End the team round and show the scores?')) return; g.qs = g.qs.slice(0, g.i); store.set('beeTeam', g); paintTeam(); });
    }

    /* ---------- weak spots ---------- */
    function renderWeak() {
      var W = A.weakData ? A.weakData().byCh : {}, S = stats(), rows = [];
      chs().forEach(function (c) {
        var a = W[c.id] || { n: 0, miss: 0 }, b = S[c.id] || { n: 0, ok: 0 }, n = a.n + b.n, miss = a.miss + (b.n - b.ok);
        rows.push({ c: c, n: n, miss: miss, rate: n ? miss / n : 0 });
      });
      var tried = rows.filter(function (r) { return r.n >= 3; }).sort(function (x, y) { return y.rate - x.rate || y.n - x.n; }), wk = weeks();
      var untried = rows.filter(function (r) { return r.n < 3; });
      var body = '<p class="muted">Pooled from your Quiz Bee rounds, exams and quizzes, and flashcard ratings (each Again counts as a miss). A chapter is ranked once it has 3 or more answers.</p>' +
        (tried.length ? '<ol class="bee-weak">' + tried.slice(0, 15).map(function (r) {
          var p = Math.round(100 * (1 - r.rate));
          return '<li><div class="bee-weak__top">' + chLink(r.c) + ' <span class="muted">· ' + WEEK_NAMES[wk[r.c.id]] + '</span></div><div class="bee-meter bee-meter--' + (p < 60 ? 'bad' : p < 80 ? 'mid' : 'ok') + '" aria-hidden="true"><span style="width:' + p + '%"></span></div><p class="bee-sub">' + p + '% right · ' + plural(r.n, 'answer') + '</p>' +
            '<p class="bee-acts"><a class="btn btn--small btn--solid" href="#/bee/rapid/' + r.c.id + '/mix">Rapid fire</a> <button class="btn btn--small" type="button" data-drill="' + esc(r.c.id) + '">Drill clinical cases</button> <a class="btn btn--small" href="#/c/' + r.c.id + '/high-yield">High yield</a></p></li>';
        }).join('') + '</ol>' : '<div class="empty"><h2>Not enough answers yet</h2><p>Do a few rapid-fire rounds or exams first.</p><p><a class="btn btn--solid" href="#/bee/rapid/all/mix">Start a rapid-fire round</a></p></div>') +
        (untried.length ? '<h2>Not tried yet</h2><p class="muted">' + plural(untried.length, 'chapter') + ' with fewer than 3 answers: ' + untried.slice(0, 40).map(function (r) { return '<a href="#/bee/rapid/' + r.c.id + '/mix">' + esc(r.c.number) + '</a>'; }).join(', ') + (untried.length > 40 ? '…' : '') + '</p>' : '');
      page('weak', 'Weak spots', '', body);
      A.main().querySelectorAll('[data-drill]').forEach(function (b) {
        b.addEventListener('click', function () {
          var id = b.getAttribute('data-drill'), ks = A.shuffle(pool(id, 'mc')).slice(0, 20);
          if (!A.startExam({ keys: ks, timed: false, kind: 'exam', chapters: [id] })) A.toast('No clinical cases in that chapter');
        });
      });
    }

    /* ---------- peer review sessions ---------- */
    function renderPeer() {
      var P = plan().filter(function (w) { return !w.review && w.chapters.length; }), names = store.get('beePeople', null) || [], S = store.get('beeSess', {}) || {}, cw = currentPlanWeek(plan());
      var body = '<p class="muted">One short session a week with your batch, following the study plan. The presenter rotates; each session has its chapters, a high-yield pack and a shared 10-question quiz link everyone opens on their own phone. Bring your chapter slide decks if you have them.</p>' +
        '<label class="bee-field">Who presents (one name per line, saved on this device only)<textarea id="bpp" rows="4" placeholder="Dr. A&#10;Dr. B">' + esc(names.join('\n')) + '</textarea></label><p><button class="btn btn--small" type="button" id="bpp-save">Save names</button></p>' +
        P.map(function (w, i) {
          var keys = []; w.chapters.forEach(function (c) { keys = keys.concat(pool(c.id, 'mc')); });
          var seed = 7919 * (w.no + 1) + beeYear(), pick = keys.slice().sort(function (a, b) { return hash(a + seed) - hash(b + seed); }).slice(0, 10);
          var link = pick.length && A.quizLink ? A.quizLink(pick, false, 'Peer review week ' + w.no, seed) : '';
          var checks = [];
          w.chapters.forEach(function (c) { var L = c.learning && c.learning.checks; if (L) Object.keys(L).forEach(function (k) { (L[k] || []).forEach(function (x) { if (checks.length < 3) checks.push(x); }); }); });
          var on = cw && cw.no === w.no;
          return '<section class="bee-pw' + (on ? ' is-now' : '') + '"><h2>Week ' + w.no + ' <span class="muted">' + esc(fmtD(w.from)) + ' – ' + esc(fmtD(w.to)) + '</span>' + (on ? ' <span class="badge">This week</span>' : '') + '</h2>' +
            '<p><strong>Presenter:</strong> ' + (names.length ? esc(names[i % names.length]) : '<span class="muted">add names above</span>') + '</p>' +
            '<ul class="bee-chlist">' + w.chapters.map(function (c) { return '<li>' + chLink(c) + ' · <a href="#/c/' + c.id + '/high-yield">high yield</a></li>'; }).join('') + '</ul>' +
            (checks.length ? '<details class="bee-det"><summary>Discussion questions</summary><ol>' + checks.map(function (x) { return '<li>' + fmt(x.q || x) + '</li>'; }).join('') + '</ol></details>' : '') +
            '<p class="bee-acts">' + (link ? '<a class="btn btn--small btn--solid" href="' + esc(link) + '">Group quiz (10)</a> <button class="btn btn--small" type="button" data-copy="' + esc(link) + '">Copy quiz link</button> ' : '') +
            '<label class="bee-check"><input type="checkbox" data-sess="' + w.no + '"' + (S[w.no] ? ' checked' : '') + '> Session done</label></p></section>';
        }).join('');
      page('peer', 'Peer review sessions', '', body);
      var m = A.main();
      m.querySelector('#bpp-save').addEventListener('click', function () { store.set('beePeople', m.querySelector('#bpp').value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean).slice(0, 40)); renderPeer(); A.toast('Saved'); });
      m.querySelectorAll('[data-sess]').forEach(function (b) { b.addEventListener('change', function () { var s = store.get('beeSess', {}) || {}; if (b.checked) s[b.getAttribute('data-sess')] = Date.now(); else delete s[b.getAttribute('data-sess')]; store.set('beeSess', s); }); });
      m.querySelectorAll('[data-copy]').forEach(function (b) {
        b.addEventListener('click', function () {
          var t = b.getAttribute('data-copy');
          (navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { A.toast('Quiz link copied'); }).catch(function () { window.prompt('Copy this link:', t); });
        });
      });
    }
    function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

    function route(p) {
      stopTimer();
      switch (p[1]) {
        case undefined: case '': return renderHub();
        case 'weeks': return renderWeeks();
        case 'plan': return renderPlan();
        case 'rapid': return renderRapidSetup(p[2] || 'all', p[3] || 'mix');
        case 'team': return renderTeamSetup(p[2] || 'all');
        case 'weak': return renderWeak();
        case 'peer': return renderPeer();
      }
      A.renderMissing();
    }
    function homeTile() {
      var d = daysLeft();
      return '<a class="tool" href="#/bee"><span class="tool__name">Kaplan Quiz Bee prep</span><span class="tool__meta">' + d + ' days to June · ' + Object.keys(done()).length + '/' + chs().length + ' chapters studied</span></a>';
    }
    function searchItems() {
      return [{ title: 'Kaplan Quiz Bee prep', text: 'Quiz bee June study plan rapid fire team round weak spots peer review four weeks', href: '#/bee' }];
    }
    return { route: route, homeTile: homeTile, searchItems: searchItems };
  };
})();
