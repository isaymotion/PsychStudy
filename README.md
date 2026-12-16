# PsychStudy dev tools (not published)

Workspace layout expected by the scripts (override the root with PS_WORK, the local site URL with PS_URL):
- $PS_WORK/PsychStudy   clone of main (the site)
- $PS_WORK/src/<Repo>   clones of KaplanStudy, Stahl, DSMVapp, sheatrainer, motivational
- $PS_WORK/build        this folder (copy it out of the dev-tools worktree)
- $PS_WORK/qa           screenshots and qa/mi_probe (made by mi_usage.py)
Local server: python3 -m http.server 8765 --bind 127.0.0.1 from $PS_WORK. Playwright uses Chrome at /usr/bin/google-chrome.

Builds (each rewrites one folder of the site from its source repo, guides stripped, code patched with counted replacements)
build/build_kaplan.py    kaplan/
build/build_stahl.py     stahl/            then node build/build_drugs.js (drugs/, data/drugnames.js)
build/build_dsm.py       dsm/
build/build_shea.py      shea/
build/mi_usage.py        records which MI guide blocks the features read -> build/mi_usage.json (+ qa/mi_probe)
build/build_mi.py        mi/               (needs build/mi_usage.json)
build/build_search.js    <book>/search-index.js for the home search, all five books
build/offline_lists.py   <book>/offline-files.json   (python3 build/offline_lists.py kaplan stahl dsm shea mi drugs)
build/build_data.py      historical, now a no-op
build/schemes.py         generate + contrast-check the 4 colour schemes -> build/schemes.json
build/hub_views.js       reference copy of the hub screens (already in js/app.js)

Checks
build/qa1.py, qa2.py     hub shell, schemes/theme sync, Kaplan offline
build/qa3.py, qa4.py     Stahl + Drugs, their offline download
build/qa5.py             home search (Kaplan, Stahl)
build/qa6.py             DSM-5-TR section, search, offline
build/qa7.py             Shea + MI sections, MI features identical to the original, search, offline (run mi_usage.py first)
build/leak_check.py      sample study-guide sentences from an original app and look for them in the copy (kaplan|stahl|dsm|shea|mi)

icon-black.png           icon master (her pixel-art reader on black) for make_icons.py
HANDOFF.md               mirror of the project doc claude/handoff.md
