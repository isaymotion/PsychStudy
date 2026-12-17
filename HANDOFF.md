# PsychStudy handoff (updated 17 Dec 2026, after pass 7a = hub 1.9.0)

The live copy of this doc is the project doc `claude/handoff.md` in the "Exam Prep Central App" project; this file mirrors it.

## 1. Project and audience
- **PsychStudy**: one exam-prep web app (board exam, monthly quiz, Quiz Bee) for psychiatry residents at Mariveles Mental Wellness and General Hospital (MMWGH). Owner: Dr. Isabella (Isay) Navarro.
- It compiles everything except the study guides from her five apps: KaplanStudy, Stahl, DSMVapp, sheatrainer (Shea), motivational (MI). The guides may later go offline; everything else must live here.
- Repo `isaymotion/PsychStudy`, branch `main` (site). Tools and this doc: branch `dev-tools`. Live URL https://isaymotion.github.io/PsychStudy/ (GitHub Pages switched on 16 Dec 2026). The workspace cannot reach github.io; check the live site in the built-in browser (needs her computer online with the desktop app open). If it is offline, WebFetch of `.../PsychStudy/data/app-meta.js` and `data/books.js` confirms version and book status.

## 2. Fixed rules
- **No study-guide text** in this repo. The `guide.js` files of Kaplan, Stahl and DSM, Shea's `content/guide-chN.js` and MI's `sections` are always left out (Shea and MI: see 7d for the small parts kept). Kaplan guides became `selfcheck.js`, which holds only part and section titles, `case` blocks and `update` blocks. Check-yourself questions, chapter cases and visual summaries are kept standalone, and links into guide sections are dropped (she approved this). Stahl guides became `selfcheck.js` too (titles + book pages, `case`, `update` and `diagram` blocks), shown as the **Cases & updates** page; Stahl has no check-yourself questions. DSM likewise (`case` and `update` blocks only; the guide's criteria paraphrases, tables etc. are left out).
- **Book data is copied by script, never retyped.** Study content comes only from the source books. No outside facts.
- **Attribution, exact:** `App created by Isabella Navarro, MD. Latest version December 2026. isaymotion@gmail.com` (only the month changes).
- **Each book section keeps its original storage prefix**, so progress is shared with the original app on the same device. Kaplan `ks:v1:`, Stahl `sp:v1:`, DSM `dsm:v1:`, Shea `sheatrainer:v1:` (its progress blob is the unprefixed `pit.progress.v1`), MI `mt:v1:`. The hub uses `p:v1:`.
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
                                 window.EXTRAS [{id:'drugs', base:'drugs/', open:'#/drugs', ...}] = hub sections shown on the Books page with
                                 their own offline download (bookById searches BOOKS+EXTRAS; downloads use b.base || b.href)
data/drugnames.js                [id, name, 'k'|'s'|'ks'] for hub search (generated)
review/index.js view.js review.css  Cross-book Daily review / Board exam / Mistakes / Weak topics (pass 5a). In the SW shell (CORE).
                                 Lazy: hub VIEWS review|exam|mistakes|weak call loadX() in js/app.js, then PSX_VIEW.html(key,args) /
                                 PSX_VIEW.after(key,args,rerender). index.js = window.PSX (build/build_xindex.js): per book its
                                 chapters, which file holds each deck, counts, and the answer index of every single-best-answer
                                 question (no study text). view.js fetches the book's OWN data files and evals them with a shim
                                 (new Function('window','KS','SP', text)) into its own registry, so downloaded books work offline.
                                 Routes: #/review, #/exam, #/exam/go, #/exam/r/<id>, #/mistakes, #/mistakes/go/<book|all>, #/weak[/all].
                                 Writes back only in each book's format: <prefix>srs SM-2 (Kaplan adds n), newToday {day,n},
                                 <prefix>mistakes {n,t,src} (MI {n,t}), mt:v1:qstat [right,wrong], Shea pit.progress.v1 cards
                                 {box,due,reps} (rest of the blob kept). Hub keys: xReviewPrefs, xExamPrefs, xExam (in progress),
                                 xExams (last 20), xMistakes (Shea quiz misses; Shea has no mistakes store).
                                 Pass 5b adds the Monthly quiz builder in the same view.js (section "MONTHLY QUIZ BUILDER") and
                                 review/qr.js (a copy of kaplan/js/qr.js made by build_xindex.js, in CORE so QR codes work offline).
                                 Routes: #/quiz, #/quiz/edit, #/quiz/s/<id>, and #/quiz/t|host|print|key/<link payload>. See 7f.
                                 Pass 5c adds TOPIC MODE (#/topic, #/topic/<id>[/cards|/teach], #/topic/due) and BOARD COUNTDOWN AND
                                 PLAN (#/board, #/board/setup) to the same view.js. See 7g.
                                 Pass 6a adds to the Board exam section of view.js: chapter picker per book, "unseen first", and
                                 the SCORE TREND chart (inline SVG drawn in after() at the box's pixel width). See 7h.
                                 Pass 6b adds weak topics BY TAG + "Drill my 3 weakest" (buildFocus) to WEAK TOPICS, and
                                 STREAK AND DAILY GOAL (#/goal). The day counter itself is window.PS_DAILY in js/app.js
                                 (home strip needs no module load); js/ps-bridge.js counts in-book card ratings. See 7i.
                                 Pass 7a adds section "CONFIDENCE, MISTAKE NOTEBOOK, READINESS MAP": routes #/notebook,
                                 #/readiness, #/mistakes/go/lucky. See 7l.
data/topics.js                   window.PS_TOPICS: the topic map (28 topics; per topic the chapter ids of k/s/d/h/m). Loaded by
                                 index.html (home tile, search) and read by view.js. Edit it to change topics; no code changes.
<book>/search-index.js           home search index for each ready book (build/build_search.js): window.PS_SEARCH.<book> =
                                 {kinds, url templates, ch numbers, e:[[kind,title,text≤200 chars,ch,id]]}. Hub loads them on the
                                 first search (loadBookIndexes in js/app.js); in the book folder so offline downloads include them.
                                 Search page shows the best 300 plus "Search inside <Book>" links to the book's own full search.
drugs/data.js view.js drugs.css  Drugs tab, lazy: hub VIEWS.drugs injects them on first #/drugs (loadDrugs in js/app.js), then
                                 calls PSDrugs.html(args) / PSDrugs.after(args, rerender). Routes: d/<id>, class/k-<id>|s-<id>,
                                 compare/<a,b,..>, mech[/scope], deck[/scope], monitor. Scopes: all, k, s, drug-<id>, cls-<id>, fam-<id>.
                                 Hub storage: drugSRS, drugMechStats, drugMonSheet, drugMonStd, drugList (all p:v1:)
                                 1.9.0: list has Kaplan's class/indication selects, low chips and coloured bars; scope grp-<cls>:<group>
sw.js                            ONE worker for all (book pages register '../sw.js' scope '../'). psychstudy-<ver> = shell;
                                 psychstudy-book-<id> = filled only by "Download for offline"; BOOKS array in sw.js lists folder ids
kaplan/                          full Kaplan app minus guides (own js/app.js, data/chNN/{selfcheck,highyield,cards-*,learning}.js)
<book>/offline-files.json        {book, version(sha1 of files), bytes, files:['./', ..., '../js/ps-bridge.js', ...]}
stahl/                           full Stahl app minus guides (v35.0.0; data/chNN/selfcheck.js; high yield is the chapter default)
dsm/                             full DSM-5-TR app minus guides (v61.0.0, prefix dsm:v1:; same pattern; STAHL links -> ../stahl/#/,
                                 with stahlPath() turning Stahl guide links into that chapter's high yield)
shea/                            full Shea Trainer minus guides (v12.0.0; content/selfcheck-chN.js = high-yield box + case blocks +
                                 practice links per section; guide mode labelled "High yield", still the default; Quick review unchanged)
mi/                              full MI Trainer minus guide (v2.1.0 = MI Trainer 1.21.0 nav refresh; `guide` mode removed, High yield is the default and shows quote +
                                 key messages + chapter instruments; `sections` keep only the exhibits features read, see 7d)
```
Kaplan selfcheck example: `KS.add("ch05","guide",{"parts":[{"title":"…","sections":[{"id":"s5-x","title":"…","blocks":[{"type":"case",…}]}]}]})`. The data key stays `guide`, so the app code keeps working; the mode label is "Self-check" and the route stays `#/c/<ch>/guide`.

## 4. Per-book recipe (as done for Kaplan in `build/build_kaplan.py` and Stahl in `build/build_stahl.py`)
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
8. Run QA (section 5), then `python3 build/leak_check.py <book>` (samples guide sentences from the original, searches the copy). Overlaps found only in highyield, cards, traps, helpers, library data or the search index are fine; a hit in selfcheck.js or app code is not. Shea and MI store their guides differently, so extend leak_check.py for them.

## 5. Commands
```
cd /home/claude
git clone --depth 1 https://github.com/isaymotion/PsychStudy PsychStudy            # after add_repo(isaymotion, PsychStudy, push)
git -C PsychStudy fetch --depth 1 origin dev-tools:refs/remotes/origin/dev-tools && git -C PsychStudy worktree add --detach ../devtools origin/dev-tools
cp -r devtools/build . ; cp devtools/icon-black.png .
mkdir -p src && cd src && for r in KaplanStudy Stahl DSMVapp sheatrainer motivational; do git clone -q --depth 1 https://github.com/isaymotion/$r.git; done; cd ..
(python3 -m http.server 8765 --bind 127.0.0.1 &)        # serves /home/claude, so the app is at /PsychStudy/
python3 build/qa1.py     # screenshots in qa/, prints "errors 0"
python3 build/qa2.py     # skin/theme sync + offline download; expects "cached 632" and offline pages load
python3 build/qa3.py     # Stahl + Drugs; expects "checks 45 of 45", "errors 0"; screenshots qa/p2-*
python3 build/qa4.py     # downloads Stahl and Drugs, goes offline, opens both
python3 <skill>/scripts/check_design.py PsychStudy ; python3 <skill>/scripts/check_sw.py PsychStudy   # both PASS
```
- Playwright: use `executable_path='/usr/bin/google-chrome'` (`playwright install` is blocked).
- Rebuilding Kaplan from source: `python3 build/build_kaplan.py && python3 build/offline_lists.py kaplan`. The output is identical to what is committed.
- Rebuilding Stahl and Drugs: `python3 build/build_stahl.py && node build/build_drugs.js && python3 build/offline_lists.py stahl drugs`. Drugs must be rebuilt after either book's drug data changes. `offline_lists.py drugs` writes no `./` or shared files (drugs/ has no index page).
- `build/build_data.py` is now a no-op (every book has its own build script).
- Rebuild Shea: `python3 build/build_shea.py && node build/build_search.js && python3 build/offline_lists.py shea`.
- Rebuild MI: `python3 build/mi_usage.py > build/mi_usage.json` (only if the MI source changed; it also makes `qa/mi_probe`, which qa7 needs; the local server must be running) then `python3 build/build_mi.py && node build/build_search.js && python3 build/offline_lists.py mi`.
- Pass 4 QA: `python3 build/mi_usage.py > build/mi_usage.json` (for qa/mi_probe) then `python3 build/qa7.py` (expects "checks 85 of 85", "errors 0"; compares MI drills, writing sets, pocket cards, role-play and Stage by stage against the original app). Leak check now also takes `shea` and `mi`.
- Rebuild DSM: `python3 build/build_dsm.py && node build/build_search.js && python3 build/offline_lists.py dsm`. Pass 3 QA: `python3 build/qa6.py` (expects "checks 45 of 45"; its one logged error is the font request made while offline).
- Home search: `node build/build_search.js && python3 build/offline_lists.py kaplan stahl` after any book data change; add each new book to build_search.js when its section goes ready (pass 3: DSM). Test: `python3 build/qa5.py`. Kaplan index is 5.0 MB (1.45 MB gzipped), Stahl 0.7 MB.
- `build/hub_views.js` is reference only; it is already merged into `js/app.js`.
- Pass 5a: `node build/build_xindex.js` after ANY book data change (chapters, deck files or question answers), then bump the hub version. It also copies `kaplan/js/qr.js` to `review/qr.js`. QA: `python3 build/qa8.py` (expects "checks 37 of 37", "errors 0"; seeds real ids from `build/qa8_fixture.js`; screenshots qa/p5a-*; includes an offline exam from downloaded MI). qa2 still expects "cached 632".
- Pass 5b QA: `python3 build/qa9.py` (expects "checks 54 of 54", "errors 0"; about 6 minutes because it downloads Kaplan, Stahl and DSM for the offline check; screenshots qa/p5b-*). qa7 needs `python3 build/mi_usage.py > build/mi_usage.json` first in a fresh workspace (it makes qa/mi_probe).
- Pass 5c QA: `python3 build/qa10.py` (expects "checks 61 of 61", "errors 0"; Topic mode + Board plan; screenshots qa/p5c-*). Its shell-cache check now reads the cache name from APP_META.version (it was hard-coded to 1.6.0).
- Pass 6a QA: `python3 build/qa11.py` (expects "checks 48 of 48", "errors 0"; about 2 minutes; chapter picker, unseen first for Kaplan/Shea/MI, score trend, Download all with 3 books pre-marked as downloaded so only Shea, MI and Drugs download; screenshots qa/p6a-*).
- Pass 6b QA: `python3 build/qa12.py` (expects "checks 47 of 47", "errors 0"). Its version check now reads APP_META.version (was hard-coded 1.8.0).
- Pass 7a QA: `python3 build/qa14.py` (expects "checks 76 of 76", "errors 0"; about 2 minutes; takes a real 20-question Kaplan+DSM exam with Guess-right / Sure-wrong / changed / skipped answers; notebook, lucky recheck, readiness map, Drugs filters and bars; screenshots qa/p7a-*). No fixture file needed.
- Pass 6c QA: `python3 build/qa13.py` (expects "checks 62 of 62", "errors 0"; tests the ORIGINAL MI app at /src/motivational/ on phone/tablet/desktop × light/dark: top bar order, phone search + Cancel, More tab sheet, Display sheet with theme; screenshots qa/p6c). Point its URL at /PsychStudy/mi/ to test the copy: 60 of 62, the 2 "fails" are the bridge's extra ps-home button (expected).
- The MI source clone must be at `src/motivational` (build_mi.py, mi_usage.py, leak_check.py read it there). If add_repo clones it elsewhere, move it.
- The foreground command limit is 10 minutes: run the QA scripts in batches (qa1–qa6, qa7–qa8, qa9, qa10, qa11–qa12), not in one loop.
- Playwright `goto` to the same URL with only the hash unchanged does not reload; qa11's `go()` goes to about:blank first so seeded localStorage is read.
- Push: `git -c push.negotiate=true push`.

## 6. Status
| Part | State |
|---|---|
| Hub, icon (her pixel-art reader on black), 4 schemes, Books page, offline per book, one SW | Done, now v1.9.1 (sw `psychstudy-1.9.1`; new icon) |
| Kaplan section (84 sections; 10,983 HY points, 9,098 cards, 4,014 cases, 3,220 checks, 277 chapter cases, 465 updates) | Done, v91.0.0, tested phone/desktop, light/dark, offline |
| DSM, Shea, MI data copied without guides | Done (dsm 7.1 MB, shea 0.5 MB, mi 0.3 MB) |
| Pass 2: Stahl section (v35.0.0; 1,102 HY points, 1,194 cards, 608 board questions, 170 vignettes, 62 cases, 71 updates; 3.2 MB offline) | Done, hub v1.1.0, pushed to main (bc81ee6) |
| Pass 2: Drugs tab, items 1–7 (255 drugs: 124 both, 72 Kaplan only, 59 Stahl only; 0.9 MB offline) | Done, same commit |
| Home search covers book content (v1.1.1, aa0170e); verified live | Done |
| Pass 3: DSM-5-TR section (v61.0.0; 26 chapters, 3,429 HY points, 3,216 cards + mnemonics, 996 board questions, 600 vignettes, 1,080 drills and traps, 304 disorders, 41 helpers; 10.5 MB offline); DSM in home search; library entries ranked above cards | Done, hub v1.2.0, pushed (0421ffb), verified live |
| Pass 4: Shea section (v12.0.0; 18 chapters, 587 HY items, 75 cases, 87 practice moments, 108 quiz Qs, 385 glossary cards, 19 sims, 13 drills; 1.3 MB offline) and MI section (v2.0.0; 8 chapters, 159 HY points, 27 key messages, 403 cards, 160 quiz Qs, 179 terms, 14 tools; 0.8 MB offline); both in home search | Done, hub v1.3.0, pushed (4675bd5), verified live in the built-in browser |
| Pass 5a: cross-book Daily review (due cards from all 5 books; optional new cards at each book's own allowance), Board exam (20–150 Qs, 1 min/Q timer, flags, grid, resume, results by book/chapter, full review), Mistakes (all books, redo clears in the book), Weak topics (chapter level, 10-Q drill); home tiles show live due/mistake counts | Done, hub v1.4.0, pushed (394f52b; tools cc12a46), live verified (app-meta 1.4.0) |
| Pass 5b: Monthly quiz builder (Kaplan+Stahl+DSM; chapters and counts per book; preview with answers, swap/remove; share by link + QR; same questions, order and answer order for everyone; taken in the Board exam screen; print sheet + answer key; projector round with team scores from the Quiz Bee team round; "leave out used questions") | Done, hub v1.5.0, pushed (f558686; tools on dev-tools) |
| Pass 5c: Topic mode (28 topics; overview with each book's high yield, mixed quiz, topic flashcards, teach it back with SM-2) and Board countdown + plan (her exam date; Kaplan core, Stahl switch on, DSM switch off; topic-by-topic weeks, review weeks, ticks, restart) | Done, hub v1.6.0, pushed (cae7153). The six `check` topic placements were approved by her on 17 Dec 2026 and the marks removed in 1.7.0 |
| Pass 6a: Board exam chapter picker per book (range or single chapters) + "unseen questions first", score trend chart (last 20 board exams and monthly quizzes), "Download all five books" on the Books page | Done, hub v1.7.0, pushed (01d827a; tools on dev-tools). qa1–qa11 all pass. Not yet checked on the live site |
| Pass 6b: weak topics by tag (5 weakest chapters' files only) + per-tag drill + "Drill my 3 weakest" (20 Qs), streak + daily goal (#/goal, home strip, 5-week calendar; counts hub screens, in-book card ratings via the bridge, Kaplan/Stahl exam answers, DSM activity, MI days) | Done, hub v1.8.0, pushed (d8b021c; tools on dev-tools). qa1–qa12 all pass. Not yet checked on the live site. Email nudge: she declined (17 Dec 2026); none created |
| Pass 6c: MI top bar refresh in the original MI app (MI Trainer 1.21.0, isaymotion/motivational 770b9a9), then re-copy (MI section v2.1.0) | Done, hub v1.8.1, pushed (c2ec0b6; tools on dev-tools). qa1–qa13 all pass, MI leak check fine. Not yet checked on the live site. See 7j |
| **Offline copy panel in every isaymotion app** (asked 17 Dec 2026, see 7k) | Done 17 Dec 2026: 28 repos pushed; skill updates delivered to her |
| Pass 7a: confidence tap + mistake notebook + board readiness map, plus (her request in the same chat) the Drugs tab gets Kaplan's Drugs browser: class/indication filters, "Low weight gain / Low EPS…" chips, coloured side-effect bars | Done, hub v1.9.0, pushed (4128e0c; tools on dev-tools). qa1–qa14 all pass. Not yet checked on the live site. See 7l |
| Pass 7b (topic sheets to print + read aloud) and 7c (question of the day, quiz score codes, pass-the-phone Quiz Bee) | To do (next: 7b) |
| Board-weighted mock exam (section 11 item 9) | Waiting for the board's subject weighting. Reminder email scheduled for 1 Feb 2027, 9:00 Manila (scheduled task "PsychStudy: board-weighted mock exam reminder", trig_018paJMeKt1xs54udi7zv2fa) |
| Later: "where the books differ" flags; "On our formulary" tag (needs MMWGH list; reminder emails 25 Jan 2027) | Waiting |

## 7. What pass 2 decided (for reference)
- **Stahl guide feeds:** case blocks (Teach "Clinical vignettes" deck), update blocks (Post-publication updates page), diagram blocks, and search. Kept those in `selfcheck.js`; the mode is labelled "Cases & updates" after High yield. Page chips, library chapter chips, diagram source links and diagnostic-helper "Read" buttons now open the chapter's high yield (no guide section). Empty sections are hidden on the page and in its menu.
- **Drugs merge:** ids match for 120; alias map in `build/build_drugs.js` adds 4 same-drug pairs (selegiline-td→selegiline, xanomeline-trospium→xanomeline, carbidopa-levodopa→levodopa, olanzapine-samidorphan→samidorphan). Liothyronine vs Stahl "Thyroid hormones" left apart. Stahl-only drugs whose id clashes get an `s-` id.
- **Effect + reason:** a Kaplan profile row and a Stahl side effect share a row only when a keyword regex (DIM_RE in `drugs/view.js`) matches Stahl's *effect* text; Stahl's `via` is shown verbatim. Unmatched rows say Kaplan only / Stahl only.
- **Mechanism drill:** MCQs from Stahl `sideEffects` (why-question and which-effect question); vias like "Not specified", "Class actions", "Drug interaction" are skipped; distractors exclude the drug's own vias and effects in the same category.
- **Deck:** Kaplan drill cards generated exactly as in `kaplan/js/drugs.js`, plus 268 Stahl drug cards tagged to drugs by whole-word name match (57 untagged; they still appear in "all" and "Stahl cards only").
- **Monitoring sheet:** Kaplan monitoring + Stahl checklists (lithium, valproate, clozapine, antipsychotic class). Stahl's standard-schedule columns are shaded and labelled "not from the book" (as in the Stahl app); toggle to hide them. Prints with patient/date lines and attribution.
- Leak check: 400 random Stahl guide sentences → 4 hits, all in cards, monitoring.js and drugs/data.js (copied from monitoring.js). Fine.

## 7b. Pass 3 notes
- DSM guide fed: case blocks (Teach clinical vignettes), update blocks, search, notes/highlights and the read-aloud reader (study.js hooks.guide, kept on the Cases & updates page), traps appended by practice.js. Trap "In the guide" and mnemonic "Study guide" links removed; library "In the study guide" chips now "In the chapter" -> high yield.
- Leak check: 400 sampled guide sentences -> 19 hits, all in highyield, traps, cards, mnemonics, helpers, disorders and the search index copies of those. Fine.

## 7d. Pass 4 notes
- **Shea** guides held intro, a `highYield` box (mustKnow, pitfalls, phrases), sections of p/list/steps/table/compare/case/exchange/pearl blocks with `practice` links, and "Go deeper". Kept: highYield (it is the chapter's high yield, which she wants kept), case blocks, section titles, practice links; sections with none of these and no Sa Tagalog link dropped (156 of 176 kept; 75 blocks kept, 950 dropped). Tab "Study guide" → "High yield"; intro replaced by one fixed line; "Go deeper" and the About page's "What's next" removed; search kind "Study guide" → "Case".
- **MI** features read book exhibits out of `sections` at runtime (Stage by stage from Exhibits 4.1–7.1, skill drills, writing practice, pocket card, role-play). `build/mi_usage.py` runs the original app with every block wrapped in a Proxy (search-index loop disabled in its probe copy), opens every page except the guide and search, and records the blocks read: 33 (tables, a few lists/notes and one paragraph used by the OARS pocket card). Those plus all h3 headings in their sections are kept; everything else in `sections` is dropped. qa7 proves the features give identical output. "Chapter N study guide →" links became "Chapter N high yield →".
- Hub search: `build_search.js` has `writeRaw` for non-Companion books; Shea 1,484 entries, MI 950.
- Leak check: Shea 400 samples → 4 hits (2 in selfcheck "words to use" phrases, which are the high-yield box's own phrases echoed in the guide's dialogues; 2 search index). MI 400 → 10 hits, all in highYield/cards/glossary, tools.js, practice.js and the search index. Fine.
- Not changed: MI's own top bar is still the older layout (search field on phones, separate theme button); a design refresh of MI belongs in the original app first.

## 7e. Pass 5a notes (done)
- Exam bank = single-best-answer only: Kaplan `cases`, Stahl `cases`, DSM `cases`, MI `quiz`, Shea `quiz`. Multi-step vignettes are in Daily review and Mistakes (stepped), not in the exam. Exam defaults: Kaplan+Stahl+DSM, 50 Qs, timed, mix by bank size; Stahl note says untick if the board excludes it.
- Exam items store `o` (shuffled choice order) and `a` (original choice index). Wrong answers -> that book's mistakes (src 'exam'/'drill'); MI questions also update qstat.
- Daily review respects each book's `reviewPrefs.decks`; new cards are taken in book order, off by default (hub pref). Shea new glossary cards are left to Shea's own Review screen.
- Weak topics was chapter level in 5a (tag level added in 6b for the 5 weakest chapters only, see 7i); it pools book examHistory (Kaplan `pre` excluded) scored via the index answer keys, SRS tries/lapses (Shea excluded: Leitner keeps no lapses), MI qstat, hub exams, open mistakes; min 5 tries to rank.
- Home tile counts are computed in js/app.js `xCounts()` straight from localStorage (no index load), so they include keys a book no longer has.
- All home tiles are live since 1.6.0 (Monthly quiz builder 1.5.0; Topic mode and Board countdown 1.6.0).

## 7. NEXT STEP: pass 7b (one chat)
Section 11 items 4–5: **printable one-page topic sheets** (Topic mode's high yield from every book for one topic; print CSS with the attribution footer; reuse the `x-print` styles of the quiz printout) and **read aloud** for Topic mode and high yield (speechSynthesis; reuse DSM's reader pattern in `dsm/js/study.js`).
- Code in `review/view.js` TOPIC MODE section (e.g. `#/topic/<id>/sheet`), release as hub **1.10.0** (sw.js VERSION, app-meta, changelog). New QA **qa15.py** (model on qa14.py); run qa1–qa15 in batches (qa14 first, it is quick), check_design + check_sw, copy tools to dev-tools.
- Then 7c (question of the day, score codes, pass-the-phone bee, hub 1.11.0).

## 7c. Pass 6 (all six section 10 ideas, approved 17 Dec 2026): DONE
- **6a, hub 1.7.0: DONE** (see 7h).
- **6b, hub 1.8.0: DONE** (see 7i).
- **6c: DONE** (see 7j). Original plan, for reference: MI top bar refresh in the ORIGINAL app `isaymotion/motivational` (add_repo push), using the `isaymotion-app-design` restyle workflow (Dec 2026 phone top bar: ☰, back, forward, brand, search icon, Aa; keep MI's hue, content and `mt:v1:` prefix; bump its version + What's new). Then re-copy into PsychStudy: `python3 build/mi_usage.py > build/mi_usage.json` (check the 33 blocks still match), `python3 build/build_mi.py && node build/build_search.js && python3 build/offline_lists.py mi`, qa7 must still pass. Bump hub.
- One chat for 6c. Still open with her: whether the Philippine board covers Stahl. She expects to know in mid to late January 2027; if it is excluded, flip the Stahl defaults in Board exam (`exPrefs()` books default and the Stahl note) and in the Board plan (`stahl` switch default), and bump the hub. The topic mappings are settled.
- The "where the books differ" flags and "On our formulary" tag wait for late January 2027 (section 6).

## 7f. Pass 5b notes (done)
- **Bank:** the single-best-answer `cases` of Kaplan (4,014), Stahl (608) and DSM (996), using the ids in the index answer keys (`PSX.books.<b>.ans`), so the builder draws without loading any data; files load only for the preview, printouts and taking the quiz.
- **Link:** `#/quiz/t/1/<secs>/<seed36>/<title>/<groups>/<order>`. Groups are `k|s|d` + chapter id without "ch" + `!prefix!suffix.suffix`, joined by `~` (Kaplan's own quiz-link compression). Order gives each question's index in the groups list in base 36 (1 char each up to 36 questions, 2 above), so swaps keep everyone's positions. Answer order per question = shuffle seeded by quiz seed XOR fnv(book|chapter|id), so it does not depend on position. A 50-question whole-book quiz link is about 770 characters (QR still fine on a projector); a monthly quiz on a few chapters is much shorter. Bad or cut links show "This quiz link does not work"; questions no longer in a book are dropped with a note.
- **Taking:** builds an `xExam` with `kind:'quiz'`, `quiz:{t, path}`, the quiz's own seconds per question; uses the Board exam screen (quiz title shown above the bar). Results page links back to the quiz and to its answer key; wrong answers go to the book's mistakes with `src:'quiz'`; history shows the title; Weak topics counts them like exams.
- **Hub keys:** `xQuizPrefs` (form), `xQuizDraft` (being checked), `xQuizzes` (saved, 50 max), `xHost` (projector round in progress), `xHostTeams`.
- **Projector round** follows the Kaplan Quiz Bee team round (bee.js): timer bar, reveal, "Team +1 / No one", end early, winner screen; no teams = no scores. **Print:** question sheet with name/date/score lines; answer key table with or without explanations; the footer attribution prints.
- `kaplan/js/bee.js` itself is unchanged; its timer/board pattern was re-implemented in view.js with `x-` classes (review.css) because bee.js needs Kaplan's own app API.

## 7g. Pass 5c notes (done)
- **Topic map** `data/topics.js`: 28 topics; every chapter of every book is in at least one topic (some in several, e.g. Stahl 13 in OCD, impulse and substance). Topics carry `also` words for the filter and home search (topic hits get +8 so they rank above single cards). Six judgement calls, approved by her on 17 Dec 2026 (the `check` fields were removed in 1.7.0; the file's header comment lists them): Stahl 13 shared by three topics; Kaplan 29.1 (bereavement) under Trauma; Stahl 9 (chronic pain) under Somatic; Kaplan 25.2 (geriatric) under Neurocognitive; DSM 25 (conditions for further study) under Suicide; DSM 20 (other mental disorders) under Consultation-liaison.
- **Topic page**: one panel per book in the order DSM, Kaplan, Stahl, Shea, MI; each chapter links to the book's high yield and shows its high-yield points (companion `data/chNN/highyield.js`; Shea `content/selfcheck-chN.js` highYield box: must know, pitfalls, words to use; MI key messages + highYield). "Not covered in …" names the gaps. Quiz 10/20/40 = `buildExam({chs, kind:'topic', topic})` (buildExam now takes `chs` per book), untimed, mistakes src `topic`.
- **Topic flashcards** reuse the Daily review screen (REV with `topic` set; Daily review clears a topic REV): due cards first, then new, from the topic's chapters in each book's review decks minus the question deck; ratings in each book's SRS, new cards count in the book's newToday.
- **Teach it back**: prompts per book present (DSM criteria + differential, Kaplan course + treatment, Stahl mechanism, Shea interview, MI). Reveal shows that book's high yield for the topic's chapters; Got it/Partly/Missed = SM-2 grades 3/2/1 in `p:v1:xTeach` (key topic:book:prompt); Missed comes back in the session. #/topic/due gathers due prompts across topics.
- **Board plan** (`p:v1:board` {date, start, stahl, dsm, skip}, `p:v1:boardDone`): exam date entered by the resident (never guessed). Units = topics in Kaplan order with the chosen books' chapters (each chapter once); chapters are spread over study weeks by running weight (cards + questions), grouped by topic within a week; review weeks = 15% of weeks (max 4) if 12+ weeks, 2 if 6+, 1 if 3+. Count tiles: days, plan week, chapters done, chapters behind. Restart = start this Monday and leave ticked chapters out.
- Coverage (questions per topic): largest Development 933, Neuroscience 540, Psychotherapy 377, Substance 374, Depression 349; smallest Dissociative and Elimination 63, Gender 68. Kaplan-only topics: Systems, Neuroscience, Development.

## 7h. Pass 6a notes (done)
- **Chapter picker** (#/exam, "Chapters" fieldset): one collapsible panel per ticked book (hidden when unticked), From/to selects + "Use this range", All chapters / Clear, and a checkbox per chapter with its question count. Counts and the summary label ("All 84 chapters", "Ch 1–20", "Ch 3, 5", "19 of 84 chapters") update in place, so open panels stay open. Prefs: `xExamPrefs.chs = {book: [chapter ids]}`, stored only when not all. The exam is built with `buildExam({chs})`; `ex.part = {book: label}` is kept in the exam and in `xExams`, and the history line shows e.g. "Kaplan Ch 1–20".
- **Unseen first** (`xExamPrefs.unseen`, off by default): `seenSet()` = each companion book's `examHistory` items (`k` = ch/cases/id), every book's mistakes in the question deck (Shea's in hub `xMistakes`), MI `qstat`, and all hub `xExams` items. Within each book's share, shuffled unseen questions come first, seen ones fill the rest. Kaplan/Stahl/DSM ids come from the index answer keys (checked: index order = file order in every chapter), Shea's are `q<idx>`, MI ids need its chapter files, so those load first when unseen is on (MI is 8 small files). Each book row shows "· N unseen". `ex.fresh` / `xExams[].fresh` = unseen questions used; the history line shows it.
- **Score trend**: new hub key `p:v1:xScoreLog` (every finished exam, last 100, `{id, at, s, n, k}`), merged with `xExams` (deduped by id) so exams from before 1.7.0 still count. Chart = the 20 newest of kind `exam` or `quiz` (topic quizzes and drills left out); shown from 2 points. Single line in `--accent`, 2px, 8px dots with a surface ring, y 0–100% grid, first/middle/last dates, last value labelled; tiles Last / Average of last 5 / Best; hover and tap tooltip with crosshair, arrow keys when focused; "Show as a table". Drawn at the box's pixel width and redrawn on resize so text never scales. Followed the dataviz skill (one series, so no legend and no palette validation needed beyond the app's own accent).
- **Download all** (Books page, top card): `downloadBook(id, quiet)` now returns a promise (true/false). `downloadAll()` fetches every ready book's `offline-files.json` (5 books + Drugs), skips copies already at the current version, downloads the rest one after another (overall meter "Book n of N"; each book's own row shows its file progress), calls `navigator.storage.persist()`, and reports failures by name. Panel text: "N of 6 downloaded · about X MB still to download" (all six about 34 MB). Removing a book refreshes the panel.
- No book data changed, so no rebuilds, leak check or offline_lists were needed; qa2 still "cached 632".

## 7i. Pass 6b notes (done)
- **itemStats()** (view.js, WEAK TOPICS) now holds tries/misses per question or card (`b|ch|deck|id` -> ex, exMiss, fc, fcMiss, open) from the same sources as before; `weakData()` sums it per chapter (output unchanged, qa8 passes).
- **By tag**: `tagRank()` loads every deck file of the 5 weakest ranked chapters only (TAG_CH), reads each item's tag (`tag`; DSM mnemonics `short`; MI quiz and Shea have none = "General", as Kaplan's own Weak topics), pools a chapter+tag over all decks; TAG_MIN 3 tries and at least one miss to list; top 10 shown, "Show all". Each tag: "Drill N questions" (questions with that tag in the chapter's question deck, max 10) or, if no question carries the tag, a note that it comes from flashcards.
- **Drill my 3 weakest**: `weakest3()` = the 3 weakest tags that have questions, then whole weakest chapters (tag null) to make up 3. `buildFocus(groups, 20)`: per group its share (7/7/6) from tagged questions, then top-up from the same chapter, then anything still short. Exam `kind:'drill'`, `focus:[{b,ch,tag}]`, untimed; kept in xExams; results and history say "weak-spot drill: Kaplan Ch 5 · Diagnosis; …". Mistakes src 'drill'. Left out of the score trend (drills are).
- **Daily count** = `window.PS_DAILY` in js/app.js. Sources: `p:v1:xDaily {day:{c,q,bk:{kaplan,stahl,shea}}}` (hub: `rate()` in Daily review/topic cards, Teach it back ratings, first answer to each exam/quiz/topic/drill question, Mistakes redo, Drugs deck ratings and mechanism answers); Kaplan/Stahl `examHistory` answered items by exam day; `dsm:v1:activity` (DSM's own log of every answer and rating; so DSM's examHistory is NOT read, to avoid double counting); `mt:v1:days` c+q. Shea quiz answers inside Shea are undated and not counted. Days pruned to 400.
- **Bridge counting**: ps-bridge snapshots `ks:v1:srs`, `sp:v1:srs`, `pit.progress.v1`.cards on load; on pagehide/hidden adds Kaplan `n` deltas, Shea `reps` deltas, Stahl changed records (1 each) to `xDaily[today].bk[book]`; a `storage` event from another tab re-bases the snapshot (so the hub's Daily review in another tab isn't double counted); >500 at once = backup import, ignored. DSM and MI not bridged (they have dated logs).
- **Goal and streak**: `p:v1:xGoal` (default 20; 10/20/30/50/100 or own 1–500). Streak = consecutive days reaching the goal; today joins once met. Changing the goal re-scores past days (stated on the page). #/goal: tiles (today, streak, best), today's bar and per-source list, goal setting, last 5 weeks calendar (Mon-first, met / some / none, today outlined). Home: goal strip under Resume.
- Offline lists rebuilt for all six (only drugs changed: drugs/view.js). qa2 still "cached 632".
- QA: `python3 build/qa12.py` (expects "checks 47 of 47", "errors 0"; about 2 minutes; seeds real ids from `build/qa12_fixture.js`; screenshots qa/p6b-*).
- **Email nudge**: the app has no server, so a daily email could only be a Claude scheduled task. She declined on 17 Dec 2026; do not offer it again.

## 7j. Pass 6c notes (done)
- **MI Trainer 1.21.0** (isaymotion/motivational, 770b9a9): brought to the Dec 2026 navigation standard following Stahl 34.5.0's code. Phone top bar ☰, back, forward, brand (no subtitle), search icon, Aa; theme and sidebar buttons hidden ≤720px. Search icon opens the field full screen with Cancel (`window.openSearch`, `/` key uses it). Aa = Display sheet (title + Done, Text size, Theme Match device/Light/Dark, Skins picker; bottom sheet on phones; `window.openDisplayPanel`). Tab bar: Home, Chapters, Review, Exam, **More** (dots icon, What's-new badge on it, tinted pill for the active tab); More opens the menu as a bottom sheet ending in a Display / Back up your data group. New strings (en + tl) copied from Stahl. The Theme row in the desktop popover is nowrap so "Match device" stays on one line. Hue, content, home layout and `mt:v1:` unchanged.
- The edits are scripted: `build/pass6c_patch_mi.py <app dir> build/pass6c_navblock.css` (exact-match, asserted counts; the CSS block is Stahl's "Navigation (Dec 2026 refresh)" block with the tab-bar breakpoint at 999px, MI's own). Only for a fresh clone of MI 1.20.0; already applied.
- Not done in MI (not part of the top-bar refresh): the hub-style home (`.home2`, Continue card, hub tiles) and the "‹ Section" crumbs. MI's home still has its hero and stat tiles.
- **Re-copy**: mi_usage still 33 blocks (identical JSON); `build_mi.py` now writes MI section version 2.1.0 with its own What's new entry; search index and offline list rebuilt (29 files, 0.8 MB). Hub 1.8.1.
- `check_design.py --browser` times out at 1024px on MI and on Stahl (it clicks `#menu-btn`, which is hidden once the sidebar docks at 1000px). That's a limit of the checker, not of the apps. The static check passes; qa13 covers the browser side.

## 7l. Pass 7a notes (done, hub 1.9.0)
- **Confidence** (DSM's own scale and log format, checked in `src/DSMVapp/js/app.js` logAnswer: c 0 Guess / 1 Unsure / 2 Sure; `{n, ok, t, c, fc, lg}`). A "How sure?" row (Guess, Unsure, Sure; optional, tap again to unset) sits above the choices in the Board exam screen (so also monthly quizzes, topic quizzes, drills) and on the last step in Mistakes redo. Setting `p:v1:xConfOn` (default on), on the exam setup page. Exam items keep `c` and `p0` (first pick). On finish: `logConf()` writes `p:v1:xConf` (key b|ch|deck|id, last 2000) and, for DSM questions, DSM's own `dsm:v1:log` (every DSM answer, with or without confidence; DSM's `activity` is NOT written, so the daily count isn't doubled). Right + Guess → `p:v1:xLucky`; any other answer removes it.
- **Lucky guesses** card on Mistakes → `#/mistakes/go/lucky` (recheck: right without Guess clears; right with Guess stays; wrong moves it to the book's mistakes). In normal Mistakes redo, a right answer tapped Guess does not clear the mistake. Results page: "How sure you were" table (Sure/Unsure/Guess right of n) + note on sure-but-wrong and lucky guesses; each question shows its tag. Weak topics: "Lucky guesses and false confidence" card (top 5 chapters by `fc`).
- **Mistake notebook** `#/notebook`, hub key `p:v1:xNotes` {b|ch|deck|id → {b,ch,d,id,n,t,src,r,note,auto,fixed}}, newest 500. `addMistake(r, src, auto)` now calls `noteMiss()` (so every question miss anywhere in the hub lands there, Daily review included); `clearMistake()` marks `fixed`. Auto reasons: `changed` when `p0` was the right answer, `time` for questions unanswered when the timer expired (those get a notebook entry but no book mistake). Reasons: know / misread / changed / time. Reason chips + note on wrong questions on the results page, in Mistakes redo when wrong, and on the notebook page. Chart: one series, horizontal bars in `--accent` (no-reason bar grey), count + share labelled; filters All / Still in Mistakes / each reason / No reason yet (`xNotebookPrefs`). Book mistake formats unchanged.
- **Readiness map** `#/readiness`: 28 topics × DSM, Kaplan, Stahl, Shea, MI (Topic mode order). Cell = % of the topic's cards+questions met (itemStats items with tries, plus Shea glossary cards with reps) and % right once 5+ tries; colour band by accuracy (≥75 good, 60–74 mid, <60 low, <5 tries grey), "—" when the book has no chapter in the topic. Row status: Not started / Started (<25% met) / Needs work (<60% right) / Building / Ready (≥60% met and ≥75% right). Sort Topic order / Least ready first (`xReadySort`). Phone: short book names, everything fits at 390px.
- **Drugs** (her request, 17 Dec 2026, from a screenshot of Kaplan's Drugs page): the hub list now has Class and Indication selects and the class `lowFilters` chips (Kaplan's rule: a drug passes only if Kaplan rates it N or L, so unrated and Stahl-only drugs drop out while a filter is on; a note says so with Clear filters), rows with brands, an UPDATED badge and the first 4 Kaplan profile dimensions as 3-segment bars (green 1 / amber 2 / red 3; N = no bars), Kaplan groups inside each class with "Drill N cards" (new deck scope `grp-<cls>:<group>`) and Compare (first 4). Class pages, drug-page effect table and Compare use the same bars (with the word or sr-only text). Name filter now matches brands too. Prefs `drugList` {by, f, cls, ind, low}. No data change; `offline_lists.py drugs` re-run (view.js/css changed). No Stahl ratings were invented.
- Pitfall found: an `.sr-only` (position:absolute) inside a scrolling `.table-wrap` widens the page on phones; the wraps that hold one now have `position:relative`.

## 7k. Offline copy panel in every isaymotion app (done 17 Dec 2026)
See the project doc `claude/handoff.md` (section 7k) for the full notes; summary: shared `js/offline.js` + `offline-files.json` in 28 repos (tools in `build/offline/`: make_offline_list.py, add_offline.py, qa_offline.py), seven older apps' service workers fixed so they no longer delete other apps' caches, KansaiTrip's duplicate install-list entry fixed, PsychStudy book builds skip offline-files.json and the module turns itself off beside ps-bridge.js. Re-run make_offline_list.py on every publish after the version bump; check_sw.py fails on a stale list.

## 10. Improvements (offered 16 Dec 2026; ALL SIX approved 17 Dec 2026, scheduled as pass 6 in 7c)
1. Exam: choose chapters / parts (e.g. "Kaplan Ch 1–20 only") and "unseen questions first".
2. Weak topics by tag (load only the top weak chapters' card files) and a "drill my 3 weakest" button.
3. A streak + daily goal across books on home (cards and questions per day), with an email nudge option.
4. Board exam score trend chart on #/exam (last 20 exams).
5. Install/offline prompt: "Download all five books" one-tap on the Books page.
6. MI top bar refresh in the original MI app, then re-copy (from 7d).

## 11. Pass 7 ideas (offered and approved 17 Dec 2026; items 1–8 approved, 9 waits for February)
Rules as always: no server, study content only from the books, hub keys under `p:v1:`, write back to books only in their own formats.
1. **Confidence tap** (Sure / Unsure / Guess) on each answer in Board exam, quizzes, drills, Topic quiz and Mistakes redo. Right-but-guessed questions go back into review; Weak topics shows "lucky guesses". DSM already logs a confidence of its own, so check its format first.
2. **Mistake notebook**: a reason for each miss (didn't know / misread / changed my answer / ran out of time) plus an optional note; a small chart of which reason costs the most. Keep it in hub keys and don't change the books' mistake formats.
3. **Board readiness map**: 28 topics against the 5 books, showing coverage (seen vs not) and accuracy, built from itemStats() and data/topics.js.
4. **Printable one-page topic sheets**: Topic mode's high yield from every book for one topic, print CSS with the attribution footer.
5. **Read aloud** for Topic mode and high yield (speechSynthesis, as DSM's reader does; reuse its pattern).
6. **Question of the day**: the same question for everyone, seeded by the date (Kaplan+Stahl+DSM bank via the index answer keys), with Share (link that opens it).
7. **Quiz score codes**: after a monthly quiz, each phone shows a short code (quiz id + score + which questions were missed, with a checksum); the host pastes or scans the codes into a tally showing class averages and the most-missed questions. No server.
8. **Pass-the-phone Quiz Bee practice**: 2–3 players on one phone, rapid-fire rounds, scoreboard (reuse the projector-round pattern in view.js).
9. **Mock exam built like the real board**: needs the Philippine board's subject weighting from her; reminder email set for 1 Feb 2027 (see section 6). Ties in with the Stahl decision.
Suggested split: 7a = 1–3 (DONE, 1.9.0), 7b = 4–5, 7c = 6–8, one chat each.

## 8. Pitfalls
- In `node -e` scripts, `process.argv[1]` is the first user argument; in `node file.js`, it is `argv[2]`. Getting this wrong caused infinite recursion of eval.
- Kaplan's chapter `files:` lists were formatted two ways, so use a regex.
- Replacements must assert match counts (the patch helper in build_kaplan.py).
- `rsync` isn't installed; use `cp -a`.
- GitHub Pages enable via `gh api` is blocked by auto mode; ask her to do it.
- Scheduled-task prompts made in another chat can't be edited from here; create a separate one instead.
- Phone top bar on book pages: brand image and subtitle are hidden by ps-bridge so the house button fits (tests must use `text_content`, not `inner_text`, on `.brand`).
- In a shallow clone, fetch dev-tools with an explicit refspec: `git fetch --depth 1 origin dev-tools:refs/remotes/origin/dev-tools`, then `worktree add --detach ../devtools origin/dev-tools`.
- `register_repo_root` expects `/home/claude/psychstudy` (lower case); the build scripts expect `PsychStudy`. Clone to `PsychStudy` and skip registering (there is no CLAUDE.md).
- Hub `setView` overwrites `document.title`; the Drugs view sets its title in `after()`.
- Stahl monitoring `sources` are objects `{label, detail}`, not strings.
- `gh api .../pages` is refused by the session proxy, so Pages build status can't be read from the workspace; check the live files instead (section 1).
- The background http.server can stop between turns; restart it before any QA script (ERR_CONNECTION_REFUSED means it's down).
- MI builds `SEARCH_INDEX` at load from every guide block, so any usage probe of MI must disable that loop first (mi_usage.py does).
- In Playwright, a hidden badge's "0" is part of a tab's `textContent`; read the label span (`lastElementChild`) instead.
- `.sr-only` inside a horizontally scrolling table widens the whole page on phones unless the wrap is `position:relative`.
- Keep scratch copies of different files under different names (two files called view.js overwrote each other in /tmp in the 7a chat).

## 9. Files to re-attach
None. All sources are her GitHub repos. Her icon master is `icon-master.png` on dev-tools (since 1.9.1: the resident studying at her desk; favicons use a crop of her face, box 280,90–800,610). The older `icon-black.png` is kept for reference.
