# Service worker contract (every app, shell or not)

All her apps are served from ONE origin, `isaymotion.github.io`. Browsers key the Cache
Storage by origin, so every app's offline cache sits in the same list. A service worker that
"cleans up" with `keys.filter(k => k !== MY_CACHE).map(caches.delete)` deletes the offline
copies of **every other app** each time it updates. This happened in MSE Trainer, Usap Tayo,
PsychInterview and the rehearsal app before November 2026.

## The rule
```js
const PREFIX  = 'stahl-companion-';          // unique per app; never reuse another app's
const VERSION = PREFIX + '22.0.0';           // changes on EVERY publish (semver or a date)
const KEEP    = [];                          // other caches this app owns, e.g. 'usaptayo-audio'

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(k => k.startsWith(PREFIX) && k !== VERSION && !KEEP.includes(k))
        .map(k => caches.delete(k))
  )).then(() => self.clients.claim()));
});
```
- Delete only caches that start with **your own** PREFIX.
- A cache you keep across versions (audio packs, fonts) goes in KEEP under your prefix too
  (`usaptayo-audio` is grandfathered; new ones use the prefix).
- Bump VERSION on every publish or phones keep the old files.
- Prefixes in use: `stahl-companion-`, `dsm-companion-`, `kaplan-study-`, `sheatrainer-`,
  `mse-trainer-`, `usaptayo-`, `case-mse-`, `rehearse-`. `scripts/check_design.py` refuses a
  new app whose prefix collides.

## Checking
`python scripts/check_sw.py <repo> [<repo>…]` — runs on any app, including ones not on the
shared shell. `check_design.py` runs it too. Run it before delivering ANY change to an app
that ships `sw.js`; a FAIL is a blocker, not a warning.

## Offline copy panel (Dec 2026, every app)
Each app shows an **Offline copy** panel right after the footer's "Back up your data" panel: whether the whole
app is saved on this device, its size, whether an update is waiting, and Download / Remove buttons, plus
whether the browser will keep it (`navigator.storage.persist()`). It is one shared, drop-in file; no app code.
- `js/offline.js` (from `assets/starter/js/`, same file in every app; never fork it) mounts itself:
  `#offline-slot` if the app has one (use it for apps without the shared footer, e.g. an About or Settings
  view drawn in JS) → after `#backup` → inside `.site-foot` → before `footer.credit` → end of the first
  `<footer>`. It watches the page, so footers drawn later by the app get it too. Without `#backup` it uses
  its own plain card style. It turns itself off beside `ps-bridge.js` (PsychStudy book pages have the
  Books-page downloads) or when `window.OFFLINE_PANEL = false`. Strings can be overridden with
  `window.OFFLINE_STRINGS` (e.g. Tagalog).
- `offline-files.json` = `{prefix, cache, keep, audioSeparate, bytes, files:[[path, bytes], …]}`, written by
  `python scripts/make_offline_list.py <app>` from the repo files and `sw.js`. It skips tools/, scripts/,
  build/, src/, qa/, .md, .py, archives and files over 30 MB; apps with a KEEP audio cache leave `audio/` out
  (their own audio download handles it) and the panel says so.
- Download fetches every listed file into the worker's **current** cache (`cache`), three at a time; Remove
  deletes this app's own caches **except KEEP** (audio packs survive), never another app's.
- Both files go in the worker's install list (CORE / FILES / ASSETS). **Re-run make_offline_list.py on every
  publish, after the version bump**: `check_sw.py` fails when the list's cache name and sw.js disagree, a
  listed file is missing, or the two files aren't in the install list.
- Adding it to an existing app on the shell: `python scripts/add_offline.py <app> <path to offline.js> <YYYY-MM-DD>`
  (copies the module, adds the script tag and install-list entries, bumps the minor version in app-meta.js and
  sw.js, adds a What's new entry, writes the list). It stops with a reason on anything unusual; do those by hand.
- Test on `http://localhost` (not 127.0.0.1): some apps register their worker only on https or localhost.
- `cache.addAll()` rejects the whole install if the list has a duplicate URL or a 404 (KansaiTrip had a
  duplicate and never worked offline until Dec 2026). The panel's per-file download doesn't have that
  weakness, but fix the list anyway.
- Cache names in use now also include `mitrainer-`, `magistorya-`, `dutysched-`, `hablemos-`, `hanashimasho-`,
  `little-garden-`, `mmwghmanual-`, `storytime-`, `psychtickler-`, `batchtickler-`, `wardkit-`, `kansai-adventure-`,
  `mh-trainer-`, `mindplan-`, `mhpt-`, `pmr-`, `pp-`, `rx-`, `scripture-paws-`, `utp-`, `who-goes-first-shell-`.
  On 17 Dec 2026 seven older apps (MindPlan/DOHMentalHealth, MHDOH, MemorablePsychiatry, PPTpractice,
  RXgenerator, ScripturePaws, UptownPayment) still deleted every other cache; all now use PREFIX guards.
