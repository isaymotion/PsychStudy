# Files, manifest, head tags, README and versioning

All six are static sites in their own GitHub repo, served by GitHub Pages from `main` / `(root)` at `https://isaymotion.github.io/<RepoName>/` (repos: MSEtrainer, Stahl, DSMVapp, Tagalog, KaplanStudy, sheatrainer). NOTE: not "single-file": index.html + css/ + js/ (+ data/). All use relative paths (`css/app.css`, `icons/icon-192.png`, `./`) so they work under the `/<RepoName>/` sub-path. An empty `.nojekyll` file sits in every repo root.

## 1. Recommended folder layout (Companion family; DSM/Stahl/Kaplan)
```
.nojekyll               (empty)
README.md
index.html              App shell (top bar, sidebar menu, bottom tabs)
css/app.css             Styles (dark and light themes)
js/app.js               Router, menu, views, search, backup
data/…                  Content as plain .js files that assign to a global (SP.xxx = …); data/changelog.js = What's new
icons/                  apple-touch-icon.png, favicon-32.png, favicon-64.png, icon-192.png, icon-512.png, icon-maskable-192.png, icon-maskable-512.png
manifest.webmanifest
sw.js                   Offline cache
```
(Other layouts: MSE keeps icons at the repo root + `favicon.ico`; Shea is flat `app.js`, `styles.css`, `content/`, `icons/`, no sw.js.)

## 2. manifest.webmanifest: exact structure
Companion (DSMVapp, verbatim):
```json
{
  "name": "DSM-5-TR Study Companion",
  "short_name": "DSM-5-TR",
  "description": "Chapter-by-chapter study guides, high-yield summaries, criteria flashcards, board-style vignettes, diagnostic helpers and a disorder library built from the DSM-5-TR.",
  "start_url": "./",
  "scope": "./",
  "display": "standalone",
  "background_color": "#160B0D",
  "theme_color": "#1E0D10",
  "icons": [
    { "src": "icons/icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any" },
    { "src": "icons/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any" },
    { "src": "icons/icon-maskable-192.png", "sizes": "192x192", "type": "image/png", "purpose": "maskable" },
    { "src": "icons/icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable" }
  ]
}
```
Colors: `theme_color` = the dark `--night` value (`#1E0D10` DSM, `#0B1A13` Stahl, `#1E2463` Kaplan); `background_color` = the dark `--paper` value (`#160B0D`, Stahl `#0F1813`, Kaplan `#141842`). Shea differs: `"background_color": "#F2F5EE"` (light paper), `"theme_color": "#1C3126"`, icons without `purpose` on the any-icons and `?v=2` query strings (`"src": "icons/icon-192.png?v=2"`), only 192, 512, maskable-512. MSE adds `"id": "./"`, `"start_url": "./#/home"`, `"orientation": "any"`, background and theme both `#1A1220`, icons at root (`icon-192.png`, `icon-512.png`, `icon-maskable-512.png`). Usap Tayo: `"name": "Usap Tayo: Tagalog for Clinicians"`, `"short_name": "Usap Tayo"`, `"start_url": "./#/"`, bg+theme `#1e3265`, icons `icons/icon-192.png`, `icons/icon-512.png`, `icons/maskable-192.png`, `icons/maskable-512.png`.
Rules: `start_url` and `scope` are `./` (relative, so they work under the repo sub-path); `display: "standalone"`; `short_name` is short enough for a home-screen label.

## 3. Icon files (sizes verified with `file`)
| File | Size | Notes |
|---|---|---|
| `icons/icon-192.png` | 192x192 RGBA | manifest `any`; also used as header brand `<img width="34" height="34">` (Stahl/DSM) |
| `icons/icon-512.png` | 512x512 RGBA | manifest `any` |
| `icons/icon-maskable-192.png` | 192x192 RGB (opaque, padded safe zone) | manifest `maskable` |
| `icons/icon-maskable-512.png` | 512x512 RGB | manifest `maskable` |
| `icons/apple-touch-icon.png` | 180x180 RGB | iOS home screen |
| `icons/favicon-32.png` | 32x32 RGBA | |
| `icons/favicon-64.png` | 64x64 RGBA | used as brand image in Kaplan |
| `icons/favicon.ico` | 16/32/48 | Kaplan and MSE (MSE at root `favicon.ico`) |
| `icons/home-icon.png` / `home-brain.png` | 360x360 | decorative hero art (DSM/Stahl/Kaplan home) |
| Usap Tayo `logo-96.png` | 96x96 | header brand |
Usap Tayo names maskable icons `maskable-192.png` / `maskable-512.png` (no `icon-` prefix); MSE has no `icons/` folder.

## 4. `<head>` tags (Companion template, DSMVapp/Stahl; copy this order)
```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>DSM-5-TR Study Companion</title>
  <meta name="description" content="Chapter-by-chapter study guides, … for psychiatry residents, built from the DSM-5-TR.">
  <meta name="theme-color" content="#1E0D10">
  <link rel="manifest" href="manifest.webmanifest">
  <link rel="icon" href="icons/favicon-64.png" sizes="64x64" type="image/png">
  <link rel="icon" href="icons/favicon-32.png" sizes="32x32" type="image/png">
  <link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600;9..144,700;9..144,800&family=Figtree:wght@400;500;600;700;800&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;0,8..60,600;1,8..60,400&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="css/app.css">
  <script>
    document.documentElement.setAttribute('data-theme', 'dark');
    try {
      var t = localStorage.getItem('dsm:v1:theme');
      document.documentElement.setAttribute('data-theme', t ? JSON.parse(t) : 'dark');
      if (JSON.parse(localStorage.getItem('dsm:v1:navCollapsed') || 'false')) document.documentElement.classList.add('nav-collapsed');
    } catch (e) {}
    try { var z = JSON.parse(localStorage.getItem('dsm:v1:textSize') || 'null'); if (z === '90' || z === '112.5' || z === '125') document.documentElement.style.fontSize = z + '%'; } catch (e) {}
  </script>
</head>
```
(For a new app swap the first script for the 3-state version in js-patterns.md section 2: only set `data-theme` when a saved value is `light` or `dark`.)
Body ends with: `<script src="data/chapters.js"></script>` then `<script src="js/app.js"></script>` (no `defer`/`type=module`). Body starts with skip link, then `<header class="topbar">`, then `<div class="shell">`, then `<nav class="tabbar">`.
Optional iOS tags (present only in MSE and Usap Tayo; recommended for installable apps):
```html
<meta name="author" content="Isabella Navarro, MD">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="MSE Trainer">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="theme-color" content="#FBF6F8" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#1A1220" media="(prefers-color-scheme: dark)">
```
Titles: `<title>` is the full app name ("Stahl Study Companion", "Kaplan &amp; Sadock Study Companion", "Psychiatric Interviewing Trainer", "MSE Trainer", "Usap Tayo"). Meta description = one sentence of what the app contains, "for psychiatry residents".

## 5. README.md structure
Companion template (Stahl/DSM; Kaplan the same plus a long chapter table):
```
# <App name>
<one paragraph: what it is, built from <book>, "It runs entirely in the browser, works offline after the first visit, and can be installed on phones and desktops.">
**Live site:** https://isaymotion.github.io/<Repo>/ (after GitHub Pages is switched on; see below)
## What's in each chapter        (DSM also: ## Chapters with status table, ## Case tools)
## Across the app                (feature bullets; "Progress (…) is saved in the browser on each device.")
## Publish on GitHub Pages
## Folder structure              (code block, one line per file)
## Adding a chapter              (numbered steps; ends with: "Add an entry to the top of data/changelog.js, and change VERSION in sw.js so returning users get the new content.")
### Content conventions
## Attribution
```
"Publish on GitHub Pages" section, AS WRITTEN (Stahl/DSM):
```
## Publish on GitHub Pages

1. In the repository, open **Settings → Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**, select `main` and `/ (root)`, and save.
3. After a minute the site is live at `https://isaymotion.github.io/Stahl/`.

There is no build step and no dependencies. To preview locally, run `python3 -m http.server` in this folder and visit `http://localhost:8000`.
```
Upload-flavored wording (MSE / Shea, for a brand-new repo):
```
1. Create a new repository on GitHub and upload all files in this folder, keeping the folder structure.
2. In the repository, go to **Settings > Pages**.
3. Under **Build and deployment**, set the source to **Deploy from a branch**, choose `main` and `/ (root)`, and save.
4. After a minute or two, the app will be live at `https://<your-username>.github.io/<repository-name>/`.
```
Shea: "2. Upload everything in this folder to the root of the repository, keeping the folder structure (`index.html`, `app.js`, `styles.css`, `manifest.webmanifest`, `.nojekyll`, `content/`, `icons/`)." and "No build step is needed. To test locally, open `index.html` in a browser." Usap Tayo adds: "4. On a phone, open that link, then use **Add to Home Screen** (iPhone Safari) or **Install app** (Android Chrome)." and "(Opening `index.html` directly also works, but offline mode needs a web server.)"
Attribution section, AS WRITTEN (Stahl):
```
## Attribution

App created by Isabella Navarro, MD. Latest version October 2026. isaymotion@gmail.com

An independent study aid built from *Stahl's Essential Psychopharmacology*, 5th edition. Not affiliated with or endorsed by the author or publisher. Study content is written in the app's own words with page references; no figures or passages from the book are reproduced. Always confirm doses and prescribing details against current product labeling.
```
MSE ends with `## Disclaimer` ("For education only. All cases are fictional and do not describe real patients. This app is not a clinical decision tool. …") and `## Author` ("Made by Isabella Navarro, MD. Latest version November 2026 (v5). isaymotion@gmail.com"). Usap Tayo opens with a bold attribution line right under the title: `**App created by Isabella Navarro, MD. Latest version November 2026. isaymotion@gmail.com**`, uses `<img src="icons/icon-192.png" alt="Usap Tayo icon" width="96" align="right">`, and has `## Important note on clinical content`.
Title line formats: `# Stahl Study Companion`, `# MSE Trainer`, `# Usap Tayo: Tagalog for Clinicians`.

## 6. Version and What's New conventions
- **No semantic version in the Companion apps and MSE/Shea.** Release identity = (a) a monotonically increasing integer `id` per What's-new entry (Stahl up to 21, DSM 54, Kaplan 59), (b) ISO date `YYYY-MM-DD` on each entry, (c) the footer string `Latest version <Month YYYY>` (full month name, 4-digit year, e.g. `October 2026`, `November 2026`), (d) the service-worker cache `VERSION` string (Stahl: `'stahl-companion-2026-11-02-textsize'` = prefix + ISO date + feature slug), bumped on every publish.
- **Usap Tayo only** uses semver in `js/data/meta.js`: `version: '2.9.1'`, `updated: 'November 2026'`, plus `WHATS_NEW` entries `{version:'2.9.1', date:'November 2026', title:'Cleaner verb tables', items:[['fixed','…']]}` (item tags `new | improved | fixed | content`), and `sw.js` `const VERSION = 'usaptayo-2.9.1'`. MSE README mentions `(v5)`; its `sw.js` cache is `'mse-trainer-v5'`; entries are `{v:'<title>', date:'November 2026', items:[…]}` (the `v` field holds a TITLE, not a number). Shea entries `{ date: "2026-11-02", title: "Text size", teaser?, items:[…] }`.
- **Date formats:** machine = `YYYY-MM-DD` (Companion changelog, Shea); human = `Month YYYY` (footers, README, Usap Tayo/MSE entries); displayed What's-new dates are rendered long (`November 2, 2026`) from the ISO string.
- **Wording style of entries:** plain sentences, sentence case titles, no emoji, items start with the feature name then colon ("Text size: tap Aa in the top bar to make text smaller or larger. Your choice is saved on this device."). Newest first. The entry is added at the top "for every release". Footer "Latest version" and README attribution month are updated when releasing (they drift: DSM footer still says October 2026 while its README says November 2026).
- Cache-busting: Shea appends `?v=N` to css/manifest/icons (`styles.css?v=10`, `manifest.webmanifest?v=2`); others rely on the network-first service worker.
- Data/content `id`s that key saved progress must stay stable across releases (README rule).

## 7. Other repo files
- `.nojekyll` (empty) in every repo. Usap Tayo also has `.gitignore` (`__pycache__/`, `*.pyc`) and `.github/workflows/audio-pack.yml` (generates the audio pack). Kaplan has `tools/`. Apps cross-link: MSE menu links `https://isaymotion.github.io/Tagalog/` (`target="_blank" rel="noopener"`); DSM links to Stahl via `[[stahl:drugs/fluoxetine|fluoxetine]]`.
- No package.json, no bundler, no npm. Preview locally with `python3 -m http.server` (port 8000).
