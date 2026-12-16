# PsychStudy

Board, monthly quiz and Quiz Bee prep for psychiatry residents: the high-yield lists, flashcards, question banks and study tools from Kaplan & Sadock, Stahl, DSM-5-TR, Shea and Motivational Interviewing (SAMHSA TIP 35), in one app. The study guides stay in the original apps; everything else is here.

**Live site:** https://isaymotion.github.io/PsychStudy/

Version 1.0.0 (December 2026). App created by Isabella Navarro, MD. Latest version December 2026. isaymotion@gmail.com

## What is ready

| Book | Folder | Status |
|---|---|---|
| Kaplan & Sadock's Synopsis of Psychiatry, 12th ed. | `kaplan/` | Ready (pass 1) |
| Stahl's Essential Psychopharmacology, 5th ed. | `stahl/` | Data copied; section in pass 2 |
| DSM-5-TR | `dsm/` | Data copied; section in pass 3 |
| Shea, Psychiatric Interviewing, 3rd ed. | `shea/` | Data copied; section in pass 4 |
| Motivational Interviewing (SAMHSA TIP 35) | `mi/` | Data copied; section in pass 4 |

Pass 5 adds the cross-book layer: one daily review, board exam, mistakes list and weak-topics view across all books, the monthly quiz builder (Kaplan, Stahl, DSM-5-TR), topic mode and the board countdown and plan.

### Kaplan section

Every chapter's high-yield list (with *Hide key facts*), the four flashcard decks (diagnosis, clinical cases, pharmacology, foundations), pre-test and post-test, wrong-answer explanations, daily review, board-style exam with ABPN domains, Quiz Bee prep, mistakes, weak topics, confidence ratings, look-alikes and the look-alikes reviewer PDF, all high-yield (PDF), printable handouts, drugs, glossary, diagnostic helpers, clinical tools, post-publication updates, teaching mode and search.

**Self-check** replaces the study guide in each chapter: section titles with the check-yourself questions, the chapter's cases, the visual summaries and the post-publication updates. The study-guide text itself is not in this repository (`data/chNN/selfcheck.js` holds only section titles, case blocks and update blocks).

Kaplan keeps Kaplan Study's storage prefix (`ks:v1:`), so a resident's flashcard schedule, mistakes, exams and settings from the Kaplan Study app show up here on the same device.

## How it is put together

- `index.html`, `css/`, `js/app.js`: the PsychStudy home (books, exam prep, Books page with offline downloads, What's new, About, search).
- `kaplan/` (and later `stahl/`, `dsm/`, `shea/`, `mi/`): each book is its own page and loads only when opened. Its code is the original app's, with the study guides taken out.
- `js/ps-bridge.js`: loaded first on every book page. Shares one theme and text size across PsychStudy and adds the PsychStudy home button.
- `js/ps-schemes.js`: the four PsychStudy colour schemes (Lavender dusk, the default; Lagoon; Sage and clay; Harbor), each light and dark, shown first in Aa above the shared isaymotion colour themes. `js/skins.js` is the shared file and is not edited.
- `sw.js`: one service worker for the whole app. It keeps the home page offline, and keeps a book offline only after **Download for offline** on the Books page (cache `psychstudy-book-<book>`, kept across updates and refreshed whenever its files load online). `<book>/offline-files.json` lists what a book needs.
- `data/books.js`: the book list, counts and tool links shown on the home and Books pages.

## Publishing

Upload everything to the root of the `PsychStudy` repository keeping the folders, then Settings → Pages → Deploy from branch `main`, folder `/ (root)`. On every publish bump `VERSION` in `sw.js`, `APP_META.version` in `data/app-meta.js` and add a What's new entry in `data/changelog.js`. When a book's files change, regenerate its `offline-files.json` so downloaded copies show **Update available**.

An independent study aid, not affiliated with or endorsed by the authors or publishers. Not a substitute for the source books or for clinical judgment.
