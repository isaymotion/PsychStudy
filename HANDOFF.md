# PsychStudy handoff (updated 16 Dec 2026, after pass 1)

## 1. Project and audience
- **PsychStudy**: one exam-prep web app (board exam, monthly quiz, Quiz Bee) for psychiatry residents at Mariveles Mental Wellness and General Hospital (MMWGH). Owner: Dr. Isabella (Isay) Navarro.
- It compiles everything except the study guides from her five apps: KaplanStudy, Stahl, DSMVapp, sheatrainer (Shea), motivational (MI). The guides may later go offline; everything else must live here.
- Repo `isaymotion/PsychStudy`, branch `main` (site). Tools and this doc: branch `dev-tools`. Live URL https://isaymotion.github.io/PsychStudy/. **GitHub Pages not yet switched on:** she must do Settings → Pages → main, / (root). Auto mode blocked the API call.

## 2. Fixed rules
- **No study-guide text** in this repo. The `guide.js` files of Kaplan, Stahl and DSM, Shea's `content/guide-chN.js` and MI's `sections` are always left out. Kaplan guides became `selfcheck.js`, which holds only part and section titles, `case` blocks and `update` blocks. Check-yourself questions, chapter cases and visual summaries are kept standalone, and links into guide sections are dropped (she approved this).
- **Book data is copied by script, never retyped.** Study content comes only from the source books. No outside facts.
- **Attribution, exact:** `App created by Isabella Navarro, MD. Latest version December 2026. isaymotion@gmail.com` (only the month changes).
- **Each book section keeps its original storage prefix**, so progress is shared with the original app on the same device. Kaplan `ks:v1:`, Stahl `sp:v1:`; check the DSM, Shea and MI prefixes in their `js/app.js`. The hub uses `p:v1:`.
- **Cache names start with `psychstudy-`.** Never delete another app's caches (all isaymotion apps share one origin).
- **Colour schemes:** Lavender dusk is the default. Lagoon, Sage and clay, and Harbor are also offered in Aa, all light and dark. `js/skins.js` is the shared file and is never edited; `js/ps-schemes.js` wraps it.
- **Her preferences:**
  - Use subagents for simpler mechanical tasks; Claude keeps design, clinical-content decisions and final review.
  - Reminders go by email to isaynavi@gmail.com, as well as in-app.
  - Her hospital says "first years / second years", never "PGY".
- Load the skills `isaymotion-app-design` and `isaymotion-study-app` for any UI work.

## 3. Architecture
```
index.html css/ js/app.js        hub (starter shell): home, #/books (+ offline), what's new, about, search
js/ps-bridge.js                  first <script> in every book page: <script src="../js/ps-bridge.js" data-prefix="ks:v1:" data-book="kaplan">
                                 copies p:v1:theme/textSize -> book keys on load and back on pagehide; adds house button + menu link; records p:v1:lastBook
js/ps-schemes.js                 after js/skins.js on hub AND book pages; stores choice in p:v1:skin
data/books.js                    window.BOOKS [{id, href, status:'ready'|'soon', pass, dot, name, short, source, stat, counts?, tools:[[label, '#/route']]}]
sw.js                            ONE worker for all (book pages register '../sw.js' scope '../'). psychstudy-<ver> = shell;
                                 psychstudy-book-<id> = filled only by "Download for offline"; BOOKS array in sw.js lists folder ids
kaplan/                          full Kaplan app minus guides (own js/app.js, data/chNN/{selfcheck,highyield,cards-*,learning}.js)
<book>/offline-files.json        {book, version(sha1 of files), bytes, files:['./', ..., '../js/ps-bridge.js', ...]}
stahl/data dsm/data shea/content mi/data   copied data only (no index.html yet)
```
Kaplan selfcheck example: `KS.add("ch05","guide",{"parts":[{"title":"…","sections":[{"id":"s5-x","title":"…","blocks":[{"type":"case",…}]}]}]})`. The data key stays `guide`, so the app code keeps working; the mode label is "Self-check" and the route stays `#/c/<ch>/guide`.

## 4. Per-book recipe (as done for Kaplan in `build/build_kaplan.py`)
1. Copy the repo into `PsychStudy/<book>/`, skipping `.git sw.js manifest.webmanifest icons README.md tools .nojekyll`.
2. Remove the guide files. Keep only what features need, as standalone data (Kaplan: case and update blocks plus section titles).
3. Update the chapter registry file lists, then patch `js/app.js` with exact-match replacements that assert their counts:
   - move the guide mode after high yield (or drop it) and make high yield the default mode;
   - send `/guide` links to `/high-yield` or remove them;
   - rewrite "study guide" wording;
   - change the service worker registration to `register('../sw.js', { scope: '../' })`.
   - Grep afterwards: `grep -n -o ".\{60\}[Ss]tudy[- ]guide.\{40\}"` must show only dead code.
4. In `index.html`: add the ps-bridge line first in `<head>` (with that book's prefix and id); point the manifest and icons to `../`; add `../js/ps-schemes.js` after `js/skins.js`; brand reads "<Book> <span class=brand__sub>PsychStudy</span>"; title "<Book> · PsychStudy".
5. In `data/app-meta.js`: name "PsychStudy <Book>", repo 'PsychStudy', version = the original's next major. Write a fresh `data/changelog.js` with one entry; the old history mentions guides.
6. Hub: in `data/books.js` set status 'ready' and add counts and tools; update `PREP` tiles and NAV in `js/app.js` if needed; bump `sw.js` VERSION, `data/app-meta.js` version and `data/changelog.js`.
7. Run `python3 build/offline_lists.py <book>`.
8. Run QA (section 5), then a leak check: sample guide sentences from the original and search the copy. Overlaps found only in highyield, cards or learning are fine.

## 5. Commands
```
cd /home/claude
git clone --depth 1 https://github.com/isaymotion/PsychStudy PsychStudy            # after add_repo(isaymotion, PsychStudy, push)
git -C PsychStudy fetch --depth 1 origin dev-tools && git -C PsychStudy worktree add ../devtools origin/dev-tools
cp -r devtools/build . ; cp devtools/icon-black.png .
mkdir -p src && cd src && for r in KaplanStudy Stahl DSMVapp sheatrainer motivational; do git clone -q --depth 1 https://github.com/isaymotion/$r.git; done; cd ..
(python3 -m http.server 8765 --bind 127.0.0.1 &)        # serves /home/claude, so the app is at /PsychStudy/
python3 build/qa1.py     # screenshots in qa/, prints "errors 0"
python3 build/qa2.py     # skin/theme sync + offline download; expects "cached 631" and offline pages load
python3 <skill>/scripts/check_design.py PsychStudy ; python3 <skill>/scripts/check_sw.py PsychStudy   # both PASS
```
- Playwright: use `executable_path='/usr/bin/google-chrome'` (`playwright install` is blocked).
- Rebuilding Kaplan from source: `python3 build/build_kaplan.py && python3 build/offline_lists.py kaplan`. The output is identical to what is committed.
- `build/hub_views.js` is reference only; it is already merged into `js/app.js`.
- Push: `git -c push.negotiate=true push`.

## 6. Status
| Part | State |
|---|---|
| Hub, icon (her pixel-art reader on black), 4 schemes, Books page, offline per book, one SW | Done, v1.0.0 |
| Kaplan section (84 sections; 10,983 HY points, 9,098 cards, 4,014 cases, 3,220 checks, 277 chapter cases, 465 updates) | Done, v91.0.0, tested phone/desktop, light/dark, offline |
| Stahl, DSM, Shea, MI data copied without guides | Done (stahl 2.1 MB, dsm 7.1 MB, shea 0.5 MB, mi 0.3 MB) |
| Pass 2: Stahl section + merged Drugs tab | **Next** |
| Pass 3: DSM-5-TR section | To do |
| Pass 4: Shea + MI sections | To do |
| Pass 5: cross-book Daily review, Board exam, Mistakes, Weak topics; Monthly quiz builder (Kaplan+Stahl+DSM, share via QR/link, reuse Kaplan bee.js/qr.js); Topic mode; Board countdown + plan (Philippine boards, Kaplan-focused, Stahl as a toggle until she confirms) | To do |
| Later: "where the books differ" flags; "On our formulary" tag (needs MMWGH list; reminder emails 25 Jan 2027) | Waiting |

## 7. Next step: pass 2
- **Stahl section.** Source is `src/Stahl`, prefix `sp:v1:`, version 34.5.0 (so this becomes 35.0.0), `js/app.js` has 65 "guide" references, data global `SP`. Index loads `data/chapters.js`, `js/reason.js`, `js/diagrams.js`, `js/skins.js` and `js/app.js`. The SW prefix `stahl-companion-` goes away, because the book uses `../sw.js`. Follow section 4.
  - Decide what the Stahl guide feeds: search for check-yourself, update and case blocks, the "cheat" sheets, print-all and teach. Keep the non-guide features: Drugs, Targets, Neurotransmitters, Circuits, Diagrams, Monitoring, Mechanism grid, Reasoning, Warm-up, Cheat sheets, Topics, Teach, Exam, Glossary, high yield, five decks.
- **Merged Drugs tab** at hub level (`#/drugs`), approved items 1 to 7:
  1. One page per drug, merging Kaplan (`KS.drugClasses`, `KS.drugs` ×196 from `kaplan/data/drugs/*.js`: dose, forms, half, pk, effects, monitoring, interactions, pearls, profile N/L/M/H, drill, clues, updates) with Stahl (`SP.drugs` ×183 from `stahl/data/db/drugs.js`: mechanism, targets[{t, action, s 1–4}], sideEffects[{e, via}], facts, pearls). 120 ids match; about 260 in the union. Write an alias map for the rest by hand. Every field carries a source tag.
  2. Effect and its reason: Kaplan profile level beside Stahl's sideEffects.via. Show "Kaplan only" or "Stahl only" when unmatched; never infer a mechanism.
  3. Mechanism-to-effect drills generated from those pairs.
  4. Compare 2 to 4 drugs.
  5. Class pages: Stahl `db/families.js` plus Kaplan classes.
  6. Combined drug deck (Kaplan drill/clues plus Stahl `cards-drugs`), SM-2, under the hub prefix.
  7. Printable monitoring sheet: Kaplan monitoring plus Stahl `db/monitoring.js`.
  - Load the data lazily in the hub (inject the scripts only when `#/drugs` opens). Add `drugs` files to the offline story: either the hub shell cache or a `drugs` pseudo-book.
- Then bump the hub to 1.1.0 (sw VERSION `psychstudy-1.1.0`) and add a changelog entry.

## 8. Pitfalls
- In `node -e` scripts, `process.argv[1]` is the first user argument; in `node file.js`, it is `argv[2]`. Getting this wrong caused infinite recursion of eval.
- Kaplan's chapter `files:` lists were formatted two ways, so use a regex.
- Replacements must assert match counts (the patch helper in build_kaplan.py).
- `rsync` isn't installed; use `cp -a`.
- GitHub Pages enable via `gh api` is blocked by auto mode; ask her to do it.
- Scheduled-task prompts made in another chat can't be edited from here; create a separate one instead.
- Phone top bar on book pages: brand image and subtitle are hidden by ps-bridge so the house button fits.

## 9. Files to re-attach
None. All sources are her GitHub repos. Her icon master is `icon-black.png` on dev-tools.
