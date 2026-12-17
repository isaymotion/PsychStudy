"""Copy motivational (MI Trainer, SAMHSA TIP 35) into PsychStudy/mi without the study guide.
The study guide is each chapter's `sections`. Several features read book exhibits out of those sections at runtime
(Stage by stage, skill drills, writing practice, pocket card, role-play). build/mi_usage.json lists exactly the blocks
those features read (made by build/mi_usage.py, which runs the original app with every block instrumented and opens
every page except the guide and search). Only those blocks are kept, with the h3 headings they are found under;
everything else in `sections` is dropped. The guide mode is removed: High yield is the chapter's first page and now
also shows the chapter's opening quote and key messages. Storage prefix stays mt:v1: (progress shared).
Run: python3 build/build_mi.py   (then build/qa7.py checks the features give the same output as the original)"""
import os as _os; WORK = _os.environ.get("PS_WORK", "/home/claude")
import json, os, re, shutil, subprocess, sys
SRC = WORK + '/src/motivational'; DST = WORK + '/PsychStudy/mi'
USAGE = WORK + '/build/mi_usage.json'
if not os.path.exists(USAGE): sys.exit('run python3 build/mi_usage.py > build/mi_usage.json first')
usage = json.load(open(USAGE))
if os.path.exists(DST): shutil.rmtree(DST)
skip_top = {'.git', 'sw.js', 'manifest.webmanifest', 'icons', 'README.md', 'tools', '.nojekyll', 'offline-files.json'}   # offline-files.json: the standalone app's Offline copy list; js/offline.js turns itself off beside ps-bridge.js
shutil.copytree(SRC, DST, ignore=lambda d, names: [n for n in names if d == SRC and n in skip_top])

NODE = r'''
const fs = require('fs'); global.window = global; window.MI_CHAPTERS = [];
eval(fs.readFileSync(process.argv[2], 'utf8'));
const c = MI_CHAPTERS[0], use = JSON.parse(process.argv[3])[String(c.id)] || {};
let kept = 0, dropped = 0;
c.sections = c.sections.filter(s => use[s.id]).map(s => {
  const want = new Set(use[s.id]);
  const blocks = s.blocks.filter((b, i) => { if (want.has(i)) { kept++; return true; } if (b.t === 'h3') return true; dropped++; return false; });
  return { id: s.id, h: s.h, blocks };
});
process.stdout.write(JSON.stringify({ c, kept, dropped }));
'''
open('/tmp/strip_mi.js', 'w').write(NODE)
tk = td = 0; allsec = 0
for f in sorted(os.listdir(DST + '/data')):
    if not re.match(r'ch\d+\.js$', f): continue
    p = DST + '/data/' + f
    r = json.loads(subprocess.check_output(['node', '/tmp/strip_mi.js', p, json.dumps(usage)]))
    tk += r['kept']; td += r['dropped']
    head = open(p).read().split('\n', 1)[0]
    with open(p, 'w') as o:
        o.write(head + '\n/* PsychStudy copy: the study guide is not included. `sections` keeps only the book exhibits that Stage by stage,\n'
                '   the drills, writing practice, pocket card and role-play read (with their headings). */\n')
        o.write('window.MI_CHAPTERS.push(' + json.dumps(r['c'], ensure_ascii=False, indent=1) + ');\n')
print('mi exhibit blocks kept', tk, '(plus their headings); other blocks in those sections dropped', td, '; all other sections dropped')

def patch(path, pairs):
    s = open(path, encoding='utf8').read()
    for a, b, *n in pairs:
        cnt = s.count(a); want = n[0] if n else 1
        if cnt != want: sys.exit('PATCH FAIL %s: %r found %d, want %d' % (path, a[:70], cnt, want))
        s = s.replace(a, b)
    open(path, 'w', encoding='utf8').write(s)

A = DST + '/js/app.js'
patch(A, [
  ("/* ===== STUDY ENGINE: chapters, study guide, high-yield,", "/* ===== STUDY ENGINE: chapters, high-yield,"),
  ("    { key: 'guide', label: 'Study guide', short: 'Guide', cls: 'c-guide', count: function (c) { return c.sections.length; } },\n", ""),
  ("Each chapter has a study guide, high-yield points, flashcards, a quiz and a glossary.", "Each chapter has its key messages and high-yield points, flashcards, a quiz and a glossary."),
  ("mode = MODES.some(function (m) { return m.key === mode; }) ? mode : 'guide';", "mode = MODES.some(function (m) { return m.key === mode; }) ? mode : 'hy';"),
  ("var body = mode === 'guide' ? guideView(c) : mode === 'hy' ? hyView(c)", "var body = mode === 'hy' ? hyView(c)"),
  # the guide view goes; High yield opens with the quote and key messages and ends with the chapter's instruments
  ("    return '<div class=\"hy\"><p class=\"muted\">' + plural(c.highYield.length, 'point', 'points') + ' worth knowing cold. Tap a highlighted term for its definition.</p><ol class=\"hy__list\">' +\n      c.highYield.map(function (x) { return '<li>' + linkTerms(x) + '</li>'; }).join('') + '</ol>' +\n",
   "    return '<div class=\"hy\">' +\n      (c.quote ? '<blockquote class=\"quote\"><p>“' + esc(c.quote.text) + '”</p><footer>— ' + esc(c.quote.by) + '</footer></blockquote>' : '') +\n"
   "      '<div class=\"callout callout--key\"><p class=\"callout__title\">Key messages</p><ul>' + c.keyMessages.map(function (k) { return '<li>' + linkTerms(k) + '</li>'; }).join('') + '</ul></div>' +\n"
   "      '<p class=\"muted\">' + plural(c.highYield.length, 'point', 'points') + ' worth knowing cold. Tap a highlighted term for its definition.</p><ol class=\"hy__list\">' +\n      c.highYield.map(function (x) { return '<li>' + linkTerms(x) + '</li>'; }).join('') + '</ol>' + chapterToolsNote(c) +\n"),
  ("Terms are also highlighted inside the study guides — tap one to see its definition in place.", "Terms are also highlighted in the high-yield lists — tap one to see its definition in place."),
  ("'/guide\">Chapter ' + r.ch.id + ' study guide →</a>", "'/hy\">Chapter ' + r.ch.id + ' high yield →</a>"),
  ("href: '#/c/3/guide'", "href: '#/c/3/hy'", 7),
  ("esc(d.hrefLabel || 'Chapter 3 study guide')", "esc(d.hrefLabel || 'Chapter 3 high yield')"),
  ("<a class=\"btn\" href=\"#/c/3/guide\">Chapter 3 study guide →</a>", "<a class=\"btn\" href=\"#/c/3/hy\">Chapter 3 high yield →</a>"),
  ("'#/c/' + s.parts[0].ch + '/guide', hrefLabel: s.stages ? 'Stage by stage' : 'Chapter ' + s.parts[0].ch + ' study guide' };",
   "'#/c/' + s.parts[0].ch + '/hy', hrefLabel: s.stages ? 'Stage by stage' : 'Chapter ' + s.parts[0].ch + ' high yield' };"),
  ("href: '#/c/4/guide'", "href: '#/c/4/hy'"),
  ("href: '#/c/7/guide'", "href: '#/c/7/hy'"),
  ("esc(s.src.split(' · ')[0]) + ' study guide →</a>", "esc(s.src.split(' · ')[0]) + ' high yield →</a>"),
  # search: no guide sections
  ("    c.sections.forEach(function (s) {\n      var text = s.blocks.map(", "    [].forEach(function (s) {   // PsychStudy: the study guide is not searchable here\n      var text = s.blocks.map("),
  ("navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' })", "navigator.serviceWorker.register('../sw.js', { scope: '../', updateViaCache: 'none' })"),
])
s = open(A).read()
s2 = re.sub(r"\n  function guideView\(c\) \{\n.*?\n  \}\n", "\n", s, count=1, flags=re.S)
assert s2 != s and 'guideView' not in s2, 'guideView removal'
open(A, 'w').write(s2)

H = DST + '/index.html'
patch(H, [
  ('  <title>MI Trainer</title>', '  <script src="../js/ps-bridge.js" data-prefix="mt:v1:" data-book="mi"></script>\n  <title>MI · PsychStudy</title>'),
  ('href="manifest.webmanifest"', 'href="../manifest.webmanifest"'),
  ('<script src="js/skins.js"></script>', '<script src="js/skins.js"></script>\n<script src="../js/ps-schemes.js"></script>'),
  ('aria-label="MI Trainer, home"', 'aria-label="PsychStudy MI, home"'),
  ('<span class="brand__name">MI Trainer <span class="brand__sub">Motivational Interviewing study app</span></span>', '<span class="brand__name">MI <span class="brand__sub">PsychStudy</span></span>'),
  ('MI Trainer needs JavaScript', 'PsychStudy MI needs JavaScript'),
])
s = open(H).read()
s = re.sub(r'<meta name="description" content="[^"]*">', '<meta name="description" content="PsychStudy MI: Motivational Interviewing from SAMHSA TIP 35 — key messages, high-yield points, flashcards, quizzes, glossary, stages of change, skill drills, role-play and screening tools.">', s, count=1)
s = s.replace('href="icons/', 'href="../icons/').replace('src="icons/', 'src="../icons/')
open(H, 'w').write(s)

s = open(DST + '/data/app-meta.js').read()
s = re.sub(r"name: '[^']*'", "name: 'PsychStudy MI'", s, count=1)
s = re.sub(r"repo: '[^']*'", "repo: 'PsychStudy'", s, count=1)
s = re.sub(r"version: '[^']*'", "version: '2.1.0'", s, count=1)
open(DST + '/data/app-meta.js', 'w').write(s)
open(DST + '/data/changelog.js', 'w').write('''/* What's new in the MI section of PsychStudy. Newest entry FIRST. Versions continue the MI Trainer's numbering
   so the unseen badge keeps working for people who used that app. */
window.APP_CHANGELOG = [
  {
    version: '2.1.0',
    date: '2026-12-17',
    title: 'Design refresh to match the other books',
    items: [
      { type: 'update', text: 'New phone top bar, like the other books: menu, back, forward, the name, a search button and Aa. Tap the search button to search full screen; Cancel closes it.' },
      { type: 'update', text: 'Aa now opens Display: text size, light or dark theme and the colour schemes.' },
      { type: 'update', text: 'The last tab is now More. It opens the menu from the bottom of the screen, with Display and Back up your data at the end.' }
    ]
  },
  {
    version: '2.0.0',
    date: '2026-12-16',
    title: 'Motivational Interviewing is now part of PsychStudy',
    items: [
      { type: 'feature', text: 'Every TIP 35 chapter’s key messages and high-yield points, flashcards, quiz and glossary, inside PsychStudy. High yield is now each chapter’s first page.' },
      { type: 'feature', text: 'Stage by stage, skill drills, writing practice, role-play, the pocket card, screening tools and Sa Tagalog come too.' },
      { type: 'update', text: 'Your MI progress carries over: flashcard schedule, quiz scores, drill history and settings are shared with the MI Trainer on this device.' }
    ]
  }
];
''')
print('done')
