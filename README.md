# PsychStudy

Board, monthly quiz and Quiz Bee prep for psychiatry residents: the high-yield lists, flashcards, question banks and study tools from Kaplan & Sadock, Stahl, DSM-5-TR, Shea and Motivational Interviewing (SAMHSA TIP 35), in one app. The study guides stay in the original apps; everything else is here.

**Live site:** https://isaymotion.github.io/PsychStudy/

Version 1.2.0 (December 2026). App created by Isabella Navarro, MD. Latest version December 2026. isaymotion@gmail.com

## What is ready

| Book | Folder | Status |
|---|---|---|
| Kaplan & Sadock's Synopsis of Psychiatry, 12th ed. | `kaplan/` | Ready (pass 1) |
| Stahl's Essential Psychopharmacology, 5th ed. | `stahl/` | Ready (pass 2) |
| DSM-5-TR | `dsm/` | Ready (pass 3) |
| Shea, Psychiatric Interviewing, 3rd ed. | `shea/` | Data copied; section in pass 4 |
| Motivational Interviewing (SAMHSA TIP 35) | `mi/` | Data copied; section in pass 4 |

Pass 5 adds the cross-book layer: one daily review, board exam, mistakes list and weak-topics view across all books, the monthly quiz builder (Kaplan, Stahl, DSM-5-TR), topic mode and the board countdown and plan.

### Kaplan section

Every chapter's high-yield list (with *Hide key facts*), the four flashcard decks (diagnosis, clinical cases, pharmacology, foundations), pre-test and post-test, wrong-answer explanations, daily review, board-style exam with ABPN domains, Quiz Bee prep, mistakes, weak topics, confidence ratings, look-alikes and the look-alikes reviewer PDF, all high-yield (PDF), printable handouts, drugs, glossary, diagnostic helpers, clinical tools, post-publication updates, teaching mode and search.

**Self-check** replaces the study guide in each chapter: section titles with the check-yourself questions, the chapter's cases, the visual summaries and the post-publication updates. The study-guide text itself is not in this repository (`data/chNN/selfcheck.js` holds only section titles, case blocks and update blocks).

Kaplan keeps Kaplan Study's storage prefix (`ks:v1:`), so a resident's flashcard schedule, mistakes, exams and settings from the Kaplan Study app show up here on the same device.

### Stahl section

Every chapter's high-yield list and PDF handout, the mechanism, drug and clinical card decks, board questions, two-step vignettes, warm-up tests, topics and weak spots, daily review, exams, mistakes, reasoning questions, diagrams, teaching mode, all high-yield (PDF), and the library: drugs, receptors and targets, neurotransmitters, circuits, monitoring, mechanism grid, cheat sheets, glossary and post-publication updates.

**Cases & updates** replaces the study guide in each chapter: section titles with the chapter's clinical vignettes, interactive diagrams and post-publication updates (`data/chNN/selfcheck.js`). High yield is each chapter's first page; page chips open it. Stahl keeps its storage prefix (`sp:v1:`).

### DSM-5-TR section

Every chapter's high-yield list and PDF, criteria, differential, specifier and course, board-question, board-vignette and mnemonic decks, write-the-diagnosis and counting drills, exam traps, today, daily review, exams, mistakes, progress, notes and highlights, teaching mode, and the library: disorder library with codes, look-alikes, diagnostic helpers, start-from-the-complaint, timelines, case tools and the case presentation pack, glossary and post-publication updates.

**Cases & updates** replaces the study guide in each chapter (`data/chNN/selfcheck.js`: section titles, the chapter's clinical vignettes and post-publication updates). High yield is each chapter's first page; library pages and helpers point to it. Treatment-bridge links open the Stahl section of PsychStudy. DSM keeps its storage prefix (`dsm:v1:`).

### Drugs: Kaplan + Stahl (`#/drugs`)

One page per drug (255: 110 in both books, 64 Kaplan only, 73 Stahl only, 8 in neither; drugs that Kaplan's 12th edition does not cover are marked "Not in 12e"), every field tagged with its book; side effects with Kaplan's rating beside Stahl's mechanism (rows join only where Stahl names the same effect; nothing is inferred); a mechanism-to-effect drill; compare 2 to 4 drugs; Kaplan class and Stahl family pages; one combined drug deck with spaced repetition (`p:v1:drugSRS`); and a printable monitoring sheet. The data in `drugs/data.js` is generated from the two book sections by `build/build_drugs.js` on the dev-tools branch; it and `drugs/view.js` load only when the tab opens, and can be downloaded for offline use on the Books page.

## How it is put together

- `index.html`, `css/`, `js/app.js`: the PsychStudy home (books, exam prep, Books page with offline downloads, What's new, About, search).
- `kaplan/`, `stahl/`, `dsm/` (and later `shea/`, `mi/`): each book is its own page and loads only when opened. Its code is the original app's, with the study guides taken out.
- **How to Use** (menu > How to Use): short guides to each part of the app, with a guided tour on the real screens. The words and steps are in `data/howto.js`; `js/tour.js` is the shared engine and is the same file in every app.
- `js/ps-bridge.js`: loaded first on every book page. Shares one theme and text size across PsychStudy and adds the PsychStudy home button.
- `js/ps-schemes.js`: the four PsychStudy colour schemes (Lavender dusk, the default; Lagoon; Sage and clay; Harbor), each light and dark, shown first in Aa above the shared isaymotion colour themes. `js/skins.js` is the shared file and is not edited.
- `sw.js`: one service worker for the whole app. It keeps the home page offline, and keeps a book offline only after **Download for offline** on the Books page (cache `psychstudy-book-<book>`, kept across updates and refreshed whenever its files load online). `<book>/offline-files.json` lists what a book needs.
- `data/books.js`: the book list, counts and tool links shown on the home and Books pages.

## Publishing

Upload everything to the root of the `PsychStudy` repository keeping the folders, then Settings → Pages → Deploy from branch `main`, folder `/ (root)`. On every publish bump `VERSION` in `sw.js`, `APP_META.version` in `data/app-meta.js` and add a What's new entry in `data/changelog.js`. When a book's files change, regenerate its `offline-files.json` so downloaded copies show **Update available**.

An independent study aid, not affiliated with or endorsed by the authors or publishers. Not a substitute for the source books or for clinical judgment.
