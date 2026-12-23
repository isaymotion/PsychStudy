/* PsychStudy Drugs: Kaplan + Stahl. Loaded only when #/drugs opens (with drugs/data.js and drugs/drugs.css).
   Routes (all under #/drugs):
     (none)              list, grouped by Kaplan class or Stahl family, with book filter
     d/<id>              one drug, both books side by side, every field tagged with its book
     class/k-<id>|s-<id> a Kaplan class or a Stahl family
     compare/<a,b,c,d>   2 to 4 drugs side by side
     mech[/scope]        mechanism-to-effect drill (Stahl's "via" for each side effect, Kaplan's level beside it)
     deck[/scope]        combined drug deck (Kaplan drill cards + Stahl drug cards), SM-2, stored under p:v1:
     monitor             printable monitoring sheet (Kaplan monitoring + Stahl monitoring tables)
   Rule: nothing is inferred. A side effect's "why" is shown only where Stahl gives one; where the books do not
   overlap, the row says Kaplan only or Stahl only. Plain ES5, no dependencies. */
(function () {
  'use strict';
  var D = window.PSD, PREFIX = 'p:v1:';
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem(PREFIX + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(PREFIX + k, JSON.stringify(v)); } catch (e) {} }
  };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fmt(s) { return esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\*(.+?)\*/g, '<em>$1</em>'); }
  function plain(s) { return String(s || '').replace(/\*\*?/g, ''); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  var BY = {}, KCLS = {}, SFAM = {};
  D.drugs.forEach(function (d) { BY[d.id] = d; });
  D.kClasses.forEach(function (c) { KCLS[c.id] = c; });
  D.sFamilies.forEach(function (f) { SFAM[f.id] = f; });
  /* Kaplan's `book` flag: true = described in the 12th edition, 'list' = only named there, false = not in it (the
     entry comes from current labeling). Coverage and tags follow the book, not the Kaplan section's entry. */
  function in12(d) { return !!(d.k && d.k.book !== false); }
  function books(d) { return in12(d) ? (d.s ? 'both' : 'k') : d.s ? 's' : 'new'; }
  function not12(d) { return !!(d.k && (d.k.book === false || d.k.book === 'list')); }
  function mark12(d) {
    if (!not12(d)) return '';
    var l = d.k.book === 'list';
    return '<span class="dsrc dsrc--u" title="' + (l ? 'Only named in Kaplan’s 12th edition; details may come from later sources' : 'Not in Kaplan’s 12th edition; details from current labeling') + '">' + (l ? 'Listed only in 12e' : 'Not in 12e') + '</span>';
  }
  var K = 'Kaplan', S = 'Stahl';
  var KBOOK = 'Kaplan & Sadock’s Synopsis of Psychiatry, 12th ed.', SBOOK = 'Stahl’s Essential Psychopharmacology, 5th ed.';

  /* ---------- source tags ---------- */
  function kSec(d) { var c = d.k && d.k.chapter ? String(d.k.chapter).replace(/^ch/, '').replace('-', '.') : ''; return c ? 'section ' + c : ''; }
  function tag(b, extra) {
    return '<span class="dsrc dsrc--' + (b === K ? 'k' : b === S ? 's' : 'u') + '" title="' + esc(b === K ? KBOOK : b === S ? SBOOK : 'Published after both books') + '">' + esc(b) + (extra ? ' · ' + esc(extra) : '') + '</span>';
  }
  function kTag(d) { return mark12(d) || tag(K, kSec(d)); }
  function sTag(ref) { return tag(S, ref ? 'ch ' + parseInt(String(ref.ch).replace(/\D/g, ''), 10) + (ref.pages ? ', p. ' + ref.pages : '') : ''); }
  function sTagD(d) { var c = d.s && d.s.chapters && d.s.chapters[0]; return sTag(c); }
  function coverage(d) {
    var b = books(d);
    return '<span class="dcov dcov--' + b + '">' + (b === 'both' ? 'In both books' : b === 'k' ? 'Kaplan only' : b === 's' ? 'Stahl only' : 'In neither book') + '</span>';
  }
  function kClassOf(d) { return d.cls ? KCLS[d.cls] : null; }
  function kGroupOf(d) { var c = kClassOf(d); if (!c || !d.k) return null; for (var i = 0; i < (c.groups || []).length; i++) if (c.groups[i].id === d.k.group) return c.groups[i]; return null; }
  function sFamOf(d) { return d.fam ? SFAM[d.fam] : null; }
  function drugLink(d, cls) { return '<a class="' + (cls || '') + '" href="#/drugs/d/' + esc(d.id) + '">' + esc(d.name) + '</a>'; }

  /* ---------- side effect + reason (item 2) ----------
     Kaplan's profile dimension and Stahl's side-effect entry are put on one row only when Stahl's effect text names
     the same effect (keyword match on the effect, never on the mechanism). Stahl's `via` is shown as written. */
  var DIM_RE = {
    weight: /weight|metabolic|dyslipid|diabet|glucose|lipid|insulin/i, sedation: /sedat|somnolen|drows|sleepiness/i,
    eps: /\bEPS\b|motor|parkinson|akathisia|dyston|tardive|extrapyramidal|\bDIP\b/i, prolactin: /prolactin|galactorr/i,
    qtc: /\bQTc?\b|torsade/i, ach: /anticholinergic|dry mouth|constipat|urinary retention|blurred vision/i,
    anticholinergic: /anticholinergic|dry mouth|constipat|urinary retention|blurred vision/i,
    ortho: /orthostat|hypotension|dizz/i, sexual: /sexual|libido|erectile|orgasm|ejaculat/i, overdose: /overdose|lethal/i,
    interact: /interaction|CYP|inhibit(s|or) .*metabol/i, dependence: /dependen|withdrawal|tolerance|abuse|addict|rebound/i,
    abuse: /abuse|addict|euphori|misuse|dependen/i, cognitive: /cogniti|memory|amnes|confusion|psychomotor/i,
    rash: /rash|stevens|\bSJS\b|\bTEN\b|DRESS/i, blood: /agranulocyt|neutropen|thrombocyt|aplastic|leukopen|blood dyscras/i,
    liver: /hepat|liver/i, renal: /renal|kidney|nephr|polyuria|diabetes insipidus/i, teratogen: /teratogen|neural tube|birth defect|pregnan|ebstein/i,
    cardiac: /cardi|heart|tachycard|bradycard|arrhythm|QTc?\b/i, cardio: /cardi|heart|tachycard|blood pressure|hypertens|arrhythm/i,
    gi: /nausea|vomit|diarrh|\bGI\b|gastro/i, appetite: /appetite|anorexia|weight loss/i, insomnia: /insomnia|sleep/i,
    resp: /respirat/i, serotonin: /serotonin syndrome/i, bleed: /bleed/i, complex: /complex sleep|sleepwalk|sleep.driving|parasomn/i,
    psych: /psychos|mania|manic|agitation|anxiety|suicid|hallucin|mood/i
  };
  var LEVEL = { N: 'None or minimal', L: 'Low', M: 'Moderate', H: 'High' };
  function profileDims(d) { var c = kClassOf(d); return (c && c.profile || []).filter(function (p) { return d.k && d.k.profile && d.k.profile[p[0]]; }); }
  function effectRows(d) {
    var se = (d.s && d.s.sideEffects) || [], used = {}, rows = [];
    profileDims(d).forEach(function (p) {
      var re = DIM_RE[p[0]], hits = [];
      if (re) se.forEach(function (x, i) { if (re.test(plain(x.e))) { hits.push(x); used[i] = 1; } });
      rows.push({ label: p[1], dim: p[0], level: d.k.profile[p[0]], s: hits });
    });
    se.forEach(function (x, i) { if (!used[i]) rows.push({ label: null, level: null, s: [x] }); });
    return rows;
  }
  function lvl(l) { return l ? '<span class="dlvlw">' + pips(l, LEVEL[l] || l) + '<span class="dlvl dlvl--' + l + '">' + esc(LEVEL[l] || l) + '</span></span>' : ''; }
  function effectTable(d) {
    var rows = effectRows(d);
    if (!rows.length) return '';
    return '<div class="table-wrap"><table class="dtab dtab--fx"><thead><tr><th scope="col">Effect</th><th scope="col">' + (mark12(d) || tag(K, 'level')) + '</th><th scope="col">' + tag(S, 'why') + '</th></tr></thead><tbody>' +
      rows.map(function (r) {
        var sCell = r.s.length ? r.s.map(function (x) { return '<p class="dfx__e">' + fmt(x.e) + '</p><p class="dfx__via">' + fmt(x.via || '') + '</p>'; }).join('') :
          (d.s ? '<span class="dnone">Not listed by Stahl' + (not12(d) ? '' : ' · <b>Kaplan only</b>') + '</span>' : '<span class="dnone">Not in Stahl</span>');
        var kCell = r.level ? lvl(r.level) : (d.k ? '<span class="dnone">Not rated by Kaplan · <b>Stahl only</b></span>' : '<span class="dnone">Not in Kaplan</span>');
        return '<tr><th scope="row">' + (r.label ? esc(r.label) : '<span class="dnone">Stahl only</span>') + '</th><td>' + kCell + '</td><td>' + sCell + '</td></tr>';
      }).join('') + '</tbody></table></div>' +
      '<p class="dnote">A row joins the two books only where Stahl names the same effect that Kaplan rates. The “why” is Stahl’s, as written; no mechanism is filled in where a book gives none.</p>';
  }

  /* ---------- small renderers ---------- */
  function list(items) { return items && items.length ? '<ul class="dlist">' + items.map(function (x) { return '<li>' + fmt(x) + '</li>'; }).join('') + '</ul>' : ''; }
  function block(title, tg, body) { return body ? '<div class="dblk"><p class="dblk__h"><span>' + esc(title) + '</span>' + tg + '</p>' + body + '</div>' : ''; }
  function sec(id, title, body) { return body ? '<section class="dsec" id="' + id + '"><h2>' + esc(title) + '</h2>' + body + '</section>' : ''; }
  function dots(n) { var o = ''; for (var i = 1; i <= 4; i++) o += '<i class="' + (i <= n ? 'on' : '') + '"></i>'; return '<span class="ddots" aria-label="strength ' + n + ' of 4">' + o + '</span>'; }
  function targetsTable(s) {
    if (!s || !s.targets || !s.targets.length) return '';
    return '<div class="table-wrap"><table class="dtab"><thead><tr><th scope="col">Target</th><th scope="col">Action</th><th scope="col">Strength</th></tr></thead><tbody>' +
      s.targets.slice().sort(function (a, b) { return (b.s || 0) - (a.s || 0); }).map(function (t) {
        return '<tr><th scope="row">' + esc(D.targets[t.t] || t.t) + (t.note ? ' <span class="dnone">(' + esc(t.note) + ')</span>' : '') + '</th><td>' + esc(t.action || '') + '</td><td>' + dots(t.s || 0) + '</td></tr>';
      }).join('') + '</tbody></table></div>';
  }
  function updatesHTML(d) {
    var u = [];
    ((d.k && d.k.updates) || []).forEach(function (x) { u.push({ x: x, b: K }); });
    ((d.s && d.s.updates) || []).forEach(function (x) { u.push({ x: x, b: S }); });
    if (!u.length) return '';
    return u.map(function (o) {
      return '<aside class="dupd"><p class="dupd__h"><span class="dupd__y">' + esc(o.x.year || '') + '</span>' + esc(o.x.title || 'Update') + '</p><p>' + fmt(o.x.text) + '</p>' +
        '<p class="dupd__src">Post-publication, not from either book (kept in the ' + esc(o.b) + ' section).' + (o.x.source ? ' Source: ' + esc(o.x.source) + '.' : '') + ' Confirm against current labeling.</p></aside>';
    }).join('');
  }
  function monEntries(d) {
    if (!d.s) return [];
    return (D.monitoring || []).filter(function (m) {
      if (m.scope === 'drug') return (m.drugs || []).indexOf(d.s.id) >= 0;
      return (m.groups || []).indexOf(d.s.group) >= 0 || (m.drugs || []).indexOf(d.s.id) >= 0;
    });
  }
  function head(title, sub, crumbHref, crumbLabel) {
    return '<p class="crumb"><a href="' + crumbHref + '"><svg class="crumb__ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>' + esc(crumbLabel) + '</a></p>' +
      '<header class="page__head"><h1>' + title + '</h1>' + (sub ? '<p>' + sub + '</p>' : '') + '</header>';
  }
  function tools(active) {
    return '<nav class="dtools" aria-label="Drug tools">' + [['', 'All drugs'], ['compare', 'Compare'], ['mech', 'Mechanism drill'], ['deck', 'Drug deck'], ['monitor', 'Monitoring sheet']].map(function (t) {
      return '<a class="filter" href="#/drugs' + (t[0] ? '/' + t[0] : '') + '"' + (active === t[0] ? ' aria-current="page"' : '') + '>' + t[1] + '</a>';
    }).join('') + '</nav>';
  }

  /* ---------- list (and class pages, item 5) ----------
     Pass 7a (hub 1.9.0) brings in the Kaplan Drugs browser: class and indication filters, the "Low weight gain /
     Low EPS / …" chips (each Kaplan class's lowFilters: a drug passes only when Kaplan rates it N or L, so a drug
     Kaplan does not rate drops out, as in Kaplan's own app), and the coloured side-effect bars on every row
     (Kaplan's profile levels: 1 bar low, 2 moderate, 3 high; none = none or minimal). Stahl rates none of these, so
     no bars are drawn for Stahl-only drugs. Prefs: p:v1:drugList {by, f, cls, ind, low[]}. */
  var LV = { N: 0, L: 1, M: 2, H: 3 };
  function pips(l, label) {
    var n = LV[l]; if (n == null) return '';
    var o = '<span class="dpips dpips--' + n + '" role="img" aria-label="' + esc(label) + ': ' + esc(LEVEL[l]) + '" title="' + esc(LEVEL[l]) + '">';
    for (var i = 1; i <= 3; i++) o += '<i' + (i <= n ? ' class="on"' : '') + '></i>';
    return o + '</span>';
  }
  function miniBars(d) {
    var dims = profileDims(d).slice(0, 4); if (!dims.length) return '';
    return '<span class="dmini">' + dims.map(function (p) { return '<span class="dmini__i"><span class="dmini__l">' + esc(p[1].replace(' and metabolic', '').replace(' or conduction', '')) + '</span>' + pips(d.k.profile[p[0]], p[1]) + '</span>'; }).join('') + '</span>';
  }
  function hasUpd(d) { return ((d.k && d.k.updates) || []).length || ((d.s && d.s.updates) || []).length; }
  function rowHTML(d) {
    var sub = d.k ? (d.k.summary || '') : (d.s.short || ''), br = d.k && d.k.brands && d.k.brands.length ? d.k.brands.join(', ') : d.s && d.s.brand ? String(d.s.brand) : '';
    return '<li data-q="' + esc((d.name + ' ' + br).toLowerCase()) + '"><a class="drow" href="#/drugs/d/' + esc(d.id) + '"><span class="drow__t">' + esc(d.name) + (hasUpd(d) ? ' <span class="dupd">Updated</span>' : '') + (not12(d) ? ' ' + mark12(d) : '') + '</span>' + coverage(d) +
      (br ? '<span class="drow__b">' + esc(br) + '</span>' : '') + '<span class="drow__s">' + fmt(sub) + '</span>' + miniBars(d) + '</a></li>';
  }
  function filterBooks(arr, f) { return arr.filter(function (d) { return f === 'all' || books(d) === f; }); }
  function listPrefs() { var p = store.get('drugList', null) || {}; return { by: p.by || 'k', f: p.f || 'all', cls: p.cls || 'all', ind: p.ind || '', low: Array.isArray(p.low) ? p.low : [] }; }
  function lowSet(p) { var o = {}, L = []; D.kClasses.forEach(function (c) { if (p.cls === 'all' || p.cls === c.id) (c.lowFilters || []).forEach(function (f) { if (!o[f[0]]) { o[f[0]] = 1; L.push(f); } }); }); return L; }
  function indSet(p) { var o = {}; D.kClasses.forEach(function (c) { if (p.cls === 'all' || p.cls === c.id) Object.keys(c.indications || {}).forEach(function (k) { o[k] = c.indications[k]; }); }); return o; }
  function passes(d, p) {
    if (p.cls !== 'all' && d.cls !== p.cls) return false;
    if (p.ind && !(d.k && (d.k.ind || []).indexOf(p.ind) >= 0)) return false;
    for (var i = 0; i < p.low.length; i++) { var v = d.k && d.k.profile && d.k.profile[p.low[i]]; if (!v || LV[v] > 1) return false; }
    return true;
  }
  function viewList() {
    T = 'Drugs: Kaplan + Stahl — PsychStudy';
    var p = listPrefs(), kOnly = p.cls !== 'all' || p.ind || p.low.length;
    var counts = { all: D.drugs.length, both: 0, k: 0, s: 0, 'new': 0 }; D.drugs.forEach(function (d) { counts[books(d)]++; });
    var pool = D.drugs.filter(function (d) { return passes(d, p); }), groups = [];
    if (p.by === 'k') {
      D.kClasses.forEach(function (c) { if (p.cls === 'all' || p.cls === c.id) groups.push({ c: c, href: '#/drugs/class/k-' + c.id, label: c.label, drugs: pool.filter(function (d) { return d.cls === c.id; }) }); });
      if (!kOnly) groups.push({ label: 'No entry in the Kaplan section (Stahl only)', drugs: pool.filter(function (d) { return !d.k; }) });
    } else {
      D.sFamilies.forEach(function (f) { groups.push({ href: '#/drugs/class/s-' + f.id, label: f.label, drugs: pool.filter(function (d) { return d.fam === f.id; }) }); });
      groups.push({ label: 'Not in Stahl’s drug library', drugs: pool.filter(function (d) { return !d.s; }) });
    }
    var LS = lowSet(p), IS = indSet(p), shownN = 0;
    var body = groups.map(function (g) {
      var ds = filterBooks(g.drugs, p.f); if (!ds.length) return ''; shownN += ds.length;
      var inner;
      if (g.c && (g.c.groups || []).length) {
        var gl = g.c.groups.concat([{ id: null, label: 'Other' }]);
        inner = gl.map(function (gr) {
          var gd = ds.filter(function (d) { return gr.id ? d.k && d.k.group === gr.id : !(d.k && g.c.groups.some(function (x) { return x.id === d.k.group; })); });
          if (!gd.length) return '';
          var scope = gr.id ? 'grp-' + g.c.id + ':' + gr.id : 'cls-' + g.c.id, n = gr.id ? deckCards(scope).length : 0;
          return '<div class="dsub"><div class="dsub__h"><h3>' + esc(gr.label) + ' <small>(' + gd.length + ')</small></h3><div class="dsub__a">' +
            (n ? '<a class="btn btn--small" href="#/drugs/deck/' + esc(scope) + '">Drill ' + n + ' cards</a>' : '') +
            (gd.length > 1 ? '<a class="btn btn--small" href="#/drugs/compare/' + gd.slice(0, 4).map(function (d) { return esc(d.id); }).join(',') + '">Compare</a>' : '') +
            '</div></div><ul class="drows">' + gd.map(rowHTML).join('') + '</ul></div>';
        }).join('');
      } else inner = '<ul class="drows">' + ds.map(rowHTML).join('') + '</ul>';
      return '<section class="dgrp"><h2>' + (g.href ? '<a href="' + g.href + '">' + esc(g.label) + '</a>' : esc(g.label)) + ' <small>' + ds.length + '</small></h2>' + inner + '</section>';
    }).join('');
    return '<div class="wrap page dpage">' + head('Drugs: Kaplan + Stahl', 'Every drug from Kaplan’s drug chapter and Stahl’s drug library on one page each, with the book named on every field. ' + D.drugs.length + ' drugs: ' + counts.both + ' in both books, ' + counts.k + ' Kaplan only, ' + counts.s + ' Stahl only, ' + counts['new'] + ' in neither book.', '#/', 'Home') +
      tools('') +
      '<div class="dbar"><label class="sr-only" for="dq">Filter drugs</label><input id="dq" class="dinput" type="search" placeholder="Filter by name or brand" autocomplete="off">' +
      '<div class="seg" role="radiogroup" aria-label="Group by"><label><input type="radio" name="dby" value="k"' + (p.by === 'k' ? ' checked' : '') + '><span>Kaplan classes</span></label><label><input type="radio" name="dby" value="s"' + (p.by === 's' ? ' checked' : '') + '><span>Stahl families</span></label></div>' +
      '<div class="filters" role="group" aria-label="Book">' + [['all', 'All'], ['both', 'Both books'], ['k', 'Kaplan only'], ['s', 'Stahl only'], ['new', 'In neither book']].map(function (o) {
        return '<button type="button" class="filter" data-df="' + o[0] + '" aria-pressed="' + (p.f === o[0]) + '">' + o[1] + ' <small>' + counts[o[0]] + '</small></button>';
      }).join('') + '</div>' +
      '<div class="dsel"><label class="dscope"><span>Class</span><select class="dinput" id="dcls"><option value="all">All classes</option>' + D.kClasses.map(function (c) { return '<option value="' + esc(c.id) + '"' + (p.cls === c.id ? ' selected' : '') + '>' + esc(c.label) + '</option>'; }).join('') + '</select></label>' +
      '<label class="dscope"><span>Indication</span><select class="dinput" id="dind"><option value="">Any indication</option>' + Object.keys(IS).map(function (k) { return '<option value="' + esc(k) + '"' + (p.ind === k ? ' selected' : '') + '>' + esc(IS[k]) + '</option>'; }).join('') + '</select></label></div>' +
      (LS.length ? '<div class="filters dlow" role="group" aria-label="Side-effect filters (Kaplan’s ratings)">' + LS.map(function (f) { return '<button type="button" class="filter" data-low="' + esc(f[0]) + '" aria-pressed="' + (p.low.indexOf(f[0]) >= 0) + '">' + esc(f[1]) + '</button>'; }).join('') + '</div>' : '') +
      (kOnly ? '<p class="dkonly">' + shownN + ' drug' + (shownN === 1 ? '' : 's') + ' match. Class, indication and side-effect filters use the Kaplan section, so drugs it has no entry for are left out while they are on. <button type="button" class="btn btn--small" id="dclear">Clear filters</button></p>' : '') +
      '</div>' + body +
      (shownN ? '' : '<div class="empty"><h2>No drugs match</h2><p>Loosen a filter to see more.</p></div>') +
      '<p class="dempty" hidden>No drug matches that name.</p>' +
      '<p class="dnote dkey"><span>Side-effect bars from Kaplan:</span> <span class="dkey__i">' + pips('L', 'Low') + ' low</span><span class="dkey__i">' + pips('M', 'Moderate') + ' moderate</span><span class="dkey__i">' + pips('H', 'High') + ' high</span><span class="dkey__i">' + pips('N', 'None') + ' none or minimal</span>. Stahl does not rate these, so drugs with only a Stahl entry have no bars. Drugs marked “Not in 12e” or “Listed only in 12e” are not described in Kaplan’s 12th edition, so their details and ratings are from later sources.</p></div>';
  }
  function afterList() {
    var m = document.getElementById('main'), q = m.querySelector('#dq');
    function filt() {
      var v = q.value.trim().toLowerCase(), any = false;
      m.querySelectorAll('.dgrp').forEach(function (g) {
        var n = 0;
        g.querySelectorAll('.dsub').forEach(function (s) { var k = 0; s.querySelectorAll('li').forEach(function (li) { var on = !v || li.getAttribute('data-q').indexOf(v) >= 0; li.hidden = !on; if (on) k++; }); s.hidden = !k; n += k; });
        if (!g.querySelector('.dsub')) g.querySelectorAll('li').forEach(function (li) { var on = !v || li.getAttribute('data-q').indexOf(v) >= 0; li.hidden = !on; if (on) n++; });
        g.hidden = !n; if (n) any = true;
      });
      var e = m.querySelector('.dempty'); if (e) e.hidden = any || !m.querySelector('.dgrp');
    }
    function set(fn) { var p = listPrefs(); fn(p); store.set('drugList', p); rerender(); }
    q.addEventListener('input', filt);
    m.querySelectorAll('input[name=dby]').forEach(function (r) { r.addEventListener('change', function () { set(function (p) { p.by = r.value; }); }); });
    m.querySelectorAll('[data-df]').forEach(function (b) { b.addEventListener('click', function () { set(function (p) { p.f = b.getAttribute('data-df'); }); }); });
    var c = m.querySelector('#dcls'); if (c) c.addEventListener('change', function () { set(function (p) { p.cls = c.value; p.ind = ''; p.low = []; }); });
    var i = m.querySelector('#dind'); if (i) i.addEventListener('change', function () { set(function (p) { p.ind = i.value; }); });
    m.querySelectorAll('[data-low]').forEach(function (b) { b.addEventListener('click', function () { var k = b.getAttribute('data-low'); set(function (p) { var j = p.low.indexOf(k); if (j >= 0) p.low.splice(j, 1); else p.low.push(k); }); }); });
    var cl = m.querySelector('#dclear'); if (cl) cl.addEventListener('click', function () { set(function (p) { p.cls = 'all'; p.ind = ''; p.low = []; }); });
  }
  function viewClass(key) {
    var kind = key.slice(0, 2), id = key.slice(2), html;
    if (kind === 'k-' && KCLS[id]) {
      var c = KCLS[id], ds = D.drugs.filter(function (d) { return d.cls === id; });
      var dims = c.profile || [];
      html = head(esc(c.label), fmt(c.intro || '') + ' ' + kTag({ k: { chapter: c.chapter } }), '#/drugs', 'Drugs') +
        '<p class="dacts"><a class="btn btn--small" href="#/drugs/deck/cls-' + esc(id) + '">Drill this class</a><a class="btn btn--small" href="#/drugs/mech/cls-' + esc(id) + '">Mechanism drill</a></p>' +
        (c.groups || []).concat([{ id: null, label: 'Other' }]).map(function (g) {
          var gd = ds.filter(function (d) { return g.id ? d.k.group === g.id : !(c.groups || []).some(function (x) { return x.id === d.k.group; }); });
          if (!gd.length) return '';
          return '<section class="dgrp"><h2>' + esc(g.label) + '</h2>' + (dims.length ? '<div class="table-wrap"><table class="dtab dtab--grid"><thead><tr><th scope="col">Drug</th>' + dims.map(function (p) { return '<th scope="col">' + esc(p[1]) + '</th>'; }).join('') + '</tr></thead><tbody>' +
            gd.map(function (d) { return '<tr><th scope="row">' + drugLink(d) + (not12(d) ? ' ' + mark12(d) : '') + (d.s || !in12(d) ? '' : ' <span class="dcov dcov--k">K</span>') + '</th>' + dims.map(function (p) { var l = d.k.profile && d.k.profile[p[0]]; return '<td>' + (l ? pips(l, p[1]) + '<span class="sr-only"> ' + esc(LEVEL[l]) + '</span>' : '') + '</td>'; }).join('') + '</tr>'; }).join('') +
            '</tbody></table></div>' : '<ul class="drows">' + gd.map(rowHTML).join('') + '</ul>') + '</section>';
        }).join('') + (dims.length ? '<p class="dnote dkey"><span>Levels from Kaplan:</span> <span class="dkey__i">' + pips('L', 'Low') + ' low</span><span class="dkey__i">' + pips('M', 'Moderate') + ' moderate</span><span class="dkey__i">' + pips('H', 'High') + ' high</span><span class="dkey__i">' + pips('N', 'None') + ' none or minimal</span>. Drugs marked K are not in Stahl’s library. “Not in 12e” and “Listed only in 12e” mark drugs the 12th edition does not describe, so their levels are from later sources.</p>' : '');
      T = c.label + ' — PsychStudy Drugs';
    } else if (kind === 's-' && SFAM[id]) {
      var f = SFAM[id], fd = D.drugs.filter(function (d) { return d.fam === id; });
      html = head(esc(f.label), 'Stahl’s drug family, by the library group each drug sits in. ' + tag(S), '#/drugs', 'Drugs') +
        '<p class="dacts"><a class="btn btn--small" href="#/drugs/deck/fam-' + esc(id) + '">Drill this family</a><a class="btn btn--small" href="#/drugs/mech/fam-' + esc(id) + '">Mechanism drill</a></p>' +
        f.groups.map(function (g) { var gd = fd.filter(function (d) { return d.s.group === g; }); return gd.length ? '<section class="dgrp"><h2>' + esc(g) + ' <small>' + gd.length + '</small></h2><ul class="drows">' + gd.map(rowHTML).join('') + '</ul></section>' : ''; }).join('');
      T = f.label + ' — PsychStudy Drugs';
    } else return missing();
    return '<div class="wrap page dpage">' + html + '</div>';
  }

  /* ---------- drug page (item 1) ---------- */
  function viewDrug(id) {
    var d = BY[id]; if (!d) return missing();
    var k = d.k, s = d.s, kc = kClassOf(d), kg = kGroupOf(d), sf = sFamOf(d);
    var brands = [];
    if (k && k.brands && k.brands.length) brands.push(esc(k.brands.join(', ')) + ' ' + (mark12(d) || tag(K)));
    if (s && s.brand) brands.push(esc(s.brand) + ' ' + tag(S));
    var chips = '';
    if (kc) chips += '<a class="chip" href="#/drugs/class/k-' + kc.id + '">' + esc(kc.label) + (kg ? ' · ' + esc(kg.short || kg.label) : '') + '</a>';
    if (sf) chips += '<a class="chip" href="#/drugs/class/s-' + sf.id + '">' + esc(sf.label) + ' · ' + esc(s.group) + '</a>';
    var top = '<header class="page__head dhead"><h1>' + esc(d.name) + '</h1><p class="dhead__meta">' + coverage(d) + (brands.length ? '<span>' + brands.join(' · ') + '</span>' : '') + '</p>' +
      '<p class="bkd__tools">' + chips + '</p>' +
      (k && k.summary ? '<p class="dlead">' + fmt(k.summary) + ' ' + kTag(d) + '</p>' : '') +
      (s && s.short ? '<p class="dlead">' + fmt(s.short) + ' ' + sTagD(d) + '</p>' : '') + '</header>';
    var nDeck = deckCards('drug-' + d.id).length, nMech = mechItems('drug-' + d.id).length;
    var acts = '<p class="dacts">' + (nDeck ? '<a class="btn btn--solid btn--small" href="#/drugs/deck/drug-' + esc(d.id) + '">Drill ' + nDeck + ' card' + (nDeck === 1 ? '' : 's') + '</a>' : '') +
      (nMech ? '<a class="btn btn--small" href="#/drugs/mech/drug-' + esc(d.id) + '">Mechanism drill</a>' : '') +
      '<a class="btn btn--small" href="#/drugs/compare/' + esc(d.id) + '">Compare with…</a>' +
      '<button type="button" class="btn btn--small" data-mon-add="' + esc(d.id) + '">' + (monSel().indexOf(d.id) >= 0 ? 'On monitoring sheet' : 'Add to monitoring sheet') + '</button></p>';

    var mech = block('Mechanism', kTag(d), k && k.mechanism ? '<p>' + fmt(k.mechanism) + '</p>' : '') +
      block('Mechanism', sTagD(d), s && s.mechanism ? '<p>' + fmt(s.mechanism) + '</p>' + (s.nbn ? '<p class="dnone">Neuroscience-based name: ' + esc(s.nbn) + '</p>' : '') : '') +
      block('Binding profile', tag(S), targetsTable(s));
    var uses = block('Indications', kTag(d), k && k.indications ? (k.indications.approved && k.indications.approved.length ? '<p class="dsub">Approved</p>' + list(k.indications.approved) : '') + (k.indications.other && k.indications.other.length ? '<p class="dsub">Other uses</p>' + list(k.indications.other) : '') : '') +
      block('Uses', sTagD(d), s ? list(s.uses) : '');
    var fx = effectTable(d) +
      block('Common side effects', kTag(d), k && k.effects ? list(k.effects.common) : '') +
      block('Serious side effects', kTag(d), k && k.effects ? list(k.effects.serious) : '');
    var dose = '';
    if (k) {
      var ds = k.dose || {};
      dose = block('Forms', kTag(d), k.forms ? '<p>' + fmt(k.forms) + '</p>' : '') +
        block('Dosing', kTag(d), (ds.start || ds.range || ds.max || ds.titration ? '<dl class="ddl">' + [['Start', ds.start], ['Titration', ds.titration], ['Usual range', ds.range], ['Maximum', ds.max]].filter(function (x) { return x[1]; }).map(function (x) { return '<div><dt>' + x[0] + '</dt><dd>' + fmt(x[1]) + '</dd></div>'; }).join('') + '</dl>' : '') + list(ds.notes)) +
        block('Half-life and kinetics', kTag(d), (k.half ? '<p><strong>Half-life:</strong> ' + fmt(k.half) + '</p>' : '') + list(k.pk)) +
        block('Special populations', kTag(d), Array.isArray(k.populations) ? list(k.populations) : (k.populations && typeof k.populations === 'object' ? '<dl class="ddl">' + Object.keys(k.populations).map(function (x) { return '<div><dt>' + esc(x) + '</dt><dd>' + fmt(k.populations[x]) + '</dd></div>'; }).join('') + '</dl>' : '')) +
        block('Potency', kTag(d), k.potency ? '<p>' + fmt(k.potency) + '</p>' : '');
    }
    var me = monEntries(d);
    var mon = block('Monitoring', kTag(d), k ? list(k.monitoring && k.monitoring.length ? k.monitoring : (k.drill && k.drill.mon && k.drill.mon !== '—' ? [k.drill.mon] : [])) : '') +
      (me.length ? block('Monitoring tables', tag(S), '<p>' + me.map(function (m) { return esc(m.name); }).join(', ') + ' checklist' + (me.length > 1 ? 's' : '') + ' from Stahl, with what the book says about each check. <a href="#/drugs/monitor">Open in the monitoring sheet</a>.</p>') : '');
    var inter = block('Interactions', kTag(d), k ? list(k.interactions) : '');
    var pearls = block('Pearls', kTag(d), k ? list(k.pearls) : '') + block('Pearls', sTagD(d), s ? list(s.pearls) : '') +
      block('Where the book says it', tag(S), s && s.facts && s.facts.length ? '<ul class="dlist">' + s.facts.map(function (f) { return '<li>' + fmt(f.text) + ' ' + sTag(f) + '</li>'; }).join('') + '</ul>' : '');
    var upd = updatesHTML(d);
    var open = '<p class="dacts dopen">' + (k ? '<a class="btn btn--small" href="kaplan/#/drugs/' + esc(k.id) + '">Open in Kaplan</a>' : '') + (s ? '<a class="btn btn--small" href="stahl/#/drugs/' + esc(s.id) + '">Open in Stahl</a>' : '') + '</p>';
    var only = not12(d) ? '<p class="callout dcall">' + (k.book === 'list' ? 'Kaplan’s 12th edition only names ' + esc(d.name) + '; points tagged “Listed only in 12e” may come' : esc(d.name) + ' is not in Kaplan’s 12th edition; points tagged “Not in 12e” come') + ' from current labeling and later sources, not from the book.' + (s ? '' : ' Stahl’s drug library has no entry for it.') + '</p>' : !k ? '<p class="callout dcall">Kaplan’s drug chapter has no entry for ' + esc(d.name) + '; everything below is from Stahl.</p>' : !s ? '<p class="callout dcall">Stahl’s drug library has no entry for ' + esc(d.name) + '; everything below is from Kaplan.</p>' : '';
    var toc = [['dm', 'Mechanism', mech], ['du', 'Uses', uses], ['dx', 'Side effects and why', fx], ['dd', 'Dosing', dose], ['dn', 'Monitoring', mon], ['di', 'Interactions', inter], ['dp', 'Pearls', pearls], ['dup', 'Updates', upd]].filter(function (x) { return x[2]; });
    T = d.name + ' — PsychStudy Drugs';
    return '<div class="wrap page dpage">' + '<p class="crumb"><a href="#/drugs"><svg class="crumb__ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>Drugs</a></p>' +
      top + acts + only +
      '<nav class="dtoc" aria-label="On this page">' + toc.map(function (x) { return '<a href="#/drugs/d/' + esc(d.id) + '" data-jump="' + x[0] + '">' + x[1] + '</a>'; }).join('') + '</nav>' +
      toc.map(function (x) { return sec(x[0], x[1] === 'Updates' ? 'Post-publication updates' : x[1], x[2]); }).join('') + open + '</div>';
  }

  /* ---------- compare (item 4) ---------- */
  function viewCompare(arg) {
    var ids = String(arg || '').split(',').filter(function (x) { return BY[x]; }).slice(0, 4);
    var opts = D.drugs.map(function (d) { return '<option value="' + esc(d.id) + '">' + esc(d.name) + '</option>'; }).join('');
    var picker = '<div class="dpick">' + [0, 1, 2, 3].map(function (i) {
      return '<label><span class="sr-only">Drug ' + (i + 1) + '</span><select class="dinput" data-cmp="' + i + '"><option value="">' + (i < 2 ? 'Choose a drug' : 'Add a drug (optional)') + '</option>' + opts.replace('value="' + (ids[i] || '#') + '"', 'value="' + (ids[i] || '#') + '" selected') + '</select></label>';
    }).join('') + '</div>';
    var body = '';
    if (ids.length >= 2) {
      var ds = ids.map(function (x) { return BY[x]; });
      var dims = [], seen = {};
      ds.forEach(function (d) { profileDims(d).forEach(function (p) { if (!seen[p[0]]) { seen[p[0]] = 1; dims.push(p); } }); });
      function row(label, tg, fn) {
        var cells = ds.map(fn); if (!cells.some(function (c) { return c; })) return '';
        return '<tr><th scope="row">' + esc(label) + ' ' + tg + '</th>' + cells.map(function (c) { return '<td>' + (c || '<span class="dnone">—</span>') + '</td>'; }).join('') + '</tr>';
      }
      var topT = function (s) { return s && s.targets ? s.targets.slice().sort(function (a, b) { return (b.s || 0) - (a.s || 0); }).slice(0, 6).map(function (t) { return esc(D.targets[t.t] || t.t) + ' ' + esc(t.action) + ' ' + dots(t.s || 0); }).join('<br>') : ''; };
      body = '<div class="table-wrap"><table class="dtab dtab--cmp"><thead><tr><th scope="col"><span class="sr-only">Field</span></th>' + ds.map(function (d) { return '<th scope="col">' + drugLink(d) + '<br>' + coverage(d) + (not12(d) ? ' ' + mark12(d) : '') + '</th>'; }).join('') + '</tr></thead><tbody>' +
        row('Class', tag(K), function (d) { var c = kClassOf(d), g = kGroupOf(d); return c ? esc(c.label) + (g ? '<br><span class="dnone">' + esc(g.short || g.label) + '</span>' : '') : ''; }) +
        row('Family', tag(S), function (d) { return d.s ? esc(d.s.group) : ''; }) +
        row('Mechanism', tag(K), function (d) { return d.k ? fmt(d.k.drill && d.k.drill.mech || d.k.mechanism) : ''; }) +
        row('Mechanism', tag(S), function (d) { return d.s ? fmt(d.s.mechanism) : ''; }) +
        row('Strongest targets', tag(S), function (d) { return topT(d.s); }) +
        dims.map(function (p) { return row(p[1], tag(K), function (d) { var l = d.k && d.k.profile && d.k.profile[p[0]]; return l ? lvl(l) : ''; }); }).join('') +
        row('Side effects and why', tag(S), function (d) { return d.s && d.s.sideEffects ? d.s.sideEffects.map(function (x) { return fmt(x.e) + (x.via ? ' <span class="dnone">← ' + fmt(x.via) + '</span>' : ''); }).join('<br>') : ''; }) +
        row('Usual dose', tag(K), function (d) { return d.k && d.k.dose ? fmt(d.k.dose.range || d.k.drill && d.k.drill.dose || '') : ''; }) +
        row('Half-life', tag(K), function (d) { return d.k ? fmt(d.k.half || '') : ''; }) +
        row('Monitoring', tag(K), function (d) { return d.k ? fmt(d.k.drill && d.k.drill.mon !== '—' ? d.k.drill.mon : '') : ''; }) +
        row('Defining side effects', tag(K), function (d) { return d.k ? fmt(d.k.drill && d.k.drill.se || '') : ''; }) +
        '</tbody></table></div><p class="dnote">Each row names its book. A dash means that book has nothing on it for that drug.' + (ds.some(not12) ? ' For drugs marked “Not in 12e” or “Listed only in 12e”, the Kaplan rows are from later sources, not from the 12th edition.' : '') + '</p>';
    } else body = '<p class="dnote">Choose two to four drugs. Tip: “Compare with…” on any drug page starts here with that drug filled in.</p>';
    T = 'Compare drugs — PsychStudy Drugs';
    return '<div class="wrap page dpage">' + head('Compare drugs', 'Two to four drugs side by side: Kaplan’s mechanism, side-effect profile, dose and monitoring next to Stahl’s binding profile and side effects with their reasons.', '#/drugs', 'Drugs') + tools('compare') + picker + body + '</div>';
  }
  function afterCompare() {
    var m = document.getElementById('main');
    m.querySelectorAll('[data-cmp]').forEach(function (s) {
      s.addEventListener('change', function () {
        var ids = []; m.querySelectorAll('[data-cmp]').forEach(function (x) { if (x.value && ids.indexOf(x.value) < 0) ids.push(x.value); });
        location.hash = '#/drugs/compare/' + ids.join(',');
      });
    });
  }

  /* ---------- scopes for drills and the deck ---------- */
  function scopeDrugs(scope) {
    scope = scope || 'all';
    if (scope === 'all') return D.drugs;
    if (scope === 'k') return D.drugs.filter(function (d) { return d.k; });
    if (scope === 's') return D.drugs.filter(function (d) { return d.s; });
    var i = scope.indexOf('-'), kind = scope.slice(0, i), v = scope.slice(i + 1);
    if (kind === 'drug') return BY[v] ? [BY[v]] : [];
    if (kind === 'cls') return D.drugs.filter(function (d) { return d.cls === v; });
    if (kind === 'fam') return D.drugs.filter(function (d) { return d.fam === v; });
    if (kind === 'grp') { var cg = v.split(':'); return D.drugs.filter(function (d) { return d.cls === cg[0] && d.k && d.k.group === cg[1]; }); }
    return D.drugs;
  }
  function scopeLabel(scope) {
    scope = scope || 'all';
    if (scope === 'all') return 'All drugs'; if (scope === 'k') return 'Kaplan cards only'; if (scope === 's') return 'Stahl cards only';
    var i = scope.indexOf('-'), kind = scope.slice(0, i), v = scope.slice(i + 1);
    if (kind === 'drug' && BY[v]) return BY[v].name;
    if (kind === 'cls' && KCLS[v]) return KCLS[v].label + ' (Kaplan class)';
    if (kind === 'fam' && SFAM[v]) return SFAM[v].label + ' (Stahl family)';
    if (kind === 'grp') { var cg = v.split(':'), c = KCLS[cg[0]], g = null; ((c && c.groups) || []).forEach(function (x) { if (x.id === cg[1]) g = x; }); if (c && g) return c.label + ': ' + (g.short || g.label) + ' (Kaplan)'; }
    return 'All drugs';
  }
  function scopeSelect(id, cur, withBooks) {
    var o = [['all', 'All drugs']];
    if (withBooks) o.push(['k', 'Kaplan cards only'], ['s', 'Stahl cards only']);
    D.kClasses.forEach(function (c) { o.push(['cls-' + c.id, 'Kaplan: ' + c.label]); });
    D.sFamilies.forEach(function (f) { o.push(['fam-' + f.id, 'Stahl: ' + f.label]); });
    if (cur && cur.indexOf('drug-') === 0 && BY[cur.slice(5)]) o.push([cur, BY[cur.slice(5)].name]);
    if (cur && cur.indexOf('grp-') === 0) o.push([cur, scopeLabel(cur)]);
    return '<label class="dscope"><span>Scope</span><select class="dinput" id="' + id + '">' + o.map(function (x) { return '<option value="' + esc(x[0]) + '"' + (x[0] === cur ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join('') + '</select></label>';
  }

  /* ---------- mechanism-to-effect drill (item 3) ---------- */
  var BAD_VIA = /not specified|no specific|^class actions?$|^drug interactions?$|^dose[- ]related$|^teratogenic$|^antibody infusion$|^unknown/i;
  function goodVia(x, d) { var v = plain(x.via || '').trim(); return v && !BAD_VIA.test(v) && v.toLowerCase() !== d.name.toLowerCase() && !BY[v.toLowerCase()]; }
  var VIA_POOL = null, FX_POOL = null;
  function pools() {
    if (VIA_POOL) return;
    var v = {}, f = [];
    D.drugs.forEach(function (d) { ((d.s && d.s.sideEffects) || []).forEach(function (x) { if (goodVia(x, d)) { v[plain(x.via)] = 1; f.push({ e: x.e, via: plain(x.via), d: d.id }); } }); });
    VIA_POOL = Object.keys(v); FX_POOL = f;
  }
  function dimsOf(text) { var o = []; for (var k in DIM_RE) if (DIM_RE[k].test(text)) o.push(k); return o; }
  function lowLabel(s) { return s.replace(/^[A-Z](?=[a-z])/, function (c) { return c.toLowerCase(); }); }   // keeps EPS, QTc, CYP, GI
  function mechItems(scope) {
    pools();
    var out = [];
    scopeDrugs(scope).forEach(function (d) {
      var se = ((d.s && d.s.sideEffects) || []).filter(function (x) { return goodVia(x, d); });
      if (!se.length) return;
      var ownVia = se.map(function (x) { return plain(x.via); }), ownDims = {};
      se.forEach(function (x) { dimsOf(plain(x.e)).forEach(function (k) { ownDims[k] = 1; }); });
      var rows = effectRows(d);
      se.forEach(function (x, i) {
        var kRow = null; rows.forEach(function (r) { if (r.level && r.s.indexOf(x) >= 0) kRow = r; });
        var kNote = kRow ? (not12(d) ? 'Rating of ' : 'Kaplan rates ') + lowLabel(kRow.label) + ' for ' + d.name + ': ' + (LEVEL[kRow.level] || kRow.level).toLowerCase() + '.' : '';
        out.push({ id: d.id + ':why' + i, d: d, kind: 'why', x: x, kNote: kNote, wrong: VIA_POOL.filter(function (v) { return ownVia.indexOf(v) < 0; }) });
        var wrongFx = FX_POOL.filter(function (f) { return f.d !== d.id && f.via !== plain(x.via) && !dimsOf(plain(f.e)).some(function (k) { return ownDims[k]; }); });
        if (wrongFx.length >= 3) out.push({ id: d.id + ':fx' + i, d: d, kind: 'fx', x: x, kNote: kNote, wrong: wrongFx.map(function (f) { return f.e; }) });
      });
    });
    return out;
  }
  var mech = null;
  function newMech(scope) {
    var items = shuffle(mechItems(scope)).slice(0, 10);
    mech = { scope: scope, items: items.map(function (it) {
      var right = it.kind === 'why' ? plain(it.x.via) : it.x.e, wrong = [], seen = {}; seen[plain(right).toLowerCase()] = 1;
      shuffle(it.wrong).forEach(function (w) { var p = plain(w).toLowerCase(); if (wrong.length < 3 && !seen[p]) { seen[p] = 1; wrong.push(w); } });
      return { it: it, choices: shuffle([right].concat(wrong)), right: right, pick: null };
    }), at: 0, score: 0 };
  }
  function viewMech(scope) {
    scope = scope || 'all';
    if (!mech || mech.scope !== scope) newMech(scope);
    var n = mechItems(scope).length;
    T = 'Mechanism drill — PsychStudy Drugs';
    return '<div class="wrap page dpage">' + head('Mechanism drill', 'Why does this drug cause that side effect? Questions are built from Stahl’s side-effect entries, which name the mechanism for each effect, with Kaplan’s rating of the same effect beside the answer where Kaplan rates it. Effects for which Stahl gives no mechanism are left out.', '#/drugs', 'Drugs') +
      tools('mech') + '<div class="dbar">' + scopeSelect('mscope', scope, false) + '<span class="dnone">' + n + ' questions in this scope</span></div><div id="mech-area" aria-live="polite"></div></div>';
  }
  function drawMech() {
    var area = document.getElementById('mech-area'); if (!area) return;
    if (!mech.items.length) { area.innerHTML = '<p class="callout">No drug in this scope has a side effect with a mechanism named by Stahl. Choose another scope.</p>'; return; }
    if (mech.at >= mech.items.length) {
      var st = store.get('drugMechStats', { n: 0, right: 0 });
      area.innerHTML = '<div class="card dq"><h2>' + mech.score + ' of ' + mech.items.length + ' right</h2><p class="dnone">All time: ' + st.right + ' of ' + st.n + '.</p><p class="dacts"><button type="button" class="btn btn--solid" id="mech-again">Ten more</button><a class="btn" href="#/drugs/deck/' + esc(mech.scope) + '">Drug deck for this scope</a></p></div>';
      area.querySelector('#mech-again').addEventListener('click', function () { newMech(mech.scope); drawMech(); });
      return;
    }
    var q = mech.items[mech.at], it = q.it, d = it.d;
    var stem = it.kind === 'why' ? 'Why does <strong>' + esc(d.name) + '</strong> cause this: ' + fmt(it.x.e) + '?' : 'Which effect of <strong>' + esc(d.name) + '</strong> does Stahl put down to ' + fmt(it.x.via) + '?';
    area.innerHTML = '<div class="card dq"><p class="dq__n">Question ' + (mech.at + 1) + ' of ' + mech.items.length + ' · ' + tag(S) + '</p><p class="dq__stem">' + stem + '</p><div class="dq__opts">' +
      q.choices.map(function (c, i) {
        var cls = q.pick == null ? '' : (c === q.right ? ' is-right' : (i === q.pick ? ' is-wrong' : ''));
        return '<button type="button" class="dq__opt' + cls + '" data-opt="' + i + '"' + (q.pick != null ? ' disabled' : '') + '>' + fmt(c) + '</button>';
      }).join('') + '</div>' +
      (q.pick != null ? '<div class="dq__why"><p><strong>' + (q.choices[q.pick] === q.right ? 'Right.' : 'Not quite.') + '</strong> ' + fmt(it.x.e) + ': ' + fmt(it.x.via) + ' ' + sTagD(d) + '</p>' + (it.kNote ? '<p>' + esc(it.kNote) + ' ' + kTag(d) + '</p>' : '') +
        '<p class="dacts"><button type="button" class="btn btn--solid" id="mech-next">' + (mech.at + 1 < mech.items.length ? 'Next' : 'See score') + '</button><a class="btn btn--small" href="#/drugs/d/' + esc(d.id) + '">' + esc(d.name) + ' page</a></p></div>' : '') + '</div>';
    area.querySelectorAll('[data-opt]').forEach(function (b) {
      b.addEventListener('click', function () {
        q.pick = +b.getAttribute('data-opt'); var ok = q.choices[q.pick] === q.right; if (ok) mech.score++;
        var st = store.get('drugMechStats', { n: 0, right: 0 }); st.n++; if (ok) st.right++; store.set('drugMechStats', st); if (window.PS_DAILY) window.PS_DAILY.log('q');
        drawMech(); var nx = document.getElementById('mech-next'); if (nx) nx.focus();
      });
    });
    var nx = area.querySelector('#mech-next'); if (nx) nx.addEventListener('click', function () { mech.at++; drawMech(); area.scrollIntoView({ block: 'nearest' }); });
  }
  function afterMech() {
    var s = document.getElementById('mscope');
    s.addEventListener('change', function () { location.hash = '#/drugs/mech/' + s.value; });
    drawMech();
  }

  /* ---------- combined drug deck (item 6), SM-2 as in the book sections ---------- */
  var ALL_CARDS = null;
  function allCards() {
    if (ALL_CARDS) return ALL_CARDS;
    var out = [];
    D.drugs.forEach(function (d) {
      var k = d.k; if (!k || !k.drill) return;
      var c = kClassOf(d), nm = '**' + d.name + '**' + (k.brands && k.brands.length ? ' (' + k.brands[0] + ')' : '');
      function add(suf, q, a) { out.push({ id: 'k:' + d.id + '-' + suf, b: K, q: q, a: a, drugs: [d.id], d: d }); }
      if (k.drill.mech) add('mech', 'What is the mechanism of ' + nm + '?', k.drill.mech);
      if (k.drill.dose) add('dose', nm + ': starting dose, usual range and maximum?', k.drill.dose);
      if (k.drill.se) add('se', nm + ': which side effects define it?', k.drill.se);
      if (k.drill.mon && k.drill.mon !== '—') add('mon', nm + ': what needs monitoring?', k.drill.mon);
      if (k.indications && k.indications.approved && k.indications.approved.length) add('ind', nm + ': what is it approved for?', k.indications.approved.join('; ') + (k.book !== true ? ' (post-publication)' : ''));
      (k.clues || []).forEach(function (cl, i) { add('who' + (i + 1), 'Which ' + (c && c.singular || 'drug') + ' is ' + cl + '?', nm + '. ' + (k.summary || '')); });
    });
    D.stahlCards.forEach(function (c) { out.push({ id: c.id, b: S, q: c.q, a: c.a, drugs: c.drugs, ch: c.ch, tag: c.tag }); });
    return (ALL_CARDS = out);
  }
  function deckCards(scope) {
    scope = scope || 'all';
    var cs = allCards();
    if (scope === 'all') return cs;
    if (scope === 'k') return cs.filter(function (c) { return c.b === K; });
    if (scope === 's') return cs.filter(function (c) { return c.b === S; });
    var ids = {}; scopeDrugs(scope).forEach(function (d) { ids[d.id] = 1; });
    return cs.filter(function (c) { return c.drugs.some(function (x) { return ids[x]; }); });
  }
  function today() { var d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000); }
  function srs() { return store.get('drugSRS', {}); }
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
  function tally(cards) {
    var S0 = srs(), t = { total: cards.length, fresh: 0, due: 0, mastered: 0 }, td = today();
    cards.forEach(function (c) { var s = S0[c.id]; if (!s) t.fresh++; else { if (s.d <= td) t.due++; if (s.i >= 21) t.mastered++; } });
    return t;
  }
  var deck = null;
  function newDeck(scope) {
    var S0 = srs(), td = today(), cards = deckCards(scope);
    var due = shuffle(cards.filter(function (c) { return S0[c.id] && S0[c.id].d <= td; }));
    var fresh = cards.filter(function (c) { return !S0[c.id]; }).slice(0, store.get('drugNewPerSession', 20));
    deck = { scope: scope, queue: due.concat(fresh), shown: false, done: 0 };
  }
  function viewDeck(scope) {
    scope = scope || 'all';
    if (!deck || deck.scope !== scope) newDeck(scope);
    var t = tally(deckCards(scope));
    T = 'Drug deck — PsychStudy Drugs';
    return '<div class="wrap page dpage">' + head('Drug deck', 'Kaplan’s drug drill cards (mechanism, dose, defining side effects, monitoring, approvals and “which drug?”) together with Stahl’s drug cards from every chapter, in one spaced-repetition deck. Progress is kept in PsychStudy, separate from the book sections.', '#/drugs', 'Drugs') +
      tools('deck') + '<div class="dbar">' + scopeSelect('dscope', scope, true) + '</div>' +
      '<dl class="bkd__counts dtally"><div><dt>' + t.total + '</dt><dd>cards</dd></div><div><dt>' + t.due + '</dt><dd>due</dd></div><div><dt>' + t.fresh + '</dt><dd>new</dd></div><div><dt>' + t.mastered + '</dt><dd>mastered</dd></div></dl>' +
      '<div id="deck-area" aria-live="polite"></div></div>';
  }
  function drawDeck() {
    var area = document.getElementById('deck-area'); if (!area) return;
    var c = deck.queue[0];
    if (!c) {
      area.innerHTML = '<div class="card dq"><h2>' + (deck.done ? 'Done for now' : 'Nothing due') + '</h2><p>' + (deck.done ? deck.done + ' card' + (deck.done === 1 ? '' : 's') + ' reviewed. ' : '') + 'New cards are introduced 20 at a time; due cards come back on their day.</p><p class="dacts"><button type="button" class="btn btn--solid" id="deck-more">Study more new cards</button><a class="btn" href="#/drugs/mech/' + esc(deck.scope === 'k' || deck.scope === 's' ? 'all' : deck.scope) + '">Mechanism drill</a></p></div>';
      area.querySelector('#deck-more').addEventListener('click', function () { newDeck(deck.scope); if (!deck.queue.length) { area.querySelector('h2').textContent = 'You have seen every card in this scope'; return; } drawDeck(); });
      return;
    }
    var S0 = srs(), s = S0[c.id];
    var src = c.b === K ? kTag(c.d) : sTag({ ch: c.ch });
    var dl = c.drugs.slice(0, 4).map(function (x) { return BY[x] ? '<a class="chip" href="#/drugs/d/' + esc(x) + '">' + esc(BY[x].name) + '</a>' : ''; }).join('');
    area.innerHTML = '<div class="card dq dcard"><p class="dq__n">' + deck.queue.length + ' left in this session · ' + src + (c.tag ? ' · ' + esc(c.tag) : '') + (s ? '' : ' · <b>new</b>') + '</p>' +
      '<p class="dq__stem">' + fmt(c.q) + '</p>' +
      (deck.shown ? '<div class="dcard__a">' + fmt(c.a) + '</div>' + (dl ? '<p class="bkd__tools">' + dl + '</p>' : '') +
        '<div class="drate" role="group" aria-label="How well did you know it?">' + [[1, 'Again'], [2, 'Hard'], [3, 'Good'], [4, 'Easy']].map(function (g) {
          return '<button type="button" class="btn drate__b drate__b--' + g[0] + '" data-g="' + g[0] + '">' + g[1] + '<small>' + ivLabel(srsNext(s, g[0]).i) + '</small></button>';
        }).join('') + '</div>' : '<p class="dacts"><button type="button" class="btn btn--solid" id="deck-show">Show answer</button></p>') + '</div>';
    var sh = area.querySelector('#deck-show'); if (sh) sh.addEventListener('click', function () { deck.shown = true; drawDeck(); var b = area.querySelector('[data-g="3"]'); if (b) b.focus(); });
    area.querySelectorAll('[data-g]').forEach(function (b) {
      b.addEventListener('click', function () {
        var g = +b.getAttribute('data-g'), all = srs(); all[c.id] = srsNext(all[c.id], g); store.set('drugSRS', all); if (window.PS_DAILY) window.PS_DAILY.log('c');
        deck.queue.shift(); if (g === 1) deck.queue.splice(Math.min(3, deck.queue.length), 0, c);
        deck.shown = false; deck.done++; drawDeck();
      });
    });
  }
  function afterDeck() {
    var s = document.getElementById('dscope');
    s.addEventListener('change', function () { location.hash = '#/drugs/deck/' + s.value; });
    drawDeck();
  }

  /* ---------- monitoring sheet (item 7) ---------- */
  function monSel() { return store.get('drugMonSheet', []).filter(function (x) { return BY[x]; }); }
  function viewMonitor() {
    var sel = monSel(), withStd = store.get('drugMonStd', true);
    var opts = D.drugs.filter(function (d) { return sel.indexOf(d.id) < 0 && (d.k && (d.k.monitoring || d.k.drill) || monEntries(d).length); })
      .map(function (d) { return '<option value="' + esc(d.id) + '">' + esc(d.name) + '</option>'; }).join('');
    var sheets = sel.map(function (id) {
      var d = BY[id], k = d.k, me = monEntries(d);
      var kList = k ? (k.monitoring && k.monitoring.length ? k.monitoring : (k.drill && k.drill.mon && k.drill.mon !== '—' ? [k.drill.mon] : [])) : [];
      var sT = me.map(function (m) {
        return '<p class="dsub">' + esc(m.name) + ' ' + tag(S) + '</p>' +
          '<div class="table-wrap"><table class="dtab dtab--mon"><thead><tr><th scope="col">Check</th><th scope="col">What the book says</th>' + (withStd ? '<th scope="col" class="dstd">Baseline</th><th scope="col" class="dstd">Early</th><th scope="col" class="dstd">Ongoing</th><th scope="col" class="dstd">Act on</th>' : '') + '<th scope="col" class="dtick">Done</th></tr></thead><tbody>' +
          m.rows.map(function (r) {
            return '<tr><th scope="row">' + fmt(r.param) + '</th><td>' + (r.book ? fmt(r.book.text) + ' ' + sTag(r.book) : '<span class="dnone">Not in the book</span>') + '</td>' +
              (withStd ? ['baseline', 'early', 'ongoing', 'act'].map(function (k2) { return '<td class="dstd">' + fmt(r[k2] || '') + '</td>'; }).join('') : '') + '<td class="dtick"><span class="dbox"></span></td></tr>';
          }).join('') + '</tbody></table></div>' +
          (withStd ? '<p class="dnote">Shaded columns: standard schedule, <b>not from the book</b>; summarized in the Stahl section from ' + esc((m.sources || []).map(function (x) { return typeof x === 'string' ? x : x.label; }).join('; ') || [].concat.apply([], m.rows.map(function (r) { return r.source ? [r.source] : []; })).filter(function (v, i, a) { return a.indexOf(v) === i; }).join('; ')) + '. Confirm against your hospital’s protocol and current labeling.</p>' : '');
      }).join('');
      return '<section class="dmon card"><div class="dmon__h"><h2>' + drugLink(d) + '</h2><button type="button" class="link-btn dnoprint" data-mon-del="' + esc(id) + '">Remove</button></div>' +
        (kList.length ? '<p class="dsub">Monitoring ' + kTag(d) + '</p><ul class="dlist dlist--tick">' + kList.map(function (x) { return '<li>' + fmt(x) + '</li>'; }).join('') + '</ul>' : '') +
        sT + (!kList.length && !me.length ? '<p class="dnone">Neither book lists monitoring for this drug.</p>' : '') + '</section>';
    }).join('');
    T = 'Monitoring sheet — PsychStudy Drugs';
    return '<div class="wrap page dpage dmonpage">' + '<div class="dnoprint">' + head('Monitoring sheet', 'Pick the drugs a patient is on and print one sheet: Kaplan’s monitoring points and Stahl’s monitoring checklists (lithium, valproate, clozapine, antipsychotics), with tick boxes.', '#/drugs', 'Drugs') + tools('monitor') +
      '<div class="dbar"><label class="sr-only" for="mon-add">Add a drug</label><select class="dinput" id="mon-add"><option value="">Add a drug…</option>' + opts + '</select>' +
      '<label class="dchk"><input type="checkbox" id="mon-std"' + (withStd ? ' checked' : '') + '> Show standard schedules (not from the book)</label>' +
      (sel.length ? '<button type="button" class="btn btn--solid" id="mon-print">Print or save as PDF</button><button type="button" class="link-btn" id="mon-clear">Clear sheet</button>' : '') + '</div></div>' +
      '<div class="dprint-h"><h1>Monitoring sheet</h1><p>Patient: ________________________ Date: ____________ Prepared by: ________________________</p></div>' +
      (sel.length ? sheets : '<p class="dnote dnoprint">No drugs on the sheet yet. Add them here or with “Add to monitoring sheet” on any drug page.</p>') +
      '<p class="dprint-f">Sources: ' + esc(KBOOK) + '; ' + esc(SBOOK) + '. PsychStudy, an independent study aid. App created by Isabella Navarro, MD. Latest version December 2026. isaymotion@gmail.com</p></div>';
  }
  function afterMonitor() {
    var m = document.getElementById('main');
    var add = m.querySelector('#mon-add');
    add.addEventListener('change', function () { if (!add.value) return; var s = monSel(); s.push(add.value); store.set('drugMonSheet', s); rerender(); });
    m.querySelector('#mon-std').addEventListener('change', function (e) { store.set('drugMonStd', e.target.checked); rerender(); });
    var pr = m.querySelector('#mon-print'); if (pr) pr.addEventListener('click', function () { window.print(); });
    var cl = m.querySelector('#mon-clear'); if (cl) cl.addEventListener('click', function () { store.set('drugMonSheet', []); rerender(); });
    m.querySelectorAll('[data-mon-del]').forEach(function (b) { b.addEventListener('click', function () { var id = b.getAttribute('data-mon-del'); store.set('drugMonSheet', monSel().filter(function (x) { return x !== id; })); rerender(); }); });
  }
  function afterDrug() {
    var m = document.getElementById('main');
    m.querySelectorAll('[data-jump]').forEach(function (a) {
      a.addEventListener('click', function (e) { e.preventDefault(); var el = document.getElementById(a.getAttribute('data-jump')); if (el) { var t = document.querySelector('.topbar'); window.scrollTo({ top: el.getBoundingClientRect().top + window.pageYOffset - (t ? t.offsetHeight : 60) - 12 }); } });
    });
    var b = m.querySelector('[data-mon-add]');
    if (b) b.addEventListener('click', function () {
      var id = b.getAttribute('data-mon-add'), s = monSel();
      if (s.indexOf(id) < 0) { s.push(id); store.set('drugMonSheet', s); }
      b.outerHTML = '<a class="btn btn--small" href="#/drugs/monitor">On monitoring sheet: open it</a>';
    });
  }

  function missing() { T = 'Not found — PsychStudy Drugs'; return '<div class="wrap page">' + head('Not found', 'That drug or page is not in the Drugs section.', '#/drugs', 'Drugs') + '</div>'; }
  var rerender = function () {}, T = 'Drugs — PsychStudy';
  window.PSDrugs = {
    count: D.drugs.length,
    html: function (a) {
      var r = a[0] || '';
      if (!r) return viewList();
      if (r === 'd') return viewDrug(a[1]);
      if (r === 'class') return viewClass(a[1] || '');
      if (r === 'compare') return viewCompare(a[1]);
      if (r === 'mech') return viewMech(a[1]);
      if (r === 'deck') return viewDeck(a[1]);
      if (r === 'monitor') return viewMonitor();
      return missing();
    },
    after: function (a, again) {
      rerender = again || rerender;
      document.title = T;
      var r = a[0] || '';
      if (!r) afterList(); else if (r === 'd') afterDrug(); else if (r === 'compare') afterCompare();
      else if (r === 'mech') afterMech(); else if (r === 'deck') afterDeck(); else if (r === 'monitor') afterMonitor();
    },
    /* for QA */
    _mechItems: mechItems, _deckCards: deckCards
  };
})();
