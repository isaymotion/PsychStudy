# Components: HTML + CSS to copy

Base = **Companion family** (DSMVapp / Stahl, token names from design-tokens.md). Where MSEtrainer / sheatrainer / Usap Tayo do something notably different it is marked "Variant". All icons are inline SVG, `viewBox="0 0 24 24"`, `fill="none" stroke="currentColor"`, stroke-width 2 to 2.4, round caps/joins. No icon font.

Global helpers (all apps):
```css
*,*::before,*::after{box-sizing:border-box}
html{-webkit-text-size-adjust:100%;scroll-padding-top:calc(var(--top) + 16px)}
body{margin:0;background:var(--paper);color:var(--ink);font:400 1rem/1.55 var(--sans);min-height:100vh;display:flex;flex-direction:column}
main{flex:1;outline:none}
img,svg{max-width:100%}
a{color:inherit}
button,input{font:inherit;color:inherit}
:focus-visible{outline:3px solid var(--focus);outline-offset:2px;border-radius:4px}
.wrap{width:100%;max-width:var(--wrap);margin:0 auto;padding:0 clamp(16px,4vw,32px)}
.sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}
.skip{position:absolute;left:-999px;top:8px;z-index:50;background:var(--surface);padding:8px 14px;border-radius:var(--r-sm)}
.skip:focus{left:8px}
mark{background:var(--mark);color:inherit;border-radius:2px;padding:0 1px}
```
Skip link is first in `<body>`: `<a class="skip" href="#main">Skip to content</a>`; `<main id="main" tabindex="-1">`.

## 0. Navigation standard (Dec 2026 refresh) — read first
Approved by Dr. Navarro on 15 Dec 2026 and first shipped in Ward Kit 0.4.1; `assets/starter/` holds the working code (index.html, the "Navigation (Dec 2026 refresh)" block at the end of css/app.css, and js/app.js). Sections 1, 2, 3 and 8 below describe the older markup the newer code builds on; where they disagree, this section wins.

**Phone top bar (≤720px), one 56px row, in this order:** ☰ menu (kept on phones: she asked for it) · back · forward (both kept on phones, borderless with a faint fill, disabled = 35% opacity) · app icon + name (name shortened when long, e.g. "Kaplan" not "Kaplan Study"; no subtitle) · Search icon · Aa. No ringed buttons, no theme button, no sidebar toggle and no search field in the bar. Tablet/desktop keep the full bar (search field, theme button, collapse toggle).
- **Search** on phones: the icon (`#search-btn`) adds `body.search-open`, which shows the same `.search` field fixed full-width at the top with a Cancel button (`#search-cancel`) and the suggestions full screen. Escape, Cancel or any navigation closes it. `/` still opens it. Call `window.openSearch()` from anywhere (the Home search field does).
- **Aa = Display sheet** (bottom sheet on phones, popover on desktop): title + Done, then Text size (Smaller / Default / Larger / Largest), Theme (Match device / Light / Dark — this is where dark mode lives on phones), then the colour-theme picker from `js/skins.js` (`Skins.pickerHTML`, two-tone named swatches, "App colour · light and dark" line). Keep the picker exactly as Skins renders it. `window.openDisplayPanel()` opens it.
- **Tab bar** (≤1099px): Home, up to three of the app's main screens, then **More** (opens the ☰ menu as a bottom sheet on phones, with the What's-new badge). Never Search, Menu or What's new as separate tabs. Active tab = tinted pill behind the icon (no top line). Columns follow the number of tabs.
- **More / ☰ sheet**: the usual NAV groups, then a last group with Display and "Back up your data" (scrolls to the footer backup panel).
- **Back link inside screens**: replace "Section / Page" breadcrumbs with `crumb('#/section', 'Section')` → a small "‹ Section" link above the page title.

**Home ("hub") layout**, `.home2`: eyebrow (tagline / book and edition) → headline in the display font (purpose, never the app name again) → search field button (`.home2__search`, opens search) → optional **Resume/Continue card** (`.resume`; app supplies `window.RESUME = function () { return { href, title, meta } }` — last unfinished draft, chapter in progress) → **hub tiles** (`.hubs` 2 columns on phones, 4 on desktop; `.hub` = icon chip, title, one status line from NAV `meta`, e.g. "12 situations · MH Act", "6 scales · 3 saved"; NAV `soon: true` → dashed `.hub--soon` "Coming …" tile) → one What's-new line (`.home2__news`, dot when unseen). No hero band, no duplicate primary buttons, no floating logo.

**Study apps (Kaplan, Stahl, DSM-5-TR, Shea …)**, same shell, home order: eyebrow + headline, search field, Continue card for the current chapter (progress bar + one solid "Start/Continue chapter N" button), Today's review beside the daily item (Daily warm-up / Today's 10 minutes) as two small cards, "In this chapter" tool tiles keeping each tool's colour dot (`--m-*` tokens) with a 2–3 word description, "Library and practice" as a horizontal swipe row (drug database, disorder library, exam…). The long per-chapter "0 due" chip list moves off Home (the Review page already has a chapter picker). The Chapters tab is a real page, `#/chapters`, holding the chapter list, Your progress, the reference library, educator tools and "How to study a chapter" that used to sit at the bottom of Home (shipped: Kaplan 90.7.0, Stahl 34.5.0, DSM-5-TR 60.5.0, 15 Dec 2026). The closed menu sheet must be `visibility:hidden` (starter CSS does this) or it peeks above the tab bar while the phone's browser bar resizes; headlines use `hyphens:manual`. Tabs: Stahl/DSM-5-TR Home · Chapters · Review · Library · More; Kaplan Home · Chapters · Review · Drugs · More.

**Scale and quiz answers** with short labels (≤26 characters, ≤6 options) sit in a 2-column grid (`.opts--grid`, 52px targets).

## 1. Sticky header (topbar) with ☰, back/forward, brand, search, text size, theme
```html
<header class="topbar">
  <div class="topbar__inner">
    <button class="icon-btn menu-btn" id="menu-btn" type="button" aria-label="Open menu" aria-controls="sidenav" aria-expanded="false">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>
    </button>
    <button class="icon-btn collapse-btn" id="collapse-btn" type="button" aria-label="Hide the sidebar" aria-controls="sidenav">
      <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9.5 5v14" stroke="currentColor" stroke-width="2"/></svg>
    </button>
    <div class="histnav" role="group" aria-label="Page history">
      <button class="hist-btn" id="nav-back" type="button" aria-label="Back" title="Back (Alt+Left)" disabled>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </button>
      <button class="hist-btn" id="nav-fwd" type="button" aria-label="Forward" title="Forward (Alt+Right)" disabled>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </button>
    </div>
    <a class="brand" href="#/" aria-label="App Name, home">
      <img src="icons/icon-192.png" alt="" width="34" height="34">
      <span class="brand__name">Stahl <span class="brand__sub">Study Companion</span></span>
    </a>
    <div class="search" role="search"> ...see section 3... </div>
    <button type="button" class="icon-btn text-size-btn" id="textSizeBtn" aria-label="Text size" aria-expanded="false" aria-controls="textSizePanel" title="Text size"><span aria-hidden="true">A<small>A</small></span></button>
    <button class="icon-btn theme-btn" id="theme" type="button" aria-label="Switch color theme">
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/></svg>
    </button>
  </div>
</header>
```
```css
.topbar{position:sticky;top:0;z-index:30;background:var(--night);color:var(--night-ink);padding-top:env(safe-area-inset-top,0px);box-shadow:0 1px 0 rgba(255,255,255,.06)}
.topbar__inner{max-width:none;margin:0 auto;min-height:64px;padding:11px clamp(10px,2vw,22px);display:flex;flex-wrap:nowrap;align-items:center;gap:8px 12px}
@media (max-width:720px){.topbar__inner{flex-wrap:wrap}}
@media (max-width:480px){.topbar__inner{gap:8px 6px}.brand__sub{display:none}.brand{min-width:0}}
.brand{display:flex;align-items:center;gap:10px;text-decoration:none;flex-shrink:0}
.brand img{border-radius:9px;display:block}
.brand__name{font-family:var(--display);font-weight:700;font-size:1.12rem;letter-spacing:0;line-height:1.1}
.brand__sub{display:block;font-family:var(--sans);font-weight:500;color:var(--night-ink-2);font-size:.82rem}
.icon-btn{width:40px;height:40px;border-radius:50%;flex-shrink:0;padding:0;border:1px solid rgba(255,255,255,.18);background:transparent;color:var(--night-ink);cursor:pointer;display:grid;place-items:center}
.icon-btn svg{width:20px;height:20px}
.icon-btn:hover{background:rgba(255,255,255,.1)}
.menu-btn{display:none}                       /* visible only <=1099px */
.text-size-btn span{font:800 1rem/1 var(--sans);letter-spacing:-.02em}
.text-size-btn small{font-size:.7em;font-weight:inherit}
.histnav{display:flex;gap:4px;flex-shrink:0}
.hist-btn{width:36px;height:36px;border-radius:50%;flex-shrink:0;padding:0;border:1px solid rgba(255,255,255,.16);background:transparent;color:var(--night-ink);cursor:pointer;display:grid;place-items:center}
.hist-btn svg{width:18px;height:18px}
.hist-btn:hover:not(:disabled){background:rgba(255,255,255,.1)}
.hist-btn:disabled{opacity:.32;cursor:default}
```
Variants: **MSE** `.topbar` is translucent (`color-mix(in srgb,var(--bg) 88%,transparent)` + `backdrop-filter:saturate(1.4) blur(14px)`, height `calc(var(--top) + env(safe-area-inset-top,0px))`, `--top:68px`), icon buttons `42px` round with `1px solid var(--rule)`, brand = `<span><strong>MSE Trainer</strong><small>Mental Status &amp; Interviewing Practice</small></span>`, buttons order: ☰ menu (`#menuBtn`), sidebar toggle (`#sideBtn`), back (`#navBack`), forward (`#navFwd`), brand, search, Aa, theme. **Usap Tayo** topbar is `--navy` bg, height 60px, no ☰ (bottom tab bar + left rail instead), brand logo `logo-96.png`. **Shea** has no search box in the bar: `.search-field` button opens a modal search panel (`/` or Ctrl/Cmd+K).

## 2. ☰ menu: three implementations
**A. Companion (Stahl/DSM): ☰ opens the same left sidebar as an off-canvas drawer below 1100px; on desktop the sidebar is docked and a "collapse" button hides it.**
```html
<div class="shell">
  <aside class="sidenav" id="sidenav" aria-label="Main menu">
    <div class="sidenav__head">
      <span class="sidenav__title">Menu</span>
      <button class="icon-btn sidenav__close" id="nav-close" type="button" aria-label="Close menu"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button>
    </div>
    <nav class="sidenav__body" id="sidenav-body"></nav>   <!-- filled by JS: .nav-group > .nav-label + ul > li > a.nav-item -->
  </aside>
  <div class="nav-backdrop" id="nav-backdrop" hidden></div>
  <div class="content"> <main id="main" tabindex="-1">…</main> <footer class="site-foot">…</footer> </div>
</div>
```
```css
.shell{display:flex;align-items:stretch;flex:1;min-width:0}
.content{flex:1;min-width:0;display:flex;flex-direction:column}
.sidenav{width:var(--side-w);flex-shrink:0;background:var(--side);border-right:1px solid var(--rule);position:sticky;top:var(--top);height:calc(100vh - var(--top));overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin}
.nav-collapsed .sidenav{display:none}
.sidenav__head{display:none}
.sidenav__body{padding:14px 12px 40px}
.nav-group{padding:6px 0 10px;border-bottom:1px solid var(--rule)} .nav-group:last-child{border-bottom:0}
.nav-group ul,.nav-group ol{list-style:none;margin:0;padding:0}
.nav-label{font:700 .72rem/1 var(--sans);letter-spacing:.08em;text-transform:uppercase;color:var(--ink-3);margin:10px 10px 8px}
.nav-item{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:9px;text-decoration:none;color:var(--ink-2);font:600 .92rem/1.2 var(--sans)}
.nav-item:hover{background:var(--tint);color:var(--ink)}
.nav-item.is-active{background:color-mix(in srgb,var(--m-clin) 14%,var(--surface));color:var(--ink);box-shadow:inset 3px 0 0 var(--m-clin)}
.nav-ico{width:19px;height:19px;flex-shrink:0;color:var(--ink-3)}
.nav-item.is-active .nav-ico{color:var(--m-clin)}
.nav-backdrop{display:none}
@media (max-width:1099px){
  .menu-btn{display:grid}.collapse-btn{display:none}
  .sidenav,.nav-collapsed .sidenav{display:block;position:fixed;top:0;left:0;bottom:0;height:auto;z-index:90;width:min(330px,88vw);transform:translateX(-102%);transition:transform .25s cubic-bezier(.2,.7,.2,1);padding-top:env(safe-area-inset-top,0px)}
  body.drawer-open .sidenav{transform:none;box-shadow:18px 0 48px rgba(10,30,20,.3)}
  body.drawer-open{overflow:hidden}
  .sidenav__head{display:flex;align-items:center;justify-content:space-between;padding:12px 14px 6px 22px;position:sticky;top:0;background:var(--side);z-index:1}
  .sidenav__title{font:700 1.1rem/1 var(--display)}
  .sidenav__close{color:var(--ink);border-color:var(--rule)}
  .nav-backdrop{display:block;position:fixed;inset:0;z-index:85;background:rgba(12,28,20,.45)}
  .nav-backdrop[hidden]{display:none}
}
```
**B. Kaplan (older): ☰ opens a floating panel anchored under the header (`.menu-panel`) over a scrim; no docked sidebar.**
```html
<div class="menu-scrim" id="menu-scrim" hidden></div>
<nav class="menu-panel" id="menu-panel" aria-label="Chapters and study tools" hidden></nav>
```
```css
.menu-scrim{position:fixed;inset:0;z-index:38;background:rgba(8,10,30,.45)}
.menu-panel{position:fixed;z-index:39;left:max(10px,env(safe-area-inset-left,0px));top:calc(env(safe-area-inset-top,0px) + 64px);width:min(440px,calc(100vw - 20px));max-height:calc(100dvh - env(safe-area-inset-top,0px) - 80px);overflow-y:auto;overscroll-behavior:contain;padding:8px;background:var(--surface);color:var(--ink);border:1px solid var(--rule);border-radius:var(--r-md);box-shadow:0 18px 48px rgba(8,10,30,.4)}
.menu-panel[hidden],.menu-scrim[hidden]{display:none}
.menu-panel h2{font:700 .72rem/1 var(--sans);letter-spacing:.08em;text-transform:uppercase;color:var(--ink-3);margin:12px 10px 6px}
.menu-panel a{display:flex;align-items:center;gap:12px;padding:10px;border-radius:10px;text-decoration:none;color:var(--ink);font:600 .95rem/1.25 var(--sans)}
.menu-panel a:hover{background:var(--paper)}
```
**C. MSE: ☰ is a small dropdown of ACTIONS (not navigation); the sidebar has its own button.**
```html
<div class="menuwrap">
  <button class="iconbtn" id="menuBtn" aria-label="Menu" aria-expanded="false" aria-controls="menu" title="Menu"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>
  <div class="menu" id="menu" hidden>
    <button data-go="new">What's New</button>
    <button id="exportBtn">Back up progress</button>
    <button id="importBtn">Restore from backup</button>
    <button data-go="about">About</button>
    <a href="https://isaymotion.github.io/Tagalog/" target="_blank" rel="noopener">Usap Tayo (Tagalog)</a>
  </div>
</div>
```
```css
.menuwrap{position:relative}
.menu{position:absolute;left:0;top:50px;z-index:60;min-width:230px;display:flex;flex-direction:column;padding:6px;background:var(--card);border:1px solid var(--rule);border-radius:14px;box-shadow:0 14px 34px -10px rgba(0,0,0,.35)}
.menu button,.menu a{background:none;border:0;text-align:left;padding:11px 12px;border-radius:9px;font-size:.95rem;color:var(--ink);text-decoration:none;cursor:pointer}
.menu button:hover,.menu a:hover{background:var(--tint)}
```
**D. Shea:** `<aside id="drawer" class="drawer" aria-label="Chapter menu" hidden>` + `<div id="scrim" class="scrim" hidden>`; drawer `position:fixed;top:0;left:0;bottom:0;z-index:50;width:min(22rem,88vw)`, `.scrim{background:rgba(15,25,20,.45);z-index:40}`, sticky `.drawer-head` (serif 1.25rem 600), `.drawer-links` pill row, `.drawer-part` uppercase labels, `.drawer-ch a[aria-current="page"]{background:var(--sun-soft);font-weight:700}`. Focus is trapped in the drawer with Tab handling.

## 3. Search box + suggestions
```html
<div class="search" role="search">
  <label class="sr-only" for="q">Search the whole app</label>
  <svg class="search__icon" viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M13 13l4.5 4.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
  <input id="q" type="search" autocomplete="off" spellcheck="false" placeholder="Search chapters, drugs, receptors, terms" aria-controls="suggest" aria-expanded="false" aria-autocomplete="list">
  <kbd class="search__kbd" aria-hidden="true">/</kbd>
  <div id="suggest" class="suggest" role="listbox" hidden></div>
</div>
```
```css
.search{position:relative;margin-left:auto;margin-right:auto;flex:1 1 260px;max-width:560px}
.search__icon{position:absolute;left:12px;top:50%;width:18px;height:18px;transform:translateY(-50%);color:var(--night-ink-2);pointer-events:none}
.search input{width:100%;height:42px;border-radius:21px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.08);color:var(--night-ink);padding:0 40px 0 38px;-webkit-appearance:none;appearance:none}
.search input::placeholder{color:var(--night-ink-2)}
.search input:focus{background:rgba(255,255,255,.14);outline:none;border-color:rgba(255,255,255,.45)}
.search input::-webkit-search-cancel-button{display:none}
.search__kbd{position:absolute;right:12px;top:50%;transform:translateY(-50%);font:600 .75rem/1 var(--sans);color:var(--night-ink-2);border:1px solid rgba(255,255,255,.25);border-radius:5px;padding:3px 6px}
.search input:focus ~ .search__kbd{display:none}
.suggest{position:absolute;top:calc(100% + 8px);left:0;right:0;background:var(--surface);color:var(--ink);border:1px solid var(--rule);border-radius:var(--r-md);box-shadow:0 18px 48px rgba(10,12,40,.28);max-height:min(70vh,520px);overflow:auto;padding:6px}
.suggest__item{display:block;padding:10px 12px;border-radius:8px;text-decoration:none;cursor:pointer}
.suggest__item[aria-selected="true"],.suggest__item:hover{background:var(--tint)}
.suggest__meta{display:flex;gap:8px;align-items:center;font-size:.78rem;color:var(--ink-3);margin-bottom:2px}
.suggest__text{font-size:.9rem;color:var(--ink-2);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.suggest__all{font-weight:600;color:var(--m-pharm)}
.suggest__empty{padding:14px 12px;color:var(--ink-3);font-size:.92rem}
```
Full results page: `.search-page{padding-top:36px;padding-bottom:72px;max-width:860px}` with `.filters` pills (below), `.results > .result > a` with `.result__meta` (small muted), `.result__title` (700 1.04rem sans), `.result__text` (serif .98rem `--ink-2`). Hits highlighted with `<mark>`.
Variant MSE: `.tsearch` pill (`height:46px;border-radius:999px;border:1px solid var(--rule);background:var(--card)`, focus ring `0 0 0 3px var(--accent-soft)`) with `<kbd>/</kbd>`. Variant Usap Tayo: `.searchwrap` input on navy bar (`rgba(255,255,255,.14)` bg, turns white on focus).

## 4. Buttons
```css
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px;padding:0 18px;border-radius:22px;font:600 .95rem/1 var(--sans);text-decoration:none;cursor:pointer;border:1px solid var(--rule);background:var(--surface);color:var(--ink)}
.btn:hover{border-color:var(--ink-3)}
.btn--solid{background:var(--ink);color:var(--paper);border-color:var(--ink)}      /* primary */
.btn--solid:hover{opacity:.9}
.btn[disabled]{opacity:.45;cursor:not-allowed}
/* DSM overrides primary to the accent: */
:root[data-theme="dark"] .btn--solid{background:var(--accent);color:var(--accent-ink);border-color:var(--accent)}
.link-btn{background:none;border:none;color:var(--ink-3);text-decoration:underline;text-underline-offset:3px;cursor:pointer;font-size:.88rem;padding:4px}
.link-btn:hover{color:var(--ink)}
/* on the dark hero: */
.hero .btn{background:transparent;color:var(--night-ink);border-color:rgba(255,255,255,.3)}
.hero .btn--solid{background:var(--night-ink);color:var(--night-deep);border-color:var(--night-ink)}
```
Usage: `<a class="btn btn--solid" href="#/review">Start</a>` / `<button class="btn" type="button">Previous</button>`.
Variants: MSE `.btn` (padding 10px 20px, radius 999px) + `.btn.primary{background:var(--accent-fill);color:var(--accent-ink)}`, `.btn.big`, `.btn.small`, `.btn.ghost`. Shea `.btn` is solid ink by default and `.btn.secondary` is the outline. Usap Tayo `.btn` outline, `.btn.primary`, `.btn.sm`, `.btn.ghost`.

## 5. Tabs / pills / segmented controls
**Mode tabs under a page header (color-coded underline):**
```html
<div class="modes"><a class="mode c-guide is-active" href="#/c/1/guide">Study guide <span class="mode__count">12</span></a> …</div>
```
```css
.modes{position:relative;display:flex;gap:2px;overflow-x:auto;scrollbar-width:none;padding-top:6px}
.modes::-webkit-scrollbar{display:none}
.mode{flex:1 0 auto;text-decoration:none;padding:12px 14px 10px;font:600 .93rem/1 var(--sans);color:var(--ink-2);white-space:nowrap;border-bottom:4px solid color-mix(in srgb,var(--c) 30%,transparent);display:flex;align-items:center;gap:8px;justify-content:center}
.mode:hover{color:var(--ink);border-bottom-color:color-mix(in srgb,var(--c) 65%,transparent)}
.mode.is-active{color:var(--ink);border-bottom-width:6px;border-bottom-color:var(--c);padding-bottom:8px}
.mode__count{font-size:.75rem;font-weight:700;color:var(--ink-3);background:var(--tint);border-radius:10px;padding:3px 7px}
.c-guide{--c:var(--m-guide)} .c-hy{--c:var(--m-hy)} .c-dx{--c:var(--m-dx)} .c-case{--c:var(--m-case)} .c-pharm{--c:var(--m-pharm)} .c-found{--c:var(--m-found)} .c-gloss{--c:var(--m-gloss)}
.kind{display:inline-flex;align-items:center;gap:6px;font:600 .78rem/1 var(--sans);color:var(--ink-2)}
.kind::before{content:"";width:9px;height:9px;border-radius:50%;background:var(--c,var(--ink-3))}
```
**Filter pills (toggle, `aria-pressed`) and radio segment:**
```css
.filters{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:18px}
.filter{border:1px solid var(--rule);background:var(--surface);border-radius:18px;padding:7px 14px;cursor:pointer;font:600 .88rem/1 var(--sans);color:var(--ink-2)}
.filter[aria-pressed="true"]{background:var(--ink);color:var(--paper);border-color:var(--ink)}
.seg{display:inline-flex;flex-wrap:wrap;gap:8px}
.seg label{position:relative}
.seg input{position:absolute;opacity:0;inset:0;margin:0;cursor:pointer}
.seg span{display:inline-flex;align-items:center;min-height:40px;padding:0 18px;border:1px solid var(--rule);border-radius:20px;font:600 .92rem/1 var(--sans);background:var(--surface)}
.seg input:checked + span{background:var(--ink);color:var(--paper);border-color:var(--ink)}
.seg input:focus-visible + span{outline:3px solid var(--focus);outline-offset:2px}
```
DSM/Stahl later override the checked/pressed fill to `var(--night)` / `var(--accent)`. Shea variant `.seg{display:inline-flex;gap:.25rem;padding:.25rem;background:var(--sunk);border-radius:999px}` with `button[aria-pressed="true"]{background:var(--surface);font-weight:700;box-shadow:var(--shadow)}`.
**Mobile bottom tab bar (<=1099px, 5 items, auto-hides on scroll down):** see Stahl index.html `<nav class="tabbar" aria-label="Quick navigation">` with `<a href="#/" data-tab="home"><svg…/><span>Home</span></a>` x4 + one `<button>`; items: Home, Chapters (opens drawer), Review, Exam, Library.
```css
.tabbar{display:none}
@media (max-width:1099px){
 .tabbar{display:grid;grid-template-columns:repeat(5,1fr);position:fixed;left:0;right:0;bottom:0;z-index:70;background:var(--surface);border-top:1px solid var(--rule);padding-bottom:env(safe-area-inset-bottom,0px);box-shadow:0 -6px 24px -14px rgba(10,30,20,.35);transition:transform .22s cubic-bezier(.2,.7,.2,1),box-shadow .22s}
 body.tabbar-hidden .tabbar{transform:translateY(105%);box-shadow:none}
 .tabbar a,.tabbar button{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-height:58px;padding:6px 2px;border:0;background:none;color:var(--ink-3);text-decoration:none;font:600 .7rem/1 var(--sans);cursor:pointer}
 .tabbar svg{width:23px;height:23px}
 .tabbar .is-active,.tabbar [aria-expanded="true"]{color:var(--m-clin)}
 .tabbar .is-active::before{content:"";position:absolute;top:0;left:28%;right:28%;height:3px;border-radius:0 0 3px 3px;background:var(--m-clin)}
 .site-foot{padding-bottom:calc(66px + env(safe-area-inset-bottom,0px))}
}
```

## 6. Cards / sections
```css
/* generic card */
.card-like{background:var(--surface);border:1px solid var(--rule);border-radius:var(--r-lg);padding:22px 26px}
/* list row card */
.chapter-row{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:22px;align-items:center;background:var(--surface);border:1px solid var(--rule);border-radius:var(--r-lg);padding:22px 26px;text-decoration:none}
.chapter-row:hover{border-color:var(--ink-3)}
.chapter-row__num{font:800 3.6rem/.9 var(--sans);letter-spacing:-.04em;color:transparent;-webkit-text-stroke:2px var(--ink);min-width:1.4ch;text-align:center}   /* outlined big numeral signature */
.chapter-row h3{font:700 1.2rem/1.25 var(--sans);margin:0 0 6px;letter-spacing:-.01em}
.chapter-row p{margin:0;color:var(--ink-2);font-size:.95rem;max-width:70ch}
/* callout (left color bar) */
.callout{border-left:4px solid var(--c);background:var(--surface);border-radius:0 var(--r-md) var(--r-md) 0;padding:14px 18px;margin:4px 0 18px}
.callout__title{font:700 .9rem/1.3 var(--sans);color:var(--c);margin:0 0 4px}
.callout--pearl{--c:var(--m-case)} .callout--exam{--c:var(--m-hy)} .callout--caution{--c:var(--m-guide)}
/* tinted case box */
.case{margin:6px 0 20px;background:var(--tint);border-radius:var(--r-md);padding:18px 20px}
/* table */
.table-wrap{overflow-x:auto;margin:6px 0 20px;border:1px solid var(--rule);border-radius:var(--r-md);background:var(--surface)}
table{border-collapse:collapse;width:100%;font:400 .92rem/1.45 var(--sans)}
th,td{text-align:left;vertical-align:top;padding:9px 14px;border-top:1px solid var(--rule)}
thead th{background:var(--tint);font-weight:700;border-top:none;white-space:nowrap}
/* page header */
.page{padding-top:32px;padding-bottom:72px}
.page__head{margin-bottom:22px;max-width:76ch}
.page__head h1{font:800 clamp(1.6rem,3.4vw,2.2rem)/1.15 var(--sans);letter-spacing:-.02em;margin:0 0 8px}
.page__head p{color:var(--ink-2);margin:0}
.crumb{margin:0 0 14px;font-size:.88rem} .crumb a{color:var(--ink-3);text-decoration:none}
/* progress meter */
.meter__bar{height:6px;border-radius:3px;background:var(--tint);overflow:hidden}
.meter__bar span{display:block;height:100%;background:linear-gradient(90deg,var(--m-guide),var(--m-hy),var(--m-dx),var(--m-case),var(--m-pharm),var(--m-found))}
/* empty state */
.empty{background:var(--surface);border:1px dashed var(--rule);border-radius:var(--r-lg);padding:40px 28px;text-align:center}
.badge{min-width:20px;height:20px;padding:0 6px;border-radius:10px;background:#F2C14E;color:#163F31;font:700 .72rem/20px var(--sans);text-align:center;font-variant-numeric:tabular-nums}
.hero{background:radial-gradient(120% 140% at 18% 0%,#3A4AA0 0%,var(--night) 45%,var(--night-deep) 100%);color:var(--night-ink)}
```
Variants: MSE `.card{border-radius:20px;padding:20px 22px;min-height:150px}`, `.case{border-radius:22px;padding:32px 34px 30px;box-shadow:var(--shadow)}`, grid `.cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:16px}`. Usap Tayo `.card{background:var(--surface);border:1px solid var(--line);border-radius:var(--radius);padding:16px}`, `.tile` link cards, `.pill` chips (`.pill.good/.warn/.bad`).

## 7. Flashcard + quiz UI (Companion)
Flashcard markup (generated by `Player()` in js/app.js):
```html
<div class="stage"><div class="flashcard" id="fc" tabindex="0" role="group" aria-roledescription="flashcard" aria-label="Card 1 of 20, question side">
  <div class="face face--front c-mech"><div class="face__top"><span class="face__tag c-mech">Tag</span><span class="face__status">New</span></div><p class="face__q">Question</p><p class="face__hint">Tap the card or press Space to see the answer.</p></div>
  <div class="face face--back c-mech" aria-hidden="true">…<p class="face__a">Answer</p><p class="face__why">Why</p></div>
</div></div>
<div class="card-nav"><button class="btn" type="button" id="prev" disabled>Previous</button><span class="card-nav__pos">Card 1 of 20</span>
  <div class="card-nav__main"><button class="btn btn--solid" type="button" id="flip">Flip card</button></div><button class="btn" type="button" id="next">Next</button></div>
<!-- after flip, controls become: -->
<div class="rate" role="group" aria-label="How well did you know this?"><button class="btn rate__b rate__b--1" type="button" data-rate="1"><span>Again</span><small>Today</small></button> …Hard(2) Good(3) Easy(4)</div>
```
```css
.stage{perspective:1600px}
.flashcard{display:grid;position:relative;min-height:340px;cursor:pointer;transform-style:preserve-3d;transition:transform .5s cubic-bezier(.2,.7,.2,1);border-radius:var(--r-lg)}
.flashcard.is-flipped{transform:rotateY(180deg)}
.face{grid-area:1/1;backface-visibility:hidden;-webkit-backface-visibility:hidden;background:var(--surface);border:1px solid var(--rule);border-radius:var(--r-lg);padding:clamp(20px,4vw,36px);display:flex;flex-direction:column;box-shadow:0 1px 0 var(--rule),0 14px 36px -18px rgba(20,24,66,.35);border-top:6px solid var(--c)}
.face--back{transform:rotateY(180deg)}
.face__top{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:18px;font-size:.82rem;color:var(--ink-3)}
.face__tag{font-weight:700;color:var(--c)}
.face__q{font:400 clamp(1.12rem,2.2vw,1.38rem)/1.55 var(--serif);margin:0}
.face__a{font:400 clamp(1.05rem,2vw,1.22rem)/1.6 var(--serif);margin:0}
.face__why{margin:16px 0 0;padding-top:14px;border-top:1px solid var(--rule);font:400 1rem/1.6 var(--serif);color:var(--ink-2)}
.face__hint{margin-top:auto;padding-top:22px;font-size:.84rem;color:var(--ink-3)}
.card-nav{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:18px;flex-wrap:wrap}
.card-nav__pos{font-size:.9rem;color:var(--ink-3);font-variant-numeric:tabular-nums}
.rate{display:flex;gap:10px}
.rate__b{flex-direction:column;gap:3px;min-width:84px;min-height:52px;padding:6px 14px;border-radius:14px}
.rate__b small{font:500 .74rem/1 var(--sans);color:var(--ink-3)}
.rate__b--1{border-color:color-mix(in srgb,var(--bad) 55%,var(--rule))} .rate__b--2{border-color:color-mix(in srgb,var(--m-hy) 55%,var(--rule))} .rate__b--3{border-color:color-mix(in srgb,var(--good) 55%,var(--rule))} .rate__b--4{border-color:color-mix(in srgb,var(--m-pharm) 55%,var(--rule))}
.rate__b.is-suggested{box-shadow:0 0 0 2px currentColor inset}
.tally{display:flex;align-items:center;gap:14px;font-size:.88rem;color:var(--ink-3);margin-bottom:10px}
.tally__bar{flex:1;height:8px;border-radius:4px;background:var(--tint);overflow:hidden;display:flex}
.tally__known{background:var(--good)} .tally__learn{background:var(--m-hy)}
.kbd-help{margin-top:18px;font-size:.82rem;color:var(--ink-3)}
.kbd-help kbd{font:600 .75rem/1 var(--sans);border:1px solid var(--rule);border-radius:4px;padding:2px 6px;background:var(--surface)}
```
Multiple-choice (board question) on the card front/back:
```css
.choices{list-style:none;margin:18px 0 0;padding:0;display:grid;gap:8px}
.choice{width:100%;text-align:left;display:grid;grid-template-columns:30px 1fr;gap:10px;align-items:start;background:var(--paper);border:1px solid var(--rule);border-radius:var(--r-md);padding:11px 14px;cursor:pointer;font:400 1rem/1.45 var(--serif)}
.choice:hover{border-color:var(--c)}
.choice__key{font:700 .85rem/1.7 var(--sans);color:var(--ink-3)}
.choice.is-correct{border-color:var(--good);background:color-mix(in srgb,var(--good) 10%,var(--surface))}
.choice.is-wrong{border-color:var(--bad);background:color-mix(in srgb,var(--bad) 8%,var(--surface))}
.verdict{font:700 1.05rem/1.3 var(--sans);margin:0 0 10px} .verdict.is-right{color:var(--good)} .verdict.is-wrong{color:var(--bad)}
/* wizard question card */
.q-card,.result-card{background:var(--surface);border:1px solid var(--rule);border-top:6px solid var(--m-gloss);border-radius:var(--r-lg);padding:clamp(20px,3.5vw,32px)}
.opt{width:100%;text-align:left;font:500 1rem/1.4 var(--sans);color:var(--ink);background:var(--surface);border:1px solid var(--rule);border-radius:var(--r-md);padding:14px 16px;cursor:pointer}
```
Dark-mode text fix needed on colored fills: `[data-theme="dark"] .btn--known{color:#0E2A1C}` + the same inside `@media (prefers-color-scheme: dark){:root:not([data-theme="light"]) …}`.
Variants: MSE `.opt` = pill-ish cards with round numbered `.key` badge, `.opt.correct`/`.opt.wrong`/`.opt.dim`, `.verdict` in serif 1.9rem; Shea shows a Leitner `.box-badge` ("Box 2 of 5" / "New") and `Again / Good / Easy` buttons; Usap Tayo `.flash` card (`min-height:260px;display:grid;place-items:center;text-align:center`) with `.front` serif 1.7rem.

## 8. Text-size panel (Aa) — now the Display sheet (see section 0)
```css
.text-size-panel{position:fixed;z-index:45;top:calc(env(safe-area-inset-top,0px) + var(--top) + 6px);right:max(10px,env(safe-area-inset-right,0px));width:min(360px,calc(100vw - 20px));padding:16px 18px;background:var(--surface);color:var(--ink);border:1px solid var(--rule);border-radius:var(--r-md);box-shadow:0 14px 40px rgba(0,0,0,.25)}
.text-size-panel[hidden]{display:none}
.text-size-panel__title{margin:0 0 8px;font:800 .76rem/1 var(--sans);text-transform:uppercase;letter-spacing:.07em;color:var(--ink-3)}
.text-size-panel .seg{display:flex;gap:6px}
.text-size-panel .seg label{flex:1 1 0;min-width:0}
.text-size-panel .seg span{width:100%;justify-content:center;padding:0 4px}
```
Panel HTML (built by JS): `<p class="text-size-panel__title">Text size</p><div class="seg"><label><input type="radio" name="textSize" value="90"><span style="font-size:0.82rem">Smaller</span></label> … Default(100) Larger(112.5) Largest(125)</div>`.

## 9. Footer: attribution + disclaimer (QUOTE EXACTLY)
```html
<footer class="site-foot">
  <div class="wrap site-foot__inner">
    <p class="foot-links"><a href="#/whats-new">What’s new <span class="badge" data-badge="news" hidden></span></a><a href="#/updates">Post-publication updates</a><a href="#/teach">Teaching mode</a><a href="#/glossary">Glossary</a></p>
    <section class="backup" id="backup" aria-labelledby="backup-title"> …see section 11… </section>
    <p class="attribution">App created by Isabella Navarro, MD. Latest version October 2026. <a href="mailto:isaymotion@gmail.com">isaymotion@gmail.com</a></p>
    <p class="disclaimer">An independent study aid for psychiatry residents built from Stahl’s Essential Psychopharmacology, 5th edition (2021). Not affiliated with or endorsed by the author or publisher. Boxes marked “Post-publication update” come from outside the book. Always confirm doses and prescribing details against current product labeling.</p>
  </div>
</footer>
```
Attribution line formula (same in every app, use curly apostrophes in prose): **`App created by Isabella Navarro, MD. Latest version <Month YYYY>. isaymotion@gmail.com`** (email is a `mailto:` link). Current month value for new apps: `November 2026`.
Disclaimer formula: `An independent study aid for psychiatry residents built from <source>. Not affiliated with or endorsed by <the author or publisher | the American Psychiatric Association>. … Always confirm doses and prescribing details against current product labeling.` DSM version: `An independent study aid for psychiatry residents built from the Diagnostic and Statistical Manual of Mental Disorders, Fifth Edition, Text Revision (DSM-5-TR, 2022). Not affiliated with or endorsed by the American Psychiatric Association. Criteria are summarized in the app’s own words with page references; always confirm exact wording, specifiers and codes against the manual. Boxes marked “Post-publication update” come from outside the manual.` Kaplan: `An independent study aid for psychiatry residents built from Kaplan &amp; Sadock's Synopsis of Psychiatry, 12th edition. Not affiliated with or endorsed by the publisher. Always confirm doses and prescribing details against current product labeling.`
Variants (inconsistent wording): MSE `Made by Isabella Navarro, MD. Latest version November 2026. isaymotion@gmail.com` (class `.credit`), plus `All cases are fictional teaching vignettes. Progress is saved in this browser only.`; Shea `This app was created by Isabella Navarro, MD. Last updated October 2026. isaymotion@gmail.com` + `Based on Shea, Psychiatric Interviewing: The Art of Understanding, 3rd ed. For education only; not clinical guidance.` (footer is light: `border-top:1px solid var(--line)` with 28px icon); Usap Tayo builds `<footer class="attrib">` from `APP_META.attribution`.
```css
.site-foot{background:var(--night-deep);color:var(--night-ink-2);margin-top:auto;padding-bottom:env(safe-area-inset-bottom,0px)}
.site-foot__inner{padding-top:26px;padding-bottom:28px}
.foot-links{display:flex;flex-wrap:wrap;gap:6px 20px;margin:0 0 12px;font-weight:600}
.foot-links a{color:var(--night-ink);text-decoration:none;display:inline-flex;align-items:center;gap:6px}
.attribution{margin:0 0 6px;color:var(--night-ink);font-weight:600} .attribution a{color:var(--night-ink);text-underline-offset:3px}
.disclaimer{margin:0;font-size:.84rem;max-width:90ch}
```

## 10. What's New page layout
Data (Companion; `data/changelog.js`, newest FIRST, increasing integer `id`):
```js
SP.changelog = [
  { id: 21, date: "2026-11-02", title: "Text size", summary: "Make the text smaller or larger to suit your screen and eyes.",
    items: [ { type: "feature", text: "Text size: tap Aa in the top bar to make text smaller or larger. Your choice is saved on this device." } ] },
```
Item `type`: `chapter | feature | correction | update`; optional `ch`, `href`, `link`. Render (exact markup):
```html
<div class="wrap page news">
  <header class="page__head"><h1>What’s new</h1><p>New chapters, features and corrections, newest first. Entries marked <span class="news__new">New</span> were added since your last visit; corrections link straight to the changed content so you know what to revisit.</p></header>
  <article class="news__entry is-new"><div class="news__date"><time datetime="2026-11-02">November 2, 2026</time><span class="news__new">New</span></div>
    <div class="news__body"><h2>Title</h2><p>summary</p>
      <ul><li><span class="news__type news__type--feature">Feature</span><span class="news__text">text <a href="#/…">Open</a></span></li></ul></div></article>
  <p class="news__note">No corrections have been needed so far. If one is made, it will be listed here with a link to the corrected content.</p>
</div>
```
```css
.news__entry{display:grid;grid-template-columns:180px minmax(0,1fr);gap:8px 28px;padding:24px 0;border-top:1px solid var(--rule);max-width:980px}
.news__date{font:600 .9rem/1.4 var(--sans);color:var(--ink-3);display:flex;flex-direction:column}
.news__entry.is-new .news__date{color:var(--ink)}
.news__body h2{font:700 1.2rem/1.3 var(--sans);margin:0 0 10px}
.news__body ul{list-style:none;margin:0;padding:0;display:grid;gap:10px}
.news__body li{display:grid;grid-template-columns:112px minmax(0,1fr);gap:12px;align-items:baseline;font:400 1rem/1.55 var(--serif)}
.news__type{font:700 .72rem/1.2 var(--sans);text-transform:uppercase;letter-spacing:.05em;color:var(--c,var(--ink-3))}
.news__type--chapter{--c:var(--m-case)} .news__type--feature{--c:var(--m-pharm)} .news__type--correction{--c:var(--m-guide)} .news__type--update{--c:var(--m-hy)}
.news-strip{display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding:12px 16px}   /* home teaser strip linking to #/whats-new */
```
"New" badge: a `.badge` count in footer link and nav item is cleared when the page is opened (`seenNews` id stored). Date display: `toLocaleDateString(undefined,{month:'long',day:'numeric',year:'numeric'})` from ISO `YYYY-MM-DD`.
Variants: Usap Tayo `WHATS_NEW=[{version:'2.9.1',date:'November 2026',title:'…',items:[['fixed','text'],…]}]`, item types `new | improved | fixed | content` rendered as `.pill` (`.good` for new, `.warn` for fixed) inside `<div class="card stack">` with heading `Version 2.9.1 · Title` and date on the right; header line `Latest version 2.9.1 · November 2026`; closing line `Suggestions or corrections? Email isaymotion@gmail.com.` MSE `WHATS_NEW=[{v:'Title',date:'November 2026',items:['text',…]}]` as `<article class="term"><h3>Title · date</h3><ul>`. Shea `{date:"2026-11-02",title:"Text size",teaser:"…",items:["…"]}`; page route `#/whats-new`; Home shows `teaser` as `<p class="teaser">… <a href="#/whats-new">See what's new</a></p>`.

## 11. Settings / backup (export, import, reset) UI
**Companion footer panel (Stahl; has undo of last import):**
```html
<section class="backup" id="backup" aria-labelledby="backup-title">
  <div class="backup__head">
    <svg class="backup__icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v11m0 0l-4-4m4 4l4-4M5 15v3a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
    <div><h2 class="backup__title" id="backup-title">Backup progress</h2>
    <p class="backup__text">Your progress lives only in this browser. Export a backup file to keep it safe, then import it on another phone, tablet or computer to pick up where you left off.</p></div>
  </div>
  <div class="backup__actions">
    <button type="button" class="btn backup__btn" id="bk-export">Export backup</button>
    <input type="file" id="bk-file" class="sr-only" accept=".json,application/json">
    <label class="btn backup__btn" for="bk-file" id="bk-import-label">Import backup</label>
    <button type="button" class="link-btn backup__undo" id="bk-undo" hidden>Undo last import</button>
  </div>
  <p class="backup__meta" id="bk-meta"></p>
  <p class="backup__status" id="bk-status" role="status" aria-live="polite"></p>
</section>
```
```css
.backup{margin:4px 0 22px;padding:18px 20px;border:1px solid color-mix(in srgb,var(--night-ink-2) 30%,transparent);border-radius:14px;background:color-mix(in srgb,var(--night-ink) 5%,transparent);max-width:760px}
.backup__head{display:flex;gap:14px;align-items:flex-start}
.backup__icon{flex:none;width:26px;height:26px;color:var(--night-ink);margin-top:2px}
.backup__title{margin:0 0 4px;font:700 1.02rem/1.3 var(--sans);color:var(--night-ink)}
.backup__text{margin:0;font-size:.9rem;line-height:1.5}
.backup__actions{display:flex;flex-wrap:wrap;align-items:center;gap:10px 12px;margin:14px 0 0 40px}
.backup .backup__btn{background:transparent;color:var(--night-ink);border-color:color-mix(in srgb,var(--night-ink-2) 55%,transparent)}
.backup #bk-export{background:var(--night-ink);color:var(--night-deep);border-color:var(--night-ink)}
#bk-file:focus-visible + #bk-import-label{outline:3px solid var(--focus);outline-offset:2px}
.backup__meta{margin:10px 0 0 40px;font-size:.82rem}
.backup__status{margin:6px 0 0 40px;font-size:.88rem;font-weight:600;color:var(--night-ink)} .backup__status:empty{display:none} .backup__status.is-error{color:#FFB4A8}
@media (max-width:560px){.backup{padding:16px}.backup__actions,.backup__meta,.backup__status{margin-left:0}}
@media print{.backup{display:none}}
```
`bk-meta` text: `On this device: <summary>. Last exported <date>.` or `Not exported yet.` Status strings: `Saved <file>.json. Move it to your other device and choose Import backup there.`, `That is not a Stahl Study Companion backup file.`, `Import cancelled.`, `Progress imported. Reloading…`. Confirm text: `Import the backup from <date>?\n\nBackup: <summary>.\nThis device now: <summary>.\n\nProgress on this device will be replaced. You can undo this from the footer.`
**Shea: on a "Your progress" page** (`views.progress`): `<section class="section"><h2>Settings</h2><div class="settings-row"><span>Theme</span><div class="seg" role="group" aria-label="Theme"><button data-action="theme" data-theme-opt="auto" aria-pressed="true">Match device</button> Light  Dark</div></div><p class="muted small">Saved on this device. …</p></section><section class="section"><h2>Backup</h2><p class="muted">Save your progress, bookmarks, and flashcard schedule to a file, then import it in another browser or on another device.</p><div class="row"><button class="btn" data-action="export">Export backup</button><button class="btn secondary" data-action="import">Import backup</button><input type="file" id="backup-file" accept=".json,application/json" hidden></div><p class="backup-msg" role="status"></p></section><div class="section"><button class="btn secondary" data-action="reset">Reset all progress</button></div>`. `.backup-msg.ok{color:var(--best)} .backup-msg.err{color:var(--poor)}`. Reset uses `window.confirm("Reset all saved progress in this browser?")`.
**MSE:** actions live in the ☰ dropdown (`Back up progress` / `Restore from backup`), hidden `<input type="file" id="importFile" accept="application/json,.json" hidden>`.
**Usap Tayo:** `V.settings` page of `.card.stack` blocks: Appearance (Theme seg System/Light/Dark + text size seg), Register, Voice, Flashcards (`New cards per day`), Install, Reset (two-step: `Erase progress…` then `Are you sure?` + `Yes, erase everything`). Backup on the Progress page with a text-area fallback (`#bk`, `#bkload`) because installed phone apps may not download files.

## 12. Offline copy panel (Dec 2026)
Comes from the shared `js/offline.js`; never rebuild it per app. It renders as a second `.backup` section
(`#offline`) right after `#backup`, reusing `.backup__head/__title/__text/__actions/__meta` and `.btn--solid`,
plus its own `.offline__state` (status line), `.offline__bar` (download meter in `--accent`) and `.offline__del`
(underlined text button). States: Checking… · Saved on this device · N MB · Partly saved · Not saved yet ·
An update is ready · offline note · unsupported browser. Details and the file list: references/service-worker.md.

