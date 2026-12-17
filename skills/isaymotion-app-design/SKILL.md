---
name: "isaymotion-app-design"
description: "Apply Dr. Navarro's shared app design system — the look, shell, colour tokens, ☰ menu / back-forward / search / theme / text-size / backup patterns and repo layout used by her GitHub Pages apps (MSE Trainer, Stahl, DSM-5-TR, Usap Tayo, Kaplan, Shea, PsychInterview) — whenever a NEW web app of hers is started, or an existing one is restyled to match the others. Use it for any new GitHub Pages / HTML app she describes (study app, companion app, duty scheduler, batch directory like Batch Tickler, hospital tool, anything), even if she doesn't say 'design' or 'match my other apps'; also when she asks to make an app 'look like' or 'consistent with' her other apps, pick a colour for a new app, or change the shared design everywhere. Pair with isaymotion-study-app for study-content features; this skill owns the visual and structural shell."
---

# isaymotion app design system

Her apps share one look so residents and nurses can move between them without relearning anything: same dark top bar, same ☰ drawer, same back/forward buttons, same theme and text-size controls, same backup panel, same attribution line. This skill holds that shared design as copyable tokens, components and a ready starter, extracted from the live repos (Nov 2026). Use it to **start a new app** so it is on-brand from the first commit, or to **bring an older app in line**.

`isaymotion-study-app` says *what features* a study app must have (flashcards, quiz, glossary…); this skill says *how every app looks and is wired*. Load both for a study app. For a non-study app (scheduler, directory, hospital tool) this skill alone covers the shell.

## What a finished app looks like

Repo layout (this is how the live apps are actually built — plain HTML/CSS/JS, no build step):

```
index.html            shell: head meta, fonts, topbar, sidenav, main, tabbar, footer
css/app.css           tokens (light + dark twice), components, layout, breakpoints
js/app.js             store, theme, text size, history, drawer, search, backup, router, VIEWS
js/skins.js           shared colour themes (12) for the Display sheet's colour picker — same file in every app, never fork it
data/app-meta.js      window.APP_META {name, short, tagline, version, repo, attribution}
data/changelog.js     window.APP_CHANGELOG [{version, date, title, items:[{type,text}]}]
data/hospital.js      window.HOSPITAL — shared hospital/program constants, wards, year levels (copy, don't hardcode)
data/strings.js       window.STRINGS {en, <other>} — shell UI strings for the t() language hook; en plus at least one other language block (tl for the Philippine apps, es for Hablemos)
data/*.js             the app's own content, one global per file
sw.js                 offline cache, prefix-guarded (all apps share isaymotion.github.io)
js/offline.js         shared Offline copy panel (same file in every app, never fork it)
offline-files.json    file list + cache name for the panel; written by scripts/make_offline_list.py on EVERY publish
manifest.webmanifest  installable; icons/ icon-192, icon-512, icon-maskable-512, apple-touch-icon, favicon-32, favicon.ico, icon.svg
README.md             features, files to upload, GitHub Pages steps, version convention
```

Resolved conventions (the live apps drifted; new apps use these):
- Companion-family token names (`--paper --surface --tint --side --ink/-2/-3 --rule --night* --accent --r-sm/md/lg --top --side-w`), each app with its **own hue** but the same lightness structure (`scripts/palette.py`).
- Fonts: Fraunces (brand) + Figtree (UI) + Source Serif 4 (reading) from Google Fonts; system fallbacks.
- Theme: 3-state (match device / light / dark), no attribute = match device, `theme-color` meta follows it.
- Back/forward buttons index-stamped in `history.state`, **Alt+←/→ actually wired**, scroll restored on back/forward.
- Backup: export / import with confirm + **undo last import**; share-sheet fallback for installed phone apps.
- Versions: semver `x.y.z` + ISO date in `changelog.js`, `app-meta.js` and the `sw.js` cache name; all three must agree.
- Attribution, exact: `App created by Isabella Navarro, MD. Latest version <Month YYYY>. isaymotion@gmail.com` (email as mailto link). Only the month ever changes.
- `sw.js` deletes only caches starting with its own PREFIX and its name changes every publish (`references/service-worker.md`; `check_sw.py` is a blocker on every app, shell or not).
- Every app has the **Offline copy panel** (`js/offline.js` + `offline-files.json`, Dec 2026): after bumping the version, run `python scripts/make_offline_list.py <app>`; `check_sw.py` fails on a stale list. Existing apps get it with `scripts/add_offline.py` (`references/service-worker.md`, "Offline copy panel").
- Storage prefix `xx:v1:` and cache prefix unique per app — the apps share one origin, so a collision wipes a sibling's progress. When a restyle changes a prefix, set `window.MIGRATE_KEYS` (see `data/app-meta.js`) so `migrateKeys()` carries progress over.
- Every drawer ends with an "Other apps" group built from `APP_LINKS` in `data/app-meta.js`; hospital names, wards and year levels come from `data/hospital.js`; shell strings go through `t()` with an English/Tagalog switch on the About page (Tagalog drafts are hers to review).
- Icons follow `references/icons.md`: rounded square in the app's top-bar colour, one flat near-white symbol.

## Files in this skill

| Path | Read when |
|---|---|
| `references/design-tokens.md` | Choosing colours, radii, fonts, breakpoints; how the theme is applied; what each live app uses |
| `references/components.md` | Building any screen — topbar, drawer, search, buttons, pills/segments, cards, rows, callouts, tables, flashcard/quiz UI, text-size panel, footer, What's New, backup panel |
| `references/js-patterns.md` | Wiring behaviour — store, theme, text size, history, drawer, search, backup, spaced repetition (SM-2 / Leitner), router, news badge, service worker, tab bar auto-hide |
| `references/files-and-manifest.md` | Head tags, manifest, icon set, README structure, version conventions, as the live apps do them |
| `references/extraction-summary.md` | Which live app is canonical for what, and the inconsistencies this skill resolves |
| `references/icons.md` | Drawing or redrawing an app icon |
| `assets/starter/` | The shell with `{{PLACEHOLDERS}}`; never hand-edit, scaffold from it |
| `scripts/new_app.py` | Scaffold a new app (fills placeholders, generates the palette, picks a storage prefix) |
| `scripts/palette.py` | Colour tokens for a hue; lists hues already taken by live apps |
| `scripts/make_icons.py` | Full icon set from one SVG/PNG |
| `scripts/check_design.py` | Design-contract check (static, plus `--browser` Playwright pass); includes the service-worker check |
| `scripts/check_sw.py` | Service-worker contract only — run on ANY app (shell or not) before delivering a change that touches it; also checks the Offline copy list |
| `scripts/make_offline_list.py` | Write `offline-files.json` for the Offline copy panel — run on every publish, after the version bump |
| `scripts/add_offline.py` | Add the Offline copy panel to an existing app on the shell (module, script tag, install list, version bump, What's new, list) |
| `assets/starter/js/offline.js` | The shared Offline copy panel module |
| `references/service-worker.md` | Why the shared origin makes cache cleanup dangerous, the fix pattern, prefixes in use |

## Workflow: new app

1. **Get the essentials, then start.** App name, one-line purpose, who uses it, study app or not, and a hue if she has a colour in mind (otherwise choose one not taken — `python scripts/palette.py <hue>` warns about clashes; name the colour you chose in the reply). Ask for an icon only if she hasn't offered one; otherwise draw a simple SVG. Don't block on anything else.
2. **Scaffold.** `python scripts/new_app.py --name "Batch Tickler" --repo BatchTickler --hue teal --tagline "Get to know your batch" --out ./BatchTickler` (add `--study --source "<book>"` for a study app). Run it rather than retyping the shell: every new app then starts identical in structure, and the palette, storage prefix, cache prefix, attribution and version are filled consistently.
3. **Read `references/components.md`** (section 0 first: the current navigation and home standard) before writing any app-specific screen so new UI reuses `.btn`, `.btn--solid`, `.card`, `.row`, `.filter`, `.seg`, `.callout`, `.table-wrap`, `.page__head` and the tokens instead of inventing parallel ones. One new app should not introduce a second button style. If a feature truly needs a new component, build it from tokens, keep it in `css/app.css`, and note it in the reply so it can be added to the references.
4. **Build the screens** as entries in `VIEWS` in `js/app.js` (each a function returning HTML; data from `data/*.js`; `esc()` on every user string). Add each screen to `NAV` so the drawer, home tiles and tab bar know it, and push its searchable text into `SEARCH_INDEX`. Navigate with hash links (`#/screen/arg`) so back/forward and scroll restoration keep working. Anything the user enters goes through `store.get/set` under the app prefix so the backup panel covers it.
5. **Icons.** The scaffold wrote `icons/icon.svg` with the app's colours and a placeholder symbol; redraw the symbol per `references/icons.md`, then `python scripts/make_icons.py icons/icon.svg --out ./BatchTickler/icons --bg "<night colour>"`. The head and manifest already link the standard names.
6. **Content rules carry over** from `isaymotion-study-app`: study content only from the source book; hospital forms carry the hospital name and form number; no accounts, servers or tracking; progress lives in the browser.
7. **QA.** `python scripts/check_design.py ./BatchTickler --browser` must pass. In your own Playwright tests, press buttons in the sticky top bar with `page.mouse.click(x, y)` at their bounding box, not `locator.click()`: Chromium scrolls a sticky element "into view" (to the top of the document) before a locator click, which looks like a scroll-restoration bug and isn't one (it also screenshots phone/tablet × light/dark into `_qa/`; look at them, then delete `_qa/`). Fix anything it flags before delivery.
8. **Deliver repo files**, not a hosted artifact: zip the folder, list exactly which files to upload, note that `index.html` must be replaced whenever icon or manifest links change, and that the `sw.js` VERSION must be bumped on every publish so phones pick up the update. After every version bump run `python scripts/make_offline_list.py <app>` so the Offline copy panel matches the new cache (`check_sw.py` fails otherwise).

## Workflow: restyle an existing app

Fetch the live repo first (`git clone --depth 1 https://github.com/isaymotion/<Repo>`); never rebuild from memory. Keep all content and app logic. Replace the `:root` token blocks with `palette.py` output for that app's hue (keep its hue — residents know Stahl is green, DSM is maroon), swap the topbar/sidenav/footer markup and the shared JS helpers for the starter's versions, map old class names to the shared ones, keep the app's existing storage prefix (or set `MIGRATE_KEYS` if it must change) so nobody loses progress, bring the shell to the Dec 2026 navigation standard (components.md section 0: phone top bar with ☰ and back/forward, Display sheet with `js/skins.js`, tab bar ending in More, hub home with Resume/Continue and status tiles) keeping the app's own tabs, hue and content, then run `check_design.py --browser`. Bump the version, add a What's New entry ("Design refresh to match the other apps"), and list in the reply which other apps still need the same refresh.

## Design intent (so judgement calls land right)

- **Mobile first, iPhone and iPad.** Used on duty, one-handed: tap targets ≥ 44px, sticky topbar, bottom tab bar on phones, safe-area padding, no hover-only affordances, text-size control for tired eyes.
- **Calm clinical palette.** Dark chrome top and bottom in both themes; warm paper and white cards between; the accent only on primary actions and active states so dense text stays readable. Dark mode is a real dark, not inverted light.
- **Offline and self-contained.** Works from GitHub Pages with the phone in airplane mode once loaded; no frameworks, no CDN scripts (Google Fonts is the one allowed external stylesheet, with system fallbacks).
- **Consistency beats novelty.** Same header order in every app. Phones (≤720px, Dec 2026 standard): ☰, back, forward, brand, Search icon, Aa (Display sheet holds text size, light/dark and the colour picker). Tablet/desktop: ☰, sidebar toggle, back, forward, brand, search field, Aa, theme. Tab bar: Home, up to three main screens, More. Home is the hub layout, not a hero. Details: `references/components.md` section 0.

## When she changes the shared design

Edit `references/` and `assets/starter/` first, then roll it out app by app via the restyle workflow — don't patch one app and leave the others drifting. End the reply with the list of apps still on the old design.