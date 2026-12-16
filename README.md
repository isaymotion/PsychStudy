# PsychStudy dev tools (not published)

Workspace layout expected by the scripts (override the root with PS_WORK):
- $PS_WORK/PsychStudy   clone of main (the site)
- $PS_WORK/src/<Repo>   clones of KaplanStudy, Stahl, DSMVapp, sheatrainer, motivational
- $PS_WORK/build        this folder

build/build_kaplan.py    rebuild PsychStudy/kaplan from src/KaplanStudy (guides stripped, code patched)
build/build_data.py      copy Stahl/DSM/Shea/MI data without guides
build/offline_lists.py   write <book>/offline-files.json   (python3 build/offline_lists.py kaplan)
build/schemes.py         generate + contrast-check the 4 colour schemes -> build/schemes.json (arg: path to the design skill's scripts/)
build/hub_views.js       reference copy of the hub screens (already in js/app.js)
build/qa1.py, qa2.py     Playwright checks (Chrome at /usr/bin/google-chrome; server on 127.0.0.1:8765 serving $PS_WORK)
icon-black.png           icon master (her pixel-art reader on black) for make_icons.py
HANDOFF.md               the handoff doc
