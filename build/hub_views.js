  /* ===== PsychStudy screens: home, Books, offline downloads ===== */
  var BOOKS = window.BOOKS || [];
  function bookById(id) { for (var i = 0; i < BOOKS.length; i++) if (BOOKS[i].id === id) return BOOKS[i]; return null; }
  function fmtMB(b) { return (b / 1e6).toFixed(b > 1e7 ? 0 : 1) + ' MB'; }
  function dot(b) { return '<span class="bk__dot" aria-hidden="true" style="background:' + esc(b.dot) + '"></span>'; }

  /* Resume: the book opened last (each book page records it through js/ps-bridge.js). */
  window.RESUME = function () {
    var l = store.get('lastBook', null), b = l && bookById(l.id);
    if (!b || b.status !== 'ready') return null;
    return { href: b.href, title: b.name, meta: b.source };
  };

  /* Exam-prep tiles. Kaplan's tools are live now; the cross-book tools arrive in pass 5. */
  var PREP = [
    { t: 'Quiz Bee prep', m: 'Kaplan · June countdown, rounds, team play', href: 'kaplan/#/bee', ico: 'star' },
    { t: 'Board-style exam', m: 'Kaplan now · all books in pass 5', href: 'kaplan/#/exam', ico: 'list' },
    { t: 'Daily review', m: 'Kaplan now · all books in pass 5', href: 'kaplan/#/review', ico: 'calendar' },
    { t: 'Mistakes and weak topics', m: 'Kaplan now · all books in pass 5', href: 'kaplan/#/weak', ico: 'info' },
    { t: 'Monthly quiz builder', m: 'Kaplan, Stahl and DSM-5-TR · pass 5', soon: true },
    { t: 'Topic mode', m: 'One disorder across all five books · pass 5', soon: true },
    { t: 'Board countdown and plan', m: 'Philippine boards · pass 5', soon: true }
  ];

  VIEWS.home = function () {
    var latest = CHANGELOG[0], unseen = unseenNews().length;
    var resume = window.RESUME();
    var off = store.get('offline', {});
    return '<div class="wrap home2">' +
      '<div class="home2__head"><p class="home2__eyebrow">Board, monthly quiz and Quiz Bee prep</p><h1 class="home2__h">Kaplan, Stahl, DSM-5-TR, Shea and MI: every review tool in one place</h1></div>' +
      '<button type="button" class="home2__search" data-open-search><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15.5 15.5L20 20" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span>' + esc(t('search.placeholder')) + '</span></button>' +
      (resume ? '<a class="resume" href="' + esc(resume.href) + '"><span class="resume__ico" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="currentColor"/></svg></span><span class="resume__body"><span class="resume__k">' + esc(t('home.resume')) + '</span><span class="resume__t">' + esc(resume.title) + '</span><span class="resume__m">' + esc(resume.meta) + '</span></span>' + icon('chevron', 'resume__go') + '</a>' : '') +
      '<h2 class="home2__sec">Books</h2><div class="bks">' + BOOKS.map(function (b) {
        var ready = b.status === 'ready';
        return '<a class="bk' + (ready ? '' : ' bk--soon') + '" href="' + esc(ready ? b.href : '#/books/' + b.id) + '">' + dot(b) +
          '<span class="bk__body"><span class="bk__t">' + esc(b.name) + '</span><span class="bk__s">' + esc(b.source) + '</span><span class="bk__m">' + esc(b.stat) + (off[b.id] ? ' · offline' : '') + '</span></span>' +
          (ready ? icon('chevron', 'bk__go') : '<span class="bk__soon">Pass ' + b.pass + '</span>') + '</a>';
      }).join('') + '</div>' +
      '<h2 class="home2__sec">Exam prep</h2><div class="hubs">' + PREP.map(function (p) {
        return p.soon
          ? '<div class="hub hub--soon">' + icon('clock', 'hub__ico') + '<span class="hub__t">' + esc(p.t) + '</span><span class="hub__m">' + esc(p.m) + '</span></div>'
          : '<a class="hub" href="' + esc(p.href) + '">' + icon(p.ico, 'hub__ico') + '<span class="hub__t">' + esc(p.t) + '</span><span class="hub__m">' + esc(p.m) + '</span></a>';
      }).join('') + '</div>' +
      '<p class="home2__links"><a href="#/books">All books and what’s inside</a> · <a href="#/books/offline">Download for offline</a></p>' +
      (latest ? '<a class="home2__news" href="#/whats-new">' + (unseen ? '<span class="home2__dot" aria-hidden="true"></span>' : '') + '<span>' + esc(tf('home.newIn', { version: latest.version, title: latest.title })) + '</span><span class="home2__see">' + esc(t('home.see')) + '</span></a>' : '') +
    '</div>';
  };

  /* Books page: what each book contains, open it, and keep it offline. #/books/<id> scrolls to one book. */
  TITLES.books = 'Books';
  VIEWS.books = function () {
    var off = store.get('offline', {});
    return '<div class="wrap page">' + crumb('#/', t('nav.home')) +
      '<header class="page__head"><h1>Books</h1><p>Each book opens in its own section and loads only when you open it, so PsychStudy stays light on your phone. Download a book to use it with no connection. The study guides stay in the original apps; everything else is here.</p></header>' +
      BOOKS.map(function (b) {
        var ready = b.status === 'ready', o = off[b.id];
        return '<section class="card bkd" id="bk-' + b.id + '">' +
          '<div class="bkd__head">' + dot(b) + '<div><h2>' + esc(b.name) + '</h2><p>' + esc(b.source) + '</p></div>' +
            (ready ? '<a class="btn btn--solid" href="' + esc(b.href) + '">Open</a>' : '<span class="bk__soon">Coming in pass ' + b.pass + '</span>') + '</div>' +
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
  };
  var busy = {};
  function onOffClick(e) {
    var g = e.target.closest && e.target.closest('[data-off-get]'), d = e.target.closest && e.target.closest('[data-off-del]');
    if (g) downloadBook(g.getAttribute('data-off-get'));
    if (d) removeBook(d.getAttribute('data-off-del'));
  }
  function offBox(id) { return document.querySelector('[data-off="' + id + '"]'); }
  function downloadBook(id) {
    var b = bookById(id); if (!b || busy[id]) return;
    if (!navigator.onLine) { toastMsg('You are offline. Connect to download.'); return; }
    busy[id] = true;
    var box = offBox(id), base = new URL(b.href, location.href);
    if (box) box.innerHTML = '<p class="bkd__st">Getting the file list…</p><div class="meter__bar"><span style="width:0%"></span></div>';
    fetch(new URL('offline-files.json', base).href, { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (list) {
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
      toastMsg(b.short + ' is ready to use offline.');
    }).catch(function (err) {
      busy[id] = false; var bx = offBox(id); if (bx) bx.innerHTML = offRow(b, store.get('offline', {})[id], 'The download stopped (' + esc(String(err.message || err)) + '). Check your connection and try again. <button type="button" class="link-btn" data-off-get="' + id + '">Try again</button>');
    });
  }
  function removeBook(id) {
    var b = bookById(id);
    caches.delete('psychstudy-book-' + id).then(function () {
      var off = store.get('offline', {}); delete off[id]; store.set('offline', off);
      var bx = offBox(id); if (bx) bx.innerHTML = offRow(b, null);
      toastMsg('Offline copy of ' + b.short + ' removed. Your progress is kept.');
    });
  }
  /* A downloaded book whose files changed since: say so, so the offline copy can be refreshed. */
  function checkOfflineVersions() {
    var off = store.get('offline', {});
    Object.keys(off).forEach(function (id) {
      var b = bookById(id); if (!b || !navigator.onLine) return;
      fetch(new URL('offline-files.json', new URL(b.href, location.href)).href, { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (list) {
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
