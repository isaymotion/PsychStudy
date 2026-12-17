# JavaScript patterns (vanilla JS, no build step, no dependencies)

Conventions common to all six apps: hash router (`#/route/arg`, parsed from `location.hash.replace(/^#\/?/,'')`), views rendered by string concatenation into `<main id="main">`, `esc()` HTML-escaper for all data, ES5-style IIFE in the Companion apps (`var`, `function`, `'use strict'`) vs ES2015+ (`const`, arrows) in MSE/Usap Tayo. All storage access is try/catch-wrapped so the app works with storage blocked (private mode). Per-app storage prefix: Stahl `sp:v1:`, DSM `dsm:v1:`, Kaplan `ks:v1:`, MSE `mse-trainer-*`, Shea `sheatrainer.*`, Usap Tayo single key `usaptayo.v1`. **New app: pick a short prefix like `bt:v1:`** (the apps share one origin, `isaymotion.github.io`, so keys and cache names MUST be unique per app).

## 1. localStorage wrapped in try/catch (Companion `store`, quote)
```js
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
```
Single-blob variant (Usap Tayo `core.js`): `const KEY='usaptayo.v1'; let state; try { state = Object.assign(defaults(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { state = defaults(); } App.save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage unavailable */ } };`

## 2. Theme: light / dark / match device, saved per device (pick this version: sheatrainer, most complete)
Head inline script (runs before first paint; goes in `<head>` after fonts, before `</head>`):
```html
<script>
  (function () {
    try {
      var t = window.localStorage.getItem("sheatrainer.theme");
      if (t === "light" || t === "dark") document.documentElement.dataset.theme = t;
    } catch (e) { /* storage unavailable: match device */ }
  })();
</script>
<script>
  (function () {
    try {
      var z = window.localStorage.getItem("sheatrainer.textSize");
      if (z === "90" || z === "112.5" || z === "125") document.documentElement.style.fontSize = z + "%";
    } catch (e) { /* storage unavailable: default size */ }
  })();
</script>
```
Companion apps instead store JSON (`'sp:v1:theme'` = `"dark"`) and, in Stahl/DSM, default to dark: `document.documentElement.setAttribute('data-theme','dark'); try{ var t=localStorage.getItem('sp:v1:theme'); document.documentElement.setAttribute('data-theme', t ? JSON.parse(t) : 'dark'); …}catch(e){}`. **For a new app prefer the 3-state version below (no attribute = match device).**
Runtime (Shea):
```js
var THEME_KEY = "sheatrainer.theme";
var THEME_NAMES = { auto: "Match device", light: "Light", dark: "Dark" };
var THEME_ICONS = {  /* inline 20px SVGs: light = sun (circle r4.2 + 8 rays), dark = moon path, auto = circle r8 with right half filled:  */
  auto: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/></svg>',
  dark: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  light: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'
};
var darkMQ = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
function getTheme() {
  try { var t = window.localStorage.getItem(THEME_KEY); return t === "light" || t === "dark" ? t : "auto"; } catch (e) { return "auto"; }
}
function applyTheme(t) {
  var root = document.documentElement;
  if (t === "light" || t === "dark") root.setAttribute("data-theme", t); else root.removeAttribute("data-theme");
  var dark = t === "dark" || (t !== "light" && darkMQ && darkMQ.matches);
  var meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", dark ? "#111B15" : "#1C3126");     // = --night / chrome color per theme
  var btn = document.getElementById("theme-btn");
  if (btn) {
    btn.innerHTML = THEME_ICONS[t];
    btn.setAttribute("aria-label", "Theme: " + THEME_NAMES[t]);
    btn.setAttribute("title", "Theme: " + THEME_NAMES[t]);
  }
  document.querySelectorAll("[data-theme-opt]").forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-theme-opt") === t ? "true" : "false"); });
}
function setTheme(t) {
  if (t !== "light" && t !== "dark") t = "auto";
  try {
    if (t === "auto") window.localStorage.removeItem(THEME_KEY); else window.localStorage.setItem(THEME_KEY, t);
  } catch (e) { /* storage unavailable: applies for this visit only */ }
  applyTheme(t);
}
applyTheme(getTheme());
var btn = document.getElementById("theme-btn");
if (btn) btn.addEventListener("click", function () {
  var cur = document.documentElement.getAttribute("data-theme") || "auto";
  setTheme({ auto: "light", light: "dark", dark: "auto" }[cur]);
});
function onDeviceChange() { applyTheme(document.documentElement.getAttribute("data-theme") || "auto"); }
if (darkMQ) { if (darkMQ.addEventListener) darkMQ.addEventListener("change", onDeviceChange); else if (darkMQ.addListener) darkMQ.addListener(onDeviceChange); }
```
MSE equivalent (compact): `const THEMES=['system','light','dark']; let theme=(()=>{try{return localStorage.getItem('mse-trainer-theme')||'system'}catch(e){return 'system'}})(); function applyTheme(){ if(theme==='system')document.documentElement.removeAttribute('data-theme');else document.documentElement.setAttribute('data-theme',theme); … } $('#themeBtn').onclick=()=>{theme=THEMES[(THEMES.indexOf(theme)+1)%3];try{localStorage.setItem('mse-trainer-theme',theme)}catch(e){}applyTheme();};`
Companion 2-state (Stahl): `function currentTheme(){var t=document.documentElement.getAttribute('data-theme'); if(t)return t; return matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';}` click => `next = currentTheme()==='dark'?'light':'dark'; setAttribute('data-theme',next); store.set('theme',next);` with `aria-label` "Switch to light theme"/"Switch to dark theme".

## 3. Text size (Aa panel), all six apps
```js
var TEXT_SIZES = [['90', 'Smaller'], ['100', 'Default'], ['112.5', 'Larger'], ['125', 'Largest']];
function applyTextSize(v) {
  var ok = TEXT_SIZES.some(function (t) { return t[0] === v; });
  document.documentElement.style.fontSize = ok && v !== '100' ? v + '%' : '';
  setTopVar();                      // Companion: re-measure header height (see section 9)
}
(function () {
  var btn = document.getElementById('textSizeBtn');
  if (!btn) return;
  var panel = document.createElement('div');
  panel.className = 'text-size-panel'; panel.id = 'textSizePanel'; panel.hidden = true;
  panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Text size');
  document.body.appendChild(panel);
  function build() {
    var cur = String(store.get('textSize', '100'));
    panel.innerHTML = '<p class="text-size-panel__title">Text size</p><div class="seg">' + TEXT_SIZES.map(function (t, i) {
      return '<label><input type="radio" name="textSize" value="' + t[0] + '"' + (cur === t[0] ? ' checked' : '') + '><span style="font-size:' + (0.82 + i * 0.1).toFixed(2) + 'rem">' + t[1] + '</span></label>';
    }).join('') + '</div>';
  }
  function open() { build(); panel.hidden = false; btn.setAttribute('aria-expanded', 'true'); var f = panel.querySelector('input:checked'); if (f) f.focus(); }
  function close() { if (panel.hidden) return; panel.hidden = true; btn.setAttribute('aria-expanded', 'false'); }
  btn.addEventListener('click', function (e) { e.stopPropagation(); if (panel.hidden) open(); else close(); });
  panel.addEventListener('change', function (e) {
    if (e.target.name === 'textSize') { store.set('textSize', e.target.value); applyTextSize(e.target.value); }
  });
  document.addEventListener('click', function (e) { if (!panel.hidden && !panel.contains(e.target) && e.target !== btn && !btn.contains(e.target)) close(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) { close(); btn.focus(); } });
  window.addEventListener('hashchange', close);
})();
```
(Head script for Companion: `try { var z = JSON.parse(localStorage.getItem('sp:v1:textSize') || 'null'); if (z === '90' || z === '112.5' || z === '125') document.documentElement.style.fontSize = z + '%'; } catch (e) {}`)

## 4. In-app back/forward buttons (Companion: Stahl/DSM/Kaplan; index-stamped history)
Buttons `#nav-back`, `#nav-fwd` are disabled when no in-app page is behind/ahead. Each history entry is stamped with `history.state.spIdx`; the max index is kept in `sessionStorage`.
```js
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
window.addEventListener('hashchange', function () { syncHist(); route(); });
```
Usap Tayo's equivalent uses `history.state.idx` + `sessionStorage 'usaptayo.navmax'`, and calls `syncHistory()` at the end of `render()` and on `popstate`.

### Alt+Left / Alt+Right (implemented only in MSE and Shea; **NOT wired in Stahl/DSM/Kaplan/Usap Tayo even though their button titles / About page say "Back (Alt+Left)"**: resolve this in the new app, add it)
MSE (shortest, quote):
```js
document.addEventListener('keydown',e=>{if(e.altKey&&e.key==='ArrowLeft'){e.preventDefault();history.back();}if(e.altKey&&e.key==='ArrowRight'){e.preventDefault();history.forward();}});
```
Shea (safer: ignores typing in fields and other modifiers):
```js
var tag = (e.target.tagName || "").toLowerCase();
var typing = tag === "input" || tag === "textarea" || tag === "select" || e.target.isContentEditable;
if (e.altKey && !typing && !e.ctrlKey && !e.metaKey && !e.shiftKey && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
  e.preventDefault();
  if (e.key === "ArrowLeft") history.back(); else history.forward();
  return;
}
```

### Scroll restoration (MSE and Shea; Companion apps just `window.scrollTo(0,0)` on every `setView`)
MSE:
```js
const scrollPos={};
/* in route(): */ requestAnimationFrame(()=>window.scrollTo(0,scrollPos[location.hash]||0));
window.addEventListener('scroll',()=>{scrollPos[location.hash]=window.scrollY;},{passive:true});
if('scrollRestoration' in history)history.scrollRestoration='manual';
```
Shea (more precise: restores only on back/forward, not on ordinary link clicks):
```js
var scrollMemo = {}, scrollKey = location.hash || "#/", fromHistory = false, scrollPending = false;
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
window.addEventListener("scroll", function () {
  if (scrollPending) return;
  scrollPending = true;
  setTimeout(function () { scrollPending = false; scrollMemo[scrollKey] = window.scrollY; }, 120);
}, { passive: true });
window.addEventListener("popstate", function (e) { fromHistory = !!(e.state && e.state.sheatrainer); });
function route() {
  /* … */
  scrollMemo[scrollKey] = window.scrollY;                 // the page we are leaving
  scrollKey = location.hash || "#/";
  var restoreY = fromHistory && scrollMemo.hasOwnProperty(scrollKey) ? scrollMemo[scrollKey] : null;
  fromHistory = false;
  try { if (!history.state || !history.state.sheatrainer) history.replaceState({ sheatrainer: 1 }, ""); } catch (e) {}
  /* … render the view … */
  if (restoreY !== null) { window.requestAnimationFrame(function () { window.scrollTo(0, restoreY); }); return; }
  window.scrollTo(0, 0);
}
```
**Recommended for the new app: combine Stahl's index-stamped back/forward buttons + Shea's scroll restoration + the Alt+arrow handler.**

## 5. ☰ menu open/close
Companion drawer (Stahl; below 1100px, from section 2A of components.md):
```js
function isDrawerMode() { return window.matchMedia('(max-width: 1099px)').matches; }
function openDrawer(focusChapters) {
  if (!isDrawerMode()) return;
  document.body.classList.add('drawer-open');
  backdrop.hidden = false;
  [menuBtn, tabCh].forEach(function (b) { if (b) b.setAttribute('aria-expanded', 'true'); });
  var target = focusChapters ? sidenav.querySelector('.nav-ch.is-current a, .nav-chapters a') : sidenav.querySelector('.sidenav__close');
  setTimeout(function () { if (target) target.focus({ preventScroll: !!focusChapters }); }, 60);
}
function closeDrawer() {
  if (!document.body.classList.contains('drawer-open')) return;
  document.body.classList.remove('drawer-open');
  backdrop.hidden = true;
  [menuBtn, tabCh].forEach(function (b) { if (b) b.setAttribute('aria-expanded', 'false'); });
}
if (menuBtn) menuBtn.addEventListener('click', function () { openDrawer(false); });
document.getElementById('nav-close').addEventListener('click', function () { closeDrawer(); if (menuBtn) menuBtn.focus(); });
backdrop.addEventListener('click', closeDrawer);
document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && document.body.classList.contains('drawer-open')) { closeDrawer(); if (menuBtn) menuBtn.focus(); } });
sidenav.addEventListener('click', function (e) { var a = e.target.closest('a'); if (a && a.getAttribute('href') === location.hash) closeDrawer(); });
/* route() also calls closeDrawer() first, so navigating always closes it */
var collapseBtn = document.getElementById('collapse-btn');   // desktop: hide/show docked sidebar
collapseBtn.addEventListener('click', function () {
  var c = !document.documentElement.classList.contains('nav-collapsed');
  document.documentElement.classList.toggle('nav-collapsed', c);
  store.set('navCollapsed', c); labelCollapse(); setTopVar();
});
```
MSE dropdown (actions menu) + sidebar:
```js
function closeMenu(){$('#menu').hidden=true;$('#menuBtn').setAttribute('aria-expanded','false');}
$('#menuBtn').onclick=e=>{e.stopPropagation();const m=$('#menu');m.hidden=!m.hidden;$('#menuBtn').setAttribute('aria-expanded',String(!m.hidden));if(!m.hidden)closeSide();};
document.addEventListener('click',e=>{if(!e.target.closest('.menuwrap'))closeMenu();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeMenu();closeSide();}});
const narrow=matchMedia('(max-width:960px)');
function closeSide(){document.documentElement.classList.remove('side-open');$('#scrim').hidden=true;setSideAria();}
/* sideBtn: narrow -> toggle 'side-open' + scrim; wide -> toggle 'side-closed' and remember it in localStorage 'mse-trainer-sidebar' ('closed'|'open') */
```

## 6. Search (suggest dropdown, keyboard nav, "/" shortcut): Stahl
```js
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
qInput.addEventListener('blur', function () { setTimeout(closeSuggest, 120); });
document.addEventListener('keydown', function (e) {
  if (e.key === '/' && !(e.target.matches && e.target.matches('input, textarea, select'))) { e.preventDefault(); qInput.focus(); qInput.select(); }
});
function moveSug(d) {
  var items = suggestBox.querySelectorAll('.suggest__item');
  if (!items.length) return;
  sugIndex = (sugIndex + d + items.length) % items.length;
  items.forEach(function (it, i) { it.setAttribute('aria-selected', String(i === sugIndex)); });
  qInput.setAttribute('aria-activedescendant', items[sugIndex].id);
  items[sugIndex].scrollIntoView({ block: 'nearest' });
}
```
Suggestion row markup: `'<a class="suggest__item" role="option" id="sug-'+i+'" href="'+e.href+'" aria-selected="false"><span class="suggest__meta"><span class="kind c-'+k.css+'">'+k.label+'</span><span>'+where+'</span><span>'+esc(e.title)+'</span></span><span class="suggest__text">'+snippet+'</span></a>'`; last row `See all N results` (`.suggest__all`, href `#/search/<q>`); empty: `<div class="suggest__empty">No matches for “q”</div>` (uses `“`/`”`). Index is built once over all content (`buildIndex()`); query split with `terms(q) = q.toLowerCase().replace(/[^\p{L}\p{N}\-\s.]/gu,' ').split(/\s+/).filter(t => t.length > …)`; results highlighted with `<mark>`. Simple variants: MSE filters the glossary live from `#tq` input; Shea opens a modal search panel on `/` or Ctrl/Cmd+K.
Helpers used everywhere: 
```js
function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
```

## 7. Export / import / reset of progress (JSON download/upload): Stahl version (most complete: validates, confirms, undo)
```js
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
    navigator.share({ files: [file], title: 'Stahl progress backup' }).then(function () {
      bkStatus('Backup ready: save it somewhere you can reach from your other device.'); bkPaint();
    }).catch(function () { bkStatus('Export cancelled.'); });
    return;
  }
  var url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
  var a = document.createElement('a');
  a.href = url; a.download = name; a.rel = 'noopener';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  bkStatus('Saved ' + name + '. Move it to your other device and choose Import backup there.');
  bkPaint();
}
function bkImport(file) {
  if (!file) return;
  var reader = new FileReader();
  reader.onerror = function () { bkStatus('That file could not be read.', true); };
  reader.onload = function () {
    var p;
    try { p = JSON.parse(reader.result); } catch (e) { bkStatus('That is not a Stahl Study Companion backup file.', true); return; }
    var ok = p && p.app === BK_APP && p.data && typeof p.data === 'object' &&
      Object.keys(p.data).every(function (k) { return typeof p.data[k] === 'string' && k.length < 80; });
    if (ok) Object.keys(p.data).forEach(function (k) { try { JSON.parse(p.data[k]); } catch (e) { ok = false; } });
    if (!ok) { bkStatus('That is not a Stahl Study Companion backup file.', true); return; }
    var msg = 'Import the backup from ' + (bkDate(p.exported) || 'an unknown date') + '?\n\n' +
      'Backup: ' + bkSummary(p.data) + '.\nThis device now: ' + bkSummary(bkCollect()) + '.\n\n' +
      'Progress on this device will be replaced. You can undo this from the footer.';
    if (!window.confirm(msg)) { bkStatus('Import cancelled.'); return; }
    try {
      localStorage.setItem(BK_UNDO, JSON.stringify({ saved: new Date().toISOString(), data: bkCollect() }));
      bkReplace(p.data);
    } catch (e) { bkStatus('Import failed: this browser would not save the data.', true); return; }
    bkStatus('Progress imported. Reloading…');
    setTimeout(function () { location.reload(); }, 700);
  };
  reader.readAsText(file);
}
function bkUndo() {
  var snap; try { snap = JSON.parse(localStorage.getItem(BK_UNDO)); } catch (e) {}
  if (!snap || !snap.data) { bkPaint(); return; }
  if (!window.confirm('Restore the progress this device had before the last import (' + bkSummary(snap.data) + ')?')) return;
  try { bkReplace(snap.data); localStorage.removeItem(BK_UNDO); } catch (e) { bkStatus('Undo failed.', true); return; }
  bkStatus('Previous progress restored. Reloading…');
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
```
Also needed: `bkStatus(msg,isErr)` sets `#bk-status` text + `.is-error`; `bkPaint()` writes `#bk-meta` ("On this device: … Last exported …" / "Not exported yet.") and un-hides `#bk-undo` when `BK_UNDO` exists; `bkSummary(data)` = "N card(s) reviewed · N bookmark(s) · …" or "no study progress yet"; `bkDate(iso)` = `toLocaleDateString(undefined,{year:'numeric',month:'short',day:'numeric'}) + ', ' + toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'})`.
Backup file schema: `{ app, format:1, exported:<ISO>, attribution, summary, data:{ <key without prefix>: <JSON string> } }`. Other schemas: MSE `{app:'mse-trainer',version:1,exported,stats}` file `mse-trainer-backup-YYYY-MM-DD.json`; Shea `{app:"sheatrainer",version:1,exported,theme,textSize,store}` file `sheatrainer-backup-YYYY-MM-DD.json` (theme and text size are restored too); Usap Tayo whole state object, file `usap-tayo-backup-YYYY-MM-DD.json`, plus paste-text fallback.
Shea export/import (simplest, if no undo needed):
```js
function exportBackup() {
  var data = { app: "sheatrainer", version: 1, exported: new Date().toISOString(), theme: storedTheme(), textSize: getTextSize(), store: store };
  var blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  var url = URL.createObjectURL(blob);
  var a = document.createElement("a");
  a.href = url; a.download = "sheatrainer-backup-" + localISODate() + ".json";
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
}
// import: FileReader.readAsText -> parseBackup(text) (throws Error with a friendly message if d.app !== "sheatrainer" or d.store missing)
//         -> if (!window.confirm("Replace the progress saved in this browser with this backup?")) return; store = b.store; save();
// reset:  if (window.confirm("Reset all saved progress in this browser?")) { store = emptyStore(); save(); … }
```

## 8. Spaced repetition
**A. Companion (Stahl/DSM/Kaplan): SM-2 style, 4 ratings (1 Again, 2 Hard, 3 Good, 4 Easy); card = `{ i: interval days, e: ease, r: successful reps, l: lapses, d: due day number }`**
```js
function today() { var d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000); }
var SRS = store.get('srs', null);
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
function cardStatus(key) { var s = SRS[key]; if (!s) return 'new'; return s.i >= 21 ? 'mastered' : 'learning'; }   // card labels: New / Due / Learning / Mastered
function isDue(key) { var s = SRS[key]; return !!s && s.d <= today(); }
var NEW_KEY = 'newToday';   // new cards per day cap: { day, n }, default prefs { newPerDay: 20, scope: 'all' }
function newSeenToday() { var n = store.get(NEW_KEY, null); return n && n.day === today() ? n.n : 0; }
function bumpNewSeen() { store.set(NEW_KEY, { day: today(), n: newSeenToday() + 1 }); }
function rateCard(key, g) {
  var wasNew = !SRS[key];
  SRS[key] = srsNext(SRS[key], g);
  saveSRS();
  if (wasNew) bumpNewSeen();
  updateNavBadges();
}
```
Mistakes list (missed board questions): `store 'mistakes'` map `key -> {n, …}`; `addMistake(key, src)` / `clearMistake(key)`; a nav badge shows count.
Card key convention: `chapterId + '/' + deckKey + '/' + cardId` (ids must stay stable).
Player keyboard: Space/Enter flip, Right/Left next/prev, `a`-`e` choose option, `1`-`4` rate after flip (skip when `e.metaKey||e.ctrlKey||e.altKey` or typing in input). Flip: toggle `.is-flipped` and swap `aria-hidden` on faces; `reduceMotion()` check `matchMedia('(prefers-reduced-motion: reduce)').matches`.
**B. Shea: Leitner boxes** `SRS_DAYS=[0,1,3,7,14,30]; DAY_MS=86400000; store.cards[key]={box:0..5,due:<ms>,reps:n}`; grade `again`/`good`/`easy`: 
```js
var box = grade === "again" ? 0 : Math.min(5, e.box + (grade === "easy" ? 2 : 1));
store.cards[key] = { box: box, due: now + SRS_DAYS[box] * DAY_MS, reps: (e.reps || 0) + 1 };
```
Legend text: "Again: see it later in this session. Good: up one box. Easy: up two boxes. Boxes 1 to 5 come back after 1, 3, 7, 14, and 30 days." Learned = box 3 or higher; badge "Box N of 5" / "New".
**C. Usap Tayo: SM-2 variant, 4 grades 0..3** (`{e:2.5,i:0,r:0,due:<ms>}`): again => `due=now+60s, r=0, i=0, e=max(1.3,e-.2)`; else `r++; i = r==1 ? (g==3?3:1) : r==2 ? (g==1?3:6) : round(i*(g==1?1.2: g==3? e*1.3 : e)); e=max(1.3,e+(g==1?-.15:g==3?.15:0)); due=now+i*864e5`. Queue: `due` shuffled + new cards capped by `settings.newPerDay` (default 20) minus `state.newToday.n`.
**D. MSE quiz sessions:** per-term mastery needs 2 correct on 2 different cases; session saved to `localStorage 'mse-trainer-session'` as `{ids,i,right,label,drill,…}` so it resumes after closing; keys 1-4 answer, Enter next, `/` search.
Quiz/exam scoring (Companion): board questions are `{ q, choices[], answer: <0-based index>, why, tag, id }`; exam history saved to `store 'examHistory'` as array of `{id,…}`; wrong answers go to mistakes.

## 9. Router + page title + header height var
```js
function parts() {
  var h = location.hash.replace(/^#\/?/, '');
  return h.split('/').filter(Boolean).map(function (p) { try { return decodeURIComponent(p); } catch (e) { return p; } });
}
function setView(key, html, focusFn, opts) {
  if (view.cleanup) { view.cleanup(); view.cleanup = null; }
  view.key = key; view.focus = focusFn || null;
  main.innerHTML = html;
  if (!(opts && opts.keepScroll)) window.scrollTo(0, 0);
  buildNav();
}
function route() { closeSuggest(); closeDrawer(); var p = parts(); if (!p.length) return renderHome(); switch (p[0]) { case 'search': … case 'whats-new': return renderNews(); … } renderMissing(); }
window.addEventListener('hashchange', function () { syncHist(); route(); });
function headerH() { var t = document.querySelector('.topbar'); return t ? t.offsetHeight : 64; }
function setTopVar() { document.documentElement.style.setProperty('--top', headerH() + 'px'); }
window.addEventListener('resize', setTopVar); setTopVar();
```
Each render sets `document.title = 'What’s new — Stahl Study Companion'` style (`<view> — <App name>`; Usap Tayo uses `<view> · Usap Tayo`). Data files are plain `<script>`s that assign to a global (`window.SP`, `window.APP_META`, `window.WHATS_NEW`); Companion lazy-loads chapter files via `loadScript(src)` listed in `data/chapters.js`.

## 10. What's New "unseen" badge (Companion)
```js
function latestNewsId() { var l = newsList(); return l.length ? l[0].id : 0; }
function seenNewsId() {
  var s = store.get('seenNews', null);
  if (s != null) return s;
  var returning = store.get('last', null) || Object.keys(SRS).length;
  s = returning ? 1 : latestNewsId();          // returning users see everything after release 1 as new; brand-new visitors start up to date
  store.set('seenNews', s); return s;
}
function unseenNews() { var seen = seenNewsId(); return newsList().filter(function (e) { return e.id > seen; }); }
/* renderNews(): … store.set('seenNews', latestNewsId()); updateNavBadges(); */
```
Usap Tayo: `S().seenVersion = APP_META.version; App.save();` on opening What's New; Home compares `seenVersion` with `APP_META.version`.

## 11. Service worker + registration
Registration (identical in all six except Shea, which has NO service worker; conditions differ slightly):
```js
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
  window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
}
```
(MSE: `location.protocol==='https:'||location.hostname==='localhost'`; Usap Tayo: `location.protocol.startsWith('http')`.)
`sw.js` (Stahl; network first, cache fallback; **cache name must start with an app-unique prefix because all apps share origin cache storage**):
```js
/* Offline support: network first, cached copy when offline. Bump VERSION when you publish a new chapter. */
const PREFIX = 'stahl-companion-';
const VERSION = PREFIX + '2026-11-02-textsize';
const CORE = ['./', './index.html', './css/app.css', './js/app.js', './data/chapters.js', './manifest.webmanifest', './icons/favicon-64.png', './icons/icon-192.png', './icons/icon-512.png'];
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(VERSION).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      // Only delete this app's own old caches: other study apps on isaymotion.github.io share this cache storage.
      .then((keys) => Promise.all(keys.filter((k) => k.indexOf(PREFIX) === 0 && k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && (res.ok || res.type === 'opaque')) {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || caches.match('./index.html')))
  );
});
```
Versioning of the cache: Stahl `PREFIX + '2026-11-02-textsize'` (date + feature slug), MSE `'mse-trainer-v5'`, Usap Tayo `'usaptayo-2.9.1'` (= app version). Bump on every publish. MSE's SW also caches Google Fonts requests (`/fonts\.(googleapis|gstatic)\.com$/`) and returns `Response.error()` for failed non-navigations. Shea has no SW but cache-busts with `?v=2` / `?v=10` query strings on icons, manifest and stylesheet.

## 12. Auto-hiding bottom tab bar (Companion, phones)
Hides on scroll down >10px, shows on scroll up >6px, always shown near top (<80px) / bottom (80px), when drawer open, or when an input is focused: `body.classList` toggles `tabbar-hidden`; scroll listener `{passive:true}` throttled with `requestAnimationFrame`; `holdUntil = Date.now()+700` after hashchange so route-change scrolls don't hide it; a `MutationObserver` on `body` class re-shows it.
