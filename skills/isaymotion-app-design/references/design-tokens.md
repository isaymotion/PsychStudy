# Design tokens: isaymotion study apps

Source repos (cloned 2026-11-05, all pushed 2026-10-28 to 2026-11-02): DSMVapp, Stahl, KaplanStudy ("Companion" family, same template), MSEtrainer, Tagalog (Usap Tayo), sheatrainer. NOTE: they are NOT single-file; each is index.html + css + js (+ data/). Plain HTML/CSS/JS, no build step, no framework, hosted on GitHub Pages.

Recommended reference for a new app: the **Companion family** (DSMVapp is newest/richest: it has `--accent`/`--accent-ink`, `--hero-*`). Take the 3-state theme toggle from MSEtrainer/sheatrainer (see js-patterns.md).

## 1. Theme mechanism (identical in all six)
- CSS: light tokens in `:root`; dark tokens in **both** `:root[data-theme="dark"]{...}` and `@media (prefers-color-scheme: dark){ :root:not([data-theme="light"]){...} }` (the two blocks hold identical values; sheatrainer comments "Keep the two blocks below identical").
- `color-scheme: light;` in `:root`, `color-scheme: dark;` inside both dark blocks.
- User choice stored per device in localStorage; `data-theme="light"|"dark"` set on `<html>`; **no attribute = match device**.
- A tiny inline `<script>` in `<head>` (after the stylesheet link) applies the saved theme and text size before first paint. Examples in files-and-manifest.md.
- Mode of the toggle differs: MSE/Shea/Usap Tayo settings = 3 states (match device / light / dark). Stahl/DSM/Kaplan = 2-state flip button only (and Stahl/DSM default to dark when nothing saved: `setAttribute('data-theme','dark')` first in head script).
- Text size: root `font-size` set to `90% | 112.5% | 125%` (100% = no inline style). Everything is in rem so it scales. Same in all six, storage key differs per app.

## 2. Companion family tokens (Stahl, DSM, Kaplan): variable NAMES are shared

Shared names: `--night --night-deep --night-ink --night-ink-2 --paper --surface --tint --side --ink --ink-2 --ink-3 --rule --m-guide --m-hy --m-mech --m-drug --m-clin --m-case --m-gloss --m-upd --good --bad --focus --mark --upd-bg --hero-a --hero-b --hero-c --petal-a --petal-b --serif --sans --display --wrap --measure --r-sm --r-md --r-lg --top --side-w`. DSM adds `--accent --accent-ink`. Kaplan has a slimmer set (no `--side`, `--m-mech/drug/clin`, uses `--m-dx --m-pharm --m-found`, no `--display`).
Semantic idea: `--night*` = dark chrome (topbar, footer, hero) in BOTH themes; `--paper` page bg; `--surface` cards; `--tint` subtle fills; `--rule` borders; `--ink/-2/-3` text strong/medium/muted; `--m-*` = "mode colors" (each color always means the same study mode).

### DSMVapp (maroon + orange) — newest in family, use as template
```css
:root {
  --night: #6E1A27; --night-deep: #4A0F19; --night-ink: #FBEDE8; --night-ink-2: #F0C9C2; --leaf-ink: #A4472F;
  --paper: #FBF6F2; --surface: #FFFFFF; --tint: #F7EAE4; --side: #F7EEE9;
  --ink: #2A1416; --ink-2: #5A3C3E; --ink-3: #75585A; --rule: #EAD9D2;
  --accent: #B04A14; --accent-ink: #FFFFFF;
  --m-guide: #B03A5B; --m-hy: #956000; --m-mech: #B04A14; --m-drug: #6E46AE; --m-clin: #2C766A; --m-case: #BF3A2B; --m-gloss: #8A5A3C; --m-upd: #956000;
  --m-dx: var(--m-hy); --m-pharm: var(--m-drug); --m-found: var(--m-mech);
  --good: #2E7D4F; --bad: #C8364B; --focus: #2B6CB0; --mark: #FFE3B8; --upd-bg: #FFF3DE;
  --hero-a: #F8E1DA; --hero-b: #FBE8D6; --hero-c: #FFF4E4; --petal-a: #FFF4EC; --petal-b: #F2C6BC;
  --serif: 'Source Serif 4', Georgia, 'Times New Roman', serif;
  --sans: 'Figtree', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
  --display: 'Fraunces', Georgia, serif;
  --wrap: 1180px; --measure: 70ch;
  --r-sm: 6px; --r-md: 12px; --r-lg: 18px;
  --top: 64px; --side-w: 276px;
  color-scheme: light;
}
:root[data-theme="dark"] {   /* repeat identically inside @media (prefers-color-scheme: dark){ :root:not([data-theme="light"]){...} } */
  --night: #1E0D10; --night-deep: #140709; --night-ink: #F7ECE8; --night-ink-2: #D9C2BC; --leaf-ink: #C0603A;
  --paper: #160B0D; --surface: #221214; --tint: #2D171A; --side: #1A0C0F;
  --ink: #F5EAE6; --ink-2: #D6BFB9; --ink-3: #AE918B; --rule: #3D2226;
  --accent: #EE8A3C; --accent-ink: #2A1406;
  --m-guide: #E88A9E; --m-hy: #E8B65A; --m-mech: #F08F4E; --m-drug: #B8A1E3; --m-clin: #7CC3B6; --m-case: #F27C6C; --m-gloss: #D9A88A; --m-upd: #F2C14E;
  --good: #6FD39A; --bad: #FF7F8E; --focus: #8EC2FF; --mark: #5A3A14; --upd-bg: #2A1E10;
  --hero-a: #2E1216; --hero-b: #2A160E; --hero-c: #1F1210; --petal-a: #D9C7C0; --petal-b: #B98790;
  color-scheme: dark;
}
```
### Stahl (green "spring"): same names, different values
Light: `--night:#1F5A44; --night-deep:#163F31; --night-ink:#F2FAF3; --night-ink-2:#B9D9C6; --leaf-ink:#2C6B50; --paper:#FBFAF3; --surface:#FFFFFF; --tint:#EFF5E9; --side:#F3F7EC; --ink:#1E2A24; --ink-2:#48574F; --ink-3:#66766C; --rule:#DCE5D5; --m-guide:#C93C6E; --m-hy:#A86F00; --m-mech:#7A52C4; --m-drug:#2B74B3; --m-clin:#2E8653; --m-case:#D2522A; --m-gloss:#4F7D5C; --m-upd:#B7791F; --good:#2E8653; --bad:#C8364B; --focus:#2B74B3; --mark:#FFE7A3; --upd-bg:#FFF6DC; --hero-a:#E6F4DF; --hero-b:#FCEFF3; --hero-c:#FFF8E3; --petal-a:#FFF7E6; --petal-b:#F6C7D6;` (no `--accent`; the active color is `--m-clin`)
Dark: `--night:#12281E; --night-deep:#0B1A13; --night-ink:#E6F2E9; --night-ink-2:#9FBFAC; --leaf-ink:#7FC79B; --paper:#0F1813; --surface:#16231C; --tint:#1D2E25; --side:#121E18; --ink:#E6F0E8; --ink-2:#B5C7BB; --ink-3:#8A9C90; --rule:#2A3D32; --m-guide:#E98AAB; --m-hy:#E3B95A; --m-mech:#AC97E8; --m-drug:#7FB1DE; --m-clin:#72C496; --m-case:#EB9672; --m-gloss:#95C9A3; --m-upd:#F2C14E; --good:#6FD39A; --bad:#FF7F8E; --focus:#8EC2FF; --mark:#5A4A14; --upd-bg:#2A2512; --hero-a:#11251B; --hero-b:#22141B; --hero-c:#1D1B10; --petal-a:#D9CFC2; --petal-b:#B9879A;`
### KaplanStudy (indigo): older/slimmer set
Light: `--night:#1E2463; --night-deep:#141842; --night-ink:#E9EBFF; --night-ink-2:#AEB4E8; --paper:#F4F5FA; --surface:#FFFFFF; --tint:#ECEEF8; --ink:#1A1C33; --ink-2:#474B6A; --ink-3:#6A6F90; --rule:#D9DCEA; --m-guide:#D33840; --m-hy:#DF6418; --m-dx:#B98000; --m-case:#1F8B54; --m-pharm:#2867CC; --m-found:#6A4BE8; --m-gloss:#3B4199; --good:#1F8B54; --bad:#C2333B; --focus:#2867CC; --mark:#FFE59A; --serif:'Literata',Georgia,'Times New Roman',serif; --sans:'Schibsted Grotesk',system-ui,-apple-system,'Segoe UI',Roboto,sans-serif; --wrap:1180px; --measure:68ch; --r-sm:6px; --r-md:10px; --r-lg:18px; --top:64px;`
Dark: `--paper:#10132E; --surface:#181C42; --tint:#1F2450; --ink:#E7E9F8; --ink-2:#B9BDDA; --ink-3:#8C91B6; --rule:#2D3264; --m-guide:#FF6B72; --m-hy:#FF9550; --m-dx:#F2C14E; --m-case:#4CCB8A; --m-pharm:#6EA8FF; --m-found:#A68BFF; --m-gloss:#A9AEFF; --good:#4CCB8A; --bad:#FF6B72; --focus:#8DB8FF; --mark:#5B4A12;` (`--night*` not overridden in dark: stays indigo)

## 3. Other families (different variable NAMES; do not mix)

### MSEtrainer (plum + rose) — short names, one-line style, most recently pushed (2026-11-02 23:07)
Light: `--bg:#FBF6F8; --side:#F5ECF1; --card:#FFFFFF; --tint:#F4E9EF; --tint-2:#EADBE4; --ink:#2A1730; --muted:#6E5872; --rule:#E7D8E1; --accent:#A8406A; --accent-fill:#B84A75; --accent-ink:#FFFFFF; --accent-soft:#F8E3EC; --lilac:#6B4FC8; --lilac-soft:#ECE6FB; --ok:#11795A; --ok-soft:#DDF2EA; --no:#C0324F; --no-soft:#FBE3E8; --marker:rgba(183,156,255,.32); --lines:rgba(168,64,106,.10); --margin:rgba(168,64,106,.45); --glow:rgba(217,139,166,.18); --shadow:0 1px 0 var(--rule),0 14px 34px -22px rgba(90,30,70,.35); --serif:"Newsreader",Georgia,"Times New Roman",serif; --sans:"Public Sans",system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif; --top:68px; --sidew:288px;`
Dark: `--bg:#1A1220; --side:#160F1B; --card:#241A2C; --tint:#2C2036; --tint-2:#382943; --ink:#F2E8F0; --muted:#B7A6BA; --rule:#34273D; --accent:#E9A3BC; --accent-fill:#D98BA6; --accent-ink:#3A0F20; --accent-soft:#3A2236; --lilac:#B79CFF; --lilac-soft:#2E2545; --ok:#5FD3A6; --ok-soft:#173A30; --no:#FF8E9E; --no-soft:#43202C; --marker:rgba(183,156,255,.24); --lines:rgba(233,163,188,.10); --margin:rgba(233,163,188,.45); --glow:rgba(217,139,166,.14); --shadow:0 1px 0 var(--rule),0 18px 40px -24px rgba(0,0,0,.6);`
Topbar is translucent `--bg` (not colored chrome). Breakpoints 1100/960/760/560/420.

### sheatrainer (forest green + sun yellow)
Light: `--paper:#F2F5EE; --surface:#FFFFFF; --sunk:#E7ECE3; --ink:#1C3126; --muted:#55675B; --line:#D3DCD0; --sun:#EFAE1A; --sun-soft:#FCEFC7; --sun-text:#7A5000; --seed:#4B2E17; --stem:#2F6B45; --best:#2C6B43; --best-soft:#E2F0E6; --ok:#7A5000; --ok-soft:#FBF0D2; --poor:#9E3530; --poor-soft:#F8E3E1; --focus:#C98A00; --radius-s:6px; --radius-m:12px; --shadow:0 1px 2px rgba(28,49,38,.06),0 6px 20px rgba(28,49,38,.06); --serif:"Newsreader","Iowan Old Style","Palatino Linotype",Palatino,Georgia,serif; --sans:"Atkinson Hyperlegible","Segoe UI",system-ui,-apple-system,Roboto,Arial,sans-serif;`
Dark: `--paper:#111B15; --surface:#18251D; --sunk:#213027; --ink:#E5EDE6; --muted:#A7B6AB; --line:#2D3D33; --sun:#F2B92E; --sun-soft:#3A3115; --sun-text:#F4C860; --seed:#C49A6C; --stem:#7CC596; --best:#84CC9C; --best-soft:#1E3426; --ok:#EDC060; --ok-soft:#352C14; --poor:#EE8C82; --poor-soft:#3A1F1D; --focus:#F2B92E; --shadow:0 1px 2px rgba(0,0,0,.3),0 6px 20px rgba(0,0,0,.25);`
Body `font-size:1.0625rem` (17px) line-height 1.55; max width 1120px.

### Tagalog / Usap Tayo (navy + gold)
Light: `--navy:#1e3265; --navy-2:#2a4380; --gold:#e3b53f; --gold-ink:#8a6410; --sky:#5a8fc4; --bg:#f6f7fb; --surface:#ffffff; --surface-2:#eef1f8; --line:#d9deea; --fg:#161d33; --muted:#5b6480; --accent:var(--navy); --accent-fg:#ffffff; --link:#24479a; --good:#1f7a4d; --good-bg:#e3f4ea; --warn:#9a5b00; --warn-bg:#fdf1dc; --bad:#b3261e; --bad-bg:#fbe7e5; --chip:#e8ecf6; --shadow:0 1px 2px rgba(22,29,51,.06),0 4px 16px rgba(22,29,51,.06); --font-ui:"Figtree",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif; --font-tl:"Literata",Georgia,"Times New Roman",serif; --radius:12px; --top:60px;`
Dark: `--bg:#0e1424; --surface:#161e33; --surface-2:#1d2742; --line:#2b3656; --fg:#e8ecf6; --muted:#9aa5c4; --accent:#e3b53f; --accent-fg:#14182a; --link:#9cc0ff; --gold-ink:#f0c95e; --good:#6fd39e; --good-bg:#13301f; --warn:#f2b55a; --warn-bg:#33270f; --bad:#ff8f86; --bad-bg:#3a1a18; --chip:#233054; --shadow:0 1px 2px rgba(0,0,0,.4);`
Body: `font:16px/1.55 var(--font-ui)`; page max-width 880px; topbar is `--navy` in both themes; `body::before` paints the safe-area strip navy.

## 4. Fonts (Google Fonts via `<link>`; preconnect first)
| App | Display/heading | Body/UI | Reading serif |
|---|---|---|---|
| Stahl, DSM | Fraunces 600/700/800 (`--display`, brand + nav numerals) | Figtree 400-800 (`--sans`) | Source Serif 4 (`--serif`, long text) |
| Kaplan | (none) | Schibsted Grotesk 400-800 | Literata |
| MSE | Newsreader (serif for headings) | Public Sans | Newsreader |
| Shea | Newsreader (headings) | Atkinson Hyperlegible 400/700 | – |
| Usap Tayo | Figtree | Figtree 400-700 | Literata (Tagalog text, `--font-tl`) |
Stahl/DSM font link: `https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600;9..144,700;9..144,800&family=Figtree:wght@400;500;600;700;800&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;0,8..60,600;1,8..60,400&display=swap`
Companion base: `body{font:400 1rem/1.55 var(--sans)}`; reading text `font:400 1.06rem/1.7 var(--serif)`; h1/h2 use `var(--sans)` weight 700-800 with negative letter-spacing (-.02em to -.03em), not the serif.

## 5. Radii, shadows, spacing, widths (Companion family)
- Radii: `--r-sm:6px; --r-md:12px (Kaplan 10px); --r-lg:18px`; pills/buttons/search `border-radius:22px / 999px`; round icon buttons `50%`; brand icon `9px`.
- Shadows are rare, borders do the work: cards = `1px solid var(--rule)`. Flashcard face: `0 1px 0 var(--rule), 0 14px 36px -18px rgba(20,24,66,.35)`. Popups: `0 18px 48px rgba(10,12,40,.28)`; text-size panel `0 14px 40px rgba(0,0,0,.25)`.
- Spacing: gaps 8/10/12/14/18/24; page padding `clamp(16px,4vw,32px)` via `.wrap{width:100%;max-width:var(--wrap);margin:0 auto;padding:0 clamp(16px,4vw,32px)}`; reading width `--measure:70ch`.
- Max content width: `--wrap:1180px` (Companion); Shea 1120px; MSE `.pagepad{max-width:1080px}` (practice 980px); Usap Tayo `.page{max-width:880px}`.
- Topbar: height var `--top:64px` (Companion; JS overwrites it with measured header height: `setTopVar()`), `min-height:64px; padding:11px clamp(12px,3vw,32px)`; sidebar `--side-w:276px`.
- Breakpoints (Companion): 1099px (sidebar becomes drawer + bottom tabbar appears), 980, 720, 640, 560, 480. Sidebar desktop >=1100px.
- Safe area: `padding-top: env(safe-area-inset-top,0px)` on `.topbar`; `padding-bottom: env(safe-area-inset-bottom,0px)` on footer/tabbar; MSE/Usap Tayo also `max(16px, env(safe-area-inset-left/right))` side padding.
- Focus: `:focus-visible{outline:3px solid var(--focus);outline-offset:2px;border-radius:4px}` (MSE/Usap Tayo use accent/gold).
- Motion: `@media (prefers-reduced-motion: reduce)` disables transitions. Flip card `.5s cubic-bezier(.2,.7,.2,1)`; drawer `.25s cubic-bezier(.2,.7,.2,1)`.
- `scroll-padding-top: calc(var(--top) + 16px)` on html.

## 6. Viewport / head meta (all six)
`<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">` (always with `viewport-fit=cover`); `<meta name="theme-color" content="#...">` = the dark chrome color (`--night` dark value: Stahl #0B1A13, DSM #1E0D10, Kaplan #1E2463, Shea #1C3126, Usap Tayo #1e3265). MSE uses two with `media="(prefers-color-scheme: light|dark)"` (#FBF6F8 / #1A1220). `<html lang="en">`, `<meta charset="utf-8">`, `<!doctype html>` (MSE uses `<!DOCTYPE html>`).

## 7. Recency / most common pattern
- All six were last pushed 2026-11-02 except Kaplan (2026-10-28). All gained the "Text size" (Aa) feature on 2026-11-02 (Kaplan too, early; see Kaplan head script `ks:v1:textSize`).
- Most common: Companion family tokens (3 of 6), `--paper/--surface/--ink/--rule`, `data-theme` attr + prefers-color-scheme duplicate block, pill buttons, left drawer menu on mobile.
- Differences to resolve: token names (`--paper` vs `--bg` vs `--bg/--card`), border var (`--rule` vs `--line`), muted text (`--ink-3` vs `--muted`), accent (`--accent` only in DSM/MSE/Usap Tayo), radii names (`--r-md` vs `--radius-m` vs `--radius`).
